import api from "./client";

export const orderApi = {
  checkout: (payload, idempotencyKey) =>
    api
      .post("/api/orders/checkout", payload, {
        headers: { "Idempotency-Key": idempotencyKey },
      })
      .then((r) => r.data),
  pay: (id) => api.post(`/api/orders/${id}/pay`).then((r) => r.data),
  list: () => api.get("/api/orders").then((r) => r.data),
  getById: (id) => api.get(`/api/orders/${id}`).then((r) => r.data),
};
