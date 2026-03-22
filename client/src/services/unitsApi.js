import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

const BASE = '/units';

export async function fetchUnits(token) {
  const res = await apiClient.get(BASE, getAuthHeaders(token));
  return res.data?.units ?? [];
}

export async function createUnit(token, payload) {
  const res = await apiClient.post(BASE, payload, getAuthHeaders(token));
  return res.data;
}
