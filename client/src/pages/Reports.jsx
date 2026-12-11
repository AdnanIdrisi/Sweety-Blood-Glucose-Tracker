import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUp, Calendar, Hash } from 'lucide-react';
import {
  getDailyReport,
  getMonthlyTrend,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportService.js';
import {
  formatDisplayDate,
  getCurrentUtcMonthString,
  getTodayUtcDateString,
} from '../utils/dateUtils.js';
import { extractApiError, formatSlotLabel, getGlucoseLevelMeta } from '../utils/formatters.js';
import Spinner from '../components/common/Spinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import StatCard from '../components/reports/StatCard.jsx';
import MonthlyTrendChart from '../components/reports/MonthlyTrendChart.jsx';

function SummaryGrid({ stats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Highest" value={stats.highest} unit="mg/dl" icon={ArrowUp} accent="sky" />
      <StatCard label="Lowest" value={stats.lowest} unit="mg/dl" icon={ArrowDown} accent="emerald" />
      <StatCard label="Average" value={stats.average} unit="mg/dl" icon={Activity} accent="teal" />
      <StatCard label="Readings" value={stats.count} icon={Hash} accent="amber" />
    </div>
  );
}

export default function Reports() {
  const today = getTodayUtcDateString();
  const currentMonth = getCurrentUtcMonthString();

  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [daily, setDaily] = useState(null);
  const [mtd, setMtd] = useState(null);
  const [prevMonth, setPrevMonth] = useState(null);
  const [trend, setTrend] = useState(null);

  const [loadingReports, setLoadingReports] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    setError('');
    try {
      const [dailyData, mtdData, prevData] = await Promise.all([
        getDailyReport(selectedDate),
        getMonthToDateReport(selectedDate),
        getPreviousMonthReport(selectedDate),
      ]);
      setDaily(dailyData);
      setMtd(mtdData);
      setPrevMonth(prevData);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load reports.'));
    } finally {
      setLoadingReports(false);
    }
  }, [selectedDate]);

  const loadTrend = useCallback(async () => {
    setLoadingTrend(true);
    try {
      const data = await getMonthlyTrend(selectedMonth);
      setTrend(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load monthly trend.'));
    } finally {
      setLoadingTrend(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    loadTrend();
  }, [loadTrend]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Glucose Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Daily, month-to-date, and previous monthly summaries.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
          <Calendar className="h-4 w-4 text-slate-400" />
          <label htmlFor="report-date" className="text-sm font-medium text-slate-600">
            Reference date:
          </label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-sm font-medium text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loadingReports ? (
        <Spinner label="Generating reports..." />
      ) : (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Daily Report</h2>
              <span className="text-sm text-slate-500">{formatDisplayDate(daily?.date)}</span>
            </div>

            {daily?.stats?.count === 0 ? (
              <EmptyState
                title="No readings for this day"
                description={`No blood glucose readings were recorded on ${formatDisplayDate(daily?.date)}.`}
              />
            ) : (
              <>
                <SummaryGrid stats={daily.stats} />
                <div className="pt-2 divide-y divide-slate-100">
                  {daily.readings.map((r) => {
                    const meta = getGlucoseLevelMeta(r.value);
                    return (
                      <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                        <span className="font-medium text-slate-700">{formatSlotLabel(r.slot)}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-900">{r.value} mg/dl</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.className}`}>
                            {meta.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Month-to-Date Report</h2>
              <span className="text-sm text-slate-500">
                {formatDisplayDate(mtd?.range?.startDate)} &ndash; {formatDisplayDate(mtd?.range?.endDate)}
              </span>
            </div>

            {mtd?.stats?.count === 0 ? (
              <EmptyState
                title="No month-to-date readings"
                description="No readings were recorded in this month up to the selected date."
              />
            ) : (
              <SummaryGrid stats={mtd.stats} />
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Previous Monthly Report</h2>
              <span className="text-sm text-slate-500">
                {formatDisplayDate(prevMonth?.range?.startDate)} &ndash;{' '}
                {formatDisplayDate(prevMonth?.range?.endDate)}
              </span>
            </div>

            {prevMonth?.stats?.count === 0 ? (
              <EmptyState
                title="No previous month readings"
                description="No readings were recorded during the previous calendar month."
              />
            ) : (
              <SummaryGrid stats={prevMonth.stats} />
            )}
          </section>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Monthly Glucose Trend</h2>
            <p className="text-sm text-slate-500">Chronological readings for the selected month.</p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="trend-month" className="text-sm font-medium text-slate-600">
              Month:
            </label>
            <input
              id="trend-month"
              type="month"
              max={currentMonth}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>

        {loadingTrend ? (
          <Spinner label="Loading monthly chart..." />
        ) : (
          <MonthlyTrendChart readings={trend?.readings || []} />
        )}
      </section>
    </div>
  );
}
