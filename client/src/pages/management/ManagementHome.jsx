import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  createStaffMember,
  fetchBranches,
  fetchStaff,
  fetchTaskTemplates,
  createTaskTemplate,
  updateTaskTemplate,
  deleteTaskTemplate,
} from '../../services/managementApi.js';
import { USER_ROLES } from '../../constants/roles.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';
import ManagementOverviewCards from '../../components/management/ManagementOverviewCards.jsx';

function ManagementHome() {
  const { user, restaurant, token } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('daily-operations');

  const staffQuery = useQuery({
    queryKey: ['staff'],
    queryFn: () => fetchStaff(token),
    enabled: Boolean(token),
  });

  const branchesQuery = useQuery({
    queryKey: ['branches'],
    queryFn: () => fetchBranches(token),
    enabled: Boolean(token),
  });

  const createStaffMutation = useMutation({
    mutationFn: (payload) => createStaffMember(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
    },
  });

  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
          Management View
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          {restaurant?.name} — Management
        </h1>
        <p className="text-xs text-zinc-400">
          Signed in as {user?.fullName} ({user?.role})
        </p>
      </header>

      <nav className="inline-flex rounded-full border border-stone-700 bg-stone-900/80 p-1 text-xs font-medium text-zinc-300">
        <TabButton id="overview" activeTab={activeTab} onChange={setActiveTab}>
          Overview
        </TabButton>
        <TabButton id="daily-operations" activeTab={activeTab} onChange={setActiveTab}>
          Daily Operations
        </TabButton>
        <TabButton id="staff" activeTab={activeTab} onChange={setActiveTab}>
          Staff
        </TabButton>
        <TabButton id="settings" activeTab={activeTab} onChange={setActiveTab}>
          Settings
        </TabButton>
      </nav>

      {activeTab === 'overview' && (
        <div className="space-y-4">
          <ManagementOverviewCards />
          <p className="text-[11px] text-zinc-400">
            Need deeper insights?{' '}
            <a
              href="/management/attendance"
              className="font-medium text-amber-300 hover:text-amber-200"
            >
              View staff attendance analytics →
            </a>
          </p>
        </div>
      )}

      {activeTab === 'daily-operations' && (
        <DailyOperationsTab token={token} />
      )}

      {activeTab === 'staff' && (
        <StaffTab
          staffQuery={staffQuery}
          branchesQuery={branchesQuery}
          createStaffMutation={createStaffMutation}
        />
      )}

      {activeTab === 'settings' && (
        <p className="text-sm text-zinc-300">
          Restaurant configuration and branch settings will appear here.
        </p>
      )}
    </section>
  );
}

function TabButton({ id, activeTab, onChange, children }) {
  const isActive = activeTab === id;
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      className={`rounded-full px-4 py-1.5 transition ${
        isActive
          ? 'bg-amber-500 text-stone-950'
          : 'text-zinc-400 hover:text-zinc-100'
      }`}
    >
      {children}
    </button>
  );
}

function StaffTab({ staffQuery, branchesQuery, createStaffMutation }) {
  return (
    <div className="grid gap-6 md:grid-cols-[2fr,1.2fr]">
      <StaffList staffQuery={staffQuery} />
      <CreateStaffCard
        branchesQuery={branchesQuery}
        createStaffMutation={createStaffMutation}
      />
    </div>
  );
}

function StaffList({ staffQuery }) {
  if (staffQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-sm text-zinc-300">
        Loading staff...
      </div>
    );
  }

  if (staffQuery.isError) {
    return (
      <div className="rounded-2xl border border-rose-700/60 bg-rose-950/40 p-4 text-sm text-rose-100">
        Could not load staff. Please try again.
      </div>
    );
  }

  const staff = staffQuery.data || [];

  return (
    <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4">
      <header className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-50">
            Staff Directory
          </h2>
          <p className="text-[11px] text-zinc-400">
            Active staff members for this restaurant.
          </p>
        </div>
        <span className="rounded-full bg-stone-900 px-3 py-1 text-[11px] text-zinc-300">
          {staff.length} staff
        </span>
      </header>

      <div className="divide-y divide-stone-800 text-xs">
        {staff.map((member) => (
          <div
            key={member._id || member.id}
            className="flex items-center justify-between gap-3 py-2"
          >
            <div>
              <p className="font-medium text-zinc-100">{member.fullName}</p>
              <p className="text-[11px] text-zinc-400">
                {member.role} • {member.username}
              </p>
            </div>
            <div className="text-right text-[11px] text-zinc-400">
              <p>{member.branchName || 'Main branch'}</p>
              <p
                className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 ${
                  member.isActive
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-zinc-700/40 text-zinc-200'
                }`}
              >
                {member.isActive ? 'Active' : 'Inactive'}
              </p>
            </div>
          </div>
        ))}

        {staff.length === 0 && (
          <p className="py-6 text-center text-xs text-zinc-400">
            No staff members yet. Use the form on the right to create the first
            account.
          </p>
        )}
      </div>
    </section>
  );
}

function CreateStaffCard({ branchesQuery, createStaffMutation }) {
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    password: '',
    role: USER_ROLES.WAITER,
    branchName: '',
  });
  const [error, setError] = useState(null);

  const branches = branchesQuery.data?.branches || [];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.fullName || !form.username || !form.password) {
      setError('Name, username, and password are required.');
      return;
    }

    const payload = {
      fullName: form.fullName,
      username: form.username,
      password: form.password,
      role: form.role,
      branchName: form.branchName || null,
    };

    createStaffMutation.mutate(payload, {
      onSuccess: () => {
        setForm({
          fullName: '',
          username: '',
          password: '',
          role: USER_ROLES.WAITER,
          branchName: '',
        });
      },
      onError: (mutationError) => {
        const message =
          mutationError?.response?.data?.message ||
          'Unable to create staff member.';
        setError(message);
      },
    });
  };

  return (
    <section className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4">
      <h2 className="mb-2 text-sm font-semibold text-zinc-50">
        Create Staff Member
      </h2>
      <p className="mb-4 text-[11px] text-zinc-400">
        Higher roles create accounts for team members. Share the username and
        password securely with your staff.
      </p>

      <form className="space-y-3 text-xs" onSubmit={handleSubmit}>
        <div className="space-y-1.5">
          <label className="block text-zinc-300">Full Name</label>
          <input
            name="fullName"
            type="text"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            value={form.fullName}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-zinc-300">Username</label>
          <input
            name="username"
            type="text"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            value={form.username}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-zinc-300">Password</label>
          <input
            name="password"
            type="password"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-zinc-300">Role</label>
          <select
            name="role"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            value={form.role}
            onChange={handleChange}
          >
            <option value={USER_ROLES.WAITER}>Waiter / Waitress</option>
            <option value={USER_ROLES.BARISTA}>Barista</option>
            <option value={USER_ROLES.CHEF}>Chef / Kitchen Staff</option>
            <option value={USER_ROLES.CLEANER}>Cleaner / Janitor</option>
            <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
            <option value={USER_ROLES.INVENTORY_MANAGER}>
              Inventory Manager
            </option>
            <option value={USER_ROLES.SUPERVISOR}>Supervisor</option>
            <option value={USER_ROLES.RESTAURANT_MANAGER}>
              Restaurant Manager
            </option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-zinc-300">
            Branch (optional, for chains)
          </label>
          <select
            name="branchName"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            value={form.branchName}
            onChange={handleChange}
          >
            <option value="">Main branch</option>
            {branches.map((branch) => (
              <option key={branch._id || branch.id} value={branch.name}>
                {branch.name}
              </option>
            ))}
          </select>
          <p className="text-[10px] text-zinc-500">
            Branch list comes from your restaurant branches configuration.
          </p>
        </div>

        {error && (
          <p className="text-[11px] text-rose-400" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={createStaffMutation.isPending}
          className="mt-1 w-full rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-stone-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {createStaffMutation.isPending ? 'Creating...' : 'Create account'}
        </button>
      </form>
    </section>
  );
}

function DailyOperationsTab({ token }) {
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState(TASK_CATEGORIES.OPENING);
  const [selectedRole, setSelectedRole] = useState('');

  const templatesQuery = useQuery({
    queryKey: ['taskTemplates', selectedCategory, selectedRole],
    queryFn: () =>
      fetchTaskTemplates(token, {
        category: selectedCategory,
        ...(selectedRole && { role: selectedRole }),
      }),
    enabled: Boolean(token),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createTaskTemplate(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskTemplates'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateTaskTemplate(token, id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskTemplates'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteTaskTemplate(token, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['taskTemplates'] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4">
        <h2 className="mb-3 text-sm font-semibold text-zinc-50">
          Daily Operations Task Templates
        </h2>
        <p className="mb-4 text-[11px] text-zinc-400">
          Create persistent task templates for daily operations. These tasks will
          automatically appear for staff members each day until you edit or delete
          them.
        </p>

        <div className="mb-4 flex flex-wrap gap-2">
          <div className="space-y-1.5">
            <label className="block text-[11px] text-zinc-300">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            >
              {Object.entries(TASK_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] text-zinc-300">Role (optional)</label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            >
              <option value="">All roles</option>
              <option value={USER_ROLES.WAITER}>Waiter</option>
              <option value={USER_ROLES.BARISTA}>Barista</option>
              <option value={USER_ROLES.CHEF}>Chef</option>
              <option value={USER_ROLES.CLEANER}>Cleaner</option>
              <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
            </select>
          </div>
        </div>

        <CreateTemplateForm
          category={selectedCategory}
          createMutation={createMutation}
        />
      </div>

      <TemplatesList
        templatesQuery={templatesQuery}
        updateMutation={updateMutation}
        deleteMutation={deleteMutation}
      />
    </div>
  );
}

function CreateTemplateForm({ category, createMutation }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    assignedToRole: USER_ROLES.WAITER,
  });
  const [error, setError] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.title || !form.assignedToRole) {
      setError('Title and role are required.');
      return;
    }

    createMutation.mutate(
      {
        title: form.title,
        description: form.description,
        category,
        assignedToRole: form.assignedToRole,
      },
      {
        onSuccess: () => {
          setForm({ title: '', description: '', assignedToRole: USER_ROLES.WAITER });
        },
        onError: (mutationError) => {
          const message =
            mutationError?.response?.data?.message ||
            'Unable to create template.';
          setError(message);
        },
      },
    );
  };

  return (
    <form className="space-y-3 border-t border-stone-800 pt-4 text-xs" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <label className="block text-zinc-300">Task Title *</label>
        <input
          name="title"
          type="text"
          className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
          value={form.title}
          onChange={handleChange}
          placeholder="e.g., Check all tables are clean"
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-zinc-300">Description (optional)</label>
        <textarea
          name="description"
          rows="2"
          className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
          value={form.description}
          onChange={handleChange}
          placeholder="Additional details or instructions"
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-zinc-300">Assign to Role *</label>
        <select
          name="assignedToRole"
          className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-1.5 text-[11px] text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
          value={form.assignedToRole}
          onChange={handleChange}
        >
          <option value={USER_ROLES.WAITER}>Waiter / Waitress</option>
          <option value={USER_ROLES.BARISTA}>Barista</option>
          <option value={USER_ROLES.CHEF}>Chef / Kitchen Staff</option>
          <option value={USER_ROLES.CLEANER}>Cleaner / Janitor</option>
          <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
        </select>
      </div>

      {error && (
        <p className="text-[11px] text-rose-400" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={createMutation.isPending}
        className="w-full rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-stone-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {createMutation.isPending ? 'Creating...' : 'Create Template'}
      </button>
    </form>
  );
}

function TemplatesList({ templatesQuery, updateMutation, deleteMutation }) {
  if (templatesQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-sm text-zinc-300">
        Loading templates...
      </div>
    );
  }

  if (templatesQuery.isError) {
    return (
      <div className="rounded-2xl border border-rose-700/60 bg-rose-950/40 p-4 text-sm text-rose-100">
        Could not load templates. Please try again.
      </div>
    );
  }

  const templates = templatesQuery.data || [];

  if (templates.length === 0) {
    return (
      <div className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-center text-sm text-zinc-400">
        No templates found. Create your first template above.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4">
      <h3 className="mb-3 text-sm font-semibold text-zinc-50">
        Active Templates ({templates.length})
      </h3>
      <div className="space-y-2 text-xs">
        {templates.map((template) => (
          <TemplateItem
            key={template._id || template.id}
            template={template}
            updateMutation={updateMutation}
            deleteMutation={deleteMutation}
          />
        ))}
      </div>
    </div>
  );
}

function TemplateItem({ template, updateMutation, deleteMutation }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    title: template.title,
    description: template.description || '',
    assignedToRole: template.assignedToRole,
    isActive: template.isActive,
  });

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = () => {
    updateMutation.mutate(
      { id: template._id || template.id, payload: form },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
      },
    );
  };

  const handleDelete = () => {
    if (window.confirm('Delete this template? It will no longer generate daily tasks.')) {
      deleteMutation.mutate(template._id || template.id);
    }
  };

  if (isEditing) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-stone-900/80 p-3 space-y-2">
        <input
          name="title"
          type="text"
          className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-[11px] text-zinc-100 outline-none"
          value={form.title}
          onChange={handleChange}
        />
        <textarea
          name="description"
          rows="2"
          className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-[11px] text-zinc-100 outline-none"
          value={form.description}
          onChange={handleChange}
        />
        <select
          name="assignedToRole"
          className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-[11px] text-zinc-100 outline-none"
          value={form.assignedToRole}
          onChange={handleChange}
        >
          <option value={USER_ROLES.WAITER}>Waiter</option>
          <option value={USER_ROLES.BARISTA}>Barista</option>
          <option value={USER_ROLES.CHEF}>Chef</option>
          <option value={USER_ROLES.CLEANER}>Cleaner</option>
          <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
        </select>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-[11px] text-zinc-300">
            <input
              name="isActive"
              type="checkbox"
              checked={form.isActive}
              onChange={handleChange}
              className="rounded"
            />
            Active
          </label>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="flex-1 rounded-lg bg-amber-500 px-2 py-1 text-[11px] font-medium text-stone-950 disabled:opacity-70"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="flex-1 rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-[11px] text-zinc-300"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-stone-700 bg-stone-900/80 p-3">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="font-medium text-zinc-100">{template.title}</p>
          {!template.isActive && (
            <span className="rounded-full bg-zinc-700/40 px-2 py-0.5 text-[10px] text-zinc-400">
              Inactive
            </span>
          )}
        </div>
        {template.description && (
          <p className="mt-1 text-[11px] text-zinc-400">{template.description}</p>
        )}
        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-zinc-500">
          <span>{TASK_CATEGORY_LABELS[template.category]}</span>
          <span>•</span>
          <span>{template.assignedToRole}</span>
        </div>
      </div>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-[10px] text-zinc-300 hover:bg-stone-900"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleteMutation.isPending}
          className="rounded-lg border border-rose-700/40 bg-rose-950/20 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-950/40 disabled:opacity-70"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default ManagementHome;


