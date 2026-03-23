import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  fetchTrainingCourseLearn,
  postTrainingLessonProgress,
} from '../../services/trainingApi.js';
import { youtubeEmbedUrl } from '../../utils/youtubeEmbed.js';
import { PdfBlockViewer } from '../../components/training/PdfBlockViewer.jsx';

function LessonBlocks({ blocks, token }) {
  const sorted = [...(blocks || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return (
    <div className="space-y-8">
      {sorted.map((block) => (
        <article
          key={block._id}
          className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-white/95 p-4 shadow-[0_12px_40px_-20px_rgba(28,25,23,0.12)] sm:p-6"
        >
          {block.title ? (
            <h3 className="mb-3 text-base font-semibold text-stone-900">{block.title}</h3>
          ) : null}
          {block.type === 'TEXT' && (
            <div
              className="training-prose prose prose-stone prose-sm max-w-full min-w-0 overflow-x-auto break-words text-stone-800 [overflow-wrap:anywhere] [&_a]:break-all [&_a]:text-amber-700 [&_img]:h-auto [&_img]:max-w-full [&_li]:break-words [&_p]:break-words [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap [&_table]:w-full [&_table]:min-w-0 [&_table]:border-collapse [&_table]:max-w-full [&_td]:break-words [&_td]:border [&_td]:border-stone-300 [&_td]:px-2 [&_td]:py-1.5 [&_th]:break-words [&_th]:border [&_th]:border-stone-300 [&_th]:bg-stone-100 [&_th]:px-2 [&_th]:py-1.5"
              dangerouslySetInnerHTML={{ __html: block.textHtml || '<p></p>' }}
            />
          )}
          {block.type === 'IMAGE' && block.resourceUrl && (
            <img
              src={block.resourceUrl}
              alt={block.fileName || 'Training image'}
              className="max-h-[480px] w-full rounded-xl object-contain"
            />
          )}
          {block.type === 'PDF' && block.resourceUrl && (
            <PdfBlockViewer url={block.resourceUrl} fileName={block.fileName} authToken={token} />
          )}
          {block.type === 'YOUTUBE' && (
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-md">
              {youtubeEmbedUrl(block.youtubeUrl) ? (
                <iframe
                  title="YouTube video"
                  src={youtubeEmbedUrl(block.youtubeUrl)}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <p className="p-4 text-sm text-white/90">Invalid or missing YouTube URL.</p>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

function TeamTrainingCoursePage() {
  const { courseId } = useParams();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [activeLessonId, setActiveLessonId] = useState(null);
  /** Chapter _id strings that are collapsed in the sidebar */
  const [collapsedChapters, setCollapsedChapters] = useState(() => new Set());

  useEffect(() => {
    setActiveLessonId(null);
  }, [courseId]);

  const q = useQuery({
    queryKey: ['trainingLearn', courseId],
    queryFn: () => fetchTrainingCourseLearn(token, courseId),
    enabled: Boolean(token && courseId),
  });

  const courseChapters = useMemo(() => {
    const course = q.data?.course;
    if (!course?.chapters) return [];
    return [...course.chapters]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((ch) => ({
        id: ch._id,
        title: ch.title,
        lessons: [...(ch.lessons || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      }));
  }, [q.data?.course]);

  const flatLessons = useMemo(() => {
    const out = [];
    for (const ch of courseChapters) {
      for (const les of ch.lessons) {
        out.push({
          lessonId: les._id,
          chapterId: ch.id,
          chapterTitle: ch.title,
          lessonTitle: les.title,
          blocks: les.blocks,
        });
      }
    }
    return out;
  }, [courseChapters]);

  const toggleChapterNav = (chapterId) => {
    const id = String(chapterId);
    setCollapsedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  useEffect(() => {
    if (!q.isSuccess || flatLessons.length === 0) return;
    setActiveLessonId((prev) => (prev == null ? flatLessons[0].lessonId : prev));
  }, [q.isSuccess, flatLessons.length, flatLessons[0]?.lessonId]);

  const current =
    flatLessons.find((l) => String(l.lessonId) === String(activeLessonId)) || flatLessons[0];

  const progressMut = useMutation({
    mutationFn: ({ lessonId, complete }) =>
      postTrainingLessonProgress(token, courseId, lessonId, complete),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainingLearn', courseId] });
      queryClient.invalidateQueries({ queryKey: ['myTrainingCourses'] });
    },
  });

  const completedSet = useMemo(
    () => new Set(q.data?.completedLessonIds || []),
    [q.data?.completedLessonIds],
  );

  const isDone = current && completedSet.has(String(current.lessonId));

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-stone-500">Loading course…</div>
    );
  }

  if (q.isError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {q.error?.response?.data?.message || 'You cannot open this course.'}
        </p>
        <Link to="/team/training" className="mt-4 inline-block text-sm font-medium text-amber-800 underline">
          ← My training
        </Link>
      </div>
    );
  }

  const course = q.data.course;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 pb-14 lg:flex-row lg:px-6">
      <aside className="w-full shrink-0 lg:w-80">
        <div className="sticky top-24 overflow-hidden rounded-2xl border border-amber-200/40 bg-gradient-to-b from-white via-amber-50/30 to-stone-50 shadow-[0_20px_50px_-24px_rgba(180,83,9,0.2)]">
          <div className="border-b border-amber-200/40 bg-gradient-to-r from-amber-100/40 to-transparent px-4 py-3">
            <Link
              to="/team/training"
              className="text-xs font-semibold uppercase tracking-wide text-amber-800 hover:underline"
            >
              ← All courses
            </Link>
            <h1 className="mt-2 text-base font-bold leading-snug text-stone-900">{course.title}</h1>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all"
                  style={{ width: `${q.data.percent}%` }}
                />
              </div>
              <span className="text-xs font-bold tabular-nums text-amber-800">{q.data.percent}%</span>
            </div>
            <p className="mt-1.5 text-[11px] text-stone-500">
              {q.data.completedLessonIds?.length || 0} / {q.data.totalLessons} lessons ·{' '}
              <span className="font-medium text-stone-600">Expand or collapse chapters below</span>
            </p>
          </div>
          <nav className="max-h-[min(58vh,520px)] space-y-2 overflow-y-auto p-3 text-sm" aria-label="Course outline">
            {courseChapters.map((ch) => {
              const chCollapsed = collapsedChapters.has(String(ch.id));
              return (
                <div
                  key={String(ch.id)}
                  className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white/90 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => toggleChapterNav(ch.id)}
                    className="flex w-full items-center justify-between gap-2 bg-gradient-to-r from-stone-50 to-white px-3 py-2.5 text-left transition hover:from-amber-50/80"
                  >
                    <span className="min-w-0 text-xs font-bold uppercase tracking-wide text-stone-700">
                      {ch.title}
                    </span>
                    <span className="shrink-0 text-stone-400">{chCollapsed ? '▸' : '▾'}</span>
                  </button>
                  {!chCollapsed && (
                    <div className="space-y-0.5 border-t border-stone-100 py-1 pl-2 pr-1">
                      {ch.lessons.map((les, li) => {
                        const done = completedSet.has(String(les._id));
                        const active = String(les._id) === String(current?.lessonId);
                        return (
                          <button
                            key={les._id}
                            type="button"
                            onClick={() => setActiveLessonId(les._id)}
                            className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                              active
                                ? 'bg-amber-100/90 font-semibold text-amber-950 ring-1 ring-amber-300/50'
                                : 'text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            <span className="mt-0.5 w-4 text-center text-amber-600">
                              {done ? '✓' : '○'}
                            </span>
                            <span>
                              <span className="font-mono text-[10px] text-stone-400">{li + 1}.</span>{' '}
                              {les.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {!current ? (
          <p className="text-sm text-stone-600">This course has no lessons yet.</p>
        ) : (
          <>
            <header className="mb-6 rounded-2xl border border-amber-200/40 bg-gradient-to-br from-white via-amber-50/30 to-stone-50 px-5 py-5 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-800/70">{current.chapterTitle}</p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">{current.lessonTitle}</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={progressMut.isPending}
                  onClick={() =>
                    progressMut.mutate({ lessonId: current.lessonId, complete: !isDone })
                  }
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition ${
                    isDone
                      ? 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 text-white hover:from-amber-600 hover:to-amber-700'
                  }`}
                >
                  {isDone ? 'Mark lesson as not done' : 'Mark lesson complete'}
                </button>
              </div>
            </header>
            <LessonBlocks blocks={current.blocks} token={token} />
          </>
        )}
      </div>
    </div>
  );
}

export default TeamTrainingCoursePage;
