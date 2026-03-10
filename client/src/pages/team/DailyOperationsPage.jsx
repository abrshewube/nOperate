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
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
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

      <div className="rounded-3xl border-2 border-gray-200 bg-white px-6 py-5 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-100">
            <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-base text-gray-900">QR Location Verification</p>
            <p className="mt-1 text-sm text-gray-600">
              In the full system, you&apos;ll scan the QR code at your station to
              confirm you&apos;re on-site before completing tasks.
            </p>
          </div>
        </div>
      </div>

      <nav className="flex flex-wrap gap-1 rounded-2xl bg-gray-100 p-1.5 border border-gray-200 shadow-sm">
        {SEGMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSegment(s.id)}
            className={`relative rounded-xl px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 flex-1 sm:flex-initial ${
              segment === s.id
                ? 'bg-white text-amber-600 shadow-md'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-8 shadow-lg">
        <div className="relative">
          <header className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {SEGMENTS.find((s) => s.id === segment)?.label} Checklist
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Tap on an item to mark it complete once done
              </p>
            </div>
            <div className="rounded-full bg-amber-100 px-4 py-2 border-2 border-amber-200">
              <span className="text-sm font-bold text-gray-900">
                <span className="text-amber-700">{completed}</span>
                <span className="text-gray-500"> / </span>
                <span>{tasks.length}</span>
              </span>
            </div>
          </header>

          {tasksQuery.isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3 text-gray-600">
                <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="text-sm">Loading checklist...</span>
              </div>
            </div>
          )}
          {tasksQuery.isError && (
            <div className="rounded-xl border-2 border-red-200 bg-red-50 p-6">
              <p className="text-sm font-medium text-red-800">
                Could not load daily operations. Please try again.
              </p>
            </div>
          )}

          {!tasksQuery.isLoading && !tasksQuery.isError && (
            <div className="space-y-3">
              {tasks.map((task) => (
                <button
                  key={task._id || task.id}
                  type="button"
                  onClick={() =>
                    !task.completedAt &&
                    completeMutation.mutate(task._id || task.id)
                  }
                  disabled={!!task.completedAt || completeMutation.isPending}
                  className={`group/item relative w-full rounded-xl border-2 p-5 text-left transition-all duration-200 ${
                    task.completedAt
                      ? 'border-green-200 bg-green-50'
                      : 'border-gray-200 bg-gray-50 hover:border-amber-400 hover:bg-amber-50/30 cursor-pointer shadow-sm hover:shadow-md'
                  } ${completeMutation.isPending ? 'opacity-50 cursor-wait' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border-2 transition-all duration-200 ${
                      task.completedAt
                        ? 'border-green-500 bg-green-500'
                        : 'border-amber-400 bg-amber-100 group-hover/item:border-amber-500 group-hover/item:bg-amber-200'
                    }`}>
                      {task.completedAt && (
                        <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold text-base ${
                        task.completedAt ? 'text-green-700' : 'text-gray-900'
                      }`}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p className={`mt-2 text-sm leading-relaxed font-medium ${
                          task.completedAt ? 'text-green-600' : 'text-gray-600'
                        }`}>
                          {task.description}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}

              {tasks.length === 0 && (
                <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
                  <p className="text-sm text-gray-500">
                    No checklist items assigned for this segment today.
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


