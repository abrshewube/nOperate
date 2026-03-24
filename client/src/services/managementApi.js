import { apiClient } from './apiClient.js';

export function getAuthHeaders(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}

export async function fetchStaff(token) {
  const res = await apiClient.get('/staff', getAuthHeaders(token));
  return res.data.items;
}

export async function fetchBranches(token) {
  const res = await apiClient.get(
    '/restaurants/me/branches',
    getAuthHeaders(token),
  );
  return res.data;
}

export async function fetchGeofenceSettings(token) {
  const res = await apiClient.get(
    '/restaurants/me/geofence',
    getAuthHeaders(token),
  );
  return res.data;
}

export async function updateGeofenceSettings(token, payload) {
  const res = await apiClient.put(
    '/restaurants/me/geofence',
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function fetchShiftSettings(token) {
  const res = await apiClient.get(
    '/restaurants/me/shift-settings',
    getAuthHeaders(token),
  );
  return res.data;
}

export async function updateShiftSettings(token, payload) {
  const res = await apiClient.put(
    '/restaurants/me/shift-settings',
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function createStaffMember(token, payload) {
  const res = await apiClient.post(
    '/auth/create-user',
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function updateStaffMember(token, staffId, payload) {
  const res = await apiClient.patch(
    `/staff/${staffId}`,
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

// Task Template APIs
export async function fetchTaskTemplates(token, params = {}) {
  const queryParams = new URLSearchParams(params).toString();
  const url = `/task-templates${queryParams ? `?${queryParams}` : ''}`;
  const res = await apiClient.get(url, getAuthHeaders(token));
  return res.data.items;
}

export async function createTaskTemplate(token, payload) {
  const res = await apiClient.post(
    '/task-templates',
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function updateTaskTemplate(token, templateId, payload) {
  const res = await apiClient.patch(
    `/task-templates/${templateId}`,
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function deleteTaskTemplate(token, templateId) {
  const res = await apiClient.delete(
    `/task-templates/${templateId}`,
    getAuthHeaders(token),
  );
  return res.data;
}


