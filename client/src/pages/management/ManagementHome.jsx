import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
import {
  westernToEthiopianTime,
  ethiopianToWesternTime,
} from '../../utils/dateFormats.js';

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
    <section className="space-y-5 sm:space-y-6 lg:space-y-8">
      <header className="rounded-3xl border border-transparent bg-gradient-to-r from-amber-50 via-white to-amber-50 px-4 py-5 sm:px-6 sm:py-6 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-8 rounded-full bg-amber-500" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                Management
              </p>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              {restaurant?.name}
            </h1>
            <p className="text-xs sm:text-sm text-gray-600">
              <span className="font-medium text-gray-800">{user?.fullName}</span>
              <span className="text-gray-400"> · </span>
              {user?.role?.replace('_', ' ')}
            </p>
          </div>
        </div>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-amber-50 p-1.5 border border-amber-100 shadow-sm">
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
        <div className="space-y-5">
          <ManagementOverviewCards />
          <div className="rounded-2xl border border-gray-200 bg-white/80 px-4 py-3 shadow-sm">
            <a
              href="/management/attendance"
              className="text-sm font-semibold text-amber-600 hover:text-amber-700 transition-colors inline-flex items-center gap-1.5"
            >
              View staff attendance analytics
              <span aria-hidden>→</span>
            </a>
          </div>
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
      className={`relative flex-1 sm:flex-initial rounded-xl px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 ${
        isActive
          ? 'bg-white text-amber-700 shadow-md shadow-amber-100 border border-amber-200'
          : 'text-gray-600 hover:text-gray-900 hover:bg-white/70 border border-transparent'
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
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Settings sidebar */}
      <nav className="lg:w-56 flex-shrink-0">
        <div className="rounded-3xl border border-gray-200 bg-white/95 shadow-lg shadow-gray-200/50 backdrop-blur overflow-hidden">
          <div className="p-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSettingsSection(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-all ${
                  settingsSection === item.id
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/25'
                    : 'text-gray-700 hover:bg-amber-50 hover:text-amber-800'
                }`}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="flex-1 min-w-0">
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
    <section className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50 backdrop-blur space-y-5">
      <header className="space-y-1">
        <h2 className="text-lg font-bold text-gray-900">Login location restriction</h2>
        <p className="text-sm text-gray-600">Control where staff can log in by setting a location and radius. Executive accounts can log in from any location.</p>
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
    <section className="space-y-6">
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50 backdrop-blur">
        <header className="space-y-1">
          <h2 className="text-lg font-bold text-gray-900">Shift times by role</h2>
          <p className="text-sm text-gray-600">Planned check-in and check-out per role. Times are in Ethiopian format (6 hours behind Western).</p>
        </header>

        {shiftSettingsQuery.isLoading && <p className="text-sm text-gray-500">Loading shift settings…</p>}
        {shiftSettingsQuery.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-medium text-red-800">Could not load shift settings. You can still save below.</p>
          </div>
        )}
        {!shiftSettingsQuery.isLoading && (
          <form onSubmit={handleShiftSubmit} className="space-y-4">
            <div className="overflow-x-auto -mx-1 sm:mx-0">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80">
                    <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wide text-gray-600">Role</th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wide text-gray-600">Check-in (Ethiopian time)</th>
                    <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wide text-gray-600">Check-out (Ethiopian time)</th>
                  </tr>
                </thead>
                <tbody>
                  {shiftSettings.map((s) => (
                    <tr key={s.role} className="border-b border-gray-100">
                      <td className="py-2 px-3 font-medium text-gray-800">{s.role.replace('_', ' ')}</td>
                      <td className="py-2 px-3">
                        <input
                          type="time"
                          value={westernToEthiopianTime(s.checkInTime || '')}
                          onChange={(e) => handleShiftChange(s.role, 'checkInTime', ethiopianToWesternTime(e.target.value))}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none"
                          aria-label={`Check-in time Ethiopian for ${s.role}`}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="time"
                          value={westernToEthiopianTime(s.checkOutTime || '')}
                          onChange={(e) => handleShiftChange(s.role, 'checkOutTime', ethiopianToWesternTime(e.target.value))}
                          className="w-full rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none"
                          aria-label={`Check-out time Ethiopian for ${s.role}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pt-1">
              <button type="submit" disabled={saveShiftSettingsMutation.isPending} className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 disabled:opacity-70 transition-all">
                {saveShiftSettingsMutation.isPending ? 'Saving…' : 'Save shift times'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function SettingsQrSection() {
  return (
    <section className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-8 shadow-lg shadow-gray-200/50 backdrop-blur">
      <header className="space-y-1 mb-6">
        <h2 className="text-lg font-bold text-gray-900">QR code management</h2>
        <p className="text-sm text-gray-600">Generate and manage QR codes for on-site task verification. Staff scan these at stations to complete daily operations.</p>
      </header>
      <div className="rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/50 p-8 text-center">
        <div className="flex justify-center mb-4">
          <div className="rounded-2xl bg-white p-4 shadow-inner">
            <QrIcon className="h-16 w-16 text-amber-600" />
          </div>
        </div>
        <p className="text-sm text-gray-700 mb-4 max-w-md mx-auto">Create QR codes for tasks that require location verification. Download and print them for your team.</p>
        <Link to="/management/qr" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 transition-all">
          <QrIcon className="h-5 w-5" />
          Open QR generator
        </Link>
      </div>
    </section>
  );
}

function StaffList({ staffQuery, branchesQuery, createStaffMutation }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (staffQuery.isLoading) {
    return (
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-8 shadow-[0_18px_45px_rgba(15,23,42,0.08)] flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading staff…</p>
      </div>
    );
  }

  if (staffQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-medium text-red-800">Could not load staff. Please try again.</p>
      </div>
    );
  }

  const staff = staffQuery.data || [];

  return (
    <>
      <section className="rounded-3xl border border-gray-200 bg-white/95 p-4 sm:p-6 lg:p-8 shadow-[0_18px_45px_rgba(15,23,42,0.08)] backdrop-blur">
        <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Staff directory</h2>
            <p className="mt-0.5 text-xs text-gray-500">Active staff for this restaurant</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-800">
              {staff.length}
            </span>
            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 transition-all"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add member
            </button>
          </div>
        </header>

        <div className="space-y-2">
          {staff.map((member) => (
            <div
              key={member._id || member.id}
              className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-gray-50/80 px-4 py-3 transition-all hover:border-amber-200 hover:bg-amber-50/40"
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-800">
                {(member.fullName || '?').charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900">{member.fullName}</p>
                <p className="text-xs text-gray-500">{member.role?.replace('_', ' ')} · {member.branchName || 'Main'}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                  member.isActive
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    : 'bg-gray-200 text-gray-600 border border-gray-300'
                }`}
              >
                {member.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}

          {staff.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/80 py-12 text-center">
              <p className="text-sm text-gray-500 mb-4">No staff yet. Add the first member.</p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:from-amber-600 hover:to-amber-700 transition-all"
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
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50 backdrop-blur">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[140px] space-y-1">
              <label className={labelClass}>Category</label>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className={inputClass}>
                {Object.entries(TASK_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div className="min-w-[140px] space-y-1">
              <label className={labelClass}>Role filter</label>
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
            className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 transition-all inline-flex items-center gap-2"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create template
          </button>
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
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-8 shadow-lg shadow-gray-200/50 backdrop-blur">
        <div className="flex items-center justify-center py-8">
          <p className="text-sm text-gray-500">Loading templates…</p>
        </div>
      </div>
    );
  }

  if (templatesQuery.isError) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm font-medium text-red-800">Could not load templates. Please try again.</p>
      </div>
    );
  }

  const templates = templatesQuery.data || [];

  if (templates.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50/80 p-10 text-center">
        <p className="text-sm text-gray-500">No templates yet. Create your first template above.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50 backdrop-blur">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">Active templates</h3>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200">{templates.length}</span>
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
      <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3 shadow-lg">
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
    <div className="rounded-2xl border border-gray-200 bg-gray-50/80 p-4 transition-all hover:border-amber-200 hover:bg-amber-50/30 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="font-bold text-gray-900">{template.title}</p>
            {!template.isActive && <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-[10px] font-bold text-gray-600 uppercase">Inactive</span>}
          </div>
          {template.description && <p className="text-sm text-gray-600 leading-snug">{template.description}</p>}
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="rounded-md bg-gray-200/80 px-2 py-1 font-semibold text-gray-700">{TASK_CATEGORY_LABELS[template.category]}</span>
            <span className="text-gray-400">·</span>
            <span className="font-medium text-gray-600">{template.assignedToRole}</span>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button type="button" onClick={() => setIsEditing(true)} className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
            Edit
          </button>
          <button type="button" onClick={handleDelete} disabled={deleteMutation.isPending} className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagementHome;


