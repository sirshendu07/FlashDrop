import api from "./client";

export const authApi = {
  signup: (payload) => api.post("/api/auth/signup", payload).then((r) => r.data),
  verifyOtp: (payload) => api.post("/api/auth/verify-otp", payload).then((r) => r.data),
  resendOtp: (payload) => api.post("/api/auth/resend-otp", payload).then((r) => r.data),
  login: (payload) => api.post("/api/auth/login", payload).then((r) => r.data),
  logout: (refreshToken) => api.post("/api/auth/logout", { refreshToken }).then((r) => r.data),
  logoutAll: () => api.post("/api/auth/logout-all").then((r) => r.data),
  forgotPassword: (payload) =>
    api.post("/api/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) =>
    api.post("/api/auth/reset-password", payload).then((r) => r.data),
  getProfile: () => api.get("/api/auth/profile").then((r) => r.data),
  updateProfile: (payload) => api.patch("/api/auth/profile", payload).then((r) => r.data),
  changePassword: (payload) =>
    api.patch("/api/auth/change-password", payload).then((r) => r.data),
};
