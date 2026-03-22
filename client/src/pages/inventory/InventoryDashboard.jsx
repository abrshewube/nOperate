import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchDishes } from '../../services/dishesApi.js';
import { fetchMaterials } from '../../services/inventoryApi.js';
import { fetchSalesAnalytics } from '../../services/salesApi.js';

const CHART_COLORS = ['#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#8b5cf6', '#f59e0b'];

export default function InventoryDashboard() {
  const { token } = useAuth();
  const [chartTab, setChartTab] = useState('sales');

  const dishesQuery = useQuery({
    queryKey: ['inventoryDishes'],
    queryFn: () => fetchDishes(token),
    enabled: Boolean(token),
  });

  const materialsQuery = useQuery({
    queryKey: ['materials'],
    queryFn: () => fetchMaterials(token),
    enabled: Boolean(token),
  });

  const salesQuery = useQuery({
    queryKey: ['salesAnalytics'],
    queryFn: () => fetchSalesAnalytics(token),
    enabled: Boolean(token),
  });

  const dishes = dishesQuery.data ?? [];
  const materials = materialsQuery.data ?? [];
  const sales = salesQuery.data ?? {};
  const salesItems = sales.items ?? [];
  const summary = sales.summary ?? { totalQuantity: 0, totalRevenue: 0 };

  const lowStockDishes = dishes.filter((d) => (d.stockQuantity ?? 0) < 5);
  const lowStockMaterials = materials.filter((m) => (m.stockQuantity ?? 0) < 5);

  const pieData = salesItems.slice(0, 6).map((i, idx) => ({
    name: i.itemName?.slice(0, 20) ?? '—',
    value: i.quantity,
    fill: CHART_COLORS[idx % CHART_COLORS.length],
  }));

  const barData = salesItems.slice(0, 10).map((i) => ({
    name: (i.itemName ?? '').slice(0, 15),
    quantity: i.quantity,
    revenue: i.revenue ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg shadow-gray-200/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            Items sold (total)
          </p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{summary.totalQuantity}</p>
          <p className="text-xs text-gray-500 mt-0.5">Served orders</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-lg shadow-emerald-200/30">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            Revenue
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-900">
            {Number(summary.totalRevenue).toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}
          </p>
          <p className="text-xs text-emerald-600 mt-0.5">From served orders</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg shadow-gray-200/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            Menu items
          </p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{dishes.length}</p>
          <p className="text-xs text-amber-600 mt-0.5">
            {lowStockDishes.length} low stock
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg shadow-gray-200/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            Materials
          </p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{materials.length}</p>
          <p className="text-xs text-amber-600 mt-0.5">
            {lowStockMaterials.length} low stock
          </p>
        </div>
      </div>

      {/* Chart tabs */}
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-4 sm:p-6 shadow-lg shadow-gray-200/50">
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            { id: 'sales', label: 'Sales by item' },
            { id: 'top', label: 'Top items' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setChartTab(t.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                chartTab === t.id
                  ? 'bg-emerald-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {chartTab === 'sales' && (
          <div className="h-80">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value, name) => [
                      name === 'revenue' ? Number(value).toLocaleString() : value,
                      name === 'revenue' ? 'Revenue' : 'Quantity',
                    ]}
                  />
                  <Bar dataKey="quantity" fill="#10b981" radius={[4, 4, 0, 0]} name="Quantity" />
                  <Bar dataKey="revenue" fill="#14b8a6" radius={[4, 4, 0, 0]} name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                No sales data yet. Serve some orders to see charts.
              </div>
            )}
          </div>
        )}

        {chartTab === 'top' && (
          <div className="h-80">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={pieData[i].fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value, 'Sold']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                No sales data yet.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Low stock tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-amber-200 bg-amber-50/30 p-4 sm:p-5 shadow-lg">
          <h3 className="text-base font-bold text-gray-900">Low stock · Menu items</h3>
          <p className="text-xs text-gray-600 mt-0.5">Below 5 units</p>
          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
            {lowStockDishes.length === 0 ? (
              <p className="text-sm text-gray-500">All good</p>
            ) : (
              lowStockDishes.map((d) => (
                <div
                  key={d._id || d.id}
                  className="flex justify-between items-center rounded-xl bg-white px-3 py-2 border border-amber-200"
                >
                  <span className="font-medium text-gray-900 truncate">{d.name}</span>
                  <span className="text-sm font-bold text-amber-700">
                    {d.stockQuantity ?? 0} {d.unit || 'unit'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="rounded-3xl border border-amber-200 bg-amber-50/30 p-4 sm:p-5 shadow-lg">
          <h3 className="text-base font-bold text-gray-900">Low stock · Materials</h3>
          <p className="text-xs text-gray-600 mt-0.5">Below 5 units</p>
          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
            {lowStockMaterials.length === 0 ? (
              <p className="text-sm text-gray-500">All good</p>
            ) : (
              lowStockMaterials.map((m) => (
                <div
                  key={m._id || m.id}
                  className="flex justify-between items-center rounded-xl bg-white px-3 py-2 border border-amber-200"
                >
                  <span className="font-medium text-gray-900 truncate">{m.name}</span>
                  <span className="text-sm font-bold text-amber-700">
                    {m.stockQuantity ?? 0} {m.unit || 'unit'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
