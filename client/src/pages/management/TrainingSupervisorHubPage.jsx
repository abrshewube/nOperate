import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { createTrainingCourse, fetchSupervisorCourses } from '../../services/trainingApi.js';

function TrainingSupervisorHubPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [showForm, setShowForm] = useState(false);

  const q = useQuery({
    queryKey: ['supervisorTrainingCourses'],
    queryFn: () => fetchSupervisorCourses(token),
    enabled: Boolean(token),
  });

  const createMut = useMutation({
    mutationFn: () => createTrainingCourse(token, { title: title.trim(), published: false }),
    onSuccess: (course) => {
      queryClient.invalidateQueries({ queryKey: ['supervisorTrainingCourses'] });
      setTitle('');
      setShowForm(false);
      navigate(`/management/training/${course._id}`);
    },
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-3 pb-14 sm:px-5">
      <header className="relative overflow-hidden rounded-3xl border border-stone-200/80 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 px-5 py-7 shadow-lg sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 translate-x-1/4 -translate-y-1/4 rounded-full bg-amber-300/25 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-900/70">Supervisor</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Training &amp; courses
            </h1>
            <p className="mt-2 max-w-xl text-sm text-stone-600">
              Build chapters and lessons, add text, PDFs, videos, and images. Assign staff and track their
              progress. Files upload to DigitalOcean Spaces when configured on the server.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="shrink-0 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-900/15 transition hover:from-amber-600 hover:to-amber-700"
          >
            {showForm ? 'Cancel' : 'New course'}
          </button>
        </div>

        {showForm && (
          <form
            className="relative mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200/60 bg-white/90 p-4 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return;
              createMut.mutate();
            }}
          >
            <label className="flex-1 text-sm">
              <span className="font-medium text-stone-700">Course title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-stone-900 shadow-inner outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-200"
                placeholder="e.g. Wine service fundamentals"
                required
              />
            </label>
            <button
              type="submit"
              disabled={createMut.isPending}
              className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
            >
              {createMut.isPending ? 'Creating…' : 'Create & edit'}
            </button>
          </form>
        )}
      </header>

      {q.isLoading && <p className="text-center text-sm text-stone-500">Loading courses…</p>}
      {q.isError && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load courses.
        </p>
      )}

      <ul className="space-y-3">
        {(q.data || []).map((c) => (
          <li key={c._id}>
            <Link
              to={`/management/training/${c._id}`}
              className="flex flex-col gap-2 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition hover:border-amber-300/70 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-stone-900">{c.title}</h2>
                  {c.published ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      Published
                    </span>
                  ) : (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">
                      Draft
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {c.lessonCount} lessons · {c.enrollmentCount} assigned
                </p>
              </div>
              <span className="text-sm font-semibold text-amber-800">Edit →</span>
            </Link>
          </li>
        ))}
      </ul>

      {q.data?.length === 0 && !q.isLoading && (
        <p className="text-center text-sm text-stone-500">No courses yet. Create one to get started.</p>
      )}

      <Link
        to="/management"
        className="inline-flex text-sm font-medium text-amber-800 underline-offset-4 hover:underline"
      >
        ← Management home
      </Link>
    </div>
  );
}

export default TrainingSupervisorHubPage;
