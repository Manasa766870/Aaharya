import api from './api'

export const userService = {
  getProfile: () => api.get('/users/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/users/me', payload).then((r) => r.data),
  notifications: () => api.get('/notifications').then((r) => r.data),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllNotificationsRead: () => api.patch('/notifications/read-all').then((r) => r.data),
  publicImpact: () => api.get('/public/impact').then((r) => r.data),
  announcements: () => api.get('/announcements').then((r) => r.data),
  donorStats: () => api.get('/analytics/donor').then((r) => r.data),
  recipientStats: () => api.get('/analytics/recipient').then((r) => r.data),
  volunteerStats: () => api.get('/analytics/volunteer').then((r) => r.data),
  submitReport: (payload) => api.post('/reports', payload).then((r) => r.data),
}

export const adminService = {
  overview: () => api.get('/admin/overview').then((r) => r.data),
  users: (role) => api.get('/admin/users', { params: role ? { role } : {} }).then((r) => r.data),
  verifyUser: (id, verified) => api.patch(`/admin/users/${id}/verify`, { verified }).then((r) => r.data),
  toggleActive: (id, active) => api.patch(`/admin/users/${id}/status`, { active }).then((r) => r.data),
  donations: () => api.get('/admin/donations').then((r) => r.data),
  requests: () => api.get('/admin/requests').then((r) => r.data),
  assignments: () => api.get('/admin/assignments').then((r) => r.data),
  reports: () => api.get('/admin/reports').then((r) => r.data),
  resolveReport: (id, status, resolutionNote) =>
    api.patch(`/admin/reports/${id}/resolve`, { status, resolutionNote }).then((r) => r.data),
  announcements: () => api.get('/admin/announcements').then((r) => r.data),
  createAnnouncement: (payload) => api.post('/admin/announcements', payload).then((r) => r.data),
  settings: () => api.get('/admin/settings').then((r) => r.data),
  updateSetting: (payload) => api.put('/admin/settings', payload).then((r) => r.data),
  auditLogs: () => api.get('/admin/audit-logs').then((r) => r.data),
}
