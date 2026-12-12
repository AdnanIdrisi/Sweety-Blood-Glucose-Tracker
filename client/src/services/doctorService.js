import api from './api.js';

export async function getAssignedPatients() {
  const { data } = await api.get('/doctor/patients');
  return data.data.patients;
}

export async function assignPatientByEmail(email) {
  const { data } = await api.post('/doctor/patients', { email });
  return data.data.patient;
}

export async function unassignPatient(patientId) {
  const { data } = await api.delete(`/doctor/patients/${patientId}`);
  return data;
}

export async function getPatientDailyReport(patientId, date) {
  const { data } = await api.get(`/doctor/patients/${patientId}/reports/daily`, {
    params: date ? { date } : {},
  });
  return data.data;
}

export async function getPatientMonthToDateReport(patientId, date) {
  const { data } = await api.get(`/doctor/patients/${patientId}/reports/month-to-date`, {
    params: date ? { date } : {},
  });
  return data.data;
}

export async function getPatientPreviousMonthReport(patientId, date) {
  const { data } = await api.get(`/doctor/patients/${patientId}/reports/previous-month`, {
    params: date ? { date } : {},
  });
  return data.data;
}

export async function getPatientMonthlyTrend(patientId, month) {
  const { data } = await api.get(`/doctor/patients/${patientId}/reports/monthly-trend`, {
    params: month ? { month } : {},
  });
  return data.data;
}
