import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchRestaurantOverview } from '../../services/metricsApi.js';

function StatCard({ label, value, tone }) {
  const toneClass =
    tone === 'success'
      ? 'bg-green-50 text-green-700 border-green-200'
      : tone === 'warn'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-gray-50 text-gray-900 border-gray-200';

  return (
    <div
      className={`rounded-xl border-2 px-5 py-4 shadow-sm ${toneClass}`}
    >
      <p className="text-xs font-bold uppercase tracking-wide text-gray-600">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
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
      <div className="flex items-center justify-center py-8">
        <p className="text-sm text-gray-600">
          Loading restaurant overview metrics...
        </p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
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


