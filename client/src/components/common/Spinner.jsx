export default function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8 text-slate-500">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
