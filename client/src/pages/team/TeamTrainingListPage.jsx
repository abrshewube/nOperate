import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchMyTrainingCourses } from '../../services/trainingApi.js';

function TeamTrainingListPage() {
  const { token } = useAuth();

  const q = useQuery({
    queryKey: ['myTrainingCourses'],
    queryFn: () => fetchMyTrainingCourses(token),
    enabled: Boolean(token),
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-3 pb-12 text-gray-900 sm:px-5">
      <header className="relative overflow-hidden rounded-3xl border-2 border-gray-200 bg-white px-5 py-7 shadow-[0_12px_40px_-16px_rgba(17,24,39,0.1)] ring-1 ring-orange-100/70 sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-6 top-0 h-28 w-28 rounded-full bg-amber-200/35 blur-2xl" />
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-800/80">Learning</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">My training</h1>
        <p className="mt-2 max-w-lg text-sm font-medium leading-relaxed text-gray-700">
          Courses your supervisor assigned to you. Complete lessons in order and mark each lesson done when
          you&apos;re finished.
        </p>
      </header>

      {q.isLoading && (
        <p className="text-center text-sm text-stone-500">Loading your courses…</p>
      )}
      {q.isError && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Could not load training. Try again later.
        </p>
      )}

      {q.data?.length === 0 && !q.isLoading && (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-white px-6 py-10 text-center shadow-sm">
          <p className="text-sm font-bold text-gray-900">No courses yet</p>
          <p className="mt-2 text-sm text-gray-600">
            When a supervisor assigns you a published course, it will show up here.
          </p>
          <Link
            to="/team"
            className="mt-5 inline-flex rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-amber-700"
          >
            Back to team home
          </Link>
        </div>
      )}

      <ul className="space-y-3">
        {(q.data || []).map((row) => (
          <li key={row.course._id}>
            <Link
              to={`/team/training/${row.course._id}`}
              className="block rounded-2xl border-2 border-gray-200 bg-white p-5 text-gray-900 shadow-[0_4px_20px_-8px_rgba(17,24,39,0.08)] transition hover:border-orange-300 hover:shadow-md"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{row.course.title}</h2>
                  {row.course.description ? (
                    <p className="mt-1 line-clamp-2 text-sm font-medium text-gray-700">{row.course.description}</p>
                  ) : null}
                  <p className="mt-2 text-xs font-medium text-gray-600">
                    {row.completedLessons} / {row.totalLessons} lessons · {row.percent}% complete
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-full min-w-[120px] overflow-hidden rounded-full bg-stone-200 sm:w-36">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-amber-800">{row.percent}%</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        to="/team"
        className="inline-flex text-sm font-medium text-amber-800 underline-offset-4 hover:underline"
      >
        ← Team home
      </Link>
    </div>
  );
}

export default TeamTrainingListPage;
