import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchDishes(token) {
  const res = await apiClient.get('/dishes', getAuthHeaders(token));
  return res.data.items;
}


