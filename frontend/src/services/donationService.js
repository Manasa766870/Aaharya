import api from './api'

export const donationService = {
  explore: (params = {}) => api.get('/donations', { params }).then((r) => r.data),
  detail: (id) => api.get(`/donations/${id}`).then((r) => r.data),
  history: (id) => api.get(`/donations/${id}/history`).then((r) => r.data),
  matches: (id) => api.get(`/donations/${id}/matches`).then((r) => r.data),
  mine: () => api.get('/donations/my').then((r) => r.data),
  create: (payload) => api.post('/donations', payload).then((r) => r.data),
  cancel: (id) => api.patch(`/donations/${id}/cancel`).then((r) => r.data),
}
