import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchMyTasks(token, category) {
  const res = await apiClient.get('/tasks/my', {
    ...getAuthHeaders(token),
    params: category ? { category } : undefined,
  });
  return res.data.items;
}

export async function completeMyTask(token, taskId) {
  const res = await apiClient.patch(
    `/tasks/${taskId}/complete`,
    {},
    getAuthHeaders(token),
  );
  return res.data;
}

export async function checkIn(token) {
  const res = await apiClient.post(
    '/attendance/check-in',
    {},
    getAuthHeaders(token),
  );
  return res.data;
}

export async function checkOut(token) {
  const res = await apiClient.post(
    '/attendance/check-out',
    {},
    getAuthHeaders(token),
  );
  return res.data;
}

export async function fetchMyAttendance(token) {
  const res = await apiClient.get(
    '/attendance/my',
    getAuthHeaders(token),
  );
  return res.data.items;
}

export async function createIncidentReport(token, payload) {
  const res = await apiClient.post(
    '/incidents',
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}


