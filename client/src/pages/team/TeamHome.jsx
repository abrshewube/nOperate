import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  checkIn,
  checkOut,
  completeMyTask,
  createIncidentReport,
  fetchMyAttendance,
  fetchMyTasks,
} from '../../services/mutualApi.js';
import { formatEthiopian, formatGregorian } from '../../utils/dateFormats.js';

function TeamHome() {
  const { user, restaurant, token } = useAuth();
  const [activeTab, setActiveTab] = useState('tasks');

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

  return (
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
      <header className="space-y-1.5 sm:space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-8 sm:w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Team Member View
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          Welcome back, {user?.fullName}
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          {restaurant?.name} • <span className="text-gray-600">{user?.role?.replace('_', ' ')}</span>
        </p>
      </header>

      <QuickLinksBar role={user?.role} />

      <nav className="flex flex-wrap gap-1 rounded-2xl bg-gray-100 p-1.5 border border-gray-200 shadow-sm">
        <TabButton id="tasks" activeTab={activeTab} onChange={setActiveTab}>
          Daily Tasks
        </TabButton>
        <TabButton
          id="attendance"
          activeTab={activeTab}
          onChange={setActiveTab}
        >
          Attendance
        </TabButton>
        <TabButton
          id="performance"
          activeTab={activeTab}
          onChange={setActiveTab}
        >
          Performance
        </TabButton>
        <TabButton id="incidents" activeTab={activeTab} onChange={setActiveTab}>
          Incident Report
        </TabButton>
        <TabButton
          id="dailyOpsLink"
          activeTab={activeTab}
          onChange={() => {}}
        >
          <Link to="/team/daily-operations" className="flex items-center gap-1">
            <span className="hidden sm:inline">Daily Operations</span>
            <span className="sm:hidden">Operations</span>
            <span className="hidden sm:inline">→</span>
          </Link>
        </TabButton>
      </nav>

      {activeTab === 'tasks' && (
        <DailyTasksTab tasksQuery={tasksQuery} token={token} />
      )}
      {activeTab === 'attendance' && (
        <AttendanceTab attendanceQuery={attendanceQuery} token={token} />
      )}
      {activeTab === 'incidents' && <IncidentTab token={token} />}
      {activeTab === 'performance' && (
        <PerformanceTab tasksQuery={tasksQuery} attendanceQuery={attendanceQuery} />
      )}
    </section>
  );
}

function QuickLinksBar({ role }) {
  if (!role) return null;

  if (role === 'WAITER') {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-100">
              <svg className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-700">
              Manage guest food and drink orders from the floor.
            </p>
          </div>
          <Link
            to="/waiter/orders"
            className="w-full sm:w-auto rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg text-center"
          >
            Go to orders
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'CHEF' || role === 'KITCHEN_MANAGER') {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-100">
              <svg className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-700">
              See the live kitchen queue and update dish status.
            </p>
          </div>
          <Link
            to="/kitchen/tracker"
            className="w-full sm:w-auto rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg text-center"
          >
            Open kitchen tracker
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'BARISTA') {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5 shadow-lg">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-100">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-700">
                Monitor drink orders and mark drinks ready for pickup.
              </p>
            </div>
            <Link
              to="/barista/queue"
              className="w-full sm:w-auto rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg text-center"
            >
              Open drink queue
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 border-t border-dashed border-gray-200 pt-3 sm:pt-4 mt-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-100">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h4l2 3h7a1 1 0 01.8.4l3 4a1 1 0 01-1.6 1.2L18 9H9a1 1 0 01-.8-.4L6.2 6H4v13h16a1 1 0 110 2H4a2 2 0 01-2-2V4z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-gray-700">
                Scan QR at your station to complete on-site bar checklist items.
              </p>
            </div>
            <Link
              to="/team/scan-qr"
              className="w-full sm:w-auto rounded-xl border-2 border-amber-500 bg-white px-6 py-3 text-sm font-bold text-amber-700 shadow-sm transition-all duration-200 hover:bg-amber-50 hover:shadow-md text-center"
            >
              Open QR scanner
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'CLEANER') {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-amber-100">
              <svg className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h4l2 3h7a1 1 0 01.8.4l3 4a1 1 0 01-1.6 1.2L18 9H9a1 1 0 01-.8-.4L6.2 6H4v13h16a1 1 0 110 2H4a2 2 0 01-2-2V4z" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-gray-700">
              Scan QR codes at cleaning stations to complete your checklist.
            </p>
          </div>
          <Link
            to="/team/scan-qr"
            className="w-full sm:w-auto rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg text-center"
          >
            Open QR scanner
          </Link>
        </div>
      </div>
    );
  }

  return null;
}

function TabButton({ id, activeTab, onChange, children }) {
  const isActive = activeTab === id;
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      className={`relative rounded-xl px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 flex-1 sm:flex-initial ${
        isActive
          ? 'bg-white text-amber-600 shadow-md'
          : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
      }`}
    >
      {children}
    </button>
  );
}

function DailyTasksTab({ tasksQuery, token }) {
  const queryClient = useQueryClient();

  const completeMutation = useMutation({
    mutationFn: (taskId) => completeMyTask(token, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTasks'] });
    },
  });

  if (tasksQuery.isLoading) {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-8 shadow-lg">
        <p className="text-sm text-gray-600">Loading today&apos;s tasks...</p>
      </div>
    );
  }

  if (tasksQuery.isError) {
    return (
      <div className="rounded-3xl border-2 border-red-200 bg-red-50 p-4 sm:p-8 shadow-lg">
        <p className="text-sm font-medium text-red-800">
          Could not load tasks. Please try again.
        </p>
      </div>
    );
  }

  const tasks = tasksQuery.data || [];

  return (
    <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg">
      <div className="relative">
        <header className="mb-4 sm:mb-6 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Today&apos;s Tasks</h2>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Opening, midday, closing, and handover checklists.
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 sm:px-4 py-1 sm:py-1.5 text-xs font-bold text-amber-700 border border-amber-200">
            {tasks.length}
          </span>
        </header>

        <div className="space-y-2 sm:space-y-3">
          {tasks.map((task) => {
            const isQr = task.requiresQrScan;
            const isCompleted = Boolean(task.completedAt);
            return (
              <div
                key={task._id || task.id}
                className={`group/item relative w-full rounded-xl border-2 p-4 sm:p-5 text-left transition-all duration-200 ${
                  isCompleted
                    ? 'border-green-200 bg-green-50'
                    : 'border-gray-200 bg-gray-50 hover:border-amber-400 hover:bg-amber-50/30 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-bold text-sm sm:text-base ${
                        isCompleted ? 'text-green-700' : 'text-gray-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p
                        className={`mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed font-medium ${
                          isCompleted ? 'text-green-600' : 'text-gray-600'
                        }`}
                      >
                        {task.description}
                      </p>
                    )}
                    {isQr && (
                      <p className="mt-1 text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-100 text-amber-700">
                          📷
                        </span>
                        Requires QR scan at station
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0 flex flex-col items-end gap-1">
                    <p className="text-xs text-gray-500 mb-0.5 sm:mb-1 font-medium">
                      {task.category}
                    </p>
                    {!isQr && (
                      <button
                        type="button"
                        onClick={() =>
                          !isCompleted && completeMutation.mutate(task._id || task.id)
                        }
                        disabled={isCompleted || completeMutation.isPending}
                        className="text-xs font-bold text-gray-500 hover:text-amber-700 disabled:text-green-600"
                      >
                        {isCompleted ? '✓ Completed' : 'Tap to complete'}
                      </button>
                    )}
                    {isQr && (
                      <Link
                        to="/team/scan-qr"
                        className="inline-flex items-center gap-1 rounded-lg border-2 border-amber-500 bg-white px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50"
                      >
                        <span>Open camera</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {tasks.length === 0 && (
            <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 sm:p-12 text-center">
              <p className="text-sm text-gray-500">
                No tasks assigned for today.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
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

  return (
    <div className="grid gap-4 sm:gap-6 md:grid-cols-[1.2fr,1.4fr]">
      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 shadow-lg">
        <div className="space-y-4 sm:space-y-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Today&apos;s Shift</h2>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Use this to check in and out for your current shift.
            </p>
          </div>

          <div className="rounded-xl border-2 border-gray-200 bg-gray-50 p-4 sm:p-5">
            <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Status</p>
            <p className="text-base sm:text-lg font-bold text-gray-900">
              {todayRecord?.checkInAt
                ? todayRecord?.checkOutAt
                  ? 'Shift completed'
                  : 'Checked in'
                : 'Not checked in'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => checkInMutation.mutate()}
              disabled={checkInMutation.isPending || todayRecord?.checkInAt}
              className="flex-1 rounded-xl bg-amber-500 px-4 py-3 sm:py-3.5 text-sm sm:text-base font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checkInMutation.isPending ? 'Checking in...' : 'Check in'}
            </button>
            <button
              type="button"
              onClick={() => checkOutMutation.mutate()}
              disabled={
                checkOutMutation.isPending ||
                !todayRecord?.checkInAt ||
                todayRecord?.checkOutAt
              }
              className="flex-1 rounded-xl bg-gray-700 px-4 py-3 sm:py-3.5 text-sm sm:text-base font-bold text-white shadow-md transition-all duration-200 hover:bg-gray-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checkOutMutation.isPending ? 'Checking out...' : 'Check out'}
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 shadow-lg">
        <div className="relative">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            Recent Attendance
          </h2>
        {attendanceQuery.isLoading && (
          <p className="text-zinc-300">Loading attendance...</p>
        )}
        {attendanceQuery.isError && (
          <p className="text-sm font-medium text-zinc-300">Could not load attendance.</p>
        )}

          {attendanceQuery.isLoading && (
            <div className="flex items-center justify-center py-8">
              <p className="text-sm text-gray-500">Loading attendance...</p>
            </div>
          )}
          {attendanceQuery.isError && (
            <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">Could not load attendance.</p>
            </div>
          )}

          {!attendanceQuery.isLoading && !attendanceQuery.isError && (
            <div className="space-y-3">
              {(attendanceQuery.data || []).map((record) => (
                <div
                  key={record._id || record.id}
                  className="rounded-xl border-2 border-gray-200 bg-gray-50 p-4 transition-all duration-200 hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-sm"
                >
                  <p className="text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                    {formatEthiopian(record.shiftDate)}
                  </p>
                  <p className="text-[10px] text-gray-400 mb-1">
                    {formatGregorian(record.shiftDate)}
                  </p>
                  <div className="flex items-center gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">In: </span>
                      <span className="font-bold text-gray-900">
                        {record.checkInAt
                          ? new Date(record.checkInAt).toLocaleTimeString()
                          : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Out: </span>
                      <span className="font-bold text-gray-900">
                        {record.checkOutAt
                          ? new Date(record.checkOutAt).toLocaleTimeString()
                          : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {(attendanceQuery.data || []).length === 0 && (
                <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-6 sm:p-8 text-center">
                  <p className="text-sm text-gray-500">
                    No attendance records yet.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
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
    <section className="flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-full sm:max-w-2xl md:max-w-3xl">
        <div className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-xl">
          <div className="mb-6 sm:mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Report an Incident</h2>
            <p className="text-sm sm:text-base text-gray-600">
              Safety issues, equipment malfunction, customer issues, or supply shortages.
            </p>
          </div>

          <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Incident Type
              </label>
              <input
                name="type"
                type="text"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                value={form.type}
                onChange={handleChange}
                placeholder="e.g. Safety, Customer issue"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Report To (role)
              </label>
              <select
                name="reportedToRole"
                value={form.reportedToRole || ''}
                onChange={handleChange}
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
              >
                <option value="">Default (management decides)</option>
                <option value="SUPERVISOR">Supervisor</option>
                <option value="RESTAURANT_MANAGER">Restaurant Manager</option>
                <option value="RESTAURANT_OWNER">Restaurant Owner</option>
                <option value="EXECUTIVE">Executive</option>
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                Description
              </label>
              <textarea
                name="description"
                rows={5}
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 resize-none shadow-sm"
                value={form.description}
                onChange={handleChange}
                placeholder="What happened? Include time, location, and people involved."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <label className="block text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Severity
                </label>
                <select
                  name="severity"
                  className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                  value={form.severity}
                  onChange={handleChange}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-3 w-full p-4 rounded-xl border-2 border-gray-200 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
                  <input
                    type="checkbox"
                    name="anonymous"
                    checked={form.anonymous}
                    onChange={handleChange}
                    className="h-5 w-5 rounded border-gray-300 bg-white text-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  />
                  <span className="text-sm font-semibold text-gray-900">Submit anonymously</span>
                </label>
              </div>
            </div>

            {message && (
              <div className={`rounded-xl border-2 px-5 py-4 ${
                message.includes('submitted') 
                  ? 'border-green-300 bg-green-50' 
                  : 'border-red-300 bg-red-50'
              }`}>
                <p className={`text-sm font-semibold ${
                  message.includes('submitted') ? 'text-green-800' : 'text-red-800'
                }`} role="status">
                  {message}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-8 py-5 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
            >
              {mutation.isPending ? (
                <span className="flex items-center justify-center gap-3">
                  <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </span>
              ) : (
                'Submit Incident Report'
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

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completedAt).length;
  const taskCompletionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalDays = attendance.length;
  const presentDays = attendance.filter((r) => r.checkInAt).length;
  const lateDays = attendance.filter((r) => r.wasLate).length;
  const totalLateMinutes = attendance.reduce(
    (sum, r) => sum + (r.lateMinutes || 0),
    0,
  );
  const avgLateMinutes =
    lateDays > 0 ? Math.round(totalLateMinutes / lateDays) : 0;

  return (
    <section className="grid gap-4 sm:gap-6 md:grid-cols-2">
      <div className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-6 shadow-lg space-y-4">
        <header>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">
            Task Performance (Today)
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-600">
            How many of your assigned tasks you&apos;ve completed today.
          </p>
        </header>

        <div className="flex items-baseline gap-3">
          <p className="text-3xl sm:text-4xl font-bold text-amber-600">
            {taskCompletionRate}%
          </p>
          <p className="text-xs sm:text-sm text-gray-600">
            {completedTasks} of {totalTasks} tasks completed
          </p>
        </div>

        <div className="w-full h-3 rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-amber-500 transition-all duration-300"
            style={{ width: `${taskCompletionRate}%` }}
          />
        </div>
      </div>

      <div className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-6 shadow-lg space-y-4">
        <header>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">
            Attendance Performance (Last 30 days)
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-600">
            Presence, lateness, and punctuality over your recent shifts.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Days Present
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {presentDays}
              <span className="ml-1 text-xs text-gray-500">/ {totalDays}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Days Late
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{lateDays}</p>
            {lateDays > 0 && (
              <p className="text-xs text-gray-600 mt-0.5">
                Avg {avgLateMinutes} min late
              </p>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-gray-600">
          Tip: Aim to reduce late days and complete all assigned tasks each day
          to keep your performance high.
        </p>
      </div>
    </section>
  );
}

export default TeamHome;


