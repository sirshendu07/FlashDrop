import api from "./client";

export const productApi = {
  list: (params) => api.get("/api/products", { params }).then((r) => r.data),
  trending: (limit = 10) =>
    api.get("/api/products/trending", { params: { limit } }).then((r) => r.data),
  recentlyViewed: () => api.get("/api/products/recently-viewed").then((r) => r.data),
  getById: (id) => api.get(`/api/products/${id}`).then((r) => r.data),

  getMine: () => api.get("/api/products/mine").then((r) => r.data),
  create: (formData) =>
    api
      .post("/api/products", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  update: (id, payload) => {
    const isForm = payload instanceof FormData;
    return api
      .patch(`/api/products/${id}`, payload, {
        headers: isForm ? { "Content-Type": "multipart/form-data" } : undefined,
      })
      .then((r) => r.data);
  },
  setOffer: (id, payload) =>
    api.patch(`/api/products/${id}/offer`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/api/products/${id}`).then((r) => r.data),
};
