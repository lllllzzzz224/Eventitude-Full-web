import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3333',
  timeout: 8000
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['X-Authorization'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const msg = error.response?.data?.error_message || error.response?.data?.message || 'Network Error';
    if (typeof window !== 'undefined' && status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject({ status, message: msg });
  }
);

export default api;
