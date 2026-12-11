export function getTodayUtcDateString() {
  return new Date().toISOString().slice(0, 10);
}

export function getCurrentUtcMonthString() {
  return getTodayUtcDateString().slice(0, 7);
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '--';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '--';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  });
}
