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
    <section className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-400">
          Team Member View
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          Welcome back, {user?.fullName}
        </h1>
        <p className="text-xs text-zinc-400">
          {restaurant?.name} — {user?.role}
        </p>
      </header>

      <QuickLinksBar role={user?.role} />

      <nav className="inline-flex rounded-full border border-emerald-600/40 bg-stone-950/80 p-1 text-xs font-medium text-zinc-300">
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
        <TabButton id="incidents" activeTab={activeTab} onChange={setActiveTab}>
          Incident Report
        </TabButton>
        <TabButton
          id="dailyOpsLink"
          activeTab={activeTab}
          onChange={() => {}}
        >
          <Link to="/team/daily-operations">Open Daily Operations →</Link>
        </TabButton>
      </nav>

      {activeTab === 'tasks' && (
        <DailyTasksTab tasksQuery={tasksQuery} token={token} />
      )}
      {activeTab === 'attendance' && (
        <AttendanceTab attendanceQuery={attendanceQuery} token={token} />
      )}
      {activeTab === 'incidents' && <IncidentTab token={token} />}
    </section>
  );
}

function QuickLinksBar({ role }) {
  if (!role) return null;

  if (role === 'WAITER') {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-emerald-600/30 bg-stone-950/70 px-4 py-3 text-xs text-zinc-200">
        <p className="text-[11px] text-zinc-400">
          Manage guest food and drink orders from the floor.
        </p>
        <Link
          to="/waiter/orders"
          className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-stone-950 shadow shadow-emerald-500/30 hover:bg-emerald-400"
        >
          Go to orders
        </Link>
      </div>
    );
  }

  if (role === 'CHEF' || role === 'KITCHEN_MANAGER') {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-stone-950/70 px-4 py-3 text-xs text-zinc-200">
        <p className="text-[11px] text-zinc-400">
          See the live kitchen queue and update dish status.
        </p>
        <Link
          to="/kitchen/tracker"
          className="rounded-full bg-amber-500 px-3 py-1 text-[11px] font-semibold text-stone-950 shadow shadow-amber-500/30 hover:bg-amber-400"
        >
          Open kitchen tracker
        </Link>
      </div>
    );
  }

  if (role === 'BARISTA') {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-stone-950/70 px-4 py-3 text-xs text-zinc-200">
        <p className="text-[11px] text-zinc-400">
          Monitor drink orders and mark drinks ready for pickup.
        </p>
        <Link
          to="/barista/queue"
          className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-semibold text-stone-950 shadow shadow-emerald-500/30 hover:bg-emerald-400"
        >
          Open drink queue
        </Link>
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
      className={`rounded-full px-4 py-1.5 transition ${
        isActive
          ? 'bg-emerald-500 text-stone-950'
          : 'text-zinc-400 hover:text-zinc-100'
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
      <p className="text-sm text-zinc-300">Loading today&apos;s tasks...</p>
    );
  }

  if (tasksQuery.isError) {
    return (
      <p className="text-sm text-rose-300">
        Could not load tasks. Please try again.
      </p>
    );
  }

  const tasks = tasksQuery.data || [];

  return (
    <section className="space-y-4 rounded-2xl border border-stone-800 bg-stone-950/60 p-4">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-50">Today&apos;s tasks</h2>
          <p className="text-[11px] text-zinc-400">
            Opening, midday, closing, and handover checklists.
          </p>
        </div>
        <span className="rounded-full bg-stone-900 px-3 py-1 text-[11px] text-zinc-300">
          {tasks.length} tasks
        </span>
      </header>

      <div className="space-y-2 text-xs">
        {tasks.map((task) => (
          <button
            key={task._id || task.id}
            type="button"
            onClick={() =>
              !task.completedAt && completeMutation.mutate(task._id || task.id)
            }
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
              task.completedAt
                ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-100'
                : 'border-stone-700 bg-stone-900/80 text-zinc-100 hover:border-emerald-400/70'
            }`}
          >
            <div>
              <p className="font-medium">{task.title}</p>
              {task.description && (
                <p className="text-[11px] text-zinc-400">{task.description}</p>
              )}
            </div>
            <div className="text-right text-[10px] text-zinc-400">
              <p>{task.category}</p>
              <p>
                {task.completedAt ? 'Completed' : 'Tap to mark complete'}
              </p>
            </div>
          </button>
        ))}

        {tasks.length === 0 && (
          <p className="py-4 text-center text-xs text-zinc-400">
            No tasks assigned for today.
          </p>
        )}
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

  const latest = attendanceQuery.data?.[0];

  return (
    <div className="grid gap-4 md:grid-cols-[1.2fr,1.4fr]">
      <section className="space-y-3 rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <h2 className="text-sm font-semibold text-zinc-50">Today&apos;s shift</h2>
        <p className="text-[11px] text-zinc-400">
          Use this to check in and out for your current shift.
        </p>

        <div className="space-y-2 rounded-xl bg-stone-900/80 p-3">
          <p className="text-[11px] text-zinc-400">Status</p>
          <p className="text-sm font-medium text-zinc-50">
            {latest?.checkInAt
              ? latest?.checkOutAt
                ? 'Shift completed'
                : 'Checked in'
              : 'Not checked in'}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => checkInMutation.mutate()}
            disabled={checkInMutation.isPending || latest?.checkInAt}
            className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-stone-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {checkInMutation.isPending ? 'Checking in...' : 'Check in'}
          </button>
          <button
            type="button"
            onClick={() => checkOutMutation.mutate()}
            disabled={
              checkOutMutation.isPending || !latest?.checkInAt || latest?.checkOutAt
            }
            className="flex-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-stone-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {checkOutMutation.isPending ? 'Checking out...' : 'Check out'}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
        <h2 className="mb-2 text-sm font-semibold text-zinc-50">
          Recent attendance
        </h2>
        {attendanceQuery.isLoading && (
          <p className="text-zinc-300">Loading attendance...</p>
        )}
        {attendanceQuery.isError && (
          <p className="text-rose-300">Could not load attendance.</p>
        )}

        <div className="mt-1 space-y-2">
          {(attendanceQuery.data || []).map((record) => (
            <div
              key={record._id || record.id}
              className="flex items-center justify-between rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2"
            >
              <div>
                <p className="text-[11px] text-zinc-400">
                  {new Date(record.shiftDate).toLocaleDateString()}
                </p>
                <p className="text-xs text-zinc-100">
                  In:{' '}
                  {record.checkInAt
                    ? new Date(record.checkInAt).toLocaleTimeString()
                    : '-'}
                  {' • '}Out:{' '}
                  {record.checkOutAt
                    ? new Date(record.checkOutAt).toLocaleTimeString()
                    : '-'}
                </p>
              </div>
            </div>
          ))}
          {(attendanceQuery.data || []).length === 0 && !attendanceQuery.isLoading && (
            <p className="text-center text-[11px] text-zinc-400">
              No attendance records yet.
            </p>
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
    <section className="space-y-3 rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs">
      <h2 className="text-sm font-semibold text-zinc-50">Report an incident</h2>
      <p className="text-[11px] text-zinc-400">
        Safety issues, equipment malfunction, customer issues, or supply
        shortages.
      </p>

      <form className="space-y-3" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <label className="block text-zinc-300">Incident type</label>
          <input
            name="type"
            type="text"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
            value={form.type}
            onChange={handleChange}
            placeholder="e.g. Safety, Customer issue"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-zinc-300">Description</label>
          <textarea
            name="description"
            rows={3}
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
            value={form.description}
            onChange={handleChange}
            placeholder="What happened? Include time, location, and people involved."
          />
        </div>

        <div className="flex gap-3">
          <div className="flex-1 space-y-1.5">
            <label className="block text-zinc-300">Severity</label>
            <select
              name="severity"
              className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-emerald-500/0 transition focus:ring-2 focus:ring-emerald-500/70"
              value={form.severity}
              onChange={handleChange}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <label className="mt-5 inline-flex items-center gap-2 text-[11px] text-zinc-300">
            <input
              type="checkbox"
              name="anonymous"
              checked={form.anonymous}
              onChange={handleChange}
              className="h-3 w-3 rounded border-stone-600 bg-stone-900 text-emerald-500"
            />
            Submit anonymously
          </label>
        </div>

        {message && (
          <p className="text-[11px] text-zinc-300" role="status">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-stone-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {mutation.isPending ? 'Submitting...' : 'Submit incident'}
        </button>
      </form>
    </section>
  );
}

export default TeamHome;


