import axios from 'axios'

const BASE_URL = '/api'

const api = axios.create({ baseURL: BASE_URL })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/'
    }
    return Promise.reject(err)
  }
)

export default api

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
}

export const usersAPI = {
  list: (role) => {
    const params = role ? { role } : undefined
    return api.get('/users/', { params })
  },
  create: (data) => api.post('/users/', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  resetPassword: (id, pwd) => api.post(`/users/${id}/reset-password`, null, { params: { new_password: pwd } }),
  updateMyAccount: (data) => api.put('/users/me/account', data),
  chefs: () => api.get('/users/staff/chefs'),
  setMyStatus: (status) => api.put('/users/me/status', { status }),
}

export const menuAPI = {
  list: (params) => api.get('/menu/', { params }),
  categories: () => api.get('/menu/categories'),
  create: (data) => api.post('/menu/', data),
  update: (id, data) => api.put(`/menu/${id}`, data),
  delete: (id) => api.delete(`/menu/${id}`),
}

export const ordersAPI = {
  all: (params) => api.get('/orders/', { params }),
  my: () => api.get('/orders/my'),
  ready: () => api.get('/orders/ready'),
  pending: () => api.get('/orders/pending'),
  get: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders/', data),
  addItems: (id, data) => api.post(`/orders/${id}/items`, data),
  updateStatus: (id, data) => api.put(`/orders/${id}/status`, data),
  markPaid: (id) => api.put(`/orders/${id}/paid`),
}

export const billsAPI = {
  generate: (orderId, data) => api.post(`/bills/generate/${orderId}`, data),
  get: (orderId) => api.get(`/bills/${orderId}`),
  list: () => api.get('/bills/'),
}

export const reservationsAPI = {
  list: () => api.get('/reservations/'),
  create: (data) => api.post('/reservations/', data),
  cancel: (id) => api.put(`/reservations/${id}/cancel`),
  delete: (id) => api.delete(`/reservations/${id}`),
}

export const analyticsAPI = {
  summary: () => api.get('/analytics/summary'),
  topItems: (limit = 10) => api.get('/analytics/top-items', { params: { limit } }),
  revenueByCategory: () => api.get('/analytics/revenue-by-category'),
  staffPerformance: () => api.get('/analytics/staff-performance'),
  paymentBreakdown: () => api.get('/analytics/payment-breakdown'),
  hourlyOrders: () => api.get('/analytics/hourly-orders'),
}

export const kitchenAPI = {
  queue:      ()       => api.get('/kitchen/queue'),
  myItems:    ()       => api.get('/kitchen/myitems'),
  completed:  ()       => api.get('/kitchen/completed'),
  claim:      (id)     => api.put(`/kitchen/${id}/claim`),
  markReady:  (id)     => api.put(`/kitchen/${id}/ready`),
}

export const attendanceAPI = {
  status:   () => api.get('/attendance/status'),
  clockIn:  () => api.post('/attendance/clock-in'),
  clockOut: () => api.post('/attendance/clock-out'),
  logs:     () => api.get('/attendance/logs'),
}

export const tablesAPI = {
  list:   () => api.get('/tables/'),
  create: (data) => api.post('/tables/', data),
  update: (id, data) => api.put(`/tables/${id}`, data),
  delete: (id) => api.delete(`/tables/${id}`),
}
