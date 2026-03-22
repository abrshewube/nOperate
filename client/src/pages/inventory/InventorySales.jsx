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
    <div className="space-y-6">
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50">
        <h2 className="text-lg font-bold text-gray-900">Items sold</h2>
        <p className="mt-1 text-sm text-gray-600">
          Data from served orders (dishes, drinks, food like doro wot).
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase text-gray-600">
              From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase text-gray-600">
              To
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-[11px] font-semibold uppercase text-emerald-700">
              Total quantity sold
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {summary.totalQuantity}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-[11px] font-semibold uppercase text-emerald-700">
              Total revenue
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {Number(summary.totalRevenue).toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </p>
          </div>
        </div>

        {salesQuery.isLoading && (
          <p className="mt-4 text-sm text-gray-500">Loading…</p>
        )}
        {salesQuery.isError && (
          <p className="mt-4 text-sm text-red-600">Could not load sales data.</p>
        )}

        {!salesQuery.isLoading && !salesQuery.isError && (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80">
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600">
                    Item
                  </th>
                  <th className="py-2.5 px-3 text-[11px] font-semibold uppercase text-gray-600">
                    Channel
                  </th>
                  <th className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase text-gray-600">
                    Quantity
                  </th>
                  <th className="py-2.5 px-3 text-right text-[11px] font-semibold uppercase text-gray-600">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      No sales in this period.
                    </td>
                  </tr>
                ) : (
                  items.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3 font-medium text-gray-900">
                        {row.itemName ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-gray-600">
                        {row.channel ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-900">
                        {row.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">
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
