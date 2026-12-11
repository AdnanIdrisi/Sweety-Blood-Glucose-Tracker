import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowDown, ArrowUp, Hash, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { createReading } from '../services/readingService.js';
import { getDailyReport } from '../services/reportService.js';
import { formatDisplayDate, getTodayUtcDateString } from '../utils/dateUtils.js';
import {
  extractApiError,
  getGlucoseLevelMeta,
  SLOT_OPTIONS,
} from '../utils/formatters.js';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import StatCard from '../components/reports/StatCard.jsx';
import ReadingForm from '../components/readings/ReadingForm.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const today = getTodayUtcDateString();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadToday = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDailyReport(today);
      setReport(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load today’s overview.'));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  async function handleAddReading(payload) {
    setSaving(true);
    setFormError('');
    try {
      await createReading(payload);
      showToast('Reading saved successfully.');
      setShowForm(false);
      await loadToday();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to save reading.');
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  }

  const slotReadings = new Map((report?.readings || []).map((r) => [r.slot, r]));
  const stats = report?.stats || { highest: null, lowest: null, average: null, count: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}!
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Today&apos;s glucose overview ({formatDisplayDate(today)})
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowForm((prev) => !prev);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Close Form' : 'Add Reading'}
        </button>
      </div>

      {showForm ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Log a Glucose Reading</h2>
          <ReadingForm
            onSubmit={handleAddReading}
            onCancel={() => setShowForm(false)}
            loading={saving}
            serverError={formError}
          />
        </section>
      ) : null}

      {loading ? (
        <Spinner label="Loading today's glucose summary..." />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Highest" value={stats.highest} unit="mg/dl" icon={ArrowUp} accent="sky" />
            <StatCard label="Lowest" value={stats.lowest} unit="mg/dl" icon={ArrowDown} accent="emerald" />
            <StatCard label="Average" value={stats.average} unit="mg/dl" icon={Activity} accent="teal" />
            <StatCard label="Readings Today" value={`${stats.count} / 4`} icon={Hash} accent="amber" />
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">Today&apos;s Time Slots</h2>
              <Link
                to="/readings"
                className="text-sm font-medium text-teal-600 hover:text-teal-700"
              >
                Manage all readings &rarr;
              </Link>
            </div>

            {stats.count === 0 ? (
              <EmptyState
                title="No readings logged today"
                description="You haven't recorded any blood glucose readings for today yet. Add your first reading to see daily insights."
                action={
                  <button
                    type="button"
                    onClick={() => setShowForm(true)}
                    className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                  >
                    Add First Reading
                  </button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {SLOT_OPTIONS.map((slot) => {
                  const reading = slotReadings.get(slot.value);
                  const meta = getGlucoseLevelMeta(reading?.value);
                  return (
                    <div
                      key={slot.value}
                      className="flex items-center justify-between py-3.5 text-sm"
                    >
                      <span className="font-medium text-slate-700">{slot.label}</span>
                      {reading ? (
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-900">
                            {reading.value} mg/dl
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">--</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
