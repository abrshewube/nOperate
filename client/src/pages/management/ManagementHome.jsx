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
  fetchGeofenceSettings,
  updateGeofenceSettings,
  fetchShiftSettings,
  updateShiftSettings,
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
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Management View
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {restaurant?.name}
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Signed in as <span className="font-semibold text-gray-900">{user?.fullName}</span> •{' '}
          <span className="text-gray-600">{user?.role?.replace('_', ' ')}</span>
        </p>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-2xl bg-gray-100 p-1.5 border border-gray-200 shadow-sm">
        <TabButton id="overview" activeTab={activeTab} onChange={setActiveTab}>
          Overview
        </TabButton>
        <TabButton id="daily-operations" activeTab={activeTab} onChange={setActiveTab}>
          <span className="hidden sm:inline">Daily Operations</span>
          <span className="sm:hidden">Operations</span>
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
          <p className="text-sm text-gray-600">
            Need deeper insights?{' '}
            <a
              href="/management/attendance"
              className="font-semibold text-amber-600 hover:text-amber-700 transition-colors"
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
        <SettingsTab token={token} />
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

function StaffTab({ staffQuery, branchesQuery, createStaffMutation }) {
  return (
    <div>
      <StaffList 
        staffQuery={staffQuery} 
        branchesQuery={branchesQuery}
        createStaffMutation={createStaffMutation}
      />
    </div>
  );
}

function SettingsTab({ token }) {
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [geoForm, setGeoForm] = useState({
    enabled: false,
    lat: '',
    lng: '',
    radiusMeters: 200,
  });
  const [shiftSettings, setShiftSettings] = useState([]);

  const geofenceQuery = useQuery({
    queryKey: ['geofenceSettings'],
    queryFn: () => fetchGeofenceSettings(token),
    enabled: Boolean(token),
  });

  const shiftSettingsQuery = useQuery({
    queryKey: ['shiftSettings'],
    queryFn: () => fetchShiftSettings(token),
    enabled: Boolean(token),
  });

  const queryClient = useQueryClient();

  const saveGeofenceMutation = useMutation({
    mutationFn: (payload) => updateGeofenceSettings(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['geofenceSettings'] });
    },
  });

  const saveShiftSettingsMutation = useMutation({
    mutationFn: (payload) => updateShiftSettings(token, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shiftSettings'] });
    },
  });

  // Sync geofence form with loaded data
  if (geofenceQuery.data && geoForm.lat === '' && geoForm.lng === '') {
    const { geofence } = geofenceQuery.data;
    if (geofence) {
      geoForm.enabled = Boolean(geofence.enabled);
      geoForm.lat = geofence.center?.lat ?? '';
      geoForm.lng = geofence.center?.lng ?? '';
      geoForm.radiusMeters = geofence.radiusMeters ?? 200;
    }
  }

  // Sync shift settings with loaded data
  if (shiftSettingsQuery.data && shiftSettings.length === 0) {
    setShiftSettings(shiftSettingsQuery.data.shiftSettings || []);
  }

  const handleGeoChange = (event) => {
    const { name, value, type, checked } = event.target;
    setGeoForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleUseCurrentLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported in this browser.');
      return;
    }
    setIsRequestingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsRequestingLocation(false);
        setGeoForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
      },
      (err) => {
        setIsRequestingLocation(false);
        setLocationError(
          err?.message ||
            'Could not access your location. Please allow location permission and try again.',
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 0,
      },
    );
  };

  const handleGeoSubmit = (event) => {
    event.preventDefault();
    setLocationError('');

    const payload = {
      enabled: geoForm.enabled,
      lat: geoForm.lat === '' ? null : Number(geoForm.lat),
      lng: geoForm.lng === '' ? null : Number(geoForm.lng),
      radiusMeters: Number(geoForm.radiusMeters),
    };

    saveGeofenceMutation.mutate(payload);
  };

  const handleShiftChange = (role, field, value) => {
    setShiftSettings((prev) =>
      prev.map((s) => (s.role === role ? { ...s, [field]: value } : s)),
    );
  };

  const handleShiftSubmit = (event) => {
    event.preventDefault();
    saveShiftSettingsMutation.mutate({ shiftSettings });
  };

  return (
    <section className="space-y-6">
      <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-8 shadow-lg space-y-6">
        <header className="space-y-1">
          <h2 className="text-xl font-bold text-gray-900">
            Login Location Restriction
          </h2>
          <p className="text-sm text-gray-600">
            Control where staff can login from by setting a location and allowed
            radius around your restaurant. Executive (system owner) accounts are
            always allowed from any location.
          </p>
        </header>

        {geofenceQuery.isLoading && (
          <p className="text-sm text-gray-600">
            Loading current location settings...
          </p>
        )}

        {geofenceQuery.isError && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load current settings. You can still save new ones below.
            </p>
          </div>
        )}

        <form onSubmit={handleGeoSubmit} className="space-y-5">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                name="enabled"
                checked={geoForm.enabled}
                onChange={handleGeoChange}
                className="h-4 w-4 rounded border-2 border-gray-300 text-amber-500 focus:ring-amber-500"
              />
              <span className="text-sm font-semibold text-gray-900">
                Enable location restriction for staff login
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1.5fr,1fr]">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Restaurant Location
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-gray-700">
                    Latitude
                  </label>
                  <input
                    type="number"
                    name="lat"
                    step="0.000001"
                    value={geoForm.lat}
                    onChange={handleGeoChange}
                    className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                    placeholder="e.g. 9.012345"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-gray-700">
                    Longitude
                  </label>
                  <input
                    type="number"
                    name="lng"
                    step="0.000001"
                    value={geoForm.lng}
                    onChange={handleGeoChange}
                    className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                    placeholder="e.g. 38.765432"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isRequestingLocation}
                className="inline-flex items-center gap-2 rounded-lg border-2 border-amber-500 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition-all hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isRequestingLocation ? (
                  <>
                    <svg
                      className="h-3 w-3 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Getting your current location...
                  </>
                ) : (
                  <>
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6l4 2m4-2a8 8 0 11-16 0 8 8 0 0116 0z"
                      />
                    </svg>
                    Use my current location
                  </>
                )}
              </button>

              {locationError && (
                <p className="text-xs font-medium text-red-600 mt-1.5">
                  {locationError}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Allowed Radius
              </p>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Radius (meters)
                </label>
                <input
                  type="number"
                  name="radiusMeters"
                  min="0"
                  step="10"
                  value={geoForm.radiusMeters}
                  onChange={handleGeoChange}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
                <p className="text-xs text-gray-500">
                  Example: 200m for inside the building, 500–1000m for the
                  surrounding area.
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-3">
                <p className="text-xs text-gray-600">
                  When enabled, staff must be inside this radius to login using
                  your restaurant code. This helps prevent people logging in
                  from home or outside the restaurant.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saveGeofenceMutation.isPending}
              className="inline-flex items-center justify-center rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {saveGeofenceMutation.isPending ? 'Saving changes...' : 'Save settings'}
            </button>
            <p className="mt-3 text-xs text-gray-600">
              Need QR codes for on-site checklists?{' '}
              <a
                href="/management/qr"
                className="font-semibold text-amber-600 hover:text-amber-700 underline-offset-2 hover:underline"
              >
                Open the QR generator
              </a>{' '}
              to create QR codes that staff can scan at their stations.
            </p>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-8 shadow-lg space-y-5">
        <header className="space-y-1">
          <h2 className="text-xl font-bold text-gray-900">
            Shift Times by Role
          </h2>
          <p className="text-sm text-gray-600">
            Define planned check-in and check-out times per role. These are used
            to calculate late arrivals and absences in attendance reports.
          </p>
        </header>

        {shiftSettingsQuery.isLoading && (
          <p className="text-sm text-gray-600">Loading shift settings...</p>
        )}

        {shiftSettingsQuery.isError && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">
              Could not load shift settings. You can still save new ones below.
            </p>
          </div>
        )}

        {!shiftSettingsQuery.isLoading && (
          <form onSubmit={handleShiftSubmit} className="space-y-4">
            <div className="overflow-x-auto -mx-2 sm:mx-0">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-200 bg-gray-50">
                    <th className="py-2 px-3 font-semibold text-gray-900">
                      Role
                    </th>
                    <th className="py-2 px-3 font-semibold text-gray-900">
                      Planned Check-in (HH:MM)
                    </th>
                    <th className="py-2 px-3 font-semibold text-gray-900">
                      Planned Check-out (HH:MM)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shiftSettings.map((s) => (
                    <tr key={s.role} className="border-b border-gray-100">
                      <td className="py-2 px-3 text-gray-800 font-semibold">
                        {s.role.replace('_', ' ')}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="time"
                          value={s.checkInTime || ''}
                          onChange={(e) =>
                            handleShiftChange(s.role, 'checkInTime', e.target.value)
                          }
                          className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="time"
                          value={s.checkOutTime || ''}
                          onChange={(e) =>
                            handleShiftChange(s.role, 'checkOutTime', e.target.value)
                          }
                          className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saveShiftSettingsMutation.isPending}
                className="inline-flex items-center justify-center rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {saveShiftSettingsMutation.isPending
                  ? 'Saving shift times...'
                  : 'Save shift times'}
              </button>
            </div>
          </form>
        )}
      </section>
    </section>
  );
}

function StaffList({ staffQuery, branchesQuery, createStaffMutation }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (staffQuery.isLoading) {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-8 shadow-lg">
        <div className="flex items-center justify-center py-6 sm:py-8">
          <p className="text-sm text-gray-600">Loading staff...</p>
        </div>
      </div>
    );
  }

  if (staffQuery.isError) {
    return (
      <div className="rounded-3xl border-2 border-red-200 bg-red-50 p-4 sm:p-6">
        <p className="text-sm font-medium text-red-800">Could not load staff. Please try again.</p>
      </div>
    );
  }

  const staff = staffQuery.data || [];

  return (
    <>
      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 lg:p-8 shadow-lg">
        <div className="relative">
          <header className="mb-4 sm:mb-6 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Staff Directory
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Active staff members for this restaurant
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-700 border border-amber-200">
                {staff.length}
              </span>
              <button
                onClick={() => setIsModalOpen(true)}
                className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg flex items-center gap-2"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Member
              </button>
            </div>
          </header>

        <div className="space-y-3">
          {staff.map((member) => (
            <div
              key={member._id || member.id}
              className="group/item rounded-xl border-2 border-gray-200 bg-gray-50 p-5 transition-all duration-200 hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-base text-gray-900">{member.fullName}</p>
                  <p className="mt-1.5 text-sm text-gray-600">
                    {member.role}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-gray-500 mb-2 font-medium">{member.branchName || 'Main branch'}</p>
                  <span
                    className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                      member.isActive
                        ? 'bg-green-100 text-green-700 border border-green-200'
                        : 'bg-gray-200 text-gray-700 border border-gray-300'
                    }`}
                  >
                    {member.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>
          ))}

          {staff.length === 0 && (
            <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
              <p className="text-sm text-gray-500 mb-4">
                No staff members yet. Click the button above to create the first account.
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:bg-amber-600 hover:shadow-lg"
              >
                Add First Member
              </button>
            </div>
          )}
        </div>
      </div>
    </section>

    {isModalOpen && (
      <CreateStaffModal
        branchesQuery={branchesQuery}
        createStaffMutation={createStaffMutation}
        onClose={() => setIsModalOpen(false)}
      />
    )}
    </>
  );
}

function CreateStaffModal({ branchesQuery, createStaffMutation, onClose }) {
  const [form, setForm] = useState({
    fullName: '',
    pin: '',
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
    if (!form.fullName || !form.pin) {
      setError('Name and PIN are required.');
      return;
    }

    const payload = {
      fullName: form.fullName,
      pin: form.pin,
      role: form.role,
      branchName: form.branchName || null,
    };

    createStaffMutation.mutate(payload, {
      onSuccess: () => {
        setForm({
          fullName: '',
          pin: '',
          role: USER_ROLES.WAITER,
          branchName: '',
        });
        onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-full sm:max-w-lg md:max-w-xl rounded-3xl border-2 border-gray-200 bg-white shadow-2xl">
        <div className="p-5 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100">
                <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Create Staff Member
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                  Share the username and password securely with your staff
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2.5">
              <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">
                Full Name
              </label>
              <input
                name="fullName"
                type="text"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                value={form.fullName}
                onChange={handleChange}
                placeholder="John Doe"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">
                PIN
              </label>
              <input
                name="pin"
                type="password"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
                value={form.pin}
                onChange={handleChange}
                placeholder="e.g. 4–6 digit PIN"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">
                Role
              </label>
              <select
                name="role"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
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

            <div className="space-y-2.5">
              <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">
                Branch (optional)
              </label>
              <select
                name="branchName"
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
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
              <p className="text-xs text-gray-500">
                Branch list comes from your restaurant branches configuration
              </p>
            </div>

            {error && (
              <div className="rounded-xl border-2 border-red-300 bg-red-50 px-5 py-4">
                <p className="text-sm font-semibold text-red-800" role="alert">
                  {error}
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border-2 border-gray-300 bg-white px-6 py-4 text-base font-bold text-gray-700 transition-all duration-200 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createStaffMutation.isPending}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-4 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
              >
                {createStaffMutation.isPending ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating...
                  </span>
                ) : (
                  'Create Account'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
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
    <div className="space-y-6">
      <div className="rounded-3xl border-2 border-gray-200 bg-white p-8 shadow-lg">
        <div className="relative">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100">
              <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Daily Operations Templates
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Create persistent task templates that automatically generate daily tasks
              </p>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-3">
            <div className="flex-1 min-w-[160px] space-y-2">
              <label className="block text-sm font-semibold text-gray-900">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              >
                {Object.entries(TASK_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[160px] space-y-2">
              <label className="block text-sm font-semibold text-gray-900">Role Filter</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-3 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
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
    requiresQrScan: false,
    qrDueTime: '',
  });
  const [error, setError] = useState(null);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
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
        requiresQrScan: form.requiresQrScan,
        qrDueTime: form.requiresQrScan ? form.qrDueTime || null : null,
      },
      {
        onSuccess: () => {
          setForm({
            title: '',
            description: '',
            assignedToRole: USER_ROLES.WAITER,
            requiresQrScan: false,
            qrDueTime: '',
          });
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
    <div className="flex justify-center">
      <form className="w-full max-w-full sm:max-w-lg md:max-w-xl space-y-5 border-t-2 border-gray-200 pt-6" onSubmit={handleSubmit}>
        <div className="space-y-2.5">
          <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">Task Title *</label>
          <input
            name="title"
            type="text"
            className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g., Check all tables are clean"
          />
        </div>

        <div className="space-y-2.5">
          <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">Description (optional)</label>
          <textarea
            name="description"
            rows="3"
            className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 resize-none shadow-sm"
            value={form.description}
            onChange={handleChange}
            placeholder="Additional details or instructions"
          />
        </div>

        <div className="space-y-2.5">
          <label className="block text-left text-sm font-bold text-gray-900 uppercase tracking-wide">Assign to Role *</label>
          <select
            name="assignedToRole"
            className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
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

        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-sm font-bold text-gray-900 uppercase tracking-wide">
            <input
              type="checkbox"
              name="requiresQrScan"
              checked={form.requiresQrScan}
              onChange={handleChange}
              className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500"
            />
            Requires QR scan on-site
          </label>
          {form.requiresQrScan && (
            <div className="space-y-1.5">
              <label className="block text-left text-xs font-semibold text-gray-700">
                Optional time to be scanned (HH:MM)
              </label>
              <input
                type="time"
                name="qrDueTime"
                value={form.qrDueTime}
                onChange={handleChange}
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 shadow-sm"
              />
            </div>
          )}
      </div>

        {error && (
          <div className="rounded-xl border-2 border-red-300 bg-red-50 px-5 py-4">
            <p className="text-sm font-semibold text-red-800" role="alert">
              {error}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-8 py-5 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70"
        >
        {createMutation.isPending ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Creating...
          </span>
        ) : (
          'Create Template'
        )}
        </button>
      </form>
    </div>
  );
}

function TemplatesList({ templatesQuery, updateMutation, deleteMutation }) {
  if (templatesQuery.isLoading) {
    return (
      <div className="rounded-3xl border-2 border-gray-200 bg-white p-8 shadow-lg">
        <div className="flex items-center justify-center py-8">
          <p className="text-sm text-gray-600">Loading templates...</p>
        </div>
      </div>
    );
  }

  if (templatesQuery.isError) {
    return (
      <div className="rounded-3xl border-2 border-red-200 bg-red-50 p-6">
        <p className="text-sm font-medium text-red-800">Could not load templates. Please try again.</p>
      </div>
    );
  }

  const templates = templatesQuery.data || [];

  if (templates.length === 0) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center shadow-lg">
        <p className="text-sm text-gray-500">No templates found. Create your first template above.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border-2 border-gray-200 bg-white p-8 shadow-lg">
      <div className="relative">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">
            Active Templates
          </h3>
          <span className="rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-700 border border-amber-200">
            {templates.length}
          </span>
        </div>
        <div className="space-y-3">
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
    requiresQrScan: template.requiresQrScan || false,
    qrDueTime: template.qrDueTime || '',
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
      <div className="rounded-xl border-2 border-gray-200 bg-white p-6 space-y-4 shadow-lg">
        <input
          name="title"
          type="text"
          className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
          value={form.title}
          onChange={handleChange}
          placeholder="Task title"
        />
        <textarea
          name="description"
          rows="2"
          className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 resize-none shadow-sm"
          value={form.description}
          onChange={handleChange}
          placeholder="Description"
        />
        <select
          name="assignedToRole"
          className="w-full rounded-xl border-2 border-gray-300 bg-white px-5 py-4 text-base font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 shadow-sm"
          value={form.assignedToRole}
          onChange={handleChange}
        >
          <option value={USER_ROLES.WAITER}>Waiter</option>
          <option value={USER_ROLES.BARISTA}>Barista</option>
          <option value={USER_ROLES.CHEF}>Chef</option>
          <option value={USER_ROLES.CLEANER}>Cleaner</option>
          <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
        </select>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-900 cursor-pointer">
            <input
              name="isActive"
              type="checkbox"
              checked={form.isActive}
              onChange={handleChange}
              className="h-5 w-5 rounded border-gray-300 bg-white text-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
            Active
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-gray-900 cursor-pointer">
            <input
              name="requiresQrScan"
              type="checkbox"
              checked={form.requiresQrScan}
              onChange={handleChange}
              className="h-5 w-5 rounded border-gray-300 bg-white text-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
            Requires QR scan on-site
          </label>
          {form.requiresQrScan && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Optional time to be scanned (HH:MM)
              </label>
              <input
                type="time"
                name="qrDueTime"
                value={form.qrDueTime}
                onChange={handleChange}
                className="w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 shadow-sm"
              />
            </div>
          )}
        </div>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3.5 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-amber-600 hover:to-amber-700 hover:shadow-xl disabled:opacity-70"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="flex-1 rounded-xl border-2 border-gray-300 bg-white px-4 py-3.5 text-base font-semibold text-gray-700 transition-all duration-200 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group/item rounded-xl border-2 border-gray-200 bg-gray-50 p-5 transition-all duration-200 hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 mb-2">
            <p className="font-bold text-base text-gray-900">{template.title}</p>
            {!template.isActive && (
              <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-bold text-gray-700 border border-gray-300">
                Inactive
              </span>
            )}
          </div>
          {template.description && (
            <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">{template.description}</p>
          )}
          <div className="mt-3 flex items-center gap-2.5 text-xs">
            <span className="rounded-md bg-gray-200 px-3 py-1.5 font-semibold text-gray-700">
              {TASK_CATEGORY_LABELS[template.category]}
            </span>
            <span className="text-gray-400">•</span>
            <span className="font-semibold text-gray-600">{template.assignedToRole}</span>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition-all duration-200 hover:bg-gray-50 hover:border-gray-400"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-all duration-200 hover:bg-red-100 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagementHome;


