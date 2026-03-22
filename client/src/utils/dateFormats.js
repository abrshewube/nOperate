// Helper functions to format Gregorian and Ethiopian calendar dates for display.
// Ethiopian dates are rendered using Intl with the ethiopic calendar where supported.

function safeDate(input) {
  const d = input instanceof Date ? input : new Date(input);
  // eslint-disable-next-line no-restricted-globals
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatGregorian(dateInput) {
  const d = safeDate(dateInput);
  if (!d) return '';
  return d.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatEthiopian(dateInput) {
  const d = safeDate(dateInput);
  if (!d) return '';

  try {
    // Use the Ethiopic calendar if supported by the runtime.
    return new Intl.DateTimeFormat('am-ET-u-ca-ethiopic', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    // Fallback: still show something useful in case the calendar is not supported.
    return formatGregorian(d);
  }
}

const ETHIOPIAN_MONTH_NAMES = [
  'Meskerem', 'Tikimt', 'Hidar', 'Tahisas', 'Tir', 'Yekatit',
  'Megabit', 'Miyazya', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume',
];

/** Get Ethiopian calendar parts { year, month, day } from a Date. Uses Intl. */
export function toEthiopian(dateInput) {
  const d = safeDate(dateInput);
  if (!d) return null;
  try {
    const formatter = new Intl.DateTimeFormat('am-ET-u-ca-ethiopic', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const parts = formatter.formatToParts(d);
    const get = (name) => {
      const p = parts.find((x) => x.type === name);
      return p ? parseInt(p.value, 10) : 0;
    };
    return { year: get('year'), month: get('month'), day: get('day') };
  } catch {
    return null;
  }
}

/** Ethiopian month name by index (1–13). */
export function getEthiopianMonthName(month) {
  return ETHIOPIAN_MONTH_NAMES[Math.max(0, month - 1)] || '';
}

/** Convert Ethiopian date to Gregorian Date. Uses search over Gregorian dates. */
export function fromEthiopian(etYear, etMonth, etDay) {
  // Ethiopian New Year is in September; E.C. year spans two Gregorian years. Search Sept (etYear+7) to Sept (etYear+9).
  const gcYear = etYear + 7;
  const start = new Date(gcYear, 8, 1); // Sept 1
  const end = new Date(gcYear + 2, 8, 0); // end of Aug two years later (~730 days)
  for (let t = start.getTime(); t <= end.getTime(); t += 86400000) {
    const d = new Date(t);
    const et = toEthiopian(d);
    if (et && et.year === etYear && et.month === etMonth && et.day === etDay) {
      return d;
    }
  }
  return null;
}

/** Days in an Ethiopian month (1–12: 30, 13: 5 or 6). */
export function getEthiopianMonthDays(etYear, etMonth) {
  if (etMonth <= 12) return 30;
  // Pagume: 6 in leap year
  const isLeap = (etYear % 4) === 3;
  return isLeap ? 6 : 5;
}

/** Ethiopian clock is 6 hours behind Western (e.g. 09:00 Western = 03:00 Ethiopian). */
const ETHIOPIAN_OFFSET_HOURS = 6;

/** Convert Western time string "HH:mm" to Ethiopian time "HH:mm". */
export function westernToEthiopianTime(timeStr) {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return timeStr || '';
  const [h, m] = timeStr.split(':').map(Number);
  const ethH = (h - ETHIOPIAN_OFFSET_HOURS + 24) % 24;
  return `${String(ethH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Convert Ethiopian time string "HH:mm" to Western time "HH:mm" for storage. */
export function ethiopianToWesternTime(timeStr) {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return timeStr || '';
  const [h, m] = timeStr.split(':').map(Number);
  const westH = (h + ETHIOPIAN_OFFSET_HOURS) % 24;
  return `${String(westH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}


