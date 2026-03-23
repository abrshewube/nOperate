import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchRestaurantOverview } from '../../services/metricsApi.js';

const tooltipStyle = {
  borderRadius: '12px',
  border: '1px solid #e7e5e4',
  fontSize: '13px',
};

function IconUsers({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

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

function IconClipboard({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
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

function IconBolt({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  );
}

function IconCalendar({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

function IconCube({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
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

function IconQr({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
    </svg>
  );
}

function StatTile({ icon: Icon, label, value, sub, variant = 'default' }) {
  const ring =
    variant === 'emerald'
      ? 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-white'
      : variant === 'amber'
        ? 'border-amber-200/80 bg-gradient-to-br from-amber-50/50 to-white'
        : 'border-stone-200/90 bg-white';
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${ring}`}>
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-stone-500">{label}</p>
          <p className="mt-0.5 text-xl font-semibold tabular-nums tracking-tight text-stone-900 sm:text-2xl">
            {value}
          </p>
          {sub ? <p className="mt-0.5 text-xs text-stone-500">{sub}</p> : null}
        </div>
      </div>
    </div>
  );
}

function QuickLink({ to, title, description, icon: Icon }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm transition hover:border-amber-300/80 hover:shadow-md"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-stone-900 group-hover:text-amber-800">{title}</p>
        <p className="text-sm text-stone-600">{description}</p>
      </div>
      <span className="text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-amber-600">→</span>
    </Link>
  );
}

export default function ManagementOverviewCards() {
  const { token } = useAuth();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['restaurantOverview'],
    queryFn: () => fetchRestaurantOverview(token),
    enabled: Boolean(token),
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[12rem] flex-col items-center justify-center gap-3 rounded-3xl border border-stone-200/90 bg-white/90 py-16 shadow-sm">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-amber-200 border-t-amber-600" />
        <p className="text-sm text-stone-500">Loading overview…</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-4">
        <p className="text-sm font-medium text-red-800">Could not load metrics. Please try again later.</p>
      </div>
    );
  }

  const {
    staffCount,
    activeOrders,
    completedTasksToday,
    attendanceToday,
    incidentsToday,
    incidentsLast7,
    ordersReady,
    ordersInPrep,
    tasksPendingToday,
    menuItemsCount,
    materialsCount,
    lowStockDishes,
    lowStockMaterials,
    revenueToday,
  } = data;

  const lowStockTotal = (lowStockDishes ?? 0) + (lowStockMaterials ?? 0);
  const chartData = (incidentsLast7 || []).map((row) => ({
    day: row._id?.slice(5) || '',
    count: row.count,
  }));

  const fmtMoney = (n) =>
    Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={IconUsers} label="Active staff" value={staffCount ?? 0} sub="Accounts enabled" />
        <StatTile
          icon={IconCart}
          label="Open orders (floor)"
          value={activeOrders ?? 0}
          sub={`${ordersInPrep ?? 0} in prep · ${ordersReady ?? 0} ready to serve`}
          variant="amber"
        />
        <StatTile
          icon={IconCurrency}
          label="Revenue today"
          value={`${fmtMoney(revenueToday)} ETB`}
          sub="From served orders"
          variant="emerald"
        />
        <StatTile
          icon={IconBolt}
          label="Incidents today"
          value={incidentsToday ?? 0}
          sub={incidentsToday > 0 ? 'Review in team reports' : 'No new reports'}
          variant={incidentsToday > 0 ? 'amber' : 'default'}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          icon={IconClipboard}
          label="Tasks completed today"
          value={completedTasksToday ?? 0}
          sub={`${tasksPendingToday ?? 0} still pending`}
        />
        <StatTile icon={IconCalendar} label="Attendance rows today" value={attendanceToday ?? 0} sub="Shift records logged" />
        <StatTile icon={IconCube} label="Menu items" value={menuItemsCount ?? 0} sub="Active dishes & drinks" />
        <StatTile icon={IconBeaker} label="Material SKUs" value={materialsCount ?? 0} sub="Inventory items" />
      </div>

      {lowStockTotal > 0 && (
        <div className="rounded-2xl border border-amber-300/60 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <span className="font-semibold">Low stock:</span>{' '}
          {lowStockDishes ?? 0} menu items and {lowStockMaterials ?? 0} materials below 5 units.{' '}
          <Link to="/inventory" className="font-medium text-amber-800 underline decoration-amber-400 underline-offset-2">
            Open inventory
          </Link>
        </div>
      )}

      <div className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.08)] sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <IconAlert className="h-5 w-5 text-stone-500" />
          <div>
            <h3 className="text-base font-semibold text-stone-900">Incidents (last 7 days)</h3>
            <p className="text-sm text-stone-600">Daily count of staff incident reports.</p>
          </div>
        </div>
        {chartData.length > 0 ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#78716c' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#78716c' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#d97706" name="Incidents" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-stone-500">No incidents in the last week.</p>
        )}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">Shortcuts</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <QuickLink
            to="/inventory"
            title="Inventory & sales"
            description="Stock, menu items, materials, and sales analytics"
            icon={IconCube}
          />
          <QuickLink
            to="/management/attendance"
            title="Attendance analytics"
            description="Per-staff presence and trends"
            icon={IconCalendar}
          />
          <QuickLink
            to="/management/qr"
            title="QR generator"
            description="Print codes for on-site task checks"
            icon={IconQr}
          />
        </div>
      </div>
    </div>
  );
}
