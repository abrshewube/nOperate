import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth.js';
import {
  checkIn,
  checkOut,
  createIncidentReport,
  fetchMyAttendance,
  fetchMyTasks,
} from '../../services/mutualApi.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';
import { formatEthiopian, formatGregorian } from '../../utils/dateFormats.js';

/** Brand: primary orange, secondary red, neutral gray bg/text */
const CHART_PRIMARY = '#F97316';
const CHART_PRIMARY_LIGHT = '#fb923c';
const CHART_SECONDARY = '#EF4444';
const CHART_EMERALD = '#059669';
const CHART_SLATE = '#94a3b8';
const CHART_MUTED = '#e2e8f0';

/* —— Inline icons (stroke, 24×24 viewBox) —— */
function IconClock({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
    </svg>
  );
}

function IconChart({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6m4 6V9m4 10V5M5 19h14a1 1 0 001-1V6a1 1 0 00-1-1H5a1 1 0 00-1 1v12a1 1 0 001 1z" />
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

function IconClipboard({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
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

function IconSpark({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  );
}

function IconArrowRight({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
    </svg>
  );
}

function IconLogin({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
    </svg>
  );
}

function IconLogout({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  );
}

function IconUserCircle({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function TeamHome() {
  const { user, restaurant, token } = useAuth();
  const [activeTab, setActiveTab] = useState('performance');

  const tasksQuery = useQuery({
    queryKey: ['myTasks'],
    queryFn: () => fetchMyTasks(token),
    enabled: Boolean(token),
  });

  const attendanceQuery = useQuery({
    queryKey: ['myAttendance'],
    queryFn: () => fetchMyAttendance(token),
    enabled: Boolean(token),
  });

  const totalTasks = tasksQuery.data?.length || 0;
  const completedTasks =
    tasksQuery.data?.filter((t) => t.completedAt).length || 0;

  const totalDays = attendanceQuery.data?.length || 0;
  const presentDays =
    attendanceQuery.data?.filter((r) => r.checkInAt).length || 0;

  const initials = (user?.fullName || 'TM')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const roleLabel = user?.role
    ? user.role
        .split('_')
        .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
        .join(' ')
    : 'Team member';

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="absolute inset-0 bg-[#F9FAFB]" />
        <div
          className="absolute -left-1/2 top-0 h-[120%] w-[200%] opacity-45"
          style={{
            background:
              'conic-gradient(from 180deg at 50% 50%, rgba(249,115,22,0.08), rgba(239,68,68,0.07), rgba(249,115,22,0.06), rgba(239,68,68,0.05))',
          }}
        />
        <div className="absolute -left-24 top-24 h-[28rem] w-[28rem] rounded-full bg-gradient-to-br from-orange-400/25 via-orange-300/10 to-transparent blur-3xl" />
        <div className="absolute bottom-20 right-[-4rem] h-[22rem] w-[22rem] rounded-full bg-gradient-to-tl from-red-400/20 via-red-300/15 to-transparent blur-3xl" />
        <div className="absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-orange-200/20 blur-[64px]" />
        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 10% 20%, rgba(249,115,22,0.2), transparent), radial-gradient(1px 1px at 80% 40%, rgba(239,68,68,0.15), transparent), radial-gradient(1px 1px at 50% 80%, rgba(17,24,39,0.08), transparent)',
            backgroundSize: '100% 100%',
          }}
        />
      </div>

      <div className="relative mx-auto w-full max-w-4xl px-3 pb-12 sm:px-5 lg:max-w-5xl lg:px-6">
      <section className="space-y-6 sm:space-y-8">
        <header className="relative overflow-hidden rounded-[1.75rem] border-2 border-gray-200 bg-white bg-gradient-to-br from-white via-orange-50/40 to-red-50/25 px-5 py-8 shadow-[0_20px_50px_-18px_rgba(17,24,39,0.12),0_8px_28px_-12px_rgba(17,24,39,0.08),inset_0_1px_0_0_rgba(255,255,255,0.95)] ring-1 ring-orange-200/50 sm:px-9 sm:py-11">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_-30%,rgba(249,115,22,0.18),transparent)]" />
          <div className="pointer-events-none absolute -left-16 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full bg-orange-300/25 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 translate-x-1/4 translate-y-1/3 rounded-full bg-red-300/15 blur-3xl" />

          <div className="relative mx-auto max-w-3xl text-center sm:text-left">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-orange-700 sm:text-[13px]">Your workspace</p>
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
              <div className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-300 via-orange-500 to-red-700 text-lg font-bold tracking-wide text-white shadow-[0_16px_36px_-10px_rgba(180,83,9,0.55),0_4px_14px_-4px_rgba(28,25,23,0.2)] ring-[3px] ring-white/95">
                {initials}
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <h1 className="text-[1.6rem] font-bold leading-snug tracking-tight text-gray-900 sm:text-3xl sm:leading-tight">
                  {user?.fullName || 'Team member'}
                </h1>
                <p className="text-[15px] font-medium leading-relaxed text-gray-800">{restaurant?.name}</p>
                <p className="text-sm leading-relaxed text-gray-600">
                  <span className="font-bold text-gray-900">{roleLabel}</span>
                  <span className="mx-2 text-gray-400">·</span>
                  <span className="text-gray-600">Tasks and shifts reflect your recent activity</span>
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-2xl border-2 border-gray-200 bg-white px-4 py-4 text-left shadow-[0_6px_20px_-8px_rgba(17,24,39,0.1)] sm:px-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-orange-50 text-orange-800 shadow-inner ring-2 ring-orange-200/70">
                  <IconClipboard className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-800">Today&apos;s tasks</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight text-gray-900">
                    {completedTasks}
                    <span className="text-lg font-semibold text-gray-400"> / {totalTasks}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 rounded-2xl border-2 border-gray-200 bg-white px-4 py-4 text-left shadow-[0_6px_20px_-8px_rgba(17,24,39,0.1)] sm:px-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gray-100 to-gray-50 text-gray-800 shadow-inner ring-2 ring-gray-200/90">
                  <IconCalendar className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-800">Shifts in view</p>
                  <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight text-gray-900">
                    {presentDays}
                    <span className="text-lg font-semibold text-gray-400"> / {totalDays}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">Last 30 days on record</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Role shortcuts (e.g. Go to orders) — always above tab strip */}
        <div className="relative z-10">
          <QuickLinksBar role={user?.role} />
        </div>

        <nav
          className="relative z-10 mx-auto mt-1 flex w-full max-w-2xl flex-wrap justify-center gap-1.5 rounded-2xl border-2 border-gray-200 bg-white p-2 shadow-[0_14px_40px_-14px_rgba(17,24,39,0.12),0_6px_18px_-8px_rgba(17,24,39,0.08)] ring-1 ring-orange-100 sm:gap-2 sm:p-2.5"
          aria-label="Team sections"
        >
          <TabButton
            id="performance"
            activeTab={activeTab}
            onChange={setActiveTab}
            icon={<IconChart className="h-4 w-4" />}
          >
            Performance
          </TabButton>
          <TabButton
            id="attendance"
            activeTab={activeTab}
            onChange={setActiveTab}
            icon={<IconClock className="h-4 w-4" />}
          >
            Attendance
          </TabButton>
          <TabButton
            id="incidents"
            activeTab={activeTab}
            onChange={setActiveTab}
            icon={<IconAlert className="h-4 w-4" />}
          >
            Incident report
          </TabButton>
          <Link
            to="/team/daily-operations"
            className="inline-flex min-h-[2.75rem] min-w-[calc(50%-0.2rem)] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold text-gray-800 shadow-sm transition hover:border-orange-300 hover:bg-white hover:text-orange-900 hover:shadow-md sm:min-w-0 sm:flex-initial"
          >
            <span className="hidden sm:inline">Daily operations</span>
            <span className="sm:hidden">Operations</span>
            <IconArrowRight className="h-4 w-4 shrink-0 text-orange-600" />
          </Link>
        </nav>

        <div>
          {activeTab === 'performance' && (
            <PerformanceTab tasksQuery={tasksQuery} attendanceQuery={attendanceQuery} />
          )}
          {activeTab === 'attendance' && (
            <AttendanceTab attendanceQuery={attendanceQuery} token={token} />
          )}
          {activeTab === 'incidents' && <IncidentTab token={token} />}
        </div>
      </section>
      </div>
    </div>
  );
}

function QuickLinksBar({ role }) {
  if (!role) return null;

  const cardClass =
    'group rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-[0_16px_44px_-16px_rgba(17,24,39,0.14),0_6px_16px_-6px_rgba(17,24,39,0.1)] ring-1 ring-orange-100/80 transition hover:border-orange-300 hover:shadow-[0_20px_48px_-18px_rgba(17,24,39,0.16)] sm:p-5';

  if (role === 'WAITER') {
    return (
      <div className={cardClass}>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">Quick actions</p>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex max-w-md flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 ring-2 ring-orange-200/70">
              <svg className="h-6 w-6 text-orange-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <p className="text-base font-bold text-gray-900">Floor orders</p>
              <p className="mt-0.5 text-sm font-medium leading-relaxed text-gray-700">
                Manage guest food and drink orders from the floor.
              </p>
            </div>
          </div>
          <Link
            to="/waiter/orders"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-orange-400/40 bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-[0_8px_24px_-6px_rgba(249,115,22,0.45)] transition hover:from-orange-600 hover:to-orange-700 hover:shadow-lg sm:w-auto"
          >
            Go to orders
            <IconArrowRight className="h-4 w-4 text-white/90" />
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'CHEF' || role === 'KITCHEN_MANAGER') {
    return (
      <div className={cardClass}>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">Quick actions</p>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex max-w-md flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 ring-1 ring-orange-200/80">
              <svg className="h-6 w-6 text-orange-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Kitchen queue</p>
              <p className="mt-0.5 text-sm leading-relaxed text-gray-600">
                See the live kitchen queue and update dish status.
              </p>
            </div>
          </div>
          <Link
            to="/kitchen/tracker"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:from-orange-600 hover:to-orange-700 hover:shadow-lg sm:w-auto"
          >
            Open kitchen tracker
            <IconArrowRight className="h-4 w-4 text-white/90" />
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'BARISTA') {
    return (
      <div className="space-y-3">
        <div className={cardClass}>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">Quick actions</p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex max-w-md flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 ring-1 ring-orange-200/80">
                <IconSpark className="h-6 w-6 text-orange-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Drink queue</p>
                <p className="mt-0.5 text-sm leading-relaxed text-gray-600">
                  Monitor drink orders and mark drinks ready for pickup.
                </p>
              </div>
            </div>
            <Link
              to="/barista/queue"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:from-orange-600 hover:to-orange-700 hover:shadow-lg sm:w-auto"
            >
              Open drink queue
              <IconArrowRight className="h-4 w-4 text-white/90" />
            </Link>
          </div>
        </div>

        <div className={cardClass}>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">More</p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex max-w-md flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gray-100 ring-2 ring-gray-200/90">
                <svg className="h-6 w-6 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 4a1 1 0 011-1h4l2 3h7a1 1 0 01.8.4l3 4a1 1 0 01-1.6 1.2L18 9H9a1 1 0 01-.8-.4L6.2 6H4v13h16a1 1 0 110 2H4a2 2 0 01-2-2V4z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Station QR</p>
                <p className="mt-0.5 text-sm leading-relaxed text-gray-600">
                  Scan QR at your station to complete on-site bar checklist items.
                </p>
              </div>
            </div>
            <Link
              to="/team/scan-qr"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-orange-500 bg-white px-5 py-3 text-sm font-semibold text-orange-800 shadow-sm transition hover:bg-orange-50 sm:w-auto"
            >
              Open QR scanner
              <IconArrowRight className="h-4 w-4 text-orange-600" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'CLEANER') {
    return (
      <div className={cardClass}>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">Quick actions</p>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex max-w-md flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 ring-1 ring-orange-200/80">
              <svg className="h-6 w-6 text-orange-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 4a1 1 0 011-1h4l2 3h7a1 1 0 01.8.4l3 4a1 1 0 01-1.6 1.2L18 9H9a1 1 0 01-.8-.4L6.2 6H4v13h16a1 1 0 110 2H4a2 2 0 01-2-2V4z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Cleaning stations</p>
              <p className="mt-0.5 text-sm leading-relaxed text-gray-600">
                Scan QR codes at cleaning stations to complete your checklist.
              </p>
            </div>
          </div>
          <Link
            to="/team/scan-qr"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:from-orange-600 hover:to-orange-700 hover:shadow-lg sm:w-auto"
          >
            Open QR scanner
            <IconArrowRight className="h-4 w-4 text-white/90" />
          </Link>
        </div>
      </div>
    );
  }

  return null;
}

function TabButton({ id, activeTab, onChange, icon, children }) {
  const isActive = activeTab === id;
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      className={`inline-flex min-h-[2.75rem] min-w-[calc(50%-0.2rem)] flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-all sm:min-w-0 sm:flex-initial sm:px-4 ${
        isActive
          ? 'border-2 border-orange-400 bg-gradient-to-b from-white to-orange-50 text-orange-950 shadow-[0_10px_28px_-8px_rgba(249,115,22,0.28),0_2px_8px_-4px_rgba(17,24,39,0.08)] ring-1 ring-orange-200/70'
          : 'border-2 border-gray-200 bg-gray-50 text-gray-700 hover:border-orange-200 hover:bg-white hover:text-gray-900'
      }`}
    >
      <span className={isActive ? 'text-orange-600' : 'text-gray-500'}>{icon}</span>
      {children}
    </button>
  );
}

function AttendanceTab({ attendanceQuery, token }) {
  const queryClient = useQueryClient();

  const checkInMutation = useMutation({
    mutationFn: () => checkIn(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myAttendance'] });
    },
  });

  const checkOutMutation = useMutation({
    mutationFn: () => checkOut(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myAttendance'] });
    },
  });

  const records = attendanceQuery.data || [];
  const todayKey = new Date().toDateString();
  const todayRecord = records.find(
    (r) => new Date(r.shiftDate).toDateString() === todayKey,
  );

  const statusLabel = todayRecord?.checkInAt
    ? todayRecord?.checkOutAt
      ? 'Shift completed'
      : 'Checked in'
    : 'Not checked in';

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
      <section className="rounded-3xl border border-gray-200/80 bg-gradient-to-br from-white via-orange-50/20 to-gray-50/40 p-5 shadow-[0_22px_55px_-20px_rgba(28,25,23,0.14),0_10px_30px_-14px_rgba(180,83,9,0.12)] backdrop-blur-sm sm:p-6">
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <IconClock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Today&apos;s shift</h2>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">
                Check in when you arrive and check out when your shift ends.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-gradient-to-br from-gray-50/90 to-white p-4 shadow-inner sm:p-5">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
              Current status
            </p>
            <p className="text-lg font-semibold text-gray-900">{statusLabel}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => checkInMutation.mutate()}
              disabled={checkInMutation.isPending || todayRecord?.checkInAt}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-3.5 text-sm font-semibold text-white shadow-md transition hover:from-orange-600 hover:to-orange-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconLogin className="h-5 w-5" />
              {checkInMutation.isPending ? 'Checking in…' : 'Check in'}
            </button>
            <button
              type="button"
              onClick={() => checkOutMutation.mutate()}
              disabled={
                checkOutMutation.isPending ||
                !todayRecord?.checkInAt ||
                todayRecord?.checkOutAt
              }
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-gray-800 px-4 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-gray-900 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconLogout className="h-5 w-5" />
              {checkOutMutation.isPending ? 'Checking out…' : 'Check out'}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-gray-200/80 bg-gradient-to-b from-white to-gray-50/50 p-5 shadow-[0_22px_55px_-20px_rgba(28,25,23,0.14),0_8px_24px_-12px_rgba(120,113,108,0.1)] backdrop-blur-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gray-100 to-gray-50 text-gray-700 shadow-inner ring-1 ring-gray-200/80">
            <IconCalendar className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Recent attendance</h2>
            <p className="text-sm text-gray-600">Your latest shifts at a glance.</p>
          </div>
        </div>

        {attendanceQuery.isLoading && (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-200 border-t-orange-600" aria-hidden />
            <p className="text-sm text-gray-500">Loading attendance…</p>
          </div>
        )}

        {attendanceQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-800">
            Could not load attendance. Please try again later.
          </div>
        )}

        {!attendanceQuery.isLoading && !attendanceQuery.isError && (
          <div className="space-y-3">
            {(attendanceQuery.data || []).map((record) => (
              <div
                key={record._id || record.id}
                className="rounded-2xl border border-gray-200/70 bg-gradient-to-r from-white to-gray-50/60 p-4 shadow-sm transition hover:border-orange-300/60 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {formatEthiopian(record.shiftDate)}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-400">{formatGregorian(record.shiftDate)}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white text-orange-600 ring-1 ring-gray-200">
                      <IconLogin className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="text-gray-500">In</span>{' '}
                      <span className="font-semibold text-gray-900">
                        {record.checkInAt ? new Date(record.checkInAt).toLocaleTimeString() : '—'}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                      <IconLogout className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="text-gray-500">Out</span>{' '}
                      <span className="font-semibold text-gray-900">
                        {record.checkOutAt ? new Date(record.checkOutAt).toLocaleTimeString() : '—'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {(attendanceQuery.data || []).length === 0 && (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/80 px-6 py-10 text-center">
                <IconCalendar className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                <p className="text-sm text-gray-500">No attendance records yet.</p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function IncidentTab({ token }) {
  const [form, setForm] = useState({
    type: '',
    description: '',
    severity: 'low',
    anonymous: false,
    reportedToRole: '',
  });
  const [message, setMessage] = useState(null);

  const mutation = useMutation({
    mutationFn: (payload) => createIncidentReport(token, payload),
    onSuccess: () => {
      setMessage('Incident submitted to management.');
      setForm({
        type: '',
        description: '',
        severity: 'low',
        anonymous: false,
        reportedToRole: '',
      });
    },
    onError: () => {
      setMessage('Could not submit incident. Please try again.');
    },
  });

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setMessage(null);
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.type || !form.description) {
      setMessage('Please fill incident type and description.');
      return;
    }
    mutation.mutate(form);
  };

  return (
    <section className="flex justify-center px-0">
      <div className="w-full max-w-xl">
        <div className="rounded-3xl border border-gray-200/80 bg-gradient-to-br from-orange-50/50 via-white to-gray-50/40 p-6 shadow-[0_28px_70px_-24px_rgba(28,25,23,0.16),0_14px_40px_-18px_rgba(180,83,9,0.12)] backdrop-blur-sm sm:p-8">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-orange-50 ring-1 ring-orange-200/80">
              <IconAlert className="h-7 w-7 text-orange-700" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Report an incident</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              Safety, equipment, guest issues, or supply shortages — management will be notified.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                <IconClipboard className="h-4 w-4 text-orange-600" />
                Incident type
              </label>
              <input
                name="type"
                type="text"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                value={form.type}
                onChange={handleChange}
                placeholder="e.g. Safety, customer issue"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                <IconUserCircle className="h-4 w-4 text-orange-600" />
                Report to (role)
              </label>
              <select
                name="reportedToRole"
                value={form.reportedToRole || ''}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="">Default (management decides)</option>
                <option value="SUPERVISOR">Supervisor</option>
                <option value="RESTAURANT_MANAGER">Restaurant manager</option>
                <option value="RESTAURANT_OWNER">Restaurant owner</option>
                <option value="EXECUTIVE">Executive</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                <IconAlert className="h-4 w-4 text-orange-600" />
                Description
              </label>
              <textarea
                name="description"
                rows={5}
                className="w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                value={form.description}
                onChange={handleChange}
                placeholder="What happened? Include time, location, and people involved."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-800">Severity</label>
                <select
                  name="severity"
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                  value={form.severity}
                  onChange={handleChange}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3 transition hover:bg-gray-100">
                  <input
                    type="checkbox"
                    name="anonymous"
                    checked={form.anonymous}
                    onChange={handleChange}
                    className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500/30"
                  />
                  <span className="text-sm font-medium text-gray-800">Submit anonymously</span>
                </label>
              </div>
            </div>

            {message && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  message.includes('submitted')
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
                role="status"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:from-orange-600 hover:to-orange-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
            >
              {mutation.isPending ? (
                <>
                  <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Submitting…
                </>
              ) : (
                <>
                  <IconAlert className="h-5 w-5" />
                  Submit report
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function PerformanceTab({ tasksQuery, attendanceQuery }) {
  const tasks = tasksQuery.data || [];
  const attendance = attendanceQuery.data || [];
  const loading = tasksQuery.isLoading || attendanceQuery.isLoading;

  const metrics = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.completedAt).length;
    const taskRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const totalDays = attendance.length;
    const presentDays = attendance.filter((r) => r.checkInAt).length;
    const lateDays = attendance.filter((r) => r.wasLate).length;
    const onTimeDays = attendance.filter((r) => r.checkInAt && !r.wasLate).length;
    const punctuality =
      presentDays > 0 ? Math.round((onTimeDays / presentDays) * 100) : 100;

    const totalLateMinutes = attendance.reduce((sum, r) => sum + (r.lateMinutes || 0), 0);
    const avgLateMinutes = lateDays > 0 ? Math.round(totalLateMinutes / lateDays) : 0;

    let shiftHoursSum = 0;
    let shiftHoursCount = 0;
    attendance.forEach((r) => {
      if (r.checkInAt && r.checkOutAt) {
        const h = (new Date(r.checkOutAt) - new Date(r.checkInAt)) / 3600000;
        if (h > 0 && h < 24) {
          shiftHoursSum += h;
          shiftHoursCount += 1;
        }
      }
    });
    const avgShiftHours =
      shiftHoursCount > 0 ? Math.round((shiftHoursSum / shiftHoursCount) * 10) / 10 : 0;

    const categoryChart = Object.values(TASK_CATEGORIES).map((cat) => {
      const list = tasks.filter((t) => t.category === cat);
      return {
        name: TASK_CATEGORY_LABELS[cat] || cat,
        Done: list.filter((t) => t.completedAt).length,
        Pending: list.filter((t) => !t.completedAt).length,
      };
    });

    const qrList = tasks.filter((t) => t.requiresQrScan);
    const qrDone = qrList.filter((t) => t.completedAt).length;
    const nonQrList = tasks.filter((t) => !t.requiresQrScan);
    const nonQrDone = nonQrList.filter((t) => t.completedAt).length;

    const attSorted = [...attendance].sort(
      (a, b) => new Date(a.shiftDate) - new Date(b.shiftDate),
    );
    const attendanceTrend = attSorted.map((r) => {
      const d = new Date(r.shiftDate);
      let hours = null;
      if (r.checkInAt && r.checkOutAt) {
        hours =
          Math.round(((new Date(r.checkOutAt) - new Date(r.checkInAt)) / 3600000) * 10) / 10;
      }
      return {
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        lateMin: r.lateMinutes || 0,
        hours,
      };
    });

    const recentShifts = [...attendance]
      .sort((a, b) => new Date(b.shiftDate) - new Date(a.shiftDate))
      .slice(0, 10);

    const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    return {
      totalTasks,
      completedTasks,
      taskRate,
      totalDays,
      presentDays,
      lateDays,
      onTimeDays,
      punctuality,
      avgLateMinutes,
      avgShiftHours,
      categoryChart,
      qrTasks: qrList.length,
      qrDone,
      nonQrTasks: nonQrList.length,
      nonQrDone,
      attendanceTrend,
      recentShifts,
      attendanceRate,
    };
  }, [tasks, attendance]);

  const pieTaskData = [
    { name: 'Completed', value: metrics.completedTasks },
    { name: 'Remaining', value: Math.max(0, metrics.totalTasks - metrics.completedTasks) },
  ].filter((d) => d.value > 0);

  const pieQrData = [
    { name: 'QR verified', value: metrics.qrDone },
    { name: 'QR pending', value: Math.max(0, metrics.qrTasks - metrics.qrDone) },
  ].filter((d) => d.value > 0);

  const chartTooltipStyle = {
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    fontSize: '13px',
  };

  if (loading) {
    return (
      <section className="flex min-h-[24rem] flex-col items-center justify-center gap-3 rounded-3xl border border-gray-200/80 bg-gradient-to-br from-orange-50/40 via-white to-gray-50 py-20 shadow-[0_20px_50px_-22px_rgba(28,25,23,0.12)]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-orange-200 border-t-orange-600" aria-hidden />
        <p className="text-sm font-medium text-gray-500">Loading your performance data…</p>
      </section>
    );
  }

  const chartCardClass =
    'overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-[0_18px_48px_-20px_rgba(28,25,23,0.12),0_8px_24px_-12px_rgba(180,83,9,0.08)]';
  const chartHeaderClass =
    'border-b border-gray-100 bg-gradient-to-r from-gray-50/90 via-orange-50/30 to-white px-5 py-4 sm:px-6';

  return (
    <section className="space-y-6 pb-16 sm:space-y-8 sm:pb-20">
      <div className="rounded-3xl border border-gray-200/80 bg-gradient-to-br from-orange-100/35 via-white to-red-100/25 px-5 py-7 shadow-[0_24px_60px_-28px_rgba(146,64,14,0.2),0_10px_32px_-16px_rgba(28,25,23,0.1)] sm:px-8 sm:py-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-orange-900/70">Performance</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
              Overview
            </h2>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-gray-600">
              Today&apos;s tasks plus attendance from your last thirty days. Charts highlight checklists, punctuality, and shift length.
            </p>
          </div>
          <div className="shrink-0 rounded-full border border-orange-200/60 bg-white/80 px-3 py-1.5 text-xs font-semibold text-gray-600 shadow-sm">
            Refreshes when you open this tab
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-200/80 bg-gradient-to-br from-white to-orange-50/40 p-4 shadow-[0_14px_36px_-16px_rgba(28,25,23,0.12)] sm:p-5">
          <p className="text-sm font-medium text-gray-600">Task completion</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-orange-700">{metrics.taskRate}%</p>
          <p className="mt-1 text-xs text-gray-500">
            {metrics.completedTasks} of {metrics.totalTasks} tasks today
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-gradient-to-br from-white to-gray-50/80 p-4 shadow-[0_14px_36px_-16px_rgba(28,25,23,0.12)] sm:p-5">
          <p className="text-sm font-medium text-gray-600">Attendance coverage</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">{metrics.attendanceRate}%</p>
          <p className="mt-1 text-xs text-gray-500">
            {metrics.presentDays} check-ins across {metrics.totalDays} days
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-gradient-to-br from-white to-emerald-50/35 p-4 shadow-[0_14px_36px_-16px_rgba(28,25,23,0.12)] sm:p-5">
          <p className="text-sm font-medium text-gray-600">On-time check-in</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">{metrics.punctuality}%</p>
          <p className="mt-1 text-xs text-gray-500">
            {metrics.onTimeDays} of {metrics.presentDays} arrivals on time
            {metrics.lateDays > 0 ? ` · ${metrics.lateDays} late` : ''}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-gradient-to-br from-white to-sky-50/30 p-4 shadow-[0_14px_36px_-16px_rgba(28,25,23,0.12)] sm:p-5">
          <p className="text-sm font-medium text-gray-600">Avg. shift length</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-gray-900">
            {metrics.avgShiftHours > 0 ? `${metrics.avgShiftHours}h` : '—'}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            From completed check-in / check-out pairs
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        <div className={chartCardClass}>
          <div className={chartHeaderClass}>
            <h3 className="text-base font-bold text-gray-900">Today&apos;s tasks</h3>
            <p className="mt-0.5 text-sm text-gray-600">Share of assigned tasks marked complete.</p>
          </div>
          <div className="p-5 sm:p-6">
          {metrics.totalTasks === 0 ? (
            <div className="flex h-[220px] items-center justify-center rounded-2xl bg-gray-50 text-sm text-gray-500">
              No tasks assigned for today yet.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieTaskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                  >
                    {pieTaskData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={index === 0 ? CHART_EMERALD : CHART_MUTED}
                        stroke="white"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          </div>
        </div>

        <div className={chartCardClass}>
          <div className={chartHeaderClass}>
            <h3 className="text-base font-bold text-gray-900">QR checklist items</h3>
            <p className="mt-0.5 text-sm text-gray-600">Tasks that require scanning a station QR.</p>
          </div>
          <div className="p-5 sm:p-6">
          {metrics.qrTasks === 0 ? (
            <div className="flex h-[220px] items-center justify-center rounded-2xl bg-gray-50 text-sm text-gray-500">
              No QR-required tasks in your list today.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieQrData}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                  >
                    {pieQrData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={index === 0 ? CHART_PRIMARY : CHART_SLATE}
                        stroke="white"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {metrics.qrTasks > 0 && (
            <p className="mt-2 text-center text-xs text-gray-500">
              {metrics.qrDone} of {metrics.qrTasks} QR tasks done · {metrics.nonQrDone} of{' '}
              {metrics.nonQrTasks} other tasks done
            </p>
          )}
          </div>
        </div>
      </div>

      <div className={chartCardClass}>
        <div className={chartHeaderClass}>
          <h3 className="text-base font-bold text-gray-900">Tasks by time block</h3>
          <p className="mt-0.5 text-sm text-gray-600">Opening, midday, closing, and handover — done vs pending.</p>
        </div>
        <div className="h-[min(280px,55vw)] w-full min-h-[200px] p-5 pt-0 sm:h-[280px] sm:p-6 sm:pt-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metrics.categoryChart} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend />
              <Bar dataKey="Done" stackId="a" fill={CHART_EMERALD} name="Done" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Pending" stackId="a" fill={CHART_MUTED} name="Pending" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={chartCardClass}>
        <div className={chartHeaderClass}>
          <h3 className="text-base font-bold text-gray-900">Attendance trend</h3>
          <p className="mt-0.5 text-sm text-gray-600">
            Late minutes at check-in (when scheduled) and shift length when you checked out.
            {metrics.avgLateMinutes > 0 && (
              <span className="text-gray-700"> Average late {metrics.avgLateMinutes} min on late days.</span>
            )}
          </p>
        </div>
        <div className="p-5 pt-0 sm:p-6 sm:pt-0">
        {metrics.attendanceTrend.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center rounded-2xl bg-gray-50 text-sm text-gray-500">
            No attendance history yet.
          </div>
        ) : (
          <div className="h-[min(300px,58vw)] w-full min-h-[220px] sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={metrics.attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{ value: 'Late (min)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{ value: 'Hours', angle: 90, position: 'insideRight', fill: '#94a3b8', fontSize: 11 }}
                />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="lateMin"
                  name="Late minutes"
                  stroke={CHART_PRIMARY}
                  fill={CHART_PRIMARY_LIGHT}
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="hours"
                  name="Shift hours"
                  stroke={CHART_EMERALD}
                  strokeWidth={2}
                  dot={{ r: 3, fill: CHART_EMERALD }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
        </div>
      </div>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-gray-200/80 bg-gradient-to-br from-orange-50/40 via-white to-red-50/20 p-6 shadow-[0_18px_45px_-18px_rgba(28,25,23,0.12)]">
          <h3 className="text-base font-bold text-gray-900">Quick read</h3>
          <ul className="mt-4 space-y-3 text-sm text-gray-600">
            <li className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span>Non-QR tasks completed</span>
              <span className="font-semibold tabular-nums text-gray-900">
                {metrics.nonQrDone} / {metrics.nonQrTasks}
              </span>
            </li>
            <li className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span>Total late minutes (period)</span>
              <span className="font-semibold tabular-nums text-gray-900">
                {attendance.reduce((s, r) => s + (r.lateMinutes || 0), 0)} min
              </span>
            </li>
            <li className="flex justify-between gap-4">
              <span>Shifts with full clock-out</span>
              <span className="font-semibold tabular-nums text-gray-900">
                {attendance.filter((r) => r.checkInAt && r.checkOutAt).length}
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-3xl border border-gray-200/80 bg-gradient-to-b from-white to-gray-50/40 p-5 shadow-[0_18px_48px_-20px_rgba(28,25,23,0.12)] sm:p-6">
          <h3 className="text-base font-bold text-gray-900">Recent shifts</h3>
          <p className="mt-1 text-sm text-gray-600">Latest rows from your attendance log.</p>
          <div className="mt-4 max-h-[min(280px,50vh)] overflow-auto rounded-xl border border-gray-200/60 bg-white/80 shadow-inner">
            <table className="w-full min-w-[280px] text-left text-sm">
              <thead className="sticky top-0 bg-gray-50 text-xs font-medium uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">In</th>
                  <th className="px-3 py-2.5">Out</th>
                  <th className="px-3 py-2.5">Late</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {metrics.recentShifts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-gray-500">
                      No rows yet
                    </td>
                  </tr>
                ) : (
                  metrics.recentShifts.map((r) => (
                    <tr key={r._id || r.id} className="bg-white hover:bg-gray-50/80">
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                        {formatEthiopian(r.shiftDate)}
                        <span className="mt-0.5 block text-[10px] text-gray-400">
                          {formatGregorian(r.shiftDate)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums">
                        {r.checkInAt ? new Date(r.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums">
                        {r.checkOutAt ? new Date(r.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                        {r.wasLate ? (
                          <span className="text-orange-700">{r.lateMinutes || 0}m</span>
                        ) : (
                          <span className="text-emerald-600">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TeamHome;
