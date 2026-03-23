import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchSalesAnalytics } from '../../services/salesApi.js';
import { useAuth } from '../../hooks/useAuth.js';

export default function InventorySales() {
  const { token } = useAuth();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const salesQuery = useQuery({
    queryKey: ['salesAnalytics', dateFrom || null, dateTo || null],
    queryFn: () =>
      fetchSalesAnalytics(token, {
        ...(dateFrom && { from: dateFrom }),
        ...(dateTo && { to: dateTo }),
      }),
    enabled: Boolean(token),
  });

  const sales = salesQuery.data ?? {};
  const items = sales.items ?? [];
  const summary = sales.summary ?? { totalQuantity: 0, totalRevenue: 0 };

  return (
    <div className="space-y-8 pb-12">
      <div className="rounded-3xl border-2 border-gray-200/90 bg-white p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.08)] sm:p-6">
        <h2 className="text-lg font-semibold text-stone-900">Items sold</h2>
        <p className="mt-1 text-sm text-stone-600">
          Data from served orders (dishes, drinks, and food items).
        </p>

        <div className="mt-5 flex flex-wrap gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-stone-700">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-stone-700">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-gray-200/90 bg-stone-50/50 p-4">
            <p className="text-sm text-stone-600">Total quantity sold</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-900">{summary.totalQuantity}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
            <p className="text-sm text-emerald-900/80">Total revenue (ETB)</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-900">
              {Number(summary.totalRevenue).toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </p>
          </div>
        </div>

        {salesQuery.isLoading && <p className="mt-4 text-sm text-stone-500">Loading…</p>}
        {salesQuery.isError && (
          <p className="mt-4 text-sm text-red-600">Could not load sales data.</p>
        )}

        {!salesQuery.isLoading && !salesQuery.isError && (
          <div className="mt-6 overflow-x-auto rounded-xl border border-stone-100">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/90">
                  <th className="py-3 px-3 text-xs font-medium uppercase tracking-wide text-stone-500">Item</th>
                  <th className="py-3 px-3 text-xs font-medium uppercase tracking-wide text-stone-500">Channel</th>
                  <th className="py-3 px-3 text-right text-xs font-medium uppercase tracking-wide text-stone-500">
                    Quantity
                  </th>
                  <th className="py-3 px-3 text-right text-xs font-medium uppercase tracking-wide text-stone-500">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-stone-500">
                      No sales in this period.
                    </td>
                  </tr>
                ) : (
                  items.map((row, i) => (
                    <tr key={i} className="bg-white hover:bg-stone-50/80">
                      <td className="py-2.5 px-3 font-medium text-stone-900">{row.itemName ?? '—'}</td>
                      <td className="py-2.5 px-3 text-stone-600">{row.channel ?? '—'}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-stone-900">
                        {row.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-emerald-800">
                        {Number(row.revenue ?? 0).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
