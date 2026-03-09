import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchNetworkOverview(token) {
  const res = await apiClient.get(
    '/executive/overview',
    getAuthHeaders(token),
  );
  return res.data;
}


