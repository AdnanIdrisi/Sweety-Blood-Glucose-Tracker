export const SLOT_OPTIONS = [
  { value: 'MORNING', label: 'Morning (fasting)' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner' },
];

export const SLOT_LABELS = Object.fromEntries(
  SLOT_OPTIONS.map((item) => [item.value, item.label])
);

export function formatSlotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

export function getGlucoseLevelMeta(value) {
  if (value === null || value === undefined) {
    return { label: 'No data', className: 'bg-slate-100 text-slate-600' };
  }
  if (value < 70) {
    return { label: 'Low', className: 'bg-amber-50 text-amber-700 border border-amber-200' };
  }
  if (value <= 140) {
    return { label: 'Normal', className: 'bg-emerald-50 text-emerald-700 border border-emerald-200' };
  }
  if (value <= 180) {
    return { label: 'Elevated', className: 'bg-sky-50 text-sky-700 border border-sky-200' };
  }
  return { label: 'High', className: 'bg-rose-50 text-rose-700 border border-rose-200' };
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors[0].message;
  }
  return data?.message || error?.message || fallback;
}
