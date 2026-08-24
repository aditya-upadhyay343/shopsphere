import api from './api';

export const categoryService = {
  getCategories: () => api.get('/categories').then((r) => r.data),
  getCategory: (idOrSlug) => api.get(`/categories/${idOrSlug}`).then((r) => r.data),
  createCategory: (formData) =>
    api
      .post('/categories', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),
  updateCategory: (id, formData) =>
    api
      .put(`/categories/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data),
  deleteCategory: (id) => api.delete(`/categories/${id}`).then((r) => r.data),
};
