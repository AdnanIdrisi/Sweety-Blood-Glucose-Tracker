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

export function getMonthStartDateString(dateStr) {
  return `${dateStr.slice(0, 7)}-01`;
}

export function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const mm = String(prevMonth).padStart(2, '0');

  return {
    startDate: `${prevYear}-${mm}-01`,
    endDate: `${prevYear}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function getMonthRange(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    startDate: `${monthStr}-01`,
    endDate: `${monthStr}-${String(lastDay).padStart(2, '0')}`,
  };
}
