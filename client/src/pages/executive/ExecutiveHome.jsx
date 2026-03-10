import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchNetworkOverview } from '../../services/executiveApi.js';

function ExecutiveHome() {
  const { user, token } = useAuth();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['networkOverview'],
    queryFn: () => fetchNetworkOverview(token),
    enabled: Boolean(token),
    staleTime: 60_000,
  });

  return (
    <section className="space-y-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Executive Command Center
          </p>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Restaurant Network Overview
        </h1>
        <p className="text-base text-gray-700">
          Signed in as <span className="font-semibold text-gray-900">{user?.fullName}</span> • <span className="text-gray-600">{user?.role?.replace('_', ' ')}</span>
        </p>
      </header>

      {isLoading && (
        <p className="text-sm text-zinc-300">
          Loading network metrics across restaurants...
        </p>
      )}

      {isError && (
        <p className="text-sm font-medium text-zinc-300">
          Could not load executive overview. Please try again later.
        </p>
      )}

      {data && (
        <>
          <NetworkSummary network={data.network} />
          <RestaurantTable restaurants={data.restaurants} />
        </>
      )}
    </section>
  );
}

function NetworkSummary({ network }) {
  const { restaurantCount, totalOrdersLast7, totalIncidentsLast7, complianceScore } =
    network || {};

  return (
    <section className="grid gap-3 md:grid-cols-4 text-xs">
      <SummaryCard label="Restaurants" value={restaurantCount ?? 0} />
      <SummaryCard label="Orders (last 7 days)" value={totalOrdersLast7 ?? 0} />
      <SummaryCard
        label="Incidents (last 7 days)"
        value={totalIncidentsLast7 ?? 0}
      />
      <SummaryCard
        label="Avg compliance score"
        value={`${complianceScore ?? 100}%`}
      />
    </section>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900/80 to-zinc-950/80 px-6 py-5 backdrop-blur-xl shadow-2xl shadow-black/40 transition-all duration-200 hover:border-yellow-500/30">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-orange-500/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          {label}
        </p>
        <p className="text-2xl font-bold text-zinc-50">{value}</p>
      </div>
    </div>
  );
}

function RestaurantTable({ restaurants }) {
  if (!restaurants || restaurants.length === 0) {
    return (
      <p className="text-xs text-zinc-400">
        No restaurants found in the network yet.
      </p>
    );
  }

  return (
    <section className="group relative overflow-hidden rounded-3xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900/80 to-zinc-950/80 p-6 backdrop-blur-xl shadow-2xl shadow-black/40">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-orange-500/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
      <div className="relative">
        <header className="mb-6 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-zinc-50">
              Branch Performance
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              Orders and incidents in the last 7 days, per restaurant.
            </p>
          </div>
          <span className="rounded-full bg-zinc-800/50 px-3.5 py-1.5 text-xs font-semibold text-zinc-300 border border-zinc-700/50">
            {restaurants.length} branches
          </span>
        </header>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[11px] text-zinc-200">
          <thead className="border-b border-stone-800 text-[10px] uppercase tracking-[0.12em] text-zinc-400">
            <tr>
              <th className="py-2 pr-3">Restaurant</th>
              <th className="py-2 pr-3">Code</th>
              <th className="py-2 pr-3 text-right">Active staff</th>
              <th className="py-2 pr-3 text-right">Orders (7d)</th>
              <th className="py-2 pr-3 text-right">Incidents (7d)</th>
              <th className="py-2 text-right">Compliance</th>
            </tr>
          </thead>
          <tbody>
            {restaurants.map((r) => (
              <tr key={r.id} className="border-b border-stone-900/60">
                <td className="py-2 pr-3">{r.name}</td>
                <td className="py-2 pr-3 text-zinc-400">{r.code}</td>
                <td className="py-2 pr-3 text-right">{r.activeStaff}</td>
                <td className="py-2 pr-3 text-right">{r.ordersLast7}</td>
                <td className="py-2 pr-3 text-right">{r.incidentsLast7}</td>
                <td className="py-2 text-right">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      r.complianceScore >= 90
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : r.complianceScore >= 70
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-zinc-800/50 text-zinc-400 border border-zinc-700/50'
                    }`}
                  >
                    {r.complianceScore}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </section>
  );
}

export default ExecutiveHome;


