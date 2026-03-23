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
  const [successMessage, setSuccessMessage] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [locationWarning, setLocationWarning] = useState('');

  const loginMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post('/auth/login', payload);
      return res.data;
    },
    onSuccess: (data) => {
      setFormError(null);
      setSuccessMessage('Signed in successfully. Redirecting…');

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

      // Short delay so the success alert is visible before redirect
      setTimeout(() => {
        navigate(target, { replace: true });
      }, 600);
    },
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        'Unable to sign in. Please check your details and try again.';
      setFormError(message);
      setSuccessMessage('');
    },
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormError(null);
    setSuccessMessage('');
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
          const { latitude, longitude, accuracy } = pos.coords;
          // eslint-disable-next-line no-console
          console.log('[nOperate login] geolocation', {
            latitude,
            longitude,
            accuracyMeters: accuracy,
            altitude: pos.coords.altitude,
            heading: pos.coords.heading,
            speed: pos.coords.speed,
          });
          const payload = {
            ...basePayload,
            latitude,
            longitude,
            ...(accuracy != null && Number.isFinite(accuracy)
              ? { accuracyMeters: accuracy }
              : {}),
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
    <section className="flex min-h-[80vh] items-center justify-center bg-gradient-to-b from-amber-50 via-white to-white py-10 px-4 sm:px-6">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-gray-200 bg-white/95 p-6 sm:p-8 shadow-[0_22px_60px_rgba(15,23,42,0.12)] backdrop-blur">
          <header className="mb-6 sm:mb-8 text-center">
              <p className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-gray-500">
                <span className="h-1.5 w-6 rounded-full bg-amber-500" />
                Staff sign-in
              </p>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                Sign in to nOperate
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-gray-600">
                Use the restaurant code given by your manager, pick your role and enter your PIN.
              </p>
            </header>

            {successMessage && (
              <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <p className="text-xs sm:text-sm font-medium text-emerald-800">
                  {successMessage}
                </p>
              </div>
            )}

            <form className="space-y-4 sm:space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <label className="block text-left text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-gray-700">
                  Restaurant code
                </label>
                <input
                  name="restaurantCode"
                  type="text"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm sm:text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20"
                  placeholder="e.g. BOLE-ATLAS"
                  value={form.restaurantCode}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-left text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-gray-700">
                  Role
                </label>
                <select
                  name="role"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm sm:text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20"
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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-left text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-gray-700">
                    PIN
                  </label>
                  <span className="text-[11px] font-medium text-gray-500">
                    4–6 digits from your manager
                  </span>
                </div>
                <div className="relative">
                  <input
                    name="pin"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 pr-11 text-base font-medium tracking-[0.35em] text-gray-900 placeholder:text-gray-300 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20"
                    placeholder="••••"
                    value={form.pin}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800 transition-colors"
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
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                  <p className="text-xs sm:text-sm font-medium text-red-800" role="alert">
                    {formError}
                  </p>
                </div>
              )}

              {locationWarning && !formError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-[11px] sm:text-xs font-medium text-amber-800">
                    {locationWarning}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loginMutation.isPending || isRequestingLocation}
                className="mt-1.5 w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-amber-500/30 transition-all duration-200 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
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

              <p className="pt-2 text-[11px] sm:text-xs leading-relaxed text-gray-600 text-center">
                Accounts are created by higher roles. If you don&apos;t have a PIN yet,
                please contact your restaurant manager.
              </p>
            </form>
          </div>
      </div>
    </section>
  );
}

export default LoginPage;


