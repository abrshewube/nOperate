import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { useAuth } from '../../hooks/useAuth.js';
import { USER_ROLES } from '../../constants/roles.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';
import { apiClient } from '../../services/apiClient.js';

const QR_SIZE = 280;

/** Generate QR code as data URL (local, no 3rd party). */
function useQrDataUrl(url, size = 200) {
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => {
    if (!url) {
      setDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(url, { width: size, margin: 1 })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });
    return () => { cancelled = true; };
  }, [url, size]);
  return dataUrl;
}

function SavedQrCard({ entry, onPrint }) {
  const dataUrl = useQrDataUrl(entry.url, 160);
  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50/80 p-4 flex flex-col items-center gap-3">
      {dataUrl ? (
        <img src={dataUrl} alt="" className="w-24 h-24 rounded-lg" />
      ) : (
        <div className="w-24 h-24 rounded-lg bg-gray-200 animate-pulse" />
      )}
      <p className="text-sm font-semibold text-gray-900 text-center line-clamp-2 w-full">
        {entry.title || 'Task'}
      </p>
      <div className="flex flex-wrap justify-center gap-2 w-full">
        <a
          href={dataUrl || '#'}
          download={dataUrl ? `qr-${entry.id}.png` : undefined}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 transition-colors disabled:opacity-50"
          style={{ pointerEvents: dataUrl ? 'auto' : 'none' }}
        >
          Download
        </a>
        <button
          type="button"
          onClick={() => onPrint(entry.url, entry.title || 'QR Code')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500 px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-50 transition-colors"
        >
          Print
        </button>
      </div>
    </div>
  );
}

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
      const raw = window.localStorage.getItem(`qr_history_${restaurant.code}`);
      if (raw) setSavedQrs(JSON.parse(raw));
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

  const qrImgSrc = useQrDataUrl(qrUrl, QR_SIZE);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId);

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
    const next = [entry, ...savedQrs.filter((e) => e.id !== selectedTaskId)].slice(0, 20);
    setSavedQrs(next);
    try {
      window.localStorage.setItem(`qr_history_${restaurant.code}`, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handlePrint = async (url, title = 'QR Code') => {
    if (!url) return;
    let dataUrl;
    try {
      dataUrl = await QRCode.toDataURL(url, { width: 400, margin: 1 });
    } catch {
      return;
    }
    const win = window.open('', '_blank');
    if (!win) return;
    const escapedTitle = title.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>${escapedTitle}</title>
          <style>
            body { font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; }
            h1 { font-size: 18px; margin: 0 0 16px; text-align: center; max-width: 320px; }
            img { display: block; width: 280px; height: 280px; }
            @media print { body { padding: 16px; } }
          </style>
        </head>
        <body>
          <h1>${escapedTitle}</h1>
          <img src="${dataUrl}" alt="QR code" />
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 400);
  };

  const inputClass =
    'w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-gray-700';

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        to="/management"
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-amber-600 transition-colors"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to management
      </Link>

      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500/10 via-white to-amber-600/10 border border-amber-200/60 p-5 sm:p-6 shadow-lg">
        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">QR code generator</p>
        <h1 className="mt-1 text-xl sm:text-2xl font-bold text-gray-900">
          Generate & print QR codes
        </h1>
        <p className="mt-1 text-sm text-gray-600 max-w-xl">
          Create QR codes for checklist stations. Download or print so supervisors can place them on-site for staff to scan.
        </p>
        {restaurant?.name && (
          <p className="mt-2 text-xs text-gray-500">
            Restaurant: <span className="font-semibold text-gray-800">{restaurant.name}</span>
          </p>
        )}
      </div>

      {/* Main card: pick task + preview */}
      <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50 backdrop-blur">
        <div className="grid gap-6 lg:grid-cols-[1.2fr,1fr]">
          {/* Left: filters & task */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-gray-900">Choose task</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={labelClass}>Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select role</option>
                  <option value={USER_ROLES.CLEANER}>Cleaner</option>
                  <option value={USER_ROLES.BARISTA}>Barista</option>
                  <option value={USER_ROLES.WAITER}>Waiter</option>
                  <option value={USER_ROLES.CHEF}>Chef / Kitchen</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Segment</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  <option value={TASK_CATEGORIES.OPENING}>{TASK_CATEGORY_LABELS.OPENING}</option>
                  <option value={TASK_CATEGORIES.MIDDAY}>{TASK_CATEGORY_LABELS.MIDDAY}</option>
                  <option value={TASK_CATEGORIES.CLOSING}>{TASK_CATEGORY_LABELS.CLOSING}</option>
                  <option value={TASK_CATEGORIES.HANDOVER}>{TASK_CATEGORY_LABELS.HANDOVER}</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>Task</label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or staff"
                className={inputClass}
              />
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className={inputClass}
              >
                <option value="">
                  {role && category ? 'Select a task' : 'Choose role and segment first'}
                </option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                    {t.assigneeName ? ` — ${t.assigneeName}` : ''}
                  </option>
                ))}
              </select>
              {role && category && tasks.length === 0 && (
                <p className="text-xs text-gray-500">No tasks found for this role and segment.</p>
              )}
            </div>
            {qrUrl && (
              <div className="rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Scan URL</p>
                <p className="text-xs text-gray-700 break-all mt-0.5">{qrUrl}</p>
              </div>
            )}
          </div>

          {/* Right: QR preview + actions */}
          <div className="flex flex-col items-center">
            <h2 className="text-base font-bold text-gray-900 mb-3">QR code</h2>
            {qrUrl ? (
              <div className="w-full max-w-xs space-y-4">
                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-inner flex flex-col items-center">
                  {qrImgSrc ? (
                    <img
                      src={qrImgSrc}
                      alt="QR code"
                      className="w-44 h-44 sm:w-52 sm:h-52 rounded-lg"
                    />
                  ) : (
                    <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-lg bg-gray-100 animate-pulse flex items-center justify-center">
                      <span className="text-xs text-gray-400">Generating…</span>
                    </div>
                  )}
                  {selectedTask?.title && (
                    <p className="mt-3 text-sm font-semibold text-gray-800 text-center line-clamp-2">
                      {selectedTask.title}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <a
                    href={qrImgSrc || '#'}
                    download={qrImgSrc ? `qr-${selectedTaskId || 'task'}.png` : undefined}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 hover:from-amber-600 hover:to-amber-700 transition-all ${!qrImgSrc ? 'pointer-events-none opacity-70' : ''}`}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => handlePrint(qrUrl, selectedTask?.title || 'QR Code')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-amber-500 bg-white px-4 py-3 text-sm font-bold text-amber-700 hover:bg-amber-50 transition-all"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveQr}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all"
                  >
                    Save for later
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/80 p-8 text-center w-full max-w-xs">
                <div className="rounded-full bg-gray-200 w-16 h-16 flex items-center justify-center mx-auto mb-3">
                  <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                </div>
                <p className="text-sm text-gray-500">Select a task to generate a QR code</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved QR codes */}
      {savedQrs.length > 0 && (
        <div className="rounded-3xl border border-gray-200 bg-white/95 p-5 sm:p-6 shadow-lg shadow-gray-200/50 backdrop-blur">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-gray-900">Saved QR codes</h2>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200">
              {savedQrs.length}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedQrs.map((entry) => (
              <SavedQrCard
                key={entry.id + entry.savedAt}
                entry={entry}
                onPrint={handlePrint}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default QrGeneratorPage;
