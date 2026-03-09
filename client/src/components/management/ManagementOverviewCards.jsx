import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchRestaurantOverview } from '../../services/metricsApi.js';

function StatCard({ label, value, tone }) {
  const toneClass =
    tone === 'success'
      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40'
      : tone === 'warn'
        ? 'bg-amber-500/10 text-amber-300 border-amber-500/40'
        : 'bg-zinc-800/80 text-zinc-100 border-stone-700';

  return (
    <div
      className={`rounded-2xl border px-4 py-3 text-xs shadow-sm ${toneClass}`}
    >
      <p className="text-[11px] uppercase tracking-[0.15em] text-zinc-400">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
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
      <p className="text-sm text-zinc-300">
        Loading restaurant overview metrics...
      </p>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-rose-300">
        Could not load metrics. Please try again later.
      </p>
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
    <div className="grid gap-3 md:grid-cols-3">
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


