import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../services/apiClient.js';
import { useAuth } from '../../hooks/useAuth.js';
import { USER_ROLES } from '../../constants/roles.js';

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    restaurantCode: '',
    username: '',
    password: '',
  });
  const [formError, setFormError] = useState(null);

  const loginMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post('/auth/login', payload);
      return res.data;
    },
    onSuccess: (data) => {
      login({
        token: data.token,
        user: data.user,
        restaurant: data.restaurant,
      });

      const role = data.user?.role;
      let target = '/team';

      if (
        role === USER_ROLES.EXECUTIVE ||
        role === USER_ROLES.RESTAURANT_OWNER
      ) {
        target = '/executive';
      } else if (
        role === USER_ROLES.RESTAURANT_MANAGER ||
        role === USER_ROLES.SUPERVISOR ||
        role === USER_ROLES.KITCHEN_MANAGER ||
        role === USER_ROLES.INVENTORY_MANAGER
      ) {
        target = '/management';
      }

      navigate(target, { replace: true });
    },
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        'Unable to sign in. Please check your details and try again.';
      setFormError(message);
    },
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormError(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.restaurantCode || !form.username || !form.password) {
      setFormError('Please fill in all fields.');
      return;
    }
    loginMutation.mutate(form);
  };

  return (
    <section className="mx-auto max-w-md rounded-3xl border border-stone-800/80 bg-stone-950/70 px-6 py-8 shadow-xl">
      <header className="mb-6 space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
          Secure Access
        </p>
        <h1 className="text-2xl font-semibold text-zinc-50">
          Sign in to your restaurant
        </h1>
        <p className="text-xs text-zinc-400">
          Use the username and password created for you by your manager or
          executive.
        </p>
      </header>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="block text-xs font-medium text-zinc-300">
            Restaurant Code
          </label>
          <input
            name="restaurantCode"
            type="text"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-sm text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            placeholder="e.g. BOLE-ATLAS"
            value={form.restaurantCode}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-zinc-300">
            Username
          </label>
          <input
            name="username"
            type="text"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-sm text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            placeholder="your.username"
            value={form.username}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center justify-between text-xs font-medium text-zinc-300">
            <span>Password</span>
            <button
              type="button"
              className="text-[11px] font-normal text-amber-300 hover:text-amber-200"
            >
              Forgot?
            </button>
          </label>
          <input
            name="password"
            type="password"
            className="w-full rounded-xl border border-stone-700 bg-stone-900/80 px-3 py-2 text-sm text-zinc-100 outline-none ring-amber-500/0 transition focus:ring-2 focus:ring-amber-500/70"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        {formError && (
          <p className="text-xs text-rose-400" role="alert">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="mt-2 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-stone-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
        </button>

        <p className="pt-2 text-[11px] leading-relaxed text-zinc-400">
          Accounts are created by higher roles (Restaurant Managers,
          Supervisors, and Executives). Contact your manager if you don&apos;t
          have a username yet.
        </p>
      </form>
    </section>
  );
}

export default LoginPage;

