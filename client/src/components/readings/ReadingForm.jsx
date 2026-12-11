import { useEffect, useState } from 'react';
import { getTodayUtcDateString } from '../../utils/dateUtils.js';
import { SLOT_OPTIONS } from '../../utils/formatters.js';

export default function ReadingForm({
  initialData = null,
  onSubmit,
  onCancel,
  loading = false,
  serverError = '',
}) {
  const today = getTodayUtcDateString();
  const [date, setDate] = useState(initialData?.date || today);
  const [slot, setSlot] = useState(initialData?.slot || 'MORNING');
  const [value, setValue] = useState(
    initialData?.value !== undefined && initialData?.value !== null ? String(initialData.value) : ''
  );
  const [clientError, setClientError] = useState('');

  useEffect(() => {
    setDate(initialData?.date || today);
    setSlot(initialData?.slot || 'MORNING');
    setValue(
      initialData?.value !== undefined && initialData?.value !== null
        ? String(initialData.value)
        : ''
    );
    setClientError('');
  }, [initialData, today]);

  function validateForm() {
    if (!date) {
      return 'Date is required.';
    }
    if (date > getTodayUtcDateString()) {
      return 'Date cannot be in the future.';
    }
    if (!value.trim()) {
      return 'Please enter a glucose value.';
    }
    const num = Number(value);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      return 'Value must be between 40 and 600 mg/dl.';
    }
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setClientError(validationError);
      return;
    }

    setClientError('');
    await onSubmit({
      date,
      slot,
      value: Number(value),
    });
  }

  const displayedError = clientError || serverError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {displayedError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {displayedError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="reading-date" className="block text-sm font-medium text-slate-700 mb-1">
            Date
          </label>
          <input
            id="reading-date"
            type="date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div>
          <label htmlFor="reading-slot" className="block text-sm font-medium text-slate-700 mb-1">
            Time slot
          </label>
          <select
            id="reading-slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          >
            {SLOT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="reading-value" className="block text-sm font-medium text-slate-700 mb-1">
            Glucose (mg/dl)
          </label>
          <input
            id="reading-value"
            type="number"
            min="40"
            max="600"
            step="1"
            placeholder="e.g. 110"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel ? (
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Saving...' : initialData ? 'Update Reading' : 'Save Reading'}
        </button>
      </div>
    </form>
  );
}
