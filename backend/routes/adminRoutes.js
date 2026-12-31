import { Router } from "express";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";
import rateLimit from "../middleware/rateLimiter.js";
import {
  triggerFlashLab,
  fetchSystemMetrics,
  clearCacheMetrics,
} from "../controllers/adminSystemController.js";

const router = Router();
const labLimiter = rateLimit({ prefix: "adminlab", windowSec: 60, max: 6 });

router.use(protect, requireAdmin);

router.post("/lab/flash-test", labLimiter, triggerFlashLab);
router.get("/metrics", fetchSystemMetrics);
router.post("/metrics/reset-cache", clearCacheMetrics);

export default router;