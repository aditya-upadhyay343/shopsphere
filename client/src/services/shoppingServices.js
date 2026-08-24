import api from './api';

export const cartService = {
  getCart: () => api.get('/cart').then((r) => r.data),
  addToCart: (productId, quantity = 1) => api.post('/cart/items', { productId, quantity }).then((r) => r.data),
  updateItem: (itemId, quantity) => api.put(`/cart/items/${itemId}`, { quantity }).then((r) => r.data),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}`).then((r) => r.data),
  applyCoupon: (code) => api.post('/cart/coupon', { code }).then((r) => r.data),
  removeCoupon: () => api.delete('/cart/coupon').then((r) => r.data),
  clearCart: () => api.delete('/cart').then((r) => r.data),
};

export const wishlistService = {
  getWishlist: () => api.get('/wishlist').then((r) => r.data),
  addToWishlist: (productId) => api.post(`/wishlist/${productId}`).then((r) => r.data),
  removeFromWishlist: (productId) => api.delete(`/wishlist/${productId}`).then((r) => r.data),
  moveToCart: (productId) => api.post(`/wishlist/${productId}/move-to-cart`).then((r) => r.data),
};

export const addressService = {
  getAddresses: () => api.get('/addresses').then((r) => r.data),
  createAddress: (data) => api.post('/addresses', data).then((r) => r.data),
  updateAddress: (id, data) => api.put(`/addresses/${id}`, data).then((r) => r.data),
  deleteAddress: (id) => api.delete(`/addresses/${id}`).then((r) => r.data),
};
