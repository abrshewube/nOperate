/** Parse "HH:mm" to minutes since midnight, or null if invalid. */
export function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== 'string' || !timeStr.includes(':')) return null;
  const [hStr, mStr] = timeStr.split(':');
  const hours = Number.parseInt(hStr, 10);
  const minutes = Number.parseInt(mStr, 10);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

/** Empty string is valid (means "use role default"). Otherwise must be HH:mm. */
export function isValidShiftTimeOrEmpty(value) {
  if (value == null) return true;
  if (typeof value !== 'string') return false;
  const t = value.trim();
  if (t === '') return true;
  return parseTimeToMinutes(t) !== null;
}
