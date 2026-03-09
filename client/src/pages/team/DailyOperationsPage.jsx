import { useState } from 'react';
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
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
          Daily Operations
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          {restaurant?.name} — {user?.role}
        </h1>
        <p className="text-xs text-zinc-400">
          Complete your opening, midday, closing, and handover checklists.
        </p>
      </header>

      <div className="rounded-2xl border border-emerald-600/20 bg-stone-950/70 px-4 py-3 text-xs text-zinc-200">
        <p className="font-medium text-zinc-100">QR Location Verification</p>
        <p className="text-[11px] text-zinc-400">
          In the full system, you&apos;ll scan the QR code at your station to
          confirm you&apos;re on-site before completing tasks.
        </p>
      </div>

      <nav className="inline-flex rounded-full border border-stone-700 bg-stone-900/80 p-1 text-xs font-medium text-zinc-300">
        {SEGMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSegment(s.id)}
            className={`rounded-full px-4 py-1.5 transition ${
              segment === s.id
                ? 'bg-amber-500 text-stone-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <header className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-50">
              {SEGMENTS.find((s) => s.id === segment)?.label} checklist
            </h2>
            <p className="text-[11px] text-zinc-400">
              Tap on an item to mark it complete once done.
            </p>
          </div>
          <span className="rounded-full bg-stone-900 px-3 py-1 text-[11px] text-zinc-300">
            {completed}/{tasks.length} completed
          </span>
        </header>

        {tasksQuery.isLoading && (
          <p className="text-zinc-300">Loading checklist...</p>
        )}
        {tasksQuery.isError && (
          <p className="text-rose-300">
            Could not load daily operations. Please try again.
          </p>
        )}

        <div className="space-y-2">
          {tasks.map((task) => (
            <button
              key={task._id || task.id}
              type="button"
              onClick={() =>
                !task.completedAt &&
                completeMutation.mutate(task._id || task.id)
              }
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                task.completedAt
                  ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-100'
                  : 'border-stone-700 bg-stone-900/80 text-zinc-100 hover:border-emerald-400/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full border text-[9px] ${
                    task.completedAt
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-amber-400 text-amber-300'
                  }`}
                >
                  {task.completedAt ? '✓' : ''}
                </span>
                <div>
                  <p className="font-medium">{task.title}</p>
                  {task.description && (
                    <p className="text-[11px] text-zinc-400">
                      {task.description}
                    </p>
                  )}
                </div>
              </div>
            </button>
          ))}

          {tasks.length === 0 && !tasksQuery.isLoading && (
            <p className="py-4 text-center text-[11px] text-zinc-400">
              No checklist items assigned for this segment today.
            </p>
          )}
        </div>
      </section>
    </section>
  );
}

export default DailyOperationsPage;


