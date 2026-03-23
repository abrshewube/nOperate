import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchMyTasks, completeMyTask } from '../../services/mutualApi.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';

function IconChevronLeft({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function IconClipboard({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}

function IconSun({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

function IconClock({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconMoon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  );
}

function IconHandover({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
  );
}

function IconQr({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
    </svg>
  );
}

function IconCamera({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconCheck({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

const SEGMENTS = [
  { id: TASK_CATEGORIES.OPENING, label: TASK_CATEGORY_LABELS.OPENING, Icon: IconSun },
  { id: TASK_CATEGORIES.MIDDAY, label: TASK_CATEGORY_LABELS.MIDDAY, Icon: IconClock },
  { id: TASK_CATEGORIES.CLOSING, label: TASK_CATEGORY_LABELS.CLOSING, Icon: IconMoon },
  { id: TASK_CATEGORIES.HANDOVER, label: TASK_CATEGORY_LABELS.HANDOVER, Icon: IconHandover },
];

function segmentIconForId(id) {
  return SEGMENTS.find((s) => s.id === id)?.Icon || IconClipboard;
}

function DailyOperationsPage() {
  const { user, restaurant, token } = useAuth();
  const [segment, setSegment] = useState(TASK_CATEGORIES.OPENING);
  const queryClient = useQueryClient();

  const tasksQuery = useQuery({
    queryKey: ['dailyOperations', segment],
    queryFn: () => fetchMyTasks(token, segment),
    enabled: Boolean(token),
  });

  const completeMutation = useMutation({
    mutationFn: (taskId) => completeMyTask(token, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyOperations', segment] });
    },
  });

  const tasks = tasksQuery.data || [];
  const completed = tasks.filter((t) => t.completedAt).length;
  const total = tasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const SegmentIcon = segmentIconForId(segment);

  return (
    <div className="mx-auto w-full max-w-4xl xl:max-w-5xl">
      <section className="space-y-6 sm:space-y-8">
        <Link
          to="/team"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-amber-700"
        >
          <IconChevronLeft className="h-4 w-4" />
          Team home
        </Link>

        <header className="relative overflow-hidden rounded-3xl border border-amber-200/60 bg-gradient-to-br from-amber-50 via-white to-slate-50 px-5 py-6 shadow-[0_20px_50px_-12px_rgba(180,83,9,0.15)] sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -right-16 -top-12 h-44 w-44 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-8 h-36 w-36 rounded-full bg-slate-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/30 ring-4 ring-white">
                <IconClipboard className="h-7 w-7" />
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-amber-900 ring-1 ring-amber-200/80">
                  <SegmentIcon className="h-3.5 w-3.5 text-amber-600" />
                  Daily operations
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {restaurant?.name || 'Checklists'}
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-slate-600">
                  Complete your{' '}
                  <span className="font-semibold text-slate-800">
                    {user?.role?.replace('_', ' ')}
                  </span>{' '}
                  tasks for opening, midday, closing, and handover. QR tasks must be scanned on site.
                </p>
              </div>
            </div>

            <div className="flex w-full max-w-[11rem] flex-col items-center rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3 text-center shadow-sm backdrop-blur sm:shrink-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Progress</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {completed}
                <span className="text-lg font-semibold text-slate-400">/{total}</span>
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">{pct}% complete</p>
            </div>
          </div>
        </header>

        <nav
          className="mx-auto flex max-w-3xl flex-wrap justify-center gap-2 rounded-2xl border border-amber-100/90 bg-gradient-to-b from-white to-amber-50/40 p-2 shadow-sm"
          aria-label="Shift segment"
        >
          {SEGMENTS.map((s) => {
            const SegIcon = s.Icon;
            const active = segment === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSegment(s.id)}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all sm:flex-initial sm:min-w-[7rem] ${
                  active
                    ? 'bg-white text-amber-900 shadow-md ring-1 ring-amber-300/80'
                    : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
                }`}
              >
                <span className={active ? 'text-amber-600' : 'text-slate-400'}>
                  <SegIcon className="h-4 w-4" />
                </span>
                {s.label}
              </button>
            );
          })}
        </nav>

        <section className="rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.1)] backdrop-blur sm:p-6">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <SegmentIcon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                  {SEGMENTS.find((s) => s.id === segment)?.label} checklist
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Tap <span className="font-medium text-slate-800">Done</span> for simple tasks, or use the scanner for QR-verified steps.
                </p>
              </div>
            </div>
            <Link
              to="/team/scan-qr"
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border-2 border-amber-500 bg-white px-4 py-2.5 text-sm font-semibold text-amber-800 shadow-sm transition hover:bg-amber-50 sm:self-center"
            >
              <IconQr className="h-4 w-4" />
              Open QR scanner
            </Link>
          </div>

          {tasksQuery.isLoading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-amber-200 border-t-amber-600" aria-hidden />
              <p className="text-sm text-slate-500">Loading checklist…</p>
            </div>
          )}

          {tasksQuery.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-4">
              <p className="text-sm font-medium text-red-800">Could not load checklist. Please try again.</p>
            </div>
          )}

          {!tasksQuery.isLoading && !tasksQuery.isError && (
            <div className="space-y-3">
              {tasks.map((task) => {
                const isQr = task.requiresQrScan;
                const isDone = !!task.completedAt;
                return (
                  <div
                    key={task._id || task.id}
                    className={`group flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 to-white p-4 transition hover:border-amber-200/80 hover:shadow-md sm:flex-row sm:items-center sm:gap-4 ${
                      isDone ? 'border-emerald-200/80 bg-emerald-50/50' : ''
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all ${
                          isDone
                            ? 'border-emerald-400 bg-emerald-500 shadow-sm'
                            : isQr
                              ? 'border-amber-300 bg-amber-50'
                              : 'border-slate-200 bg-white'
                        }`}
                      >
                        {isDone ? (
                          <IconCheck className="text-white" />
                        ) : isQr ? (
                          <IconQr className="text-amber-700" />
                        ) : (
                          <span className="text-xs font-bold text-slate-400">○</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-semibold leading-snug ${
                            isDone ? 'text-emerald-900' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description ? (
                          <p
                            className={`mt-1 text-sm leading-relaxed ${
                              isDone ? 'text-emerald-700/90' : 'text-slate-600'
                            }`}
                          >
                            {task.description}
                          </p>
                        ) : null}
                        {isQr && !isDone && (
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                            <IconQr className="h-3.5 w-3.5" />
                            Requires on-site QR scan
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
                      {isQr && !isDone && (
                        <Link
                          to="/team/scan-qr"
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md transition hover:from-amber-600 hover:to-amber-700 sm:flex-initial"
                        >
                          <IconCamera className="h-4 w-4" />
                          Open camera
                        </Link>
                      )}
                      {!isQr && !isDone && (
                        <button
                          type="button"
                          onClick={() => completeMutation.mutate(task._id || task.id)}
                          disabled={completeMutation.isPending}
                          className="inline-flex flex-1 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial sm:min-w-[5.5rem]"
                        >
                          Done
                        </button>
                      )}
                      {isDone && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100/90 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                          <IconCheck className="h-3.5 w-3.5" />
                          Done
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {tasks.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-6 py-14 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                    <IconClipboard className="h-7 w-7 text-slate-300" />
                  </div>
                  <p className="text-sm font-medium text-slate-700">No items for this segment today</p>
                  <p className="mt-1 text-sm text-slate-500">Try another time block or check back later.</p>
                </div>
              )}
            </div>
          )}
        </section>
      </section>
    </div>
  );
}

export default DailyOperationsPage;
