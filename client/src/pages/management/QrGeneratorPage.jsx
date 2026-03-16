import { useMemo, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth.js';
import { USER_ROLES } from '../../constants/roles.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';
import { apiClient } from '../../services/apiClient.js';

function QrGeneratorPage() {
  const { restaurant, token } = useAuth();
  const [role, setRole] = useState('');
  const [category, setCategory] = useState(TASK_CATEGORIES.OPENING);
  const [search, setSearch] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [savedQrs, setSavedQrs] = useState([]);

  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/qr/task/`
      : '/qr/task/';

  const { data: tasksData } = useQuery({
    queryKey: ['qrTasks', role, category],
    queryFn: async () => {
      if (!token || !role || !category) return { items: [] };
      const res = await apiClient.get('/tasks/management', {
        headers: { Authorization: `Bearer ${token}` },
        params: { role, category },
      });
      return res.data;
    },
    enabled: Boolean(token && role && category),
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !restaurant?.code) return;
    try {
      const raw = window.localStorage.getItem(
        `qr_history_${restaurant.code}`,
      );
      if (raw) {
        setSavedQrs(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
  }, [restaurant?.code]);

  const tasks = (tasksData?.items || []).filter((t) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(term) ||
      (t.assigneeName || '').toLowerCase().includes(term)
    );
  });

  const qrUrl = useMemo(
    () => (selectedTaskId ? `${baseUrl}${selectedTaskId}` : ''),
    [baseUrl, selectedTaskId],
  );

  const qrImgSrc = qrUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
        qrUrl,
      )}`
    : '';

  const handleSaveQr = () => {
    if (!qrUrl || !selectedTaskId || !restaurant?.code) return;
    const task = tasks.find((t) => t.id === selectedTaskId);
    const entry = {
      id: selectedTaskId,
      url: qrUrl,
      title: task?.title || '',
      assigneeName: task?.assigneeName || '',
      category: task?.category || category,
      savedAt: new Date().toISOString(),
    };
    const next = [entry, ...savedQrs].slice(0, 20);
    setSavedQrs(next);
    try {
      window.localStorage.setItem(
        `qr_history_${restaurant.code}`,
        JSON.stringify(next),
      );
    } catch {
      // ignore
    }
  };

  return (
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            QR Location Verification
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          QR Codes for Checklist Stations
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Generate QR codes that open the on-site verification page for a specific
          checklist task.
        </p>
        {restaurant?.name && (
          <p className="text-xs text-gray-500 mt-1">
            Restaurant: <span className="font-semibold text-gray-900">{restaurant.name}</span>
          </p>
        )}
      </header>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-6 lg:p-8 shadow-lg space-y-6">
        <div className="grid gap-6 md:grid-cols-[1.3fr,1fr]">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-gray-900">
              1. Choose Role, Segment & Task
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              Select which{' '}
              <span className="font-semibold text-gray-900">role</span> and{' '}
              <span className="font-semibold text-gray-900">segment</span> this QR
              station is for, then pick a{' '}
              <span className="font-semibold text-gray-900">QR-enabled</span> daily
              checklist task. Staff will scan the QR code at the station and complete
              that specific item.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-gray-700">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                >
                  <option value="">Select role (optional)</option>
                  <option value={USER_ROLES.CLEANER}>Cleaner</option>
                  <option value={USER_ROLES.BARISTA}>Barista</option>
                  <option value={USER_ROLES.WAITER}>Waiter</option>
                  <option value={USER_ROLES.CHEF}>Chef / Kitchen</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-gray-700">
                  Checklist segment
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                >
                  <option value={TASK_CATEGORIES.OPENING}>
                    {TASK_CATEGORY_LABELS.OPENING}
                  </option>
                  <option value={TASK_CATEGORIES.MIDDAY}>
                    {TASK_CATEGORY_LABELS.MIDDAY}
                  </option>
                  <option value={TASK_CATEGORIES.CLOSING}>
                    {TASK_CATEGORY_LABELS.CLOSING}
                  </option>
                  <option value={TASK_CATEGORIES.HANDOVER}>
                    {TASK_CATEGORY_LABELS.HANDOVER}
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-700">
                Task
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by task title or staff name"
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 mb-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="">
                  {role && category
                    ? 'Select a QR-enabled task'
                    : 'Choose role and segment first'}
                </option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                    {t.assigneeName ? ` — ${t.assigneeName}` : ''}
                  </option>
                ))}
              </select>
              {role && category && tasks.length === 0 && (
                <p className="text-[11px] text-gray-500 mt-1">
                  No QR-enabled tasks found for this role and segment today.
                </p>
              )}
            </div>

            {qrUrl && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-gray-700">
                  Generated URL (opens QR verification page)
                </p>
                <div className="rounded-xl border-2 border-gray-200 bg-gray-50 px-3 py-2 text-[11px] sm:text-xs text-gray-800 break-all">
                  {qrUrl}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-3 text-xs text-gray-600 space-y-1.5">
              <p className="font-semibold text-gray-800">
                How to use
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  Create checklist templates with{' '}
                  <span className="font-semibold text-gray-900">QR verification</span> enabled
                  for roles like Cleaner or Barista.
                </li>
                <li>
                  Find today&apos;s generated task IDs (e.g., via logs or admin tools) and paste
                  them here to generate QR codes.
                </li>
                <li>
                  Print the QR and place it at the station. Staff scan it to open the on-site
                  verification page and complete the item.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-4">
            <h2 className="text-sm font-semibold text-gray-800">
              2. QR Code Preview
            </h2>
            {qrImgSrc ? (
              <div className="flex flex-col items-center gap-3">
                <div className="rounded-3xl border-2 border-gray-200 bg-white p-4 shadow-md">
                  <img
                    src={qrImgSrc}
                    alt="QR code for checklist task"
                    className="h-44 w-44"
                  />
                </div>
                <div className="flex flex-col items-center gap-2">
                  <a
                    href={qrImgSrc}
                    download={`qr-${selectedTaskId || 'task'}.png`}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-amber-600"
                  >
                    Download QR code
                  </a>
                  <button
                    type="button"
                    onClick={handleSaveQr}
                    className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm transition-all hover:bg-gray-50"
                  >
                    Save QR for later
                  </button>
                  <p className="text-[11px] text-gray-500 text-center max-w-xs">
                    You can download this image for printing or posters. Saved QR codes
                    are kept in this browser for quick access.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center text-xs text-gray-500">
                Enter a task ID to generate a QR code preview.
              </div>
            )}
          </div>
        </div>
      </section>

      {savedQrs.length > 0 && (
        <section className="rounded-3xl border-2 border-gray-200 bg-white p-5 sm:p-6 shadow-lg space-y-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-gray-900">
              Saved QR Codes (this browser)
            </h2>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-700 border border-amber-200">
              {savedQrs.length}
            </span>
          </header>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {savedQrs.map((entry) => (
              <div
                key={entry.id + entry.savedAt}
                className="rounded-xl border-2 border-gray-200 bg-gray-50 p-3 text-xs flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">
                    {entry.title || 'Task'}
                  </p>
                  {entry.assigneeName && (
                    <p className="text-[11px] text-gray-600 truncate">
                      {entry.assigneeName}
                    </p>
                  )}
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Saved {new Date(entry.savedAt).toLocaleString()}
                  </p>
                </div>
                <a
                  href={entry.url.replace('/qr/task/', '/qr/task/')}
                  className="text-[11px] font-semibold text-amber-600 hover:text-amber-700"
                >
                  Open link
                </a>
              </div>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}

export default QrGeneratorPage;


