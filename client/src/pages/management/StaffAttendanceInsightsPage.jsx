import { useState } from 'react';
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
import { fetchStaffAttendanceMetrics } from '../../services/attendanceMetricsApi.js';

function StaffAttendanceInsightsPage() {
  const { token, restaurant } = useAuth();
  const [days, setDays] = useState(7);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['staffAttendanceMetrics', days],
    queryFn: () => fetchStaffAttendanceMetrics(token, days),
    enabled: Boolean(token),
    staleTime: 30_000,
  });

  const dates = data?.perDayCounts?.map((d) => d.date) || [];

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
          Staff Attendance
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          {restaurant?.name} — Attendance Insights
        </h1>
        <p className="text-xs text-zinc-400">
          Weekly and daily attendance overview for all active employees.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
        <span className="text-[11px] text-zinc-400">Range:</span>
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

      <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <h2 className="mb-3 text-sm font-semibold text-zinc-50">
          Attendance trend (employees present per day)
        </h2>
        {isLoading && <p className="text-zinc-300">Loading metrics...</p>}
        {isError && (
          <p className="text-rose-300">
            Could not load attendance metrics. Please try again later.
          </p>
        )}

        {data && (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.perDayCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272f" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#020617',
                    borderColor: '#27272f',
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="present" fill="#fbbf24" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <header className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-50">
              Staff attendance sheet
            </h2>
            <p className="text-[11px] text-zinc-400">
              Each row is a staff member; columns are days in the selected range.
            </p>
          </div>
          <span className="rounded-full bg-stone-900 px-3 py-1 text-[11px] text-zinc-300">
            {data?.staff?.length || 0} employees
          </span>
        </header>

        {data && (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse text-left text-[11px] text-zinc-200">
              <thead>
                <tr className="border-b border-stone-800">
                  <th className="py-2 pr-3">Employee</th>
                  <th className="py-2 pr-3">Role</th>
                  {dates.map((d) => (
                    <th key={d} className="px-1 py-2 text-center text-[10px]">
                      {d.slice(5)}
                    </th>
                  ))}
                  <th className="py-2 pl-2 text-right">Days present</th>
                </tr>
              </thead>
              <tbody>
                {(data.staff || []).map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-stone-900/60 hover:bg-stone-900/50"
                  >
                    <td className="py-2 pr-3">{s.fullName}</td>
                    <td className="py-2 pr-3 text-zinc-400">{s.role}</td>
                    {s.daily.map((d) => (
                      <td key={d.date} className="px-1 py-1 text-center">
                        {d.present ? (
                          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        ) : (
                          <span className="inline-block h-2.5 w-2.5 rounded-full bg-stone-700" />
                        )}
                      </td>
                    ))}
                    <td className="py-2 pl-2 text-right text-zinc-200">
                      {s.presentCount}
                    </td>
                  </tr>
                ))}
                {(!data.staff || data.staff.length === 0) && (
                  <tr>
                    <td
                      colSpan={2 + dates.length + 1}
                      className="py-4 text-center text-[11px] text-zinc-400"
                    >
                      No attendance records for this range yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
      className={`rounded-full px-3 py-1.5 text-[11px] transition ${
        isActive
          ? 'bg-amber-500 text-stone-950'
          : 'border border-stone-700 text-zinc-300 hover:text-zinc-50'
      }`}
    >
      {children}
    </button>
  );
}

export default StaffAttendanceInsightsPage;


