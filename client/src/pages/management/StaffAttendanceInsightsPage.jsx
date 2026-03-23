import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth.js';
import { fetchStaffAttendanceMetrics } from '../../services/attendanceMetricsApi.js';
import { formatEthiopian, formatGregorian } from '../../utils/dateFormats.js';

const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#06b6d4'];

const tooltipContentStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e7e5e4',
  borderRadius: '12px',
  fontSize: 12,
  color: '#1c1917',
  boxShadow: '0 4px 14px rgba(28, 25, 23, 0.08)',
};

function IconCalendarHero({ className = 'h-7 w-7' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

function StaffAttendanceInsightsPage() {
  const { token, restaurant } = useAuth();
  const [days, setDays] = useState(7);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('');
  const [sortBy, setSortBy] = useState('name'); // 'name', 'rate', 'presentCount'
  const [currentPage, setCurrentPage] = useState(1);
  const employeesPerPage = 8;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['staffAttendanceMetrics', days],
    queryFn: () => fetchStaffAttendanceMetrics(token, days),
    enabled: Boolean(token),
    staleTime: 30_000,
  });

  const dates = data?.perDayCounts?.map((d) => d.date) || [];

  // Calculate insights for pie charts
  const roleDistribution = data?.staff?.reduce((acc, s) => {
    acc[s.role] = (acc[s.role] || 0) + 1;
    return acc;
  }, {}) || {};

  const rolePieData = Object.entries(roleDistribution).map(([name, value]) => ({
    name,
    value,
  }));

  const attendanceRate = data?.staff?.map((s) => ({
    name: s.fullName,
    rate: days > 0 ? ((s.presentCount / days) * 100).toFixed(1) : 0,
    present: s.presentCount,
    total: days,
  })) || [];

  const avgAttendance = data?.perDayCounts?.length > 0
    ? (data.perDayCounts.reduce((sum, d) => sum + d.present, 0) / data.perDayCounts.length).toFixed(1)
    : 0;

  const totalStaff = data?.staff?.length || 0;
  const totalPresentDays = data?.staff?.reduce((sum, s) => sum + s.presentCount, 0) || 0;
  const totalPossibleDays = totalStaff * days;
  const overallRate = totalPossibleDays > 0 ? ((totalPresentDays / totalPossibleDays) * 100).toFixed(1) : 0;

  // Get unique roles for filter
  const uniqueRoles = [...new Set((data?.staff || []).map((s) => s.role))].sort();

  // Filter and sort staff
  let filteredStaff = (data?.staff || []).filter((s) => {
    const matchesSearch = !searchTerm || 
      s.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = !selectedRole || s.role === selectedRole;
    
    const rate = days > 0 ? ((s.presentCount / days) * 100) : 0;
    const matchesAttendance = !attendanceFilter || 
      (attendanceFilter === 'excellent' && rate >= 90) ||
      (attendanceFilter === 'good' && rate >= 70 && rate < 90) ||
      (attendanceFilter === 'poor' && rate < 70);

    return matchesSearch && matchesRole && matchesAttendance;
  });

  // Sort staff
  filteredStaff = [...filteredStaff].sort((a, b) => {
    if (sortBy === 'name') {
      return a.fullName.localeCompare(b.fullName);
    } else if (sortBy === 'rate') {
      const rateA = days > 0 ? ((a.presentCount / days) * 100) : 0;
      const rateB = days > 0 ? ((b.presentCount / days) * 100) : 0;
      return rateB - rateA;
    } else if (sortBy === 'presentCount') {
      return b.presentCount - a.presentCount;
    }
    return 0;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredStaff.length / employeesPerPage);
  const startIndex = (currentPage - 1) * employeesPerPage;
  const endIndex = startIndex + employeesPerPage;
  const paginatedStaff = filteredStaff.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedRole, attendanceFilter, sortBy]);

  return (
    <section className="mx-auto w-full max-w-4xl xl:max-w-5xl space-y-6 pb-8">
      <Link
        to="/management"
        className="inline-flex items-center gap-2 rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
      >
        <svg className="h-4 w-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to management
      </Link>

      <header className="relative overflow-hidden rounded-3xl border border-stone-200/90 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 px-5 py-6 shadow-md shadow-stone-200/30 sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-200/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-8 left-1/3 h-24 w-24 rounded-full bg-stone-200/30 blur-2xl" aria-hidden />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-white shadow-md text-amber-800">
              <IconCalendarHero className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-900/80">Analytics</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                {restaurant?.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
                Attendance trends, role mix, and a day-by-day sheet. Change the range, then filter the table by role or performance band.
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
        <div className="border-b border-stone-100 bg-stone-50/80 px-5 py-4 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">Reporting window</p>
          <p className="mt-0.5 text-sm text-stone-600">All charts and the grid below use the same period.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 p-4 sm:gap-3 sm:p-5">
          <span className="w-full text-xs font-bold uppercase tracking-wide text-stone-500 sm:mr-1 sm:w-auto">Range</span>
          <RangeButton current={days} value={7} onChange={setDays}>
            7 days
          </RangeButton>
          <RangeButton current={days} value={14} onChange={setDays}>
            14 days
          </RangeButton>
          <RangeButton current={days} value={30} onChange={setDays}>
            30 days
          </RangeButton>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-stone-200/90 bg-white/95 p-5 shadow-md shadow-stone-200/30 backdrop-blur-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">Total staff</p>
          <p className="text-3xl font-bold text-stone-900">{totalStaff}</p>
        </div>
        <div className="rounded-2xl border border-stone-200/90 bg-white/95 p-5 shadow-md shadow-stone-200/30 backdrop-blur-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">Avg daily attendance</p>
          <p className="text-3xl font-bold text-amber-600">{avgAttendance}</p>
        </div>
        <div className="rounded-2xl border border-stone-200/90 bg-white/95 p-5 shadow-md shadow-stone-200/30 backdrop-blur-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">Overall rate</p>
          <p className="text-3xl font-bold text-emerald-600">{overallRate}%</p>
        </div>
        <div className="rounded-2xl border border-stone-200/90 bg-white/95 p-5 shadow-md shadow-stone-200/30 backdrop-blur-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">Total present days</p>
          <p className="text-3xl font-bold text-sky-600">{totalPresentDays}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
          <div className="border-b border-stone-100 bg-gradient-to-r from-stone-50/90 to-amber-50/30 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-stone-900">Attendance trend</h2>
            <p className="mt-0.5 text-sm text-stone-600">Headcount present per day</p>
          </div>
          <div className="p-5 sm:p-6">
          {isLoading && (
            <div className="flex h-64 items-center justify-center">
              <p className="text-sm text-stone-500">Loading metrics…</p>
            </div>
          )}
          {isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">
                Could not load attendance metrics. Please try again later.
              </p>
            </div>
          )}

          {data && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.perDayCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#78716c' }}
                    stroke="#a8a29e"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#78716c' }}
                    stroke="#a8a29e"
                  />
                  <Tooltip contentStyle={tooltipContentStyle} />
                  <Bar dataKey="present" fill="#d97706" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
          <div className="border-b border-stone-100 bg-gradient-to-r from-stone-50/90 to-amber-50/30 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-stone-900">Staff by role</h2>
            <p className="mt-0.5 text-sm text-stone-600">Share of roster by role</p>
          </div>
          <div className="p-5 sm:p-6">
          {rolePieData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rolePieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {rolePieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipContentStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center">
              <p className="text-sm text-stone-500">No data for this range</p>
            </div>
          )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
        <div className="border-b border-stone-100 bg-gradient-to-r from-stone-50/90 to-emerald-50/20 px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-stone-900">Top attendance rates</h2>
          <p className="mt-0.5 text-sm text-stone-600">Up to ten people by percentage in the selected window</p>
        </div>
        <div className="p-5 sm:p-6">
        {attendanceRate.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceRate.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  stroke="#a8a29e"
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={120}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  stroke="#a8a29e"
                />
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  formatter={(value) => [`${value}%`, 'Rate']}
                />
                <Bar dataKey="rate" fill="#059669" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center">
            <p className="text-sm text-stone-500">No data for this range</p>
          </div>
        )}
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
        <header className="border-b border-stone-100 bg-gradient-to-r from-amber-50/40 via-white to-stone-50/80 px-5 py-5 sm:px-8 sm:py-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">Detail grid</p>
              <h2 className="mt-0.5 text-xl font-bold text-stone-900">Attendance sheet</h2>
              <p className="mt-1 text-sm text-stone-600">
                One row per person; columns are each day in the range (Ethiopian + Gregorian).
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 whitespace-nowrap shadow-sm">
              {filteredStaff.length} / {data?.staff?.length || 0} shown
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-stone-900 shadow-sm placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
              <svg
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All roles</option>
              {uniqueRoles.map((role) => (
                <option key={role} value={role}>
                  {role.replace('_', ' ')}
                </option>
              ))}
            </select>

            <select
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All performance</option>
              <option value="excellent">Excellent (≥90%)</option>
              <option value="good">Good (70–89%)</option>
              <option value="poor">Poor (&lt;70%)</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="name">Sort: name</option>
              <option value="rate">Sort: rate</option>
              <option value="presentCount">Sort: days present</option>
            </select>
          </div>

          {(searchTerm || selectedRole || attendanceFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedRole('');
                setAttendanceFilter('');
              }}
              className="mt-4 text-xs font-bold text-amber-700 underline decoration-amber-300 underline-offset-2 hover:text-amber-900"
            >
              Clear filters
            </button>
          )}
        </header>

        <div className="p-4 sm:p-6">

        {isLoading && (
          <div className="flex items-center justify-center py-14">
            <p className="text-sm text-stone-500">Loading attendance…</p>
          </div>
        )}

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load attendance data. Please try again later.
            </p>
          </div>
        )}

        {data && (
          <div className="-mx-1 overflow-x-auto sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden rounded-2xl border border-stone-200/80">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50">
                    <th className="sticky left-0 z-10 bg-stone-50 py-3 px-3 font-bold text-stone-900 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.08)] sm:px-4 whitespace-nowrap">
                      Employee
                    </th>
                    <th className="whitespace-nowrap py-3 px-3 font-bold text-stone-900 sm:px-4">Role</th>
                    {dates.map((d) => {
                      const dateObj = new Date(d);
                      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
                      return (
                        <th key={d} className="whitespace-nowrap border-l border-stone-200 px-1.5 py-3 text-center text-xs font-bold text-stone-700 sm:px-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-stone-800">{dayName}</span>
                            <span className="font-normal text-stone-600">
                              {formatEthiopian(dateObj)}
                            </span>
                            <span className="text-[10px] font-normal text-stone-400">
                              {formatGregorian(dateObj)}
                            </span>
                          </div>
                        </th>
                      );
                    })}
                    <th className="whitespace-nowrap border-l-2 border-stone-200 py-3 px-3 text-right font-bold text-stone-900 sm:px-4">
                      Present
                    </th>
                    <th className="whitespace-nowrap py-3 px-3 text-right font-bold text-stone-900 sm:px-4">
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 bg-white">
                  {paginatedStaff.map((s) => {
                    const rate = days > 0 ? ((s.presentCount / days) * 100) : 0;
                    const rateNum = Number(rate);
                    return (
                      <tr
                        key={s.id}
                        className="group transition-colors hover:bg-amber-50/40"
                      >
                        <td className="sticky left-0 z-10 whitespace-nowrap border-r border-stone-100 bg-white py-3 px-3 font-semibold text-stone-900 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.06)] group-hover:bg-amber-50/40 sm:px-4">
                          {s.fullName}
                        </td>
                        <td className="whitespace-nowrap py-3 px-3 text-stone-600 sm:px-4">
                          <span className="inline-block rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-semibold capitalize text-stone-800">
                            {s.role.replace('_', ' ')}
                          </span>
                        </td>
                        {s.daily.map((d) => (
                          <td key={d.date} className="border-l border-stone-100 px-1.5 py-3 text-center sm:px-2">
                            {d.present ? (
                              <div className="flex items-center justify-center">
                                <span
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200/80"
                                  title={`Present on ${formatEthiopian(d.date)} (${formatGregorian(d.date)})`}
                                >
                                  ✓
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center">
                                <span
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-sm font-bold text-red-600 ring-1 ring-red-200/80"
                                  title={`Absent on ${formatEthiopian(d.date)} (${formatGregorian(d.date)})`}
                                >
                                  ✗
                                </span>
                              </div>
                            )}
                          </td>
                        ))}
                        <td className="whitespace-nowrap border-l-2 border-stone-100 py-3 px-3 text-right font-bold text-stone-900 sm:px-4">
                          <span className="inline-flex items-center gap-1">
                            <span>{s.presentCount}</span>
                            <span className="text-xs font-normal text-stone-500">/ {days}</span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 px-3 text-right sm:px-4">
                          <span className={`inline-flex items-center gap-1 text-base font-bold ${
                            rateNum >= 90 ? 'text-emerald-600' :
                            rateNum >= 70 ? 'text-amber-600' :
                            'text-red-600'
                          }`}>
                            {rateNum.toFixed(0)}%
                            {rateNum >= 90 && (
                              <span className="text-emerald-500">✓</span>
                            )}
                            {rateNum < 70 && (
                              <span className="text-red-500">⚠</span>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {paginatedStaff.length === 0 && data.staff && data.staff.length > 0 && (
                    <tr>
                      <td
                        colSpan={2 + dates.length + 2}
                        className="py-14 text-center text-sm text-stone-500"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                            <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <p className="font-semibold text-stone-800">No rows match</p>
                          <p className="text-xs text-stone-500">Relax filters or clear search.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {(!data.staff || data.staff.length === 0) && (
                    <tr>
                      <td
                        colSpan={2 + dates.length + 2}
                        className="py-14 text-center text-sm text-stone-500"
                      >
                        No attendance records for this range yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {data && filteredStaff.length > 0 && totalPages > 1 && (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-stone-100 pt-5 sm:flex-row">
            <div className="text-sm text-stone-600">
              Showing <span className="font-bold text-stone-900">{startIndex + 1}</span>–
              <span className="font-bold text-stone-900">
                {Math.min(endIndex, filteredStaff.length)}
              </span>
              {' '}of <span className="font-bold text-stone-900">{filteredStaff.length}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                  const showPage =
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1);

                  if (!showPage) {
                    if (page === currentPage - 2 || page === currentPage + 2) {
                      return (
                        <span key={page} className="px-2 text-stone-400">
                          …
                        </span>
                      );
                    }
                    return null;
                  }

                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                        currentPage === page
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/25'
                          : 'border border-stone-200 bg-white text-stone-800 shadow-sm hover:border-amber-300 hover:bg-amber-50/50'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
        </div>
      </section>
    </section>
  );
}

function RangeButton({ current, value, onChange, children }) {
  const isActive = current === value;
  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
        isActive
          ? 'border border-amber-300 bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20'
          : 'border border-stone-200 bg-white text-stone-800 shadow-sm hover:border-amber-300 hover:bg-amber-50/60'
      }`}
    >
      {children}
    </button>
  );
}

export default StaffAttendanceInsightsPage;


