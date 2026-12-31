import api from "./client";

export const adminApi = {
  runFlashLab: (payload) =>
    api.post("/api/admin/lab/flash-test", payload).then((r) => r.data),
  getMetrics: () => api.get("/api/admin/metrics").then((r) => r.data),
  resetCacheMetrics: () =>
    api.post("/api/admin/metrics/reset-cache").then((r) => r.data),
};
