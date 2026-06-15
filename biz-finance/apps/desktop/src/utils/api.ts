import axios from 'axios';
import { useAuthStore } from '../stores/auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://39.106.216.73';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const { token } = useAuthStore.getState();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data, error.message);
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;

// API 方法
export const authAPI = {
  login: (data: { username: string; password: string }) =>
    api.post('/api/auth/login', data),
  getMe: () => api.get('/api/auth/me'),
};

export const companyAPI = {
  get: () => api.get('/api/company'),
  update: (data: any) => api.put('/api/company', data),
};

export const accountAPI = {
  list: (params?: any) => api.get('/api/accounts', { params }),
  tree: () => api.get('/api/accounts/tree'),
  create: (data: any) => api.post('/api/accounts', data),
  update: (id: string, data: any) => api.put(`/api/accounts/${id}`, data),
  delete: (id: string) => api.delete(`/api/accounts/${id}`),
};

export const customerAPI = {
  list: (params?: any) => api.get('/api/customers', { params }),
  get: (id: string) => api.get(`/api/customers/${id}`),
  create: (data: any) => api.post('/api/customers', data),
  update: (id: string, data: any) => api.put(`/api/customers/${id}`, data),
  delete: (id: string) => api.delete(`/api/customers/${id}`),
};

export const supplierAPI = {
  list: (params?: any) => api.get('/api/suppliers', { params }),
  get: (id: string) => api.get(`/api/suppliers/${id}`),
  create: (data: any) => api.post('/api/suppliers', data),
  update: (id: string, data: any) => api.put(`/api/suppliers/${id}`, data),
  delete: (id: string) => api.delete(`/api/suppliers/${id}`),
};

export const invoiceAPI = {
  list: (params?: any) => api.get('/api/invoices', { params }),
  get: (id: string) => api.get(`/api/invoices/${id}`),
  create: (data: any) => api.post('/api/invoices', data),
  update: (id: string, data: any) => api.put(`/api/invoices/${id}`, data),
  updateStatus: (id: string, status: string) =>
    api.patch(`/api/invoices/${id}/status`, { status }),
  delete: (id: string) => api.delete(`/api/invoices/${id}`),
  stats: (params?: any) => api.get('/api/invoices/stats/summary', { params }),
};

export const receivableAPI = {
  list: (params?: any) => api.get('/api/receivables', { params }),
  get: (id: string) => api.get(`/api/receivables/${id}`),
  create: (data: any) => api.post('/api/receivables', data),
  update: (id: string, data: any) => api.put(`/api/receivables/${id}`, data),
  delete: (id: string) => api.delete(`/api/receivables/${id}`),
  addPayment: (id: string, data: any) =>
    api.post(`/api/receivables/${id}/payments`, data),
  aging: () => api.get('/api/receivables/aging/analysis'),
};

export const payableAPI = {
  list: (params?: any) => api.get('/api/payables', { params }),
  get: (id: string) => api.get(`/api/payables/${id}`),
  create: (data: any) => api.post('/api/payables', data),
  update: (id: string, data: any) => api.put(`/api/payables/${id}`, data),
  delete: (id: string) => api.delete(`/api/payables/${id}`),
  addPayment: (id: string, data: any) =>
    api.post(`/api/payables/${id}/payments`, data),
  aging: () => api.get('/api/payables/aging/analysis'),
};

export const reportAPI = {
  profitLoss: (params?: any) => api.get('/api/reports/profit-loss', { params }),
  receivableAging: () => api.get('/api/reports/receivable-aging'),
  payableAging: () => api.get('/api/reports/payable-aging'),
  invoiceStats: (params?: any) => api.get('/api/reports/invoice-stats', { params }),
};

export const userAPI = {
  list: () => api.get('/api/users'),
  create: (data: any) => api.post('/api/users', data),
  update: (id: string, data: any) => api.put(`/api/users/${id}`, data),
  delete: (id: string) => api.delete(`/api/users/${id}`),
};

export const aiAPI = {
  chat: (data: { message: string; history?: Array<{ role: string; content: string }> }) =>
    api.post('/api/ai/chat', data, { timeout: 120000 }),
  invoiceOCR: (data: { image: string }) =>
    api.post('/api/ai/invoice-ocr', data, { timeout: 120000 }),
  analyzeReport: (data: { type: 'monthly' | 'quarterly' | 'yearly' }) =>
    api.post('/api/ai/analyze-report', data, { timeout: 120000 }),
  predict: () => api.post('/api/ai/predict', null, { timeout: 120000 }),
};

export const cashierAPI = {
  list: (params?: any) => api.get('/api/cashier', { params }),
  summary: () => api.get('/api/cashier/summary'),
  create: (data: any) => api.post('/api/cashier', data),
  delete: (id: string) => api.delete(`/api/cashier/${id}`),
};
