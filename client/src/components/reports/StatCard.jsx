export default function StatCard({ label, value, unit = '', icon: Icon, accent = 'teal' }) {
  const accentMap = {
    teal: 'bg-teal-50 text-teal-600',
    sky: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon ? (
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${accentMap[accent] || accentMap.teal}`}>
            <Icon className="h-4 w-4" />
          </div>
        ) : null}
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">
        {value !== null && value !== undefined ? value : '--'}
        {value !== null && value !== undefined && unit ? (
          <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>
        ) : null}
      </p>
    </div>
  );
}
