import axios from 'axios';

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });
const data = (r) => r.data;

export const api = {
  health: () => http.get('/health').then(data),
  stats: () => http.get('/stats').then(data),
  invoices: (params) => http.get('/invoices', { params }).then(data),
  invoice: (id) => http.get(`/invoices/${id}`).then(data),
  fileUrl: (id) => `${http.defaults.baseURL}/invoices/${id}/file`,
  upload: (file, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    return http.post('/invoices', form, { onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / (e.total || 1))) }).then(data);
  },
  decide: (id, decision, note) => http.post(`/invoices/${id}/decision`, { decision, note }).then(data),
  remove: (id) => http.delete(`/invoices/${id}`).then(data),
  settings: () => http.get('/settings').then(data),
  saveSettings: (s) => http.put('/settings', s).then(data),
  purchaseOrders: () => http.get('/purchase-orders').then(data),
  addPO: (po) => http.post('/purchase-orders', po).then(data),
  deletePO: (n) => http.delete(`/purchase-orders/${encodeURIComponent(n)}`).then(data),
};

export const errMsg = (e) => e.response?.data?.error || e.message || 'Something went wrong';
