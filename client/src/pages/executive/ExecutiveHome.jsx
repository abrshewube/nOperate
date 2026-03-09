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
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-yellow-300">
          Executive Command Center
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          Restaurant Network Overview
        </h1>
        <p className="text-xs text-zinc-400">
          Signed in as {user?.fullName} ({user?.role})
        </p>
      </header>

      {isLoading && (
        <p className="text-sm text-zinc-300">
          Loading network metrics across restaurants...
        </p>
      )}

      {isError && (
        <p className="text-sm text-rose-300">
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
    <div className="rounded-2xl border border-stone-800 bg-stone-950/60 px-4 py-3 shadow-sm">
      <p className="text-[11px] uppercase tracking-[0.15em] text-zinc-400">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-zinc-50">{value}</p>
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
    <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
      <header className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-50">
            Branch performance
          </h2>
          <p className="text-[11px] text-zinc-400">
            Orders and incidents in the last 7 days, per restaurant.
          </p>
        </div>
        <span className="rounded-full bg-stone-900 px-3 py-1 text-[11px] text-zinc-300">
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
                    className={`rounded-full px-2 py-0.5 ${
                      r.complianceScore >= 90
                        ? 'bg-emerald-500/10 text-emerald-300'
                        : r.complianceScore >= 70
                          ? 'bg-amber-500/10 text-amber-300'
                          : 'bg-rose-500/10 text-rose-300'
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
    </section>
  );
}

export default ExecutiveHome;


