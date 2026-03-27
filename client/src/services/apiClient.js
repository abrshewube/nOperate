import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_BASE_URL || 'https://noperate.onrender.com/api';

export const apiClient = axios.create({
  baseURL,
  withCredentials: false,
});


