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
    role: '',
    pin: '',
  });
  const [formError, setFormError] = useState(null);
  const [showPin, setShowPin] = useState(false);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [locationWarning, setLocationWarning] = useState('');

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
        role === USER_ROLES.KITCHEN_MANAGER
      ) {
        target = '/management';
      } else if (role === USER_ROLES.INVENTORY_MANAGER) {
        target = '/inventory';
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
    if (!form.restaurantCode || !form.role || !form.pin) {
      setFormError('Please fill in all fields.');
      return;
    }

    setLocationWarning('');

    const basePayload = {
      restaurantCode: form.restaurantCode,
      role: form.role,
      pin: form.pin,
    };

    // Try to attach current location if available (best effort)
    if (navigator.geolocation) {
      setIsRequestingLocation(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsRequestingLocation(false);
          const payload = {
            ...basePayload,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          };
          loginMutation.mutate(payload);
        },
        () => {
          setIsRequestingLocation(false);
          setLocationWarning(
            'Location access was denied or failed. If your restaurant requires location to login, please enable it in your browser and try again.',
          );
          loginMutation.mutate(basePayload);
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 0,
        },
      );
    } else {
      loginMutation.mutate(basePayload);
    }
  };

  return (
    <section className="flex min-h-[50vh] items-center justify-center py-8 px-4 sm:px-6">
      <div className="w-full max-w-full sm:max-w-lg md:max-w-xl">
        <div className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-8 shadow-xl">
          <header className="mb-6 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-1.5">
              Sign in
            </h1>
            <p className="text-sm text-gray-600">
              Select your role and enter your PIN to continue
            </p>
          </header>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="block text-left text-sm font-semibold text-gray-900">
                Restaurant Code
              </label>
              <input
                name="restaurantCode"
                type="text"
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                placeholder="e.g. BOLE-ATLAS"
                value={form.restaurantCode}
                onChange={handleChange}
              />
            </div>

            <div className="space-y-2">
              <label className="block text-left text-sm font-semibold text-gray-900">
                Role
              </label>
              <select
                name="role"
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                value={form.role}
                onChange={handleChange}
              >
                <option value="">Select your role</option>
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
                <option value={USER_ROLES.RESTAURANT_OWNER}>
                  Restaurant Owner
                </option>
                <option value={USER_ROLES.EXECUTIVE}>Executive</option>
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-left text-sm font-semibold text-gray-900">
                  PIN
                </label>
              </div>
              <div className="relative">
                <input
                  name="pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 pr-12 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  placeholder="Enter your PIN"
                  value={form.pin}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  {showPin ? (
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c-4.478 0-8.268-2.943-9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {formError && (
              <div className="rounded-lg border-2 border-red-200 bg-red-50 px-4 py-2.5">
                <p className="text-sm font-medium text-red-800" role="alert">
                  {formError}
                </p>
              </div>
            )}

            {locationWarning && !formError && (
              <div className="rounded-lg border-2 border-amber-200 bg-amber-50 px-4 py-2.5">
                <p className="text-xs font-medium text-amber-800">
                  {locationWarning}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loginMutation.isPending || isRequestingLocation}
              className="w-full rounded-lg bg-amber-500 px-6 py-3.5 text-base font-bold text-white shadow-lg transition-all duration-200 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loginMutation.isPending || isRequestingLocation ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </button>

            <p className="pt-1 text-xs leading-relaxed text-gray-600 text-center">
              Accounts are created by higher roles. Contact your manager if you don&apos;t have a PIN yet.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;


