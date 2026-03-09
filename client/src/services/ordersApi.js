import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function createOrder(token, payload) {
  const res = await apiClient.post('/orders', payload, getAuthHeaders(token));
  return res.data;
}

export async function fetchWaiterActiveOrders(token) {
  const res = await apiClient.get(
    '/orders/waiter/active',
    getAuthHeaders(token),
  );
  return res.data.items;
}

export async function fetchKitchenQueue(token) {
  const res = await apiClient.get('/orders/kitchen', getAuthHeaders(token));
  return res.data.items;
}

export async function fetchBarQueue(token) {
  const res = await apiClient.get('/orders/bar', getAuthHeaders(token));
  return res.data.items;
}

export async function updateOrderStatus(token, orderId, status) {
  const res = await apiClient.patch(
    `/orders/${orderId}/status`,
    { status },
    getAuthHeaders(token),
  );
  return res.data;
}


