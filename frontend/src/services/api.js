import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status
    const data = err.response?.data
    console.error(`[API Error ${status || 'Network'}]`, data || err.message)
    return Promise.reject(err)
  }
)

export const getDashboardStats = () => api.get('/dashboard/stats')
export const getDashboardCharts = () => api.get('/dashboard/charts')

export const getTransactions = (params) => api.get('/transactions', { params })
export const getTransaction = (id) => api.get(`/transactions/${id}`)
export const uploadCsv = (formData) =>
  api.post('/transactions/upload-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
export const generateTransactions = (n = 50, source = 'api') =>
  api.post('/transactions/generate', { n, source })
export const exportCsv = () =>
  api.get('/transactions/export/csv', { responseType: 'blob' })

export const predictSingle = (payload) => api.post('/predict/single', payload)

export const getAlerts = (params) => api.get('/alerts', { params })
export const getAlertStats = () => api.get('/alerts/stats')
export const updateAlert = (id, data) => api.put(`/alerts/${id}`, data)

export const getMlMetrics = () => api.get('/ml/metrics')
export const getMlStatus = () => api.get('/ml/status')
export const retrainModel = () => api.post('/ml/retrain', {})

export default api
