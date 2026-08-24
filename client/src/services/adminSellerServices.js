import api from './api';

export const sellerService = {
  getMyProfile: () => api.get('/sellers/me').then((r) => r.data),
  updateMyProfile: (formData) =>
    api
      .put('/sellers/me', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),
  getDashboard: () => api.get('/sellers/dashboard').then((r) => r.data),
  getStorefront: (idOrSlug) => api.get(`/sellers/${idOrSlug}/storefront`).then((r) => r.data),
};

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),

  getUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  setUserStatus: (id, isActive) => api.put(`/admin/users/${id}/status`, { isActive }).then((r) => r.data),

  getSellers: (params) => api.get('/admin/sellers', { params }).then((r) => r.data),
  approveSeller: (id) => api.put(`/admin/sellers/${id}/approve`).then((r) => r.data),
  rejectSeller: (id, reason) => api.put(`/admin/sellers/${id}/reject`, { reason }).then((r) => r.data),
  suspendSeller: (id) => api.put(`/admin/sellers/${id}/suspend`).then((r) => r.data),
  updateCommission: (id, commissionPercent) =>
    api.put(`/admin/sellers/${id}/commission`, { commissionPercent }).then((r) => r.data),

  getAllProducts: (params) => api.get('/admin/products', { params }).then((r) => r.data),
  setProductStatus: (id, status) => api.put(`/admin/products/${id}/status`, { status }).then((r) => r.data),

  getAllOrders: (params) => api.get('/admin/orders', { params }).then((r) => r.data),

  setReviewStatus: (id, status) => api.put(`/admin/reviews/${id}/status`, { status }).then((r) => r.data),
};

export const notificationService = {
  getNotifications: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markAsRead: (id) => api.put(`/notifications/${id}/read`).then((r) => r.data),
  markAllAsRead: () => api.put('/notifications/read-all').then((r) => r.data),
};
