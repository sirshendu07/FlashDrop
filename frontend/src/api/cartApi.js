import api from "./client";

export const cartApi = {
  get: () => api.get("/api/cart").then((r) => r.data),
  add: (productId, qty = 1) =>
    api.post("/api/cart", { productId, qty }).then((r) => r.data),
  update: (productId, qty) =>
    api.patch(`/api/cart/${productId}`, { qty }).then((r) => r.data),
  remove: (productId) => api.delete(`/api/cart/${productId}`).then((r) => r.data),
  clear: () => api.delete("/api/cart").then((r) => r.data),
};
