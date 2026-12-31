import api from "./client";

export const flashSaleApi = {
  list: () => api.get("/api/flash-sales").then((r) => r.data),
  create: (payload) => api.post("/api/flash-sales", payload).then((r) => r.data),
  buy: (id, shippingAddress) =>
    api.post(`/api/flash-sales/${id}/buy`, { shippingAddress }).then((r) => r.data),
  joinWaitlist: (id) =>
    api.post(`/api/flash-sales/${id}/waitlist`).then((r) => r.data),
};
