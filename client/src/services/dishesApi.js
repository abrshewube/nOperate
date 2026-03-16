import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

// NOTE: despite the file name, these APIs are now pure inventory APIs (no dish channel)

export async function fetchDishes(token) {
  const res = await apiClient.get(
    '/inventory-items',
    getAuthHeaders(token),
  );
  return res.data.items;
}

export async function createDish(token, payload) {
  const res = await apiClient.post(
    '/inventory-items',
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function updateDish(token, itemId, payload) {
  const res = await apiClient.patch(
    `/inventory-items/${itemId}`,
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function adjustDishStockApi(token, itemId, delta) {
  const res = await apiClient.patch(
    `/inventory-items/${itemId}/adjust-stock`,
    { delta },
    getAuthHeaders(token),
  );
  return res.data;
}


