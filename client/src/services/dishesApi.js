import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

// Menu items for orders (waiter, barista, etc.) — uses /dishes (allowed for WAITER).
export async function fetchDishes(token) {
  const res = await apiClient.get('/dishes', getAuthHeaders(token));
  return res.data.items || [];
}

// --- Dish APIs (menu items; inventory/kitchen manager) ---

export async function createDish(token, payload) {
  const res = await apiClient.post('/dishes', payload, getAuthHeaders(token));
  return res.data;
}

export async function updateDish(token, itemId, payload) {
  const res = await apiClient.patch(
    `/dishes/${itemId}`,
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}

export async function adjustDishStockApi(token, itemId, delta) {
  const res = await apiClient.patch(
    `/dishes/${itemId}/adjust-stock`,
    { delta },
    getAuthHeaders(token),
  );
  return res.data;
}


