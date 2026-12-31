import { Router } from "express";
import {
  signup,
  verifyEmail,
  resendVerifyOtp,
  login,
  refresh,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  logoutAll,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import rateLimit from "../middleware/rateLimiter.js";

const router = Router();

const authLimiter = rateLimit({ prefix: "auth", windowSec: 60, max: 10 });
const otpLimiter = rateLimit({ prefix: "otp", windowSec: 300, max: 5 });

router.post("/signup", authLimiter, signup);
router.post("/verify-otp", authLimiter, verifyEmail);
router.post("/resend-otp", otpLimiter, resendVerifyOtp);
router.post("/login", authLimiter, login);
router.post("/refresh", authLimiter, refresh);
router.post("/logout", logout);
router.post("/logout-all", protect, logoutAll);
router.post("/forgot-password", otpLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);
router.get("/profile", protect, getProfile);
router.patch("/profile", protect, updateProfile);
router.patch("/change-password", protect, authLimiter, changePassword);

export default router;