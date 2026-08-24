import api from './api';

export const productService = {
  getProducts: (params) => api.get('/products', { params }).then((r) => r.data),
  getProduct: (id) => api.get(`/products/${id}`).then((r) => r.data),
  getBrands: () => api.get('/products/meta/brands').then((r) => r.data),
  getMyProducts: (params) => api.get('/products/seller/mine', { params }).then((r) => r.data),
  createProduct: (formData) =>
    api
      .post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),
  updateProduct: (id, formData) =>
    api
      .put(`/products/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),
  deleteProduct: (id) => api.delete(`/products/${id}`).then((r) => r.data),
  deleteProductImage: (id, publicId) =>
  api.delete(`/products/${id}/images/${encodeURIComponent(publicId)}`).then((r) => r.data),
};
