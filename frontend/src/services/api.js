import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

export const fetchHealth = () => api.get('/health').then((res) => res.data);

export const fetchDashboard = (params) =>
  api.get('/dashboard', { params }).then((res) => res.data);

export const fetchTransactions = (params) =>
  api.get('/transactions', { params }).then((res) => res.data);

export const fetchTransactionById = (txId) =>
  api.get(`/transactions/${encodeURIComponent(txId)}`).then((res) => res.data);

export const fetchAnomalies = (params) =>
  api.get('/anomalies', { params }).then((res) => res.data);

export const uploadDatasetCsv = (file, mode = 'append') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('mode', mode);
  return api
    .post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((res) => res.data);
};

export const fetchUploadBatches = () =>
  api.get('/upload/batches').then((res) => res.data);

export const fetchInsights = () =>
  api.get('/insights').then((res) => res.data);

export const getExportUrl = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return `/api/export${query ? `?${query}` : ''}`;
};

export const getTemplateUrl = () => '/api/upload/template';

export default api;
