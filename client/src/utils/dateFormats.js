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


