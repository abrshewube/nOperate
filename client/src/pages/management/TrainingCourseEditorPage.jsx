import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RichTextBlockEditor } from '../../components/training/RichTextBlockEditor.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { USER_ROLES } from '../../constants/roles.js';
import { fetchStaff } from '../../services/managementApi.js';
import {
  assignTrainingCourse,
  deleteTrainingCourse,
  fetchSupervisorCourseDetail,
  fetchTrainingUploadStatus,
  patchTrainingCourseMeta,
  saveTrainingCourseStructure,
  uploadTrainingFile,
} from '../../services/trainingApi.js';

const ROLE_OPTIONS = Object.values(USER_ROLES).filter(
  (r) => r !== 'EXECUTIVE' && r !== 'RESTAURANT_OWNER',
);

function serializeChapters(chapters) {
  return (chapters || []).map((ch, ci) => ({
    _id: ch._id,
    title: ch.title,
    order: ch.order ?? ci,
    lessons: (ch.lessons || []).map((les, li) => ({
      _id: les._id,
      title: les.title,
      order: les.order ?? li,
      blocks: (les.blocks || []).map((b, bi) => ({
        _id: b._id,
        type: b.type,
        order: b.order ?? bi,
        title: b.title || '',
        textHtml: b.textHtml || '',
        resourceUrl: b.resourceUrl || '',
        fileName: b.fileName || '',
        youtubeUrl: b.youtubeUrl || '',
      })),
    })),
  }));
}

function TrainingCourseEditorPage() {
  const { courseId } = useParams();
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [chapters, setChapters] = useState([]);
  const [cIdx, setCIdx] = useState(0);
  const [lIdx, setLIdx] = useState(0);
  const [editorHydrated, setEditorHydrated] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetRoles, setTargetRoles] = useState([]);
  const [published, setPublished] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [pickUsers, setPickUsers] = useState(() => new Set());
  /** Chapter index → collapsed (lessons hidden) for Moodle-style outline */
  const [collapsedChapters, setCollapsedChapters] = useState(() => new Set());
  /** Per block slot: ignore stale upload responses when user picks a newer file before the previous upload finishes. */
  const assetUploadEpochRef = useRef({});

  const detailQ = useQuery({
    queryKey: ['supervisorTrainingCourse', courseId],
    queryFn: () => fetchSupervisorCourseDetail(token, courseId),
    enabled: Boolean(token && courseId),
  });

  const uploadStatusQ = useQuery({
    queryKey: ['trainingUploadStatus'],
    queryFn: () => fetchTrainingUploadStatus(token),
    enabled: Boolean(token),
  });

  const staffQ = useQuery({
    queryKey: ['staff'],
    queryFn: () => fetchStaff(token),
    enabled: Boolean(token && showAssign),
  });

  useEffect(() => {
    setEditorHydrated(false);
    setCIdx(0);
    setLIdx(0);
  }, [courseId]);

  useEffect(() => {
    if (!detailQ.isSuccess || !detailQ.data?.course || editorHydrated) return;
    if (String(detailQ.data.course._id) !== String(courseId)) return;
    const c = detailQ.data.course;
    setTitle(c.title || '');
    setDescription(c.description || '');
    setTargetRoles([...(c.targetRoles || [])]);
    setPublished(Boolean(c.published));
    setChapters(JSON.parse(JSON.stringify(c.chapters || [])));
    setCIdx(0);
    setLIdx(0);
    setEditorHydrated(true);
  }, [detailQ.isSuccess, detailQ.data?.course, courseId, editorHydrated]);

  const selectedChapter = chapters[cIdx];
  const selectedLesson = selectedChapter?.lessons?.[lIdx];

  const saveMetaMut = useMutation({
    mutationFn: () =>
      patchTrainingCourseMeta(token, courseId, {
        title: title.trim(),
        description,
        targetRoles,
        published,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supervisorTrainingCourse', courseId] });
      queryClient.invalidateQueries({ queryKey: ['supervisorTrainingCourses'] });
    },
  });

  const saveStructMut = useMutation({
    mutationFn: () => saveTrainingCourseStructure(token, courseId, serializeChapters(chapters)),
    onSuccess: (course) => {
      setChapters(JSON.parse(JSON.stringify(course.chapters || [])));
      queryClient.invalidateQueries({ queryKey: ['supervisorTrainingCourse', courseId] });
      queryClient.invalidateQueries({ queryKey: ['supervisorTrainingCourses'] });
    },
  });

  const assignMut = useMutation({
    mutationFn: (userIds) => assignTrainingCourse(token, courseId, userIds),
    onSuccess: async () => {
      const d = await fetchSupervisorCourseDetail(token, courseId);
      queryClient.setQueryData(['supervisorTrainingCourse', courseId], d);
      setShowAssign(false);
      setPickUsers(new Set());
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => deleteTrainingCourse(token, courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supervisorTrainingCourses'] });
      window.location.href = '/management/training';
    },
  });

  const toggleChapterCollapsed = (ci) => {
    setCollapsedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(ci)) next.delete(ci);
      else next.add(ci);
      return next;
    });
  };

  const addChapter = () => {
    setChapters((prev) => {
      const next = [
        ...prev,
        { title: `Chapter ${prev.length + 1}`, order: prev.length, lessons: [] },
      ];
      setCIdx(next.length - 1);
      setLIdx(0);
      return next;
    });
  };

  const addLesson = (chapterIndex) => {
    setCIdx(chapterIndex);
    setChapters((prev) => {
      const ch = prev[chapterIndex];
      if (!ch) return prev;
      const lessons = ch.lessons || [];
      const newLesson = {
        title: `Lesson ${lessons.length + 1}`,
        order: lessons.length,
        blocks: [],
      };
      setLIdx(lessons.length);
      return prev.map((c, i) =>
        i !== chapterIndex ? c : { ...c, lessons: [...lessons, newLesson] },
      );
    });
  };

  const addBlock = (type) => {
    if (!selectedChapter || selectedLesson == null) return;
    setChapters((prev) =>
      prev.map((ch, ci) => {
        if (ci !== cIdx) return ch;
        return {
          ...ch,
          lessons: (ch.lessons || []).map((les, li) => {
            if (li !== lIdx) return les;
            const blocks = les.blocks || [];
            const base = {
              type,
              order: blocks.length,
              title: '',
              textHtml: '',
              resourceUrl: '',
              fileName: '',
              youtubeUrl: '',
            };
            return { ...les, blocks: [...blocks, base] };
          }),
        };
      }),
    );
  };

  const updateBlock = (storageIdx, patch) => {
    setChapters((prev) =>
      prev.map((ch, ci) => {
        if (ci !== cIdx) return ch;
        return {
          ...ch,
          lessons: (ch.lessons || []).map((les, li) => {
            if (li !== lIdx) return les;
            const blocks = [...(les.blocks || [])];
            if (!blocks[storageIdx]) return les;
            blocks[storageIdx] = { ...blocks[storageIdx], ...patch };
            return { ...les, blocks };
          }),
        };
      }),
    );
  };

  const removeBlock = (storageIdx) => {
    setChapters((prev) =>
      prev.map((ch, ci) => {
        if (ci !== cIdx) return ch;
        return {
          ...ch,
          lessons: (ch.lessons || []).map((les, li) => {
            if (li !== lIdx) return les;
            return {
              ...les,
              blocks: (les.blocks || []).filter((_, j) => j !== storageIdx),
            };
          }),
        };
      }),
    );
  };

  const updateChapterTitle = (ci, title) => {
    setChapters((prev) => prev.map((ch, i) => (i !== ci ? ch : { ...ch, title })));
  };

  const handleTrainingAssetUpload = async (storageIdx, file) => {
    const mapKey = `${cIdx}-${lIdx}-${storageIdx}`;
    const nextEpoch = (assetUploadEpochRef.current[mapKey] || 0) + 1;
    assetUploadEpochRef.current[mapKey] = nextEpoch;
    try {
      const data = await uploadTrainingFile(token, file);
      if (assetUploadEpochRef.current[mapKey] !== nextEpoch) return;
      updateBlock(storageIdx, {
        resourceUrl: data.url,
        fileName: data.fileName,
      });
    } catch {
      window.alert('Upload failed. Check Spaces configuration.');
    }
  };

  const eligibleStaff = useMemo(() => {
    const items = staffQ.data || [];
    if (!targetRoles.length) return items.filter((s) => s.isActive);
    return items.filter((s) => s.isActive && targetRoles.includes(s.role));
  }, [staffQ.data, targetRoles]);

  if (detailQ.isLoading) {
    return <div className="px-4 py-12 text-center text-sm text-stone-500">Loading editor…</div>;
  }

  if (detailQ.isError || !detailQ.data?.course) {
    return (
      <div className="px-4 py-12">
        <p className="text-sm text-red-700">Course not found.</p>
        <Link to="/management/training" className="mt-2 inline-block text-amber-800">
          ← Back
        </Link>
      </div>
    );
  }

  const uploadOk = uploadStatusQ.data?.configured;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-3 pb-16 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/management/training"
          className="text-sm font-semibold text-amber-800 hover:underline"
        >
          ← All courses
        </Link>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => saveMetaMut.mutate()}
            disabled={saveMetaMut.isPending}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 shadow-sm hover:bg-stone-50"
          >
            Save settings
          </button>
          <button
            type="button"
            onClick={() => saveStructMut.mutate()}
            disabled={saveStructMut.isPending}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:from-amber-600 hover:to-amber-700"
          >
            {saveStructMut.isPending ? 'Saving…' : 'Save content'}
          </button>
        </div>
      </div>

      <section className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-sm sm:p-7">
        <h1 className="text-xl font-bold text-stone-900">Course settings</h1>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-stone-700">Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
            />
          </label>
          <label className="flex items-center gap-2 text-sm lg:mt-6">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            <span className="font-medium text-stone-700">Published (visible to assigned staff)</span>
          </label>
        </div>
        <label className="mt-4 block text-sm">
          <span className="font-medium text-stone-700">Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-stone-700">Target roles (for assignments)</legend>
          <p className="text-xs text-stone-500">
            Only staff in these roles can be assigned. Leave all unchecked to allow any active staff.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ROLE_OPTIONS.map((role) => (
              <label
                key={role}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs"
              >
                <input
                  type="checkbox"
                  checked={targetRoles.includes(role)}
                  onChange={(e) => {
                    setTargetRoles((prev) =>
                      e.target.checked ? [...prev, role] : prev.filter((r) => r !== role),
                    );
                  }}
                />
                {role.replace(/_/g, ' ')}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={() => setShowAssign(true)}
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900"
          >
            Assign employees ({detailQ.data.enrollments?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Delete this course and all enrollments?')) deleteMut.mutate();
            }}
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-800"
          >
            Delete course
          </button>
        </div>
      </section>

      {!uploadOk && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          File uploads are disabled until DigitalOcean Spaces env vars are set on the API (
          <code className="text-xs">SPACES_*</code>). Text and YouTube blocks still work.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(280px,320px)_1fr]">
        <aside className="flex flex-col rounded-2xl border border-amber-200/50 bg-gradient-to-b from-amber-50/90 via-white to-stone-50 shadow-[0_20px_50px_-24px_rgba(180,83,9,0.25)]">
          <div className="border-b border-amber-200/40 bg-gradient-to-r from-amber-100/50 to-transparent px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-800/70">Course structure</p>
                <h2 className="text-sm font-bold text-stone-900">Chapters &amp; lessons</h2>
              </div>
              <button
                type="button"
                onClick={addChapter}
                className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-amber-900/10 transition hover:from-amber-600 hover:to-amber-700"
              >
                + Chapter
              </button>
            </div>
          </div>
          <div className="max-h-[min(70vh,560px)] space-y-2 overflow-y-auto p-3 text-sm">
            {chapters.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 bg-white/80 px-3 py-6 text-center text-xs text-stone-500">
                No chapters yet. Add a chapter, then lessons and content blocks.
              </p>
            ) : (
              chapters.map((ch, ci) => {
                const lessons = ch.lessons || [];
                const collapsed = collapsedChapters.has(ci);
                const isActiveChapter = ci === cIdx;
                return (
                  <div
                    key={ch._id || `ch-${ci}`}
                    className={`overflow-hidden rounded-2xl border transition ${
                      isActiveChapter
                        ? 'border-amber-400/80 bg-white shadow-md shadow-amber-100 ring-1 ring-amber-300/40'
                        : 'border-stone-200/90 bg-white/90'
                    }`}
                  >
                    <div className="flex items-stretch gap-1">
                      <button
                        type="button"
                        onClick={() => toggleChapterCollapsed(ci)}
                        className="flex w-9 shrink-0 items-center justify-center border-r border-stone-100 bg-stone-50/80 text-stone-500 transition hover:bg-amber-50 hover:text-amber-800"
                        aria-label={collapsed ? 'Expand chapter' : 'Collapse chapter'}
                      >
                        <span className="text-lg leading-none">{collapsed ? '▸' : '▾'}</span>
                      </button>
                      <div className="min-w-0 flex-1 py-2 pr-2">
                        <input
                          value={ch.title}
                          onChange={(e) => updateChapterTitle(ci, e.target.value)}
                          onClick={() => {
                            setCIdx(ci);
                            setLIdx(0);
                          }}
                          className="w-full border-0 bg-transparent text-sm font-bold text-stone-900 outline-none ring-0 placeholder:text-stone-400 focus:ring-0"
                          placeholder={`Chapter ${ci + 1}`}
                        />
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {lessons.length} lesson{lessons.length === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    {!collapsed && (
                      <div className="space-y-0.5 border-t border-stone-100 bg-gradient-to-b from-stone-50/50 to-white px-2 pb-2 pt-1">
                        {lessons.map((les, li) => {
                          const active = ci === cIdx && li === lIdx;
                          return (
                            <button
                              key={les._id || `les-${ci}-${li}`}
                              type="button"
                              onClick={() => {
                                setCIdx(ci);
                                setLIdx(li);
                              }}
                              className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                                active
                                  ? 'bg-amber-100/90 font-semibold text-amber-950 shadow-sm ring-1 ring-amber-300/50'
                                  : 'text-stone-600 hover:bg-stone-100'
                              }`}
                            >
                              <span className="mt-0.5 font-mono text-[10px] text-amber-600/80">
                                {li + 1}.
                              </span>
                              <span className="leading-snug">{les.title}</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => addLesson(ci)}
                          className="mt-1 w-full rounded-xl border border-dashed border-amber-300/70 bg-amber-50/50 py-2 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100/80"
                        >
                          + Add lesson
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        <section className="min-w-0 rounded-2xl border border-stone-200/90 bg-gradient-to-b from-white to-stone-50/40 p-4 shadow-sm sm:p-6">
          {!selectedLesson ? (
            <p className="text-sm text-stone-500">Select or create a lesson to edit content blocks.</p>
          ) : (
            <>
              <div className="mb-6 rounded-2xl border border-amber-200/40 bg-gradient-to-r from-amber-50/60 to-white px-4 py-4 sm:px-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800/70">Lesson</p>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <input
                    value={selectedLesson.title}
                    onChange={(e) => {
                      const v = e.target.value;
                      setChapters((prev) =>
                        prev.map((ch, ci) =>
                          ci !== cIdx
                            ? ch
                            : {
                                ...ch,
                                lessons: (ch.lessons || []).map((les, li) =>
                                  li !== lIdx ? les : { ...les, title: v },
                                ),
                              },
                        ),
                      );
                    }}
                    className="w-full max-w-xl rounded-xl border border-stone-200/80 bg-white px-3 py-2.5 text-lg font-bold text-stone-900 shadow-inner outline-none ring-0 focus:border-amber-400 focus:ring-2 focus:ring-amber-200/60"
                    placeholder="Lesson title"
                  />
                  <div className="flex flex-wrap gap-2">
                    {['TEXT', 'PDF', 'YOUTUBE', 'IMAGE'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => addBlock(t)}
                        className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50"
                      >
                        + {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {(selectedLesson.blocks || [])
                  .map((block, storageIdx) => ({ block, storageIdx }))
                  .sort((a, b) => (a.block.order ?? 0) - (b.block.order ?? 0))
                  .map(({ block, storageIdx }) => (
                    <div
                      key={block._id || `blk-${storageIdx}`}
                      className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm ring-1 ring-stone-100/80"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                          {block.type}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeBlock(storageIdx)}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      <label className="block text-xs font-medium text-stone-600">
                        Section title (optional)
                        <input
                          value={block.title || ''}
                          onChange={(e) => updateBlock(storageIdx, { title: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-sm"
                        />
                      </label>
                      {block.type === 'TEXT' && (
                        <div className="mt-3">
                          <RichTextBlockEditor
                            value={block.textHtml}
                            onChange={(html) => updateBlock(storageIdx, { textHtml: html })}
                          />
                        </div>
                      )}
                      {block.type === 'YOUTUBE' && (
                        <label className="mt-3 block text-sm">
                          YouTube URL
                          <input
                            value={block.youtubeUrl || ''}
                            onChange={(e) => updateBlock(storageIdx, { youtubeUrl: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-stone-200 px-2 py-2"
                            placeholder="https://www.youtube.com/watch?v=..."
                          />
                        </label>
                      )}
                      {(block.type === 'PDF' || block.type === 'IMAGE') && (
                        <div className="mt-3 space-y-2">
                          <p className="text-xs text-stone-500">
                            {block.resourceUrl ? (
                              <a
                                href={block.resourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-medium text-amber-800 underline"
                              >
                                {block.fileName || 'Current file'}
                              </a>
                            ) : (
                              'No file yet'
                            )}
                          </p>
                          <input
                            type="file"
                            accept={block.type === 'PDF' ? 'application/pdf,.pdf' : 'image/*'}
                            disabled={!uploadOk}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              handleTrainingAssetUpload(storageIdx, f);
                            }}
                            className="text-sm"
                          />
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </>
          )}
        </section>
      </div>

      {showAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
              <h3 className="font-bold text-stone-900">Assign staff</h3>
              <button
                type="button"
                onClick={() => setShowAssign(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                ✕
              </button>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-4">
              {eligibleStaff.length === 0 ? (
                <p className="text-sm text-stone-500">No eligible staff. Adjust target roles or add staff.</p>
              ) : (
                <ul className="space-y-2">
                  {eligibleStaff.map((s) => (
                    <li key={s._id}>
                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-100 px-3 py-2 hover:bg-stone-50">
                        <input
                          type="checkbox"
                          checked={pickUsers.has(s._id)}
                          onChange={(e) => {
                            setPickUsers((prev) => {
                              const next = new Set(prev);
                              if (e.target.checked) next.add(s._id);
                              else next.delete(s._id);
                              return next;
                            });
                          }}
                        />
                        <span className="text-sm">
                          <span className="font-medium text-stone-900">{s.fullName}</span>
                          <span className="ml-2 text-xs text-stone-500">{s.role.replace(/_/g, ' ')}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-stone-200 px-4 py-3">
              <button
                type="button"
                onClick={() => setShowAssign(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-stone-700"
              >
                Close
              </button>
              <button
                type="button"
                disabled={pickUsers.size === 0 || assignMut.isPending}
                onClick={() => assignMut.mutate([...pickUsers])}
                className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Assign selected
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainingCourseEditorPage;
