import ReportView from '../components/reports/ReportView.jsx';
import {
  getDailyReport,
  getMonthlyTrend,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportService.js';

export default function Reports() {
  return (
    <ReportView
      title="Glucose Reports"
      subtitle="Daily, month-to-date, and previous monthly summaries."
      fetchDaily={getDailyReport}
      fetchMonthToDate={getMonthToDateReport}
      fetchPreviousMonth={getPreviousMonthReport}
      fetchMonthlyTrend={getMonthlyTrend}
    />
  );
}
