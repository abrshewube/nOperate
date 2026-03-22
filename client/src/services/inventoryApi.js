import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

const BASE = '/inventory-items';

export async function fetchMaterials(token) {
  const res = await apiClient.get(BASE, getAuthHeaders(token));
  return res.data?.items ?? [];
}

export async function createMaterial(token, payload) {
  const res = await apiClient.post(BASE, payload, getAuthHeaders(token));
  return res.data;
}

export async function updateMaterial(token, id, payload) {
  const res = await apiClient.patch(`${BASE}/${id}`, payload, getAuthHeaders(token));
  return res.data;
}

export async function adjustMaterialStock(token, id, delta) {
  const res = await apiClient.patch(
    `${BASE}/${id}/adjust-stock`,
    { delta },
    getAuthHeaders(token),
  );
  return res.data;
}
