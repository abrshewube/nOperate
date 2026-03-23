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

const CHART_COLORS = ['#d97706', '#059669', '#0d9488', '#0284c7', '#7c3aed', '#ca8a04'];

const tooltipStyle = {
  borderRadius: '12px',
  border: '1px solid #e7e5e4',
  fontSize: '13px',
};

function IconCart({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

function IconCurrency({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconMenu({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function IconBeaker({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
    </svg>
  );
}

function IconAlert({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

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
    <div className="space-y-8 pb-12">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700">
            <IconCart />
          </div>
          <div>
            <p className="text-sm text-stone-600">Items sold (total)</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums text-stone-900">{summary.totalQuantity}</p>
            <p className="text-xs text-stone-500">From served orders</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700">
            <IconCurrency />
          </div>
          <div>
            <p className="text-sm text-stone-600">Revenue</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums text-emerald-800">
              {Number(summary.totalRevenue).toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="text-xs text-stone-500">ETB · served orders</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
            <IconMenu />
          </div>
          <div>
            <p className="text-sm text-stone-600">Menu items</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums text-stone-900">{dishes.length}</p>
            <p className="text-xs text-amber-700/90">
              {lowStockDishes.length > 0 ? `${lowStockDishes.length} low stock` : 'Stock OK'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-100 text-stone-600">
            <IconBeaker />
          </div>
          <div>
            <p className="text-sm text-stone-600">Materials</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums text-stone-900">{materials.length}</p>
            <p className="text-xs text-amber-700/90">
              {lowStockMaterials.length > 0 ? `${lowStockMaterials.length} low stock` : 'Stock OK'}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.08)] sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-stone-900">Sales &amp; mix</h2>
            <p className="mt-1 text-sm text-stone-600">Quantities and revenue by menu item.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'sales', label: 'Sales by item' },
              { id: 'top', label: 'Top mix' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setChartTab(t.id)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                  chartTab === t.id
                    ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                    : 'border border-stone-200 bg-stone-50/80 text-stone-700 hover:bg-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {chartTab === 'sales' && (
          <div className="h-80">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#78716c' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#78716c' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [
                      name === 'revenue' ? Number(value).toLocaleString() : value,
                      name === 'revenue' ? 'Revenue (ETB)' : 'Quantity',
                    ]}
                  />
                  <Bar dataKey="quantity" fill="#d97706" radius={[4, 4, 0, 0]} name="Quantity" />
                  <Bar dataKey="revenue" fill="#059669" radius={[4, 4, 0, 0]} name="revenue" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/50 text-sm text-stone-500">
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
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={pieData[i].fill} stroke="#fff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [value, 'Sold']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/50 text-sm text-stone-500">
                No sales data yet.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-amber-200/60 bg-gradient-to-br from-amber-50/40 to-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <IconAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-900">Low stock · Menu</h3>
              <p className="text-sm text-stone-600">Below 5 units</p>
            </div>
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {lowStockDishes.length === 0 ? (
              <p className="text-sm text-stone-500">All menu items above threshold.</p>
            ) : (
              lowStockDishes.map((d) => (
                <div
                  key={d._id || d.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white/90 px-4 py-2.5"
                >
                  <span className="font-medium text-stone-900 truncate">{d.name}</span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-amber-800">
                    {d.stockQuantity ?? 0} {d.unit || 'unit'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="rounded-3xl border border-amber-200/60 bg-gradient-to-br from-amber-50/40 to-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <IconBeaker className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-900">Low stock · Materials</h3>
              <p className="text-sm text-stone-600">Below 5 units</p>
            </div>
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {lowStockMaterials.length === 0 ? (
              <p className="text-sm text-stone-500">All materials above threshold.</p>
            ) : (
              lowStockMaterials.map((m) => (
                <div
                  key={m._id || m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white/90 px-4 py-2.5"
                >
                  <span className="font-medium text-stone-900 truncate">{m.name}</span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-amber-800">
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
