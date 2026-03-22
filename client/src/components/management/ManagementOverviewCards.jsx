import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchRestaurantOverview } from '../../services/metricsApi.js';

function StatCard({ label, value, tone }) {
  const toneClasses =
    tone === 'success'
      ? 'bg-emerald-50/90 border-emerald-200/80 text-emerald-800'
      : tone === 'warn'
        ? 'bg-amber-50/90 border-amber-200/80 text-amber-800'
        : 'bg-white/90 border-gray-200 text-gray-900';

  return (
    <div
      className={`rounded-2xl border px-4 py-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] ${toneClasses}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-current/70">
        {label}
      </p>
      <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}

function ManagementOverviewCards() {
  const { token } = useAuth();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['restaurantOverview'],
    queryFn: () => fetchRestaurantOverview(token),
    enabled: Boolean(token),
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-8 shadow-[0_18px_45px_rgba(15,23,42,0.08)] flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading overview…</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-medium text-red-800">
          Could not load metrics. Please try again later.
        </p>
      </div>
    );
  }

  const {
    staffCount,
    activeOrders,
    completedTasksToday,
    attendanceToday,
    incidentsToday,
  } = data;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <StatCard label="Active staff" value={staffCount ?? 0} tone="default" />
      <StatCard
        label="Open orders"
        value={activeOrders ?? 0}
        tone={activeOrders > 0 ? 'warn' : 'success'}
      />
      <StatCard
        label="Tasks completed today"
        value={completedTasksToday ?? 0}
        tone="success"
      />
      <StatCard
        label="Attendance records today"
        value={attendanceToday ?? 0}
        tone="default"
      />
      <StatCard
        label="Incidents today"
        value={incidentsToday ?? 0}
        tone={incidentsToday > 0 ? 'warn' : 'success'}
      />
    </div>
  );
}

export default ManagementOverviewCards;


