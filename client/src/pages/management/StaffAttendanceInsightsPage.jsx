import { useState, useEffect } from 'react';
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
    <section className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Staff Attendance
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name}
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Weekly and daily attendance overview for all active employees.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-gray-700">Range:</span>
        <RangeButton current={days} value={7} onChange={setDays}>
          Last 7 days
        </RangeButton>
        <RangeButton current={days} value={14} onChange={setDays}>
          Last 14 days
        </RangeButton>
        <RangeButton current={days} value={30} onChange={setDays}>
          Last 30 days
        </RangeButton>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border-2 border-gray-200 bg-white p-5 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-2">Total Staff</p>
          <p className="text-3xl font-bold text-gray-900">{totalStaff}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-5 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-2">Avg Daily Attendance</p>
          <p className="text-3xl font-bold text-amber-600">{avgAttendance}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-5 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-2">Overall Rate</p>
          <p className="text-3xl font-bold text-green-600">{overallRate}%</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-5 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-2">Total Present Days</p>
          <p className="text-3xl font-bold text-blue-600">{totalPresentDays}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Attendance Trend Bar Chart */}
        <section className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <h2 className="mb-4 text-lg font-bold text-gray-900">
            Attendance Trend
          </h2>
          <p className="mb-4 text-sm text-gray-600">
            Employees present per day
          </p>
          {isLoading && (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-600">Loading metrics...</p>
            </div>
          )}
          {isError && (
            <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">
                Could not load attendance metrics. Please try again later.
              </p>
            </div>
          )}

          {data && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.perDayCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: '#6b7280' }}
                    stroke="#9ca3af"
                  />
                  <YAxis 
                    allowDecimals={false} 
                    tick={{ fontSize: 11, fill: '#6b7280' }}
                    stroke="#9ca3af"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: 12,
                      color: '#1f2937',
                    }}
                  />
                  <Bar dataKey="present" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Role Distribution Pie Chart */}
        <section className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <h2 className="mb-4 text-lg font-bold text-gray-900">
            Staff by Role
          </h2>
          <p className="mb-4 text-sm text-gray-600">
            Distribution of employees by role
          </p>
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
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: 12,
                      color: '#1f2937',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-500">No data available</p>
            </div>
          )}
        </section>
      </div>

      {/* Attendance Rate by Employee */}
      <section className="rounded-3xl border-2 border-gray-200 bg-white p-6 shadow-lg">
        <h2 className="mb-4 text-lg font-bold text-gray-900">
          Attendance Rate by Employee
        </h2>
        <p className="mb-4 text-sm text-gray-600">
          Individual attendance performance
        </p>
        {attendanceRate.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceRate.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  type="number" 
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  stroke="#9ca3af"
                />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={120}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  stroke="#9ca3af"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '2px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: 12,
                    color: '#1f2937',
                  }}
                  formatter={(value) => [`${value}%`, 'Attendance Rate']}
                />
                <Bar dataKey="rate" fill="#10b981" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64">
            <p className="text-gray-500">No data available</p>
          </div>
        )}
      </section>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 shadow-lg">
        <header className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                Staff Attendance Sheet
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-gray-600">
                Each row is a staff member; columns are days in the selected range.
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 sm:px-4 py-1.5 text-xs font-bold text-amber-700 border border-amber-200 whitespace-nowrap">
              {filteredStaff.length} of {data?.staff?.length || 0} employees
            </span>
          </div>

          {/* Filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Search by Name */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search employee..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-2.5 pl-10 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Filter by Role */}
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All Roles</option>
              {uniqueRoles.map((role) => (
                <option key={role} value={role}>
                  {role.replace('_', ' ')}
                </option>
              ))}
            </select>

            {/* Filter by Attendance Rate */}
            <select
              value={attendanceFilter}
              onChange={(e) => setAttendanceFilter(e.target.value)}
              className="w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="">All Attendance</option>
              <option value="excellent">Excellent (≥90%)</option>
              <option value="good">Good (70-89%)</option>
              <option value="poor">Poor (&lt;70%)</option>
            </select>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="name">Sort by Name</option>
              <option value="rate">Sort by Rate</option>
              <option value="presentCount">Sort by Days Present</option>
            </select>
          </div>

          {/* Clear Filters */}
          {(searchTerm || selectedRole || attendanceFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedRole('');
                setAttendanceFilter('');
              }}
              className="mt-3 text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors"
            >
              Clear all filters
            </button>
          )}
        </header>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <p className="text-gray-600">Loading attendance data...</p>
          </div>
        )}

        {isError && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load attendance data. Please try again later.
            </p>
          </div>
        )}

        {data && (
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-300 bg-gray-50">
                    <th className="sticky left-0 z-10 bg-gray-50 py-3 px-3 sm:px-4 font-bold text-gray-900 whitespace-nowrap">
                      Employee
                    </th>
                    <th className="py-3 px-3 sm:px-4 font-bold text-gray-900 whitespace-nowrap">Role</th>
                    {dates.map((d) => {
                      const dateObj = new Date(d);
                      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
                      return (
                        <th key={d} className="px-1.5 sm:px-2 py-3 text-center text-xs font-bold text-gray-700 whitespace-nowrap border-l border-gray-200">
                          <div className="flex flex-col">
                            <span>{dayName}</span>
                            <span className="text-gray-700 font-normal">
                              {formatEthiopian(dateObj)}
                            </span>
                            <span className="text-gray-400 font-normal text-[10px]">
                              {formatGregorian(dateObj)}
                            </span>
                          </div>
                        </th>
                      );
                    })}
                    <th className="py-3 px-3 sm:px-4 text-right font-bold text-gray-900 whitespace-nowrap border-l-2 border-gray-300">
                      Present
                    </th>
                    <th className="py-3 px-3 sm:px-4 text-right font-bold text-gray-900 whitespace-nowrap">
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStaff.map((s) => {
                    const rate = days > 0 ? ((s.presentCount / days) * 100) : 0;
                    const rateNum = Number(rate);
                    return (
                      <tr
                        key={s.id}
                        className="border-b border-gray-200 hover:bg-amber-50/30 transition-colors group"
                      >
                        <td className="sticky left-0 z-10 bg-white group-hover:bg-amber-50/30 py-3 px-3 sm:px-4 font-semibold text-gray-900 whitespace-nowrap border-r border-gray-200">
                          {s.fullName}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-gray-600 whitespace-nowrap">
                          <span className="inline-block rounded-lg bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">
                            {s.role.replace('_', ' ')}
                          </span>
                        </td>
                        {s.daily.map((d) => (
                          <td key={d.date} className="px-1.5 sm:px-2 py-3 text-center border-l border-gray-100">
                            {d.present ? (
                              <div className="flex items-center justify-center">
                                <span 
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-green-100 text-green-700 font-bold text-sm shadow-sm"
                                  title={`Present on ${formatEthiopian(d.date)} (${formatGregorian(d.date)})`}
                                >
                                  ✓
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center">
                                <span 
                                  className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-red-100 text-red-600 font-bold text-sm shadow-sm"
                                  title={`Absent on ${formatEthiopian(d.date)} (${formatGregorian(d.date)})`}
                                >
                                  ✗
                                </span>
                              </div>
                            )}
                          </td>
                        ))}
                        <td className="py-3 px-3 sm:px-4 text-right font-bold text-gray-900 whitespace-nowrap border-l-2 border-gray-200">
                          <span className="inline-flex items-center gap-1">
                            <span>{s.presentCount}</span>
                            <span className="text-xs text-gray-500 font-normal">/ {days}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 font-bold text-base ${
                            rateNum >= 90 ? 'text-green-600' : 
                            rateNum >= 70 ? 'text-amber-600' : 
                            'text-red-600'
                          }`}>
                            {rateNum.toFixed(0)}%
                            {rateNum >= 90 && (
                              <span className="text-green-500">✓</span>
                            )}
                            {rateNum < 70 && (
                              <span className="text-red-500">⚠</span>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {paginatedStaff.length === 0 && (
                    <tr>
                      <td
                        colSpan={2 + dates.length + 2}
                        className="py-12 text-center text-sm text-gray-500"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <svg className="h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <p className="font-semibold">No employees match your filters</p>
                          <p className="text-xs">Try adjusting your search or filter criteria</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {(!data.staff || data.staff.length === 0) && (
                    <tr>
                      <td
                        colSpan={2 + dates.length + 2}
                        className="py-12 text-center text-sm text-gray-500"
                      >
                        No attendance records for this range yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination Controls */}
        {data && filteredStaff.length > 0 && totalPages > 1 && (
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              Showing <span className="font-bold text-gray-900">{startIndex + 1}</span> to{' '}
              <span className="font-bold text-gray-900">
                {Math.min(endIndex, filteredStaff.length)}
              </span>{' '}
              of <span className="font-bold text-gray-900">{filteredStaff.length}</span> employees
            </div>

            <div className="flex items-center gap-2">
              {/* Previous Button */}
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-50 hover:border-amber-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:border-gray-300"
              >
                Previous
              </button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                  // Show first page, last page, current page, and pages around current
                  const showPage =
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1);

                  if (!showPage) {
                    // Show ellipsis
                    if (page === currentPage - 2 || page === currentPage + 2) {
                      return (
                        <span key={page} className="px-2 text-gray-400">
                          ...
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
                      className={`rounded-lg px-3 py-2 text-sm font-bold transition-all ${
                        currentPage === page
                          ? 'bg-amber-500 text-white shadow-md'
                          : 'border-2 border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-amber-300'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-50 hover:border-amber-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:border-gray-300"
              >
                Next
              </button>
            </div>
          </div>
        )}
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
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
        isActive
          ? 'bg-amber-500 text-white shadow-md'
          : 'border-2 border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-amber-300'
      }`}
    >
      {children}
    </button>
  );
}

export default StaffAttendanceInsightsPage;


