import api from './api';

export const orderService = {
  createOrder: (data) => api.post('/orders', data).then((r) => r.data),
  getMyOrders: (params) => api.get('/orders/my', { params }).then((r) => r.data),
  getOrder: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  cancelItem: (orderId, itemId, reason) =>
    api.put(`/orders/${orderId}/items/${itemId}/cancel`, { reason }).then((r) => r.data),
  requestReturn: (orderId, itemId, reason) =>
    api.put(`/orders/${orderId}/items/${itemId}/return`, { reason }).then((r) => r.data),
  getSellerOrders: (params) => api.get('/orders/seller/mine', { params }).then((r) => r.data),
  updateItemStatus: (orderId, itemId, status) =>
    api.put(`/orders/${orderId}/items/${itemId}/status`, { status }).then((r) => r.data),
};

export const paymentService = {
  createPayment: (orderId) => api.post('/payments/create', { orderId }).then((r) => r.data),
  verifyPayment: (data) => api.post('/payments/verify', data).then((r) => r.data),
  markFailed: (orderId, reason) => api.post('/payments/failed', { orderId, reason }).then((r) => r.data),
};

export const reviewService = {
  getProductReviews: (productId, params) =>
    api.get(`/reviews/product/${productId}`, { params }).then((r) => r.data),
  createReview: (productId, data) => api.post(`/reviews/product/${productId}`, data).then((r) => r.data),
  updateReview: (id, data) => api.put(`/reviews/${id}`, data).then((r) => r.data),
  deleteReview: (id) => api.delete(`/reviews/${id}`).then((r) => r.data),
};

export const couponService = {
  getActiveCoupons: () => api.get('/coupons').then((r) => r.data),
  getManagedCoupons: () => api.get('/coupons/manage').then((r) => r.data),
  createCoupon: (data) => api.post('/coupons', data).then((r) => r.data),
  updateCoupon: (id, data) => api.put(`/coupons/${id}`, data).then((r) => r.data),
  deleteCoupon: (id) => api.delete(`/coupons/${id}`).then((r) => r.data),
};
