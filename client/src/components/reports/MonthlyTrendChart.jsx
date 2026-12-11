import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatShortDate } from '../../utils/dateUtils.js';
import { formatSlotLabel } from '../../utils/formatters.js';
import EmptyState from '../common/EmptyState.jsx';

export default function MonthlyTrendChart({ readings }) {
  if (!readings || readings.length === 0) {
    return (
      <EmptyState
        title="No trend data for this month"
        description="Log blood glucose readings in the selected month to visualize your glucose trend."
      />
    );
  }

  const chartData = readings.map((r) => ({
    ...r,
    label: formatShortDate(r.date),
    slotLabel: formatSlotLabel(r.slot),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
          <YAxis domain={[40, 'auto']} tick={{ fontSize: 12, fill: '#64748b' }} unit=" mg/dl" width={72} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#e2e8f0',
              fontSize: '13px',
            }}
            formatter={(val) => [`${val} mg/dl`, 'Glucose']}
            labelFormatter={(_label, payload) => {
              const item = payload?.[0]?.payload;
              return item ? `${item.date} • ${item.slotLabel}` : '';
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#0d9488"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#0d9488' }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
