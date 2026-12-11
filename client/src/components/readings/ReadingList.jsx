import { Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate } from '../../utils/dateUtils.js';
import { formatSlotLabel, getGlucoseLevelMeta } from '../../utils/formatters.js';

export default function ReadingList({ readings, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3.5">Date</th>
            <th className="px-5 py-3.5">Time Slot</th>
            <th className="px-5 py-3.5">Glucose</th>
            <th className="px-5 py-3.5">Status</th>
            <th className="px-5 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {readings.map((reading) => {
            const meta = getGlucoseLevelMeta(reading.value);
            return (
              <tr key={reading.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                  {formatDisplayDate(reading.date)}
                </td>
                <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                  {formatSlotLabel(reading.slot)}
                </td>
                <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  {reading.value} <span className="text-xs font-normal text-slate-500">mg/dl</span>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(reading)}
                      aria-label={`Edit ${formatSlotLabel(reading.slot)} reading`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(reading)}
                      aria-label={`Delete ${formatSlotLabel(reading.slot)} reading`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
