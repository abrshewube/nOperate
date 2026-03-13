import { useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { USER_ROLES } from '../../constants/roles.js';
import { TASK_CATEGORIES, TASK_CATEGORY_LABELS } from '../../constants/tasks.js';

function QrGeneratorPage() {
  const { restaurant } = useAuth();
  const [taskId, setTaskId] = useState('');
  const [role, setRole] = useState('');
  const [category, setCategory] = useState(TASK_CATEGORIES.OPENING);

  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/qr/task/`
      : '/qr/task/';

  const qrUrl = useMemo(() => (taskId ? `${baseUrl}${taskId}` : ''), [baseUrl, taskId]);

  const qrImgSrc = qrUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
        qrUrl,
      )}`
    : '';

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
              1. Choose Role & Checklist Segment
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              Select which{' '}
              <span className="font-semibold text-gray-900">role</span> and{' '}
              <span className="font-semibold text-gray-900">segment</span> this QR
              station is for, then paste the ID of the daily checklist task that has{' '}
              <span className="font-semibold text-gray-900">QR verification</span> enabled.
              Staff will scan the QR code at the station and complete that specific item.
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
                Task ID
              </label>
              <input
                type="text"
                value={taskId}
                onChange={(e) => setTaskId(e.target.value.trim())}
                placeholder="Paste task ID here"
                className="w-full rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              />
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
                <p className="text-[11px] text-gray-500 text-center max-w-xs">
                  Right-click the QR code image to save it for printing, or take a screenshot
                  to place it in your station posters.
                </p>
              </div>
            ) : (
              <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center text-xs text-gray-500">
                Enter a task ID to generate a QR code preview.
              </div>
            )}
          </div>
        </div>
      </section>
    </section>
  );
}

export default QrGeneratorPage;


