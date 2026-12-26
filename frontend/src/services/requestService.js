import api from './api'

export const requestService = {
  create: (payload) => api.post('/requests', payload).then((r) => r.data),
  mine: () => api.get('/requests/my').then((r) => r.data),
  incoming: () => api.get('/requests/incoming').then((r) => r.data),
  approve: (id) => api.patch(`/requests/${id}/approve`).then((r) => r.data),
  reject: (id, reason) => api.patch(`/requests/${id}/reject`, { reason }).then((r) => r.data),
  refreshPickupOtp: (id) => api.patch(`/requests/${id}/refresh-pickup-otp`).then((r) => r.data),
  refreshDeliveryOtp: (id) => api.patch(`/requests/${id}/refresh-delivery-otp`).then((r) => r.data),
  confirmReceived: (id, inspectionNotes) =>
    api.patch(`/requests/${id}/confirm-received`, { inspectionNotes }).then((r) => r.data),
  arrangement: (requestId) =>
    api.get(`/delivery-arrangements/requests/${requestId}`).then((r) => r.data),
  selfPickup: (requestId, payload) =>
    api.post(`/delivery-arrangements/requests/${requestId}/self-pickup`, payload).then((r) => r.data),
  offerDonorDelivery: (requestId, payload) =>
    api.post(`/delivery-arrangements/requests/${requestId}/donor-delivery`, payload).then((r) => r.data),
  confirmDonorDelivery: (arrangementId) =>
    api.patch(`/delivery-arrangements/${arrangementId}/confirm`).then((r) => r.data),
  declineDonorDelivery: (arrangementId) =>
    api.patch(`/delivery-arrangements/${arrangementId}/decline`).then((r) => r.data),
  verifySelfPickup: (arrangementId, code) =>
    api.patch(`/delivery-arrangements/${arrangementId}/verify-pickup`, { code }).then((r) => r.data),
  markDonorDelivered: (arrangementId) =>
    api.patch(`/delivery-arrangements/${arrangementId}/mark-delivered`).then((r) => r.data),
}

export const assignmentService = {
  available: () => api.get('/assignments/available').then((r) => r.data),
  mine: () => api.get('/assignments/my').then((r) => r.data),
  detail: (id) => api.get(`/assignments/${id}`).then((r) => r.data),
  route: (id) => api.get(`/assignments/${id}/route`).then((r) => r.data),
  accept: (id) => api.patch(`/assignments/${id}/accept`).then((r) => r.data),
  decline: (id, reason) => api.patch(`/assignments/${id}/decline`, { reason }).then((r) => r.data),
  confirmPickup: (id, otp) => api.patch(`/assignments/${id}/pickup`, { otp }).then((r) => r.data),
  confirmDelivery: (id, otp) => api.patch(`/assignments/${id}/deliver`, { otp }).then((r) => r.data),
  release: (id) => api.patch(`/assignments/${id}/release`).then((r) => r.data),
  cancel: (id, reason) => api.patch(`/assignments/${id}/cancel`, { reason }).then((r) => r.data),
  shareLocation: (id, payload) => api.post(`/assignments/${id}/location`, payload).then((r) => r.data),
  startLocation: (id) => api.patch(`/assignments/${id}/location/start`).then((r) => r.data),
  stopLocation: (id) => api.patch(`/assignments/${id}/location/stop`).then((r) => r.data),
  getLocation: (id) => api.get(`/assignments/${id}/location`).then((r) => r.data),
  reportIncident: (id, payload) => api.post(`/assignments/${id}/incident`, payload).then((r) => r.data),
  submitFeedback: (id, payload) => api.post(`/assignments/${id}/feedback`, payload).then((r) => r.data),
}
