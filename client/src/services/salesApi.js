import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchSalesAnalytics(token, params = {}) {
  const res = await apiClient.get('/orders/analytics/sales', {
    ...getAuthHeaders(token),
    params: { from: params.from, to: params.to },
  });
  return res.data;
}
