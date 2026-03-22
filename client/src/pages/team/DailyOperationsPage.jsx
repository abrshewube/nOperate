import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchMyTasks, completeMyTask } from '../../services/mutualApi.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';

const SEGMENTS = [
  { id: TASK_CATEGORIES.OPENING, label: TASK_CATEGORY_LABELS.OPENING },
  { id: TASK_CATEGORIES.MIDDAY, label: TASK_CATEGORY_LABELS.MIDDAY },
  { id: TASK_CATEGORIES.CLOSING, label: TASK_CATEGORY_LABELS.CLOSING },
  { id: TASK_CATEGORIES.HANDOVER, label: TASK_CATEGORY_LABELS.HANDOVER },
];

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

  return (
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
      <Link
        to="/team"
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-amber-600 transition-colors"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to team
      </Link>

      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Daily Operations
          </p>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name}
        </h1>
        <p className="text-base text-gray-700">
          Complete your <span className="font-semibold text-gray-900">{user?.role?.replace('_', ' ')}</span> checklists for opening, midday, closing, and handover.
        </p>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-amber-50 p-1.5 border border-amber-100 shadow-sm">
        {SEGMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSegment(s.id)}
            className={`relative rounded-xl px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 flex-1 sm:flex-initial ${
              segment === s.id
                ? 'bg-white text-amber-700 shadow-md shadow-amber-100 border border-amber-200'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white/70 border border-transparent'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <section className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-[0_18px_45px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="relative">
          <header className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                {SEGMENTS.find((s) => s.id === segment)?.label} Checklist
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Tap to complete, or scan QR at station where required
              </p>
            </div>
            <div className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1.5">
              <span className="text-sm font-bold text-amber-800">
                {completed}<span className="text-gray-400 font-medium">/{tasks.length}</span>
              </span>
            </div>
          </header>

          {tasksQuery.isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3 text-gray-500">
                <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-sm">Loading...</span>
              </div>
            </div>
          )}
          {tasksQuery.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="text-sm font-medium text-red-800">
                Could not load checklist. Please try again.
              </p>
            </div>
          )}

          {!tasksQuery.isLoading && !tasksQuery.isError && (
            <div className="space-y-2">
              {tasks.map((task) => {
                const isQr = task.requiresQrScan;
                const isDone = !!task.completedAt;
                return (
                  <div
                    key={task._id || task.id}
                    className={`group flex items-center gap-3 rounded-2xl border px-4 py-3 transition-all duration-200 ${
                      isDone
                        ? 'border-emerald-200/80 bg-emerald-50/80'
                        : 'border-gray-200 bg-gray-50/80 hover:border-amber-300 hover:bg-amber-50/50'
                    }`}
                  >
                    <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border transition-all ${
                      isDone ? 'border-emerald-400 bg-emerald-500' : 'border-amber-300 bg-amber-100'
                    }`}>
                      {isDone ? (
                        <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : isQr ? (
                        <svg className="h-4 w-4 text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                        </svg>
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm truncate ${isDone ? 'text-emerald-800' : 'text-gray-900'}`}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p className={`mt-0.5 text-xs truncate max-w-full ${isDone ? 'text-emerald-600' : 'text-gray-500'}`}>
                          {task.description}
                        </p>
                      )}
                    </div>
                    {isQr && !isDone && (
                      <Link
                        to="/team/scan-qr"
                        className="flex-shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600 transition-colors"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        </svg>
                        Open camera
                      </Link>
                    )}
                    {!isQr && !isDone && (
                      <button
                        type="button"
                        onClick={() => completeMutation.mutate(task._id || task.id)}
                        disabled={completeMutation.isPending}
                        className="flex-shrink-0 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 transition-colors disabled:opacity-50"
                      >
                        Done
                      </button>
                    )}
                  </div>
                );
              })}

              {tasks.length === 0 && (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/80 py-10 text-center">
                  <p className="text-sm text-gray-500">
                    No items for this segment today.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </section>
  );
}

export default DailyOperationsPage;


