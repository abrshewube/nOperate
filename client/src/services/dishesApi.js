import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchDishes(token) {
  const res = await apiClient.get('/dishes', getAuthHeaders(token));
  return res.data.items;
}

export async function createDish(token, payload) {
  const res = await apiClient.post('/dishes', payload, getAuthHeaders(token));
  return res.data;
}

export async function updateDish(token, dishId, payload) {
  const res = await apiClient.patch(
    `/dishes/${dishId}`,
    payload,
    getAuthHeaders(token),
  );
  return res.data;
}


