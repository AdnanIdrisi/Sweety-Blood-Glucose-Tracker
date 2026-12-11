import api from './api.js';

export async function getReadings({ page = 1, limit = 20, date } = {}) {
  const params = { page, limit };
  if (date) params.date = date;
  const { data } = await api.get('/readings', { params });
  return data.data;
}

export async function createReading(payload) {
  const { data } = await api.post('/readings', payload);
  return data.data;
}

export async function updateReading(id, payload) {
  const { data } = await api.put(`/readings/${id}`, payload);
  return data.data;
}

export async function deleteReading(id) {
  const { data } = await api.delete(`/readings/${id}`);
  return data;
}
