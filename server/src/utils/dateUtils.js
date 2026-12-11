const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayUtcDateString() {
  return new Date().toISOString().slice(0, 10);
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function parseUtcDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

export function isFutureDate(dateStr) {
  return dateStr > getTodayUtcDateString();
}
