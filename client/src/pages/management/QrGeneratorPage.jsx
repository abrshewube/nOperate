import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { useAuth } from '../../hooks/useAuth.js';
import { USER_ROLES } from '../../constants/roles.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';
import { apiClient } from '../../services/apiClient.js';

const QR_SIZE = 280;

function IconQrHero({ className = 'h-7 w-7' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
    </svg>
  );
}

function IconArrowLeft({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
}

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
    <div className="group flex flex-col items-center gap-3 rounded-2xl border border-stone-200/90 bg-gradient-to-b from-white to-stone-50/50 p-4 shadow-sm transition hover:border-amber-200/80 hover:shadow-md">
      <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-stone-100 bg-white shadow-inner ring-1 ring-stone-100">
        {dataUrl ? (
          <img src={dataUrl} alt="" className="h-24 w-24 rounded-lg" />
        ) : (
          <div className="h-24 w-24 animate-pulse rounded-lg bg-stone-100" />
        )}
      </div>
      <p className="line-clamp-2 w-full text-center text-sm font-semibold text-stone-900">
        {entry.title || 'Task'}
      </p>
      <div className="flex w-full flex-wrap justify-center gap-2">
        <a
          href={dataUrl || '#'}
          download={dataUrl ? `qr-${entry.id}.png` : undefined}
          className="inline-flex flex-1 min-w-[5.5rem] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-3 py-2 text-xs font-bold text-white shadow-md shadow-amber-500/20 transition hover:from-amber-600 hover:to-amber-700"
          style={{ pointerEvents: dataUrl ? 'auto' : 'none' }}
        >
          Download
        </a>
        <button
          type="button"
          onClick={() => onPrint(entry.url, entry.title || 'QR Code')}
          className="inline-flex flex-1 min-w-[5.5rem] items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-800 shadow-sm transition hover:border-amber-300 hover:bg-amber-50"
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
    'w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-stone-600';

  return (
    <div className="mx-auto w-full max-w-4xl xl:max-w-5xl space-y-6 pb-8">
      <Link
        to="/management"
        className="inline-flex items-center gap-2 rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
      >
        <IconArrowLeft className="h-4 w-4 text-amber-600" />
        Back to management
      </Link>

      <header className="relative overflow-hidden rounded-3xl border border-stone-200/90 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 px-5 py-6 shadow-md shadow-stone-200/30 sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-200/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-8 left-1/4 h-24 w-24 rounded-full bg-stone-200/30 blur-2xl" aria-hidden />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-white shadow-md text-amber-800">
              <IconQrHero className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-900/80">On-site verification</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                QR code generator
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
                Link a daily-operations task, then download or print. Place codes at stations so staff can scan to complete checklists.
              </p>
              {restaurant?.name && (
                <p className="mt-3 text-xs text-stone-500">
                  Venue <span className="font-semibold text-stone-800">{restaurant.name}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
        <div className="border-b border-stone-100 bg-stone-50/80 px-5 py-4 sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">Build a code</p>
          <p className="mt-0.5 text-sm text-stone-600">Pick role and segment, then choose the task to encode.</p>
        </div>

        <div className="grid gap-0 lg:grid-cols-[1.15fr_auto_1fr]">
          <div className="space-y-5 p-5 sm:p-8 lg:border-r lg:border-stone-100">
            <div>
              <h2 className="text-base font-bold text-stone-900">1. Select task</h2>
              <p className="mt-1 text-xs text-stone-500">Tasks come from daily operations for the chosen role and segment.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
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
                placeholder="Search by title or assignee"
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
                <p className="text-xs text-amber-800/90">No tasks for this combination. Try another segment or role.</p>
              )}
            </div>
            {qrUrl && (
              <div className="rounded-2xl border border-stone-200 bg-stone-50/80 px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">Encoded URL</p>
                <p className="mt-1 break-all font-mono text-xs leading-relaxed text-stone-700">{qrUrl}</p>
              </div>
            )}
          </div>

          <div className="hidden h-auto w-px bg-stone-100 lg:block" aria-hidden />

          <div className="flex flex-col border-t border-stone-100 bg-gradient-to-b from-amber-50/30 to-white p-5 sm:p-8 lg:border-t-0">
            <div className="mb-4">
              <h2 className="text-base font-bold text-stone-900">2. Preview and export</h2>
              <p className="mt-1 text-xs text-stone-500">High contrast for phone cameras. Save to reuse from this device.</p>
            </div>
            {qrUrl ? (
              <div className="mx-auto w-full max-w-sm space-y-5">
                <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-lg shadow-stone-200/40 ring-1 ring-stone-100">
                  <div className="flex flex-col items-center">
                    {qrImgSrc ? (
                      <img
                        src={qrImgSrc}
                        alt="QR code"
                        className="h-48 w-48 rounded-xl sm:h-52 sm:w-52"
                      />
                    ) : (
                      <div className="flex h-48 w-48 items-center justify-center rounded-xl bg-stone-100 sm:h-52 sm:w-52">
                        <span className="text-sm text-stone-400">Generating…</span>
                      </div>
                    )}
                    {selectedTask?.title && (
                      <p className="mt-4 line-clamp-2 text-center text-sm font-semibold text-stone-900">
                        {selectedTask.title}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <a
                    href={qrImgSrc || '#'}
                    download={qrImgSrc ? `qr-${selectedTaskId || 'task'}.png` : undefined}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition hover:from-amber-600 hover:to-amber-700 ${!qrImgSrc ? 'pointer-events-none opacity-70' : ''}`}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download PNG
                  </a>
                  <button
                    type="button"
                    onClick={() => handlePrint(qrUrl, selectedTask?.title || 'QR Code')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-amber-500 bg-white px-4 py-3 text-sm font-bold text-amber-800 transition hover:bg-amber-50"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveQr}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-amber-300 hover:bg-amber-50/50"
                  >
                    Save for later
                  </button>
                </div>
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-sm flex-col items-center rounded-2xl border border-dashed border-stone-300 bg-stone-50/80 px-6 py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-stone-200 bg-white text-stone-400 shadow-sm">
                  <IconQrHero className="h-9 w-9" />
                </div>
                <p className="text-sm font-semibold text-stone-800">No code yet</p>
                <p className="mt-1 text-sm text-stone-500">Select a task on the left to generate a QR.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {savedQrs.length > 0 && (
        <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-md shadow-stone-200/30">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-gradient-to-r from-stone-50/90 to-amber-50/40 px-5 py-4 sm:px-8">
            <div>
              <h2 className="text-lg font-bold text-stone-900">Saved on this device</h2>
              <p className="text-xs text-stone-500">Recent codes (stored in your browser for this restaurant).</p>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
              {savedQrs.length} saved
            </span>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
            {savedQrs.map((entry) => (
              <SavedQrCard
                key={entry.id + entry.savedAt}
                entry={entry}
                onPrint={handlePrint}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default QrGeneratorPage;
