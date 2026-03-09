import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchRestaurantOverview(token) {
  const res = await apiClient.get(
    '/metrics/restaurant/overview',
    getAuthHeaders(token),
  );
  return res.data;
}


