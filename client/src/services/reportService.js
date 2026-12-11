import api from './api.js';

export async function getDailyReport(date) {
  const { data } = await api.get('/reports/daily', { params: date ? { date } : {} });
  return data.data;
}

export async function getMonthToDateReport(date) {
  const { data } = await api.get('/reports/month-to-date', { params: date ? { date } : {} });
  return data.data;
}

export async function getPreviousMonthReport(date) {
  const { data } = await api.get('/reports/previous-month', { params: date ? { date } : {} });
  return data.data;
}

export async function getMonthlyTrend(month) {
  const { data } = await api.get('/reports/monthly-trend', { params: month ? { month } : {} });
  return data.data;
}
