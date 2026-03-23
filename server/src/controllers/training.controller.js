import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import { TrainingCourse } from '../models/trainingCourse.model.js';
import { TrainingEnrollment } from '../models/trainingEnrollment.model.js';
import { TrainingProgress } from '../models/trainingProgress.model.js';
import { User } from '../models/user.model.js';
import { isSpacesConfigured, uploadBufferToSpaces } from '../utils/spacesUpload.js';
import { ENV } from '../config/env.js';

function asObjectId(id) {
  if (!id) return null;
  if (mongoose.isValidObjectId(id)) return new mongoose.Types.ObjectId(id);
  return null;
}

function normalizeChapters(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((ch, ci) => {
    const chapterId = asObjectId(ch._id) || new mongoose.Types.ObjectId();
    const lessons = Array.isArray(ch.lessons) ? ch.lessons : [];
    return {
      _id: chapterId,
      title: String(ch.title || `Chapter ${ci + 1}`).trim() || `Chapter ${ci + 1}`,
      order: typeof ch.order === 'number' ? ch.order : ci,
      lessons: lessons.map((les, li) => {
        const lessonId = asObjectId(les._id) || new mongoose.Types.ObjectId();
        const blocks = Array.isArray(les.blocks) ? les.blocks : [];
        return {
          _id: lessonId,
          title: String(les.title || `Lesson ${li + 1}`).trim() || `Lesson ${li + 1}`,
          order: typeof les.order === 'number' ? les.order : li,
          blocks: blocks.map((b, bi) => {
            const blockId = asObjectId(b._id) || new mongoose.Types.ObjectId();
            const type = ['TEXT', 'PDF', 'YOUTUBE', 'IMAGE'].includes(b.type) ? b.type : 'TEXT';
            return {
              _id: blockId,
              type,
              order: typeof b.order === 'number' ? b.order : bi,
              title: typeof b.title === 'string' ? b.title : '',
              textHtml: typeof b.textHtml === 'string' ? b.textHtml : '',
              resourceUrl: typeof b.resourceUrl === 'string' ? b.resourceUrl : '',
              fileName: typeof b.fileName === 'string' ? b.fileName : '',
              youtubeUrl: typeof b.youtubeUrl === 'string' ? b.youtubeUrl : '',
            };
          }),
        };
      }),
    };
  });
}

function countLessons(course) {
  let n = 0;
  for (const ch of course.chapters || []) {
    n += (ch.lessons || []).length;
  }
  return n;
}

function lessonBelongsToCourse(course, lessonIdStr) {
  for (const ch of course.chapters || []) {
    for (const les of ch.lessons || []) {
      if (String(les._id) === lessonIdStr) return true;
    }
  }
  return false;
}

// —— Supervisor ——

export async function supervisorListCourses(req, res) {
  try {
    const courses = await TrainingCourse.find({ restaurant: req.user.restaurantId })
      .sort({ updatedAt: -1 })
      .select('title description targetRoles published updatedAt createdAt')
      .lean();

    const ids = courses.map((c) => c._id);
    const enrollAgg = await TrainingEnrollment.aggregate([
      { $match: { course: { $in: ids } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(enrollAgg.map((x) => [String(x._id), x.count]));

    const items = courses.map((c) => ({
      ...c,
      enrollmentCount: countMap[String(c._id)] || 0,
      lessonCount: 0,
    }));

    for (let i = 0; i < items.length; i += 1) {
      const full = await TrainingCourse.findById(items[i]._id).select('chapters').lean();
      items[i].lessonCount = countLessons(full || { chapters: [] });
    }

    return res.json({ items });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('supervisorListCourses', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createCourse(req, res) {
  try {
    const { title, description, targetRoles, published } = req.body || {};
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ message: 'Title is required' });
    }

    const course = await TrainingCourse.create({
      restaurant: req.user.restaurantId,
      title: title.trim(),
      description: typeof description === 'string' ? description : '',
      targetRoles: Array.isArray(targetRoles) ? targetRoles : [],
      published: Boolean(published),
      createdBy: req.user.id,
      chapters: [],
    });

    return res.status(201).json({ course });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('createCourse', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getCourseSupervisor(req, res) {
  try {
    const course = await TrainingCourse.findOne({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
    }).lean();

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const enrollments = await TrainingEnrollment.find({ course: course._id })
      .populate('user', 'fullName role isActive')
      .sort({ createdAt: -1 })
      .lean();

    const progressRows = await TrainingProgress.find({ course: course._id })
      .populate('user', 'fullName')
      .lean();

    const totalLessons = countLessons(course);

    return res.json({ course, enrollments, progressRows, totalLessons });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('getCourseSupervisor', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function patchCourseMeta(req, res) {
  try {
    const course = await TrainingCourse.findOne({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const { title, description, targetRoles, published } = req.body || {};
    if (typeof title === 'string' && title.trim()) course.title = title.trim();
    if (typeof description === 'string') course.description = description;
    if (Array.isArray(targetRoles)) course.targetRoles = targetRoles;
    if (typeof published === 'boolean') course.published = published;

    await course.save();
    return res.json({ course });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('patchCourseMeta', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateCourseStructure(req, res) {
  try {
    const course = await TrainingCourse.findOne({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const { chapters } = req.body || {};
    course.chapters = normalizeChapters(chapters);
    await course.save();

    return res.json({ course });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('updateCourseStructure', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function deleteCourse(req, res) {
  try {
    const course = await TrainingCourse.findOneAndDelete({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    await TrainingEnrollment.deleteMany({ course: course._id });
    await TrainingProgress.deleteMany({ course: course._id });

    return res.json({ ok: true });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('deleteCourse', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function assignCourse(req, res) {
  try {
    const { userIds } = req.body || {};
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ message: 'userIds array required' });
    }

    const course = await TrainingCourse.findOne({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const users = await User.find({
      _id: { $in: userIds },
      restaurant: req.user.restaurantId,
      isActive: true,
    });

    const targets = course.targetRoles?.length
      ? users.filter((u) => course.targetRoles.includes(u.role))
      : users;

    let created = 0;
    for (const u of targets) {
      try {
        await TrainingEnrollment.create({
          course: course._id,
          user: u._id,
          restaurant: course.restaurant,
          assignedBy: req.user.id,
        });
        created += 1;
      } catch (e) {
        if (e.code === 11000) {
          // already enrolled
        } else {
          throw e;
        }
      }
    }

    return res.json({ ok: true, assigned: created, skipped: users.length - targets.length });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('assignCourse', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function uploadTrainingAsset(req, res) {
  try {
    if (!isSpacesConfigured()) {
      return res.status(503).json({
        message:
          'File storage is not configured. Set SPACES_ENDPOINT, SPACES_KEY, SPACES_SECRET, SPACES_BUCKET, SPACES_PUBLIC_BASE_URL.',
      });
    }

    if (!req.file?.buffer) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const ext = (req.file.originalname && /\.[a-z0-9]+$/i.exec(req.file.originalname)?.[0]) || '';
    const safeExt = ext.length <= 8 ? ext : '';
    const key = `training/${req.user.restaurantId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`;

    const url = await uploadBufferToSpaces(req.file.buffer, key, req.file.mimetype);

    return res.json({
      url,
      key,
      fileName: req.file.originalname || 'file',
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('uploadTrainingAsset', err);
    return res.status(500).json({ message: err.message || 'Upload failed' });
  }
}

export function trainingUploadConfigStatus(_req, res) {
  return res.json({
    configured: isSpacesConfigured(),
    publicBaseUrl: ENV.SPACES_PUBLIC_BASE_URL ? 'set' : '',
  });
}

// —— Learner ——

export async function listMyCourses(req, res) {
  try {
    const enrollments = await TrainingEnrollment.find({ user: req.user.id })
      .populate({
        path: 'course',
        match: { restaurant: req.user.restaurantId, published: true },
      })
      .sort({ updatedAt: -1 })
      .lean();

    const items = [];
    for (const e of enrollments) {
      if (!e.course) continue;
      const course = e.course;
      const totalLessons = countLessons(course);
      const progress = await TrainingProgress.findOne({
        course: course._id,
        user: req.user.id,
      }).lean();
      const done = progress?.completedLessons?.length || 0;
      items.push({
        enrollmentId: e._id,
        course: {
          _id: course._id,
          title: course.title,
          description: course.description,
          updatedAt: course.updatedAt,
        },
        totalLessons,
        completedLessons: done,
        percent: totalLessons ? Math.round((done / totalLessons) * 100) : 0,
      });
    }

    return res.json({ items });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('listMyCourses', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function getCourseLearn(req, res) {
  try {
    const enrollment = await TrainingEnrollment.findOne({
      user: req.user.id,
      course: req.params.id,
    });

    if (!enrollment) {
      return res.status(403).json({ message: 'You are not enrolled in this course' });
    }

    const course = await TrainingCourse.findOne({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
    }).lean();

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!course.published) {
      return res.status(403).json({ message: 'This course is not published yet' });
    }

    const progress = await TrainingProgress.findOne({
      course: course._id,
      user: req.user.id,
    }).lean();

    const completedLessonIds = (progress?.completedLessons || []).map((id) => String(id));
    const totalLessons = countLessons(course);

    return res.json({
      course,
      completedLessonIds,
      totalLessons,
      percent: totalLessons
        ? Math.round((completedLessonIds.length / totalLessons) * 100)
        : 0,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('getCourseLearn', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function postLessonProgress(req, res) {
  try {
    const { lessonId, complete } = req.body || {};
    if (!lessonId || typeof complete !== 'boolean') {
      return res.status(400).json({ message: 'lessonId and complete (boolean) required' });
    }

    const enrollment = await TrainingEnrollment.findOne({
      user: req.user.id,
      course: req.params.id,
    });

    if (!enrollment) {
      return res.status(403).json({ message: 'Not enrolled' });
    }

    const course = await TrainingCourse.findOne({
      _id: req.params.id,
      restaurant: req.user.restaurantId,
      published: true,
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (!lessonBelongsToCourse(course, String(lessonId))) {
      return res.status(400).json({ message: 'Invalid lesson' });
    }

    const lid = asObjectId(lessonId);
    if (!lid) {
      return res.status(400).json({ message: 'Invalid lesson id' });
    }

    let progress = await TrainingProgress.findOne({
      course: course._id,
      user: req.user.id,
    });

    if (!progress) {
      progress = await TrainingProgress.create({
        course: course._id,
        user: req.user.id,
        restaurant: course.restaurant,
        completedLessons: [],
      });
    }

    const set = new Set(progress.completedLessons.map((x) => String(x)));
    if (complete) {
      set.add(String(lid));
    } else {
      set.delete(String(lid));
    }
    progress.completedLessons = [...set].map((s) => new mongoose.Types.ObjectId(s));
    await progress.save();

    const totalLessons = countLessons(course);
    const done = progress.completedLessons.length;

    return res.json({
      ok: true,
      completedLessonIds: progress.completedLessons.map((x) => String(x)),
      percent: totalLessons ? Math.round((done / totalLessons) * 100) : 0,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('postLessonProgress', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * Stream a PDF from Spaces through the API so the browser/pdf.js can fetch same-origin
 * (avoids CORS blocking on DigitalOcean Spaces for XHR/fetch from the app).
 */
export async function streamSpacesPdf(req, res) {
  const rawUrl = req.query.url;
  if (!rawUrl || typeof rawUrl !== 'string') {
    return res.status(400).json({ message: 'Missing url' });
  }
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).json({ message: 'Invalid url' });
  }
  let allowed;
  try {
    allowed = new URL(ENV.SPACES_PUBLIC_BASE_URL);
  } catch {
    return res.status(500).json({ message: 'Spaces not configured' });
  }
  if (parsed.origin !== allowed.origin) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const upstreamHeaders = {};
  if (req.headers.range) {
    upstreamHeaders.Range = req.headers.range;
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: upstreamHeaders,
      redirect: 'follow',
    });
    if (!upstream.ok) {
      return res.status(502).json({ message: 'Could not fetch PDF' });
    }
    const status = upstream.status;
    if (status !== 200 && status !== 206) {
      return res.status(502).json({ message: 'Could not fetch PDF' });
    }

    res.status(status);
    const ct = upstream.headers.get('content-type') || 'application/pdf';
    res.setHeader('Content-Type', ct);
    res.setHeader('Cache-Control', 'private, max-age=300');
    for (const h of ['content-length', 'content-range', 'accept-ranges']) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }

    if (upstream.body) {
      const nodeReadable = Readable.fromWeb(upstream.body);
      return nodeReadable.pipe(res);
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    return res.send(buf);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('streamSpacesPdf', err);
    return res.status(502).json({ message: 'Proxy error' });
  }
}
