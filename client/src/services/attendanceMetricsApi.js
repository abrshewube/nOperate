import { apiClient } from './apiClient.js';
import { getAuthHeaders } from './managementApi.js';

export async function fetchStaffAttendanceMetrics(token, days = 7) {
  const res = await apiClient.get(
    '/metrics/restaurant/attendance',
    {
      ...getAuthHeaders(token),
      params: { days },
    },
  );
  return res.data;
}


