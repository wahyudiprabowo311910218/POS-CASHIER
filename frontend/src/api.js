import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Token disimpan di memori saja (hilang saat halaman di-refresh -> login ulang)
let token = null;
let onUnauthorized = () => {};

export const setToken = (t) => { token = t; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((cfg) => {
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && token) onUnauthorized();
    return Promise.reject(err);
  }
);

export const errMsg = (err) => err.response?.data?.message || 'Gagal terhubung ke server';

export async function downloadExcel(from, to) {
  const res = await api.get('/reports/export', {
    params: { date_from: from, date_to: to },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = `laporan-${from}_${to}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
