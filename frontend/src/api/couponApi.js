import api from "./client";

export const couponApi = {
  preview: (code) => api.post("/api/coupons/preview", { code }).then((r) => r.data),
  getMine: () => api.get("/api/coupons/mine").then((r) => r.data),
  create: (payload) => api.post("/api/coupons", payload).then((r) => r.data),
  toggle: (id) => api.patch(`/api/coupons/${id}/toggle`).then((r) => r.data),
};
