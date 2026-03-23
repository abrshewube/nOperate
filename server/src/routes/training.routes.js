import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  assignCourse,
  createCourse,
  deleteCourse,
  getCourseLearn,
  getCourseSupervisor,
  listMyCourses,
  patchCourseMeta,
  postLessonProgress,
  streamSpacesPdf,
  supervisorListCourses,
  trainingUploadConfigStatus,
  updateCourseStructure,
  uploadTrainingAsset,
} from '../controllers/training.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate);

router.get('/pdf-proxy', streamSpacesPdf);

router.get('/my-courses', listMyCourses);
router.get('/learn/:id', getCourseLearn);
router.post('/learn/:id/progress', postLessonProgress);

router.get(
  '/upload-status',
  requireRole(USER_ROLES.SUPERVISOR),
  trainingUploadConfigStatus,
);

router.post(
  '/upload',
  requireRole(USER_ROLES.SUPERVISOR),
  upload.single('file'),
  uploadTrainingAsset,
);

router.get('/courses', requireRole(USER_ROLES.SUPERVISOR), supervisorListCourses);
router.post('/courses', requireRole(USER_ROLES.SUPERVISOR), createCourse);
router.get('/courses/:id', requireRole(USER_ROLES.SUPERVISOR), getCourseSupervisor);
router.patch('/courses/:id', requireRole(USER_ROLES.SUPERVISOR), patchCourseMeta);
router.patch('/courses/:id/structure', requireRole(USER_ROLES.SUPERVISOR), updateCourseStructure);
router.delete('/courses/:id', requireRole(USER_ROLES.SUPERVISOR), deleteCourse);
router.post('/courses/:id/assign', requireRole(USER_ROLES.SUPERVISOR), assignCourse);

export default router;
