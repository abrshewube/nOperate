import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import {
  createStaffMember,
  updateStaffMember,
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
import {
  westernToEthiopianTime,
  ethiopianToWesternTime,
} from '../../utils/dateFormats.js';

function MgIconOverview({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  );
}

function MgIconClipboard({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}

function MgIconUsers({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

function MgIconSettings({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function ManagementHome() {
  const { user, restaurant, token } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');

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
    <section className="mx-auto w-full max-w-4xl xl:max-w-5xl space-y-5 sm:space-y-6 lg:space-y-8">
      <header className="relative overflow-hidden rounded-3xl border-2 border-gray-200 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 px-4 py-5 sm:px-7 sm:py-7 shadow-md shadow-stone-200/40">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-200/30 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-24 w-24 rounded-full bg-stone-200/40 blur-2xl" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-8 rounded-full bg-amber-500" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                Management
              </p>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              {restaurant?.name}
            </h1>
            <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-stone-600">
              <span className="font-medium text-stone-800">{user?.fullName}</span>
              <span className="text-stone-400"> · </span>
              {user?.role?.replace('_', ' ')}
              <span className="text-stone-400"> · </span>
              Supervise operations, staff, and venue settings from one place.
            </p>
            {user?.role === USER_ROLES.SUPERVISOR && (
              <Link
                to="/management/training"
                className="mt-3 inline-flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50/90 px-4 py-2.5 text-sm font-semibold text-amber-900 shadow-sm transition hover:border-amber-400 hover:bg-amber-100/90"
              >
                <span className="text-lg leading-none">📚</span>
                Training studio — courses, lessons &amp; assignments
              </Link>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-amber-200/70 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <MgIconOverview className="h-6 w-6" />
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold uppercase tracking-wide text-stone-500">Today</p>
              <p className="text-sm font-semibold text-stone-800">Control center</p>
            </div>
          </div>
        </div>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-2xl border-2 border-gray-200 bg-gradient-to-r from-stone-50/90 via-white to-amber-50/50 p-1.5 shadow-sm">
        <TabButton id="overview" activeTab={activeTab} onChange={setActiveTab} icon={<MgIconOverview className="h-4 w-4" />}>
          Overview
        </TabButton>
        <TabButton id="daily-operations" activeTab={activeTab} onChange={setActiveTab} icon={<MgIconClipboard className="h-4 w-4" />}>
          <span className="hidden sm:inline">Daily operations</span>
          <span className="sm:hidden">Operations</span>
        </TabButton>
        <TabButton id="staff" activeTab={activeTab} onChange={setActiveTab} icon={<MgIconUsers className="h-4 w-4" />}>
          Staff
        </TabButton>
        <TabButton id="settings" activeTab={activeTab} onChange={setActiveTab} icon={<MgIconSettings className="h-4 w-4" />}>
          Settings
        </TabButton>
      </nav>

      {activeTab === 'overview' && (
        <div className="space-y-5">
          <ManagementOverviewCards />
        </div>
      )}

      {activeTab === 'daily-operations' && (
        <DailyOperationsTab token={token} />
      )}

      {activeTab === 'staff' && (
        <StaffTab
          token={token}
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

function TabButton({ id, activeTab, onChange, icon, children }) {
  const isActive = activeTab === id;
  return (
    <button
      type="button"
      onClick={() => onChange(id)}
      className={`relative inline-flex flex-1 items-center justify-center gap-2 sm:flex-initial rounded-xl px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 ${
        isActive
          ? 'border border-amber-200 bg-white text-amber-800 shadow-md shadow-amber-100'
          : 'border border-transparent text-gray-600 hover:border-stone-200/80 hover:bg-white/80 hover:text-gray-900'
      }`}
    >
      <span className={isActive ? 'text-amber-600' : 'text-gray-400'}>{icon}</span>
      {children}
    </button>
  );
}

function StaffTab({ token, staffQuery, branchesQuery, createStaffMutation }) {
  const queryClient = useQueryClient();
  const shiftSettingsQuery = useQuery({
    queryKey: ['shiftSettings'],
    queryFn: () => fetchShiftSettings(token),
    enabled: Boolean(token),
  });

  const updateStaffMutation = useMutation({
    mutationFn: ({ id, payload }) => updateStaffMember(token, id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
    },
  });

  return (
    <StaffList
      staffQuery={staffQuery}
      branchesQuery={branchesQuery}
      createStaffMutation={createStaffMutation}
      shiftSettingsQuery={shiftSettingsQuery}
      updateStaffMutation={updateStaffMutation}
    />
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

  const [hasSyncedGeofence, setHasSyncedGeofence] = useState(false);
  useEffect(() => {
    if (hasSyncedGeofence || !geofenceQuery.data?.geofence) return;
    const g = geofenceQuery.data.geofence;
    setGeoForm({
      enabled: Boolean(g.enabled),
      lat: g.center?.lat != null ? String(g.center.lat) : '',
      lng: g.center?.lng != null ? String(g.center.lng) : '',
      radiusMeters: g.radiusMeters ?? 200,
    });
    setHasSyncedGeofence(true);
  }, [geofenceQuery.data, hasSyncedGeofence]);

  useEffect(() => {
    const list = shiftSettingsQuery.data?.shiftSettings;
    if (shiftSettingsQuery.data != null && Array.isArray(list)) {
      setShiftSettings(list);
    }
  }, [shiftSettingsQuery.data]);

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

  const [settingsSection, setSettingsSection] = useState('location');

  const navItems = [
    { id: 'location', label: 'Login location restriction', icon: LocationIcon },
    { id: 'shift', label: 'Shift times', icon: ClockIcon },
    { id: 'qr', label: 'QR code management', icon: QrIcon },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border-2 border-gray-200 bg-gradient-to-br from-stone-100/90 via-white to-amber-50/40 px-5 py-5 sm:px-7 sm:py-6 shadow-md shadow-stone-200/30">
        <div className="pointer-events-none absolute -right-10 top-0 h-36 w-36 rounded-full bg-amber-200/20 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-gray-200 bg-white shadow-sm text-stone-800">
              <MgIconSettings className="h-7 w-7" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500">Restaurant settings</p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-gray-900">Venue configuration</h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">
                Login geofence, shift windows, and QR shortcuts. Only affects this location.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Settings sidebar */}
      <nav className="lg:w-60 flex-shrink-0">
        <p className="mb-2 hidden px-1 text-[11px] font-bold uppercase tracking-wide text-stone-500 lg:block">Sections</p>
        <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0 lg:rounded-2xl lg:border lg:border-stone-200/90 lg:bg-white/95 lg:p-2 lg:shadow-md lg:shadow-stone-200/25">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSettingsSection(item.id)}
                className={`flex min-w-[min(100%,12rem)] shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-all lg:min-w-0 lg:w-full ${
                  settingsSection === item.id
                    ? 'border border-amber-300/80 bg-amber-50 text-amber-950 shadow-sm ring-1 ring-amber-200/60'
                    : 'border border-transparent text-stone-700 hover:border-stone-200 hover:bg-stone-50'
                }`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${settingsSection === item.id ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-600'}`}>
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="leading-snug">{item.label}</span>
              </button>
            ))}
        </div>
      </nav>

      {/* Content */}
      <div className="min-w-0 flex-1">
        {settingsSection === 'location' && (
          <SettingsLocationSection
            geoForm={geoForm}
            handleGeoChange={handleGeoChange}
            handleGeoSubmit={handleGeoSubmit}
            handleUseCurrentLocation={handleUseCurrentLocation}
            isRequestingLocation={isRequestingLocation}
            locationError={locationError}
            geofenceQuery={geofenceQuery}
            saveGeofenceMutation={saveGeofenceMutation}
          />
        )}
        {settingsSection === 'shift' && (
          <SettingsShiftSection
            shiftSettings={shiftSettings}
            handleShiftChange={handleShiftChange}
            handleShiftSubmit={handleShiftSubmit}
            shiftSettingsQuery={shiftSettingsQuery}
            saveShiftSettingsMutation={saveShiftSettingsMutation}
          />
        )}
        {settingsSection === 'qr' && <SettingsQrSection />}
      </div>
      </div>
    </div>
  );
}

function LocationIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}
function ClockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}
function QrIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
    </svg>
  );
}

function SettingsLocationSection({
  geoForm,
  handleGeoChange,
  handleGeoSubmit,
  handleUseCurrentLocation,
  isRequestingLocation,
  locationError,
  geofenceQuery,
  saveGeofenceMutation,
}) {
  return (
    <section className="space-y-6 rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-md shadow-stone-200/30 sm:p-7">
      <header className="flex gap-4 border-b border-stone-100 pb-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
          <LocationIcon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-900">Login location restriction</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            Control where staff can log in with a map pin and radius. Executive and supervisor accounts are not restricted.
          </p>
        </div>
      </header>
      {geofenceQuery.isLoading && <p className="text-sm text-gray-500">Loading location settings…</p>}
      {geofenceQuery.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm font-medium text-red-800">Could not load settings. You can still save new ones below.</p>
        </div>
      )}
      <form onSubmit={handleGeoSubmit} className="space-y-4">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="enabled" checked={geoForm.enabled} onChange={handleGeoChange} className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500" />
          <span className="text-sm font-semibold text-gray-900">Enable location restriction for staff login</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-[1.5fr,1fr]">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Restaurant location</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">Latitude</label>
                <input type="number" name="lat" step="0.000001" value={geoForm.lat} onChange={handleGeoChange} placeholder="e.g. 9.012345" className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">Longitude</label>
                <input type="number" name="lng" step="0.000001" value={geoForm.lng} onChange={handleGeoChange} placeholder="e.g. 38.765432" className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none" />
              </div>
            </div>
            <button type="button" onClick={handleUseCurrentLocation} disabled={isRequestingLocation} className="inline-flex items-center gap-2 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-70 transition-colors">
              {isRequestingLocation ? <><svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg> Getting location…</> : <><LocationIcon className="h-3.5 w-3.5" /> Use my current location</>}
            </button>
            {geoForm.lat !== '' && geoForm.lng !== '' && !Number.isNaN(Number(geoForm.lat)) && !Number.isNaN(Number(geoForm.lng)) && (
              <p className="text-xs">
                <a
                  href={`https://www.google.com/maps?q=${encodeURIComponent(geoForm.lat)},${encodeURIComponent(geoForm.lng)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-amber-700 underline decoration-amber-300 underline-offset-2 hover:text-amber-900"
                >
                  Open saved pin in Google Maps
                </a>
                <span className="text-stone-500"> — confirm it matches your real building.</span>
              </p>
            )}
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2.5 text-xs leading-relaxed text-amber-950">
              <strong className="font-semibold">Important:</strong> staff GPS is compared to this pin. If someone is at the restaurant but login says “outside radius” by kilometres, the numbers here are wrong — stand at the venue, tap “Use my current location”, then Save (radius does not fix a wrong pin).
            </div>
            {locationError && <p className="text-xs font-medium text-red-600">{locationError}</p>}
          </div>
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Allowed radius</p>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-700">Radius (m)</label>
              <input type="number" name="radiusMeters" min="0" step="10" value={geoForm.radiusMeters} onChange={handleGeoChange} className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none" />
              <p className="text-xs text-gray-500">e.g. 200m for on-site, 500–1000m for surrounding area.</p>
            </div>
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/80 p-3">
              <p className="text-xs text-gray-600">When enabled, staff must be within this radius to log in.</p>
            </div>
          </div>
        </div>
        <div className="pt-1">
          <button type="submit" disabled={saveGeofenceMutation.isPending} className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70 transition-all">
            {saveGeofenceMutation.isPending ? 'Saving…' : 'Save location settings'}
          </button>
        </div>
      </form>
    </section>
  );
}

function SettingsShiftSection({
  shiftSettings,
  handleShiftChange,
  handleShiftSubmit,
  shiftSettingsQuery,
  saveShiftSettingsMutation,
}) {
  return (
    <section className="space-y-6 rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-md shadow-stone-200/30 sm:p-7">
      <header className="flex gap-4 border-b border-stone-100 pb-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700 ring-1 ring-violet-100">
          <ClockIcon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-900">Shift times by role</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            Default planned check-in and check-out per role. Displayed in Ethiopian time (6 hours behind Western). Individual staff can override in the Staff tab.
          </p>
        </div>
      </header>

        {shiftSettingsQuery.isLoading && <p className="text-sm text-stone-500">Loading shift settings…</p>}
        {shiftSettingsQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-medium text-red-800">Could not load shift settings. You can still save below.</p>
          </div>
        )}
        {!shiftSettingsQuery.isLoading && (
          <form onSubmit={handleShiftSubmit} className="space-y-5">
            <div className="overflow-hidden rounded-2xl border-2 border-gray-200 bg-stone-50/50">
              <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-white">
                    <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wide text-stone-500">Role</th>
                    <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wide text-stone-500">Check-in</th>
                    <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wide text-stone-500">Check-out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 bg-white">
                  {shiftSettings.map((s) => (
                    <tr key={s.role} className="hover:bg-amber-50/30">
                      <td className="py-3 px-4 font-semibold capitalize text-stone-800">{s.role.replace('_', ' ')}</td>
                      <td className="py-3 px-4">
                        <input
                          type="time"
                          value={westernToEthiopianTime(s.checkInTime || '')}
                          onChange={(e) => handleShiftChange(s.role, 'checkInTime', ethiopianToWesternTime(e.target.value))}
                          className="w-full min-w-[7rem] rounded-xl border-2 border-gray-200 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                          aria-label={`Check-in time Ethiopian for ${s.role}`}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="time"
                          value={westernToEthiopianTime(s.checkOutTime || '')}
                          onChange={(e) => handleShiftChange(s.role, 'checkOutTime', ethiopianToWesternTime(e.target.value))}
                          className="w-full min-w-[7rem] rounded-xl border-2 border-gray-200 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                          aria-label={`Check-out time Ethiopian for ${s.role}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-4">
              <button type="submit" disabled={saveShiftSettingsMutation.isPending} className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70 transition-all">
                {saveShiftSettingsMutation.isPending ? 'Saving…' : 'Save shift times'}
              </button>
              <span className="text-xs text-stone-500">Defaults for attendance; use Staff → Shift override for per-person times.</span>
            </div>
          </form>
        )}
    </section>
  );
}

function SettingsQrSection() {
  return (
    <section className="space-y-6 rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-md shadow-stone-200/30 sm:p-7">
      <header className="flex gap-4 border-b border-stone-100 pb-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-800 ring-1 ring-amber-100">
          <QrIcon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-900">QR code management</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            Generate printable codes for on-site task checks. Staff scan at stations to complete daily operations.
          </p>
        </div>
      </header>
      <div className="rounded-2xl border border-dashed border-amber-300/80 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 px-6 py-10 text-center shadow-inner">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-amber-100">
          <QrIcon className="h-11 w-11 text-amber-600" />
        </div>
        <p className="mx-auto mb-6 max-w-md text-sm leading-relaxed text-stone-700">
          Create QR codes for tasks that require location verification. Download or print for your team.
        </p>
        <Link
          to="/management/qr"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/30 transition hover:from-amber-600 hover:to-amber-700"
        >
          <QrIcon className="h-5 w-5" />
          Open QR generator
        </Link>
      </div>
    </section>
  );
}

function getRoleShiftSettings(role, shiftSettings) {
  const list = shiftSettings || [];
  return (
    list.find((s) => s.role === role) || {
      role,
      checkInTime: '',
      checkOutTime: '',
    }
  );
}

function getEffectiveShift(member, roleDefaults) {
  const ov = member.shiftTimeOverride || {};
  const inT = ov.checkInTime?.trim()
    ? ov.checkInTime.trim()
    : roleDefaults.checkInTime;
  const outT = ov.checkOutTime?.trim()
    ? ov.checkOutTime.trim()
    : roleDefaults.checkOutTime;
  const hasCustom = Boolean(
    ov.checkInTime?.trim() || ov.checkOutTime?.trim(),
  );
  return { inT, outT, hasCustom };
}

function formatEthiopianShiftCell(western) {
  if (!western || !String(western).trim()) return '—';
  return westernToEthiopianTime(String(western).trim());
}

function EditStaffShiftModal({
  member,
  shiftSettings,
  onClose,
  updateStaffMutation,
}) {
  const roleDefaults = getRoleShiftSettings(member.role, shiftSettings);
  const [checkInEth, setCheckInEth] = useState('');
  const [checkOutEth, setCheckOutEth] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const ov = member.shiftTimeOverride || {};
    setCheckInEth(
      ov.checkInTime?.trim()
        ? westernToEthiopianTime(ov.checkInTime.trim())
        : '',
    );
    setCheckOutEth(
      ov.checkOutTime?.trim()
        ? westernToEthiopianTime(ov.checkOutTime.trim())
        : '',
    );
    setError(null);
  }, [member]);

  const inputClass =
    'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all';
  const labelClass =
    'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  const defaultInEth = roleDefaults.checkInTime
    ? westernToEthiopianTime(roleDefaults.checkInTime)
    : '';
  const defaultOutEth = roleDefaults.checkOutTime
    ? westernToEthiopianTime(roleDefaults.checkOutTime)
    : '';

  const handleSubmit = (event) => {
    event.preventDefault();
    setError(null);
    const payload = {
      shiftTimeOverride: {
        checkInTime: checkInEth.trim()
          ? ethiopianToWesternTime(checkInEth)
          : '',
        checkOutTime: checkOutEth.trim()
          ? ethiopianToWesternTime(checkOutEth)
          : '',
      },
    };
    const id = member._id || member.id;
    updateStaffMutation.mutate(
      { id, payload },
      {
        onSuccess: () => onClose(),
        onError: (mutationError) => {
          setError(
            mutationError?.response?.data?.message ||
              'Could not save shift times.',
          );
        },
      },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="edit-shift-title"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 id="edit-shift-title" className="text-lg font-bold text-gray-900">
            Shift times for {member.fullName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form className="space-y-4 p-5" onSubmit={handleSubmit}>
          <p className="text-sm leading-relaxed text-stone-600">
            Times are shown in Ethiopian time (same as Settings). Leave a field empty to use the{' '}
            <span className="font-semibold text-stone-800">role default</span> for that field.
          </p>
          <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/80 px-4 py-3 text-xs text-stone-600">
            <p className="font-semibold text-stone-800">Role defaults ({member.role?.replace('_', ' ')})</p>
            <p className="mt-1">
              Check-in: {defaultInEth || '—'} · Check-out: {defaultOutEth || '—'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className={labelClass} htmlFor="staff-shift-in">
              Custom check-in (optional)
            </label>
            <input
              id="staff-shift-in"
              type="time"
              className={inputClass}
              value={checkInEth}
              onChange={(e) => {
                setCheckInEth(e.target.value);
                setError(null);
              }}
              aria-label="Custom check-in Ethiopian time"
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass} htmlFor="staff-shift-out">
              Custom check-out (optional)
            </label>
            <input
              id="staff-shift-out"
              type="time"
              className={inputClass}
              value={checkOutEth}
              onChange={(e) => {
                setCheckOutEth(e.target.value);
                setError(null);
              }}
              aria-label="Custom check-out Ethiopian time"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm font-medium text-red-800" role="alert">
                {error}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateStaffMutation.isPending}
              className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition-all hover:from-amber-600 hover:to-amber-700 disabled:opacity-70"
            >
              {updateStaffMutation.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StaffList({
  staffQuery,
  branchesQuery,
  createStaffMutation,
  shiftSettingsQuery,
  updateStaffMutation,
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingShiftMember, setEditingShiftMember] = useState(null);

  if (staffQuery.isLoading) {
    return (
      <div className="flex min-h-[14rem] items-center justify-center rounded-3xl border-2 border-gray-200 bg-white p-8 shadow-md shadow-stone-200/30">
        <p className="text-sm text-stone-500">Loading team…</p>
      </div>
    );
  }

  if (staffQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
        <p className="text-sm font-medium text-red-800">Could not load staff. Please try again.</p>
      </div>
    );
  }

  const staff = staffQuery.data || [];

  return (
    <>
      <section className="overflow-hidden rounded-3xl border-2 border-gray-200 bg-white shadow-md shadow-stone-200/30">
        <div className="relative border-b border-stone-100 bg-gradient-to-br from-amber-50/80 via-white to-stone-50 px-5 py-6 sm:px-8 sm:py-7">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-200/25 blur-2xl" aria-hidden />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-white shadow-sm text-amber-800">
                <MgIconUsers className="h-7 w-7" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500">Staff</p>
                <h2 className="mt-0.5 text-xl font-bold tracking-tight text-gray-900">Team directory</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-stone-600">
                  PIN accounts by role and branch. Planned shift times default by role (Settings); you can set per-person overrides here.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-gray-200 bg-white/90 px-4 py-2 text-sm font-bold text-stone-800 shadow-sm">
                <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">Total</span>
                {staff.length}
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:from-amber-600 hover:to-amber-700"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add member
              </button>
            </div>
          </div>
        </div>

        <div className="divide-y divide-stone-100">
          {staff.map((member) => {
            const roleDefaults = getRoleShiftSettings(
              member.role,
              shiftSettingsQuery.data?.shiftSettings,
            );
            const effective = getEffectiveShift(member, roleDefaults);
            return (
            <div
              key={member._id || member.id}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-amber-50/40 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-8"
            >
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-amber-50 text-sm font-bold text-amber-900 ring-2 ring-white shadow-sm">
                  {(member.fullName || '?').charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-stone-900">{member.fullName}</p>
                  <p className="text-xs text-stone-500">
                    <span className="capitalize">{member.role?.replace('_', ' ')}</span>
                    <span className="text-stone-300"> · </span>
                    {member.branchName || 'Main branch'}
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    <span className="font-medium text-stone-700">Planned (Ethiopian): </span>
                    {effective.inT || effective.outT ? (
                      <>
                        {formatEthiopianShiftCell(effective.inT)} – {formatEthiopianShiftCell(effective.outT)}
                        {effective.hasCustom ? (
                          <span className="ml-1.5 font-semibold text-amber-800">(custom)</span>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-stone-500">Not set (configure role in Settings)</span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setEditingShiftMember(member)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-violet-900 transition hover:bg-violet-100"
                >
                  Shift override
                </button>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
                    member.isActive
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-2 border-gray-200 bg-stone-100 text-stone-600'
                  }`}
                >
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            );
          })}

          {staff.length === 0 && (
            <div className="px-5 py-14 text-center sm:px-8">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                <MgIconUsers className="h-8 w-8" />
              </div>
              <p className="text-sm font-medium text-stone-700">No team members yet</p>
              <p className="mt-1 text-sm text-stone-500">Add your first account to get started.</p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:from-amber-600 hover:to-amber-700"
              >
                Add first member
              </button>
            </div>
          )}
        </div>
      </section>

    {isModalOpen && (
      <CreateStaffModal
        branchesQuery={branchesQuery}
        createStaffMutation={createStaffMutation}
        onClose={() => setIsModalOpen(false)}
      />
    )}
    {editingShiftMember && (
      <EditStaffShiftModal
        member={editingShiftMember}
        shiftSettings={shiftSettingsQuery.data?.shiftSettings || []}
        onClose={() => setEditingShiftMember(null)}
        updateStaffMutation={updateStaffMutation}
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

  const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="text-lg font-bold text-gray-900">Create staff member</h2>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors" aria-label="Close">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form className="p-5 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label className={labelClass}>Full name</label>
            <input name="fullName" type="text" className={inputClass} value={form.fullName} onChange={handleChange} placeholder="e.g. John Doe" />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>PIN</label>
            <input name="pin" type="password" className={inputClass} value={form.pin} onChange={handleChange} placeholder="4–6 digits" />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Role</label>
            <select name="role" className={inputClass} value={form.role} onChange={handleChange}>
              <option value={USER_ROLES.WAITER}>Waiter / Waitress</option>
              <option value={USER_ROLES.BARISTA}>Barista</option>
              <option value={USER_ROLES.CHEF}>Chef / Kitchen Staff</option>
              <option value={USER_ROLES.CLEANER}>Cleaner / Janitor</option>
              <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
              <option value={USER_ROLES.INVENTORY_MANAGER}>Inventory Manager</option>
              <option value={USER_ROLES.SUPERVISOR}>Supervisor</option>
              <option value={USER_ROLES.RESTAURANT_MANAGER}>Restaurant Manager</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>Branch (optional)</label>
            <select name="branchName" className={inputClass} value={form.branchName} onChange={handleChange}>
              <option value="">Main branch</option>
              {branches.map((branch) => (
                <option key={branch._id || branch.id} value={branch.name}>{branch.name}</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm font-medium text-red-800" role="alert">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={createStaffMutation.isPending} className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70 transition-all">
              {createStaffMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating…
                </span>
              ) : (
                'Create account'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DailyOperationsTab({ token }) {
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState(TASK_CATEGORIES.OPENING);
  const [selectedRole, setSelectedRole] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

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

  const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl border-2 border-gray-200 bg-white shadow-md shadow-stone-200/30">
        <div className="relative border-b border-stone-100 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 px-5 py-6 sm:px-8 sm:py-7">
          <div className="pointer-events-none absolute -left-6 -top-10 h-36 w-36 rounded-full bg-amber-200/30 blur-3xl" aria-hidden />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-white shadow-sm text-amber-800">
                <MgIconClipboard className="h-7 w-7" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500">Checklists</p>
                <h2 className="mt-0.5 text-xl font-bold tracking-tight text-gray-900">Daily operations</h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-600">
                  Templates become recurring tasks by segment and role. Enable QR in a template, then print codes from Settings → QR.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="border-b border-stone-100 bg-stone-50/60 px-5 py-5 sm:px-8">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-stone-500">Filter and create</p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid w-full gap-4 sm:grid-cols-2 lg:max-w-xl">
              <div className="space-y-1.5">
                <label className={labelClass}>Segment</label>
                <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className={inputClass}>
                  {Object.entries(TASK_CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Role</label>
                <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className={inputClass}>
                  <option value="">All roles</option>
                  <option value={USER_ROLES.WAITER}>Waiter</option>
                  <option value={USER_ROLES.BARISTA}>Barista</option>
                  <option value={USER_ROLES.CHEF}>Chef</option>
                  <option value={USER_ROLES.CLEANER}>Cleaner</option>
                  <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:from-amber-600 hover:to-amber-700 lg:w-auto"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New template
            </button>
          </div>
        </div>
      </div>

      <TemplatesList templatesQuery={templatesQuery} updateMutation={updateMutation} deleteMutation={deleteMutation} />

      {isCreateModalOpen && (
        <CreateTemplateModal
          createMutation={createMutation}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
}

function CreateTemplateModal({ createMutation, onClose, onSuccess }) {
  const [category, setCategory] = useState(TASK_CATEGORIES.OPENING);
  const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 rounded-t-3xl">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Daily operations templates</h2>
            <p className="mt-0.5 text-sm text-gray-600">Task templates that generate daily tasks for your team.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors" aria-label="Close">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-5">
          <div className="mb-4 space-y-1">
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {Object.entries(TASK_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <CreateTemplateForm category={category} createMutation={createMutation} onSuccess={onSuccess} />
        </div>
      </div>
    </div>
  );
}

function CreateTemplateForm({ category, createMutation, onSuccess }) {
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
          onSuccess?.();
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

  const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  return (
    <form className="w-full space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <label className={labelClass}>Task title *</label>
        <input name="title" type="text" className={inputClass} value={form.title} onChange={handleChange} placeholder="e.g. Check all tables are clean" />
      </div>
      <div className="space-y-1.5">
        <label className={labelClass}>Description (optional)</label>
        <textarea name="description" rows="2" className={inputClass + ' resize-none'} value={form.description} onChange={handleChange} placeholder="Extra instructions" />
      </div>
      <div className="space-y-1.5">
        <label className={labelClass}>Assign to role *</label>
        <select name="assignedToRole" className={inputClass} value={form.assignedToRole} onChange={handleChange}>
          <option value={USER_ROLES.WAITER}>Waiter / Waitress</option>
          <option value={USER_ROLES.BARISTA}>Barista</option>
          <option value={USER_ROLES.CHEF}>Chef / Kitchen Staff</option>
          <option value={USER_ROLES.CLEANER}>Cleaner / Janitor</option>
          <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
        </select>
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="requiresQrScan" checked={form.requiresQrScan} onChange={handleChange} className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500" />
          <span className="text-sm font-semibold text-gray-900">Requires QR scan on-site</span>
        </label>
        {form.requiresQrScan && (
          <div className="space-y-1">
            <label className={labelClass}>Optional scan time (HH:MM)</label>
            <input type="time" name="qrDueTime" value={form.qrDueTime} onChange={handleChange} className={inputClass} />
          </div>
        )}
      </div>
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm font-medium text-red-800" role="alert">{error}</p>
        </div>
      )}
      <button type="submit" disabled={createMutation.isPending} className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70 transition-all">
        {createMutation.isPending ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
            Creating…
          </span>
        ) : (
          'Create template'
        )}
      </button>
    </form>
  );
}

function TemplatesList({ templatesQuery, updateMutation, deleteMutation }) {
  if (templatesQuery.isLoading) {
    return (
      <div className="flex min-h-[12rem] items-center justify-center rounded-3xl border-2 border-gray-200 bg-white p-8 shadow-md shadow-stone-200/30">
        <p className="text-sm text-stone-500">Loading templates…</p>
      </div>
    );
  }

  if (templatesQuery.isError) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 shadow-sm">
        <p className="text-sm font-medium text-red-800">Could not load templates. Please try again.</p>
      </div>
    );
  }

  const templates = templatesQuery.data || [];

  if (templates.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-stone-300 bg-gradient-to-b from-stone-50/80 to-white px-6 py-14 text-center shadow-inner">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-gray-200 bg-white text-stone-400 shadow-sm">
          <MgIconClipboard className="h-7 w-7" />
        </div>
        <p className="text-sm font-semibold text-stone-800">No templates for this filter</p>
        <p className="mt-1 text-sm text-stone-500">Change segment or role, or create a new template.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border-2 border-gray-200 bg-white p-5 shadow-md shadow-stone-200/30 sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h3 className="text-lg font-bold text-stone-900">Templates</h3>
          <p className="text-xs text-stone-500">Matching your current filters</p>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">{templates.length} shown</span>
      </div>
      <div className="space-y-3">
        {templates.map((template) => (
          <TemplateItem key={template._id || template.id} template={template} updateMutation={updateMutation} deleteMutation={deleteMutation} />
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

  const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  if (isEditing) {
    return (
      <div className="rounded-2xl border-2 border-gray-200 bg-white p-5 shadow-md ring-1 ring-stone-100 space-y-3">
        <div className="space-y-1">
          <label className={labelClass}>Title</label>
          <input name="title" type="text" className={inputClass} value={form.title} onChange={handleChange} placeholder="Task title" />
        </div>
        <div className="space-y-1">
          <label className={labelClass}>Description</label>
          <textarea name="description" rows="2" className={inputClass + ' resize-none'} value={form.description} onChange={handleChange} placeholder="Description" />
        </div>
        <div className="space-y-1">
          <label className={labelClass}>Role</label>
          <select name="assignedToRole" className={inputClass} value={form.assignedToRole} onChange={handleChange}>
            <option value={USER_ROLES.WAITER}>Waiter</option>
            <option value={USER_ROLES.BARISTA}>Barista</option>
            <option value={USER_ROLES.CHEF}>Chef</option>
            <option value={USER_ROLES.CLEANER}>Cleaner</option>
            <option value={USER_ROLES.KITCHEN_MANAGER}>Kitchen Manager</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-900">
            <input name="isActive" type="checkbox" checked={form.isActive} onChange={handleChange} className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500" />
            Active
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-900">
            <input name="requiresQrScan" type="checkbox" checked={form.requiresQrScan} onChange={handleChange} className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500" />
            Requires QR scan
          </label>
          {form.requiresQrScan && (
            <div className="space-y-1">
              <label className={labelClass}>Scan time (HH:MM)</label>
              <input type="time" name="qrDueTime" value={form.qrDueTime} onChange={handleChange} className={inputClass} />
            </div>
          )}
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={handleSave} disabled={updateMutation.isPending} className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70">
            Save
          </button>
          <button type="button" onClick={() => setIsEditing(false)} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative overflow-hidden rounded-2xl border-2 border-gray-200 bg-gradient-to-br from-white to-stone-50/50 p-4 shadow-sm transition-all hover:border-amber-200/80 hover:shadow-md sm:p-5">
      <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-amber-400 to-amber-600 opacity-90" aria-hidden />
      <div className="flex flex-col gap-4 pl-3 sm:flex-row sm:items-start sm:justify-between sm:pl-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <p className="font-bold text-stone-900">{template.title}</p>
            {!template.isActive && (
              <span className="rounded-full border-2 border-gray-200 bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-stone-600">
                Inactive
              </span>
            )}
            {template.requiresQrScan && (
              <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-800">
                QR
              </span>
            )}
          </div>
          {template.description && <p className="text-sm leading-relaxed text-stone-600">{template.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-lg border-2 border-gray-200 bg-white px-2.5 py-1 font-semibold text-stone-700 shadow-sm">
              {TASK_CATEGORY_LABELS[template.category]}
            </span>
            <span className="text-stone-300">·</span>
            <span className="font-medium capitalize text-stone-700">{template.assignedToRole?.replace('_', ' ')}</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="rounded-xl border-2 border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-stone-800 shadow-sm transition hover:border-amber-300 hover:bg-amber-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 transition hover:bg-red-100 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagementHome;


