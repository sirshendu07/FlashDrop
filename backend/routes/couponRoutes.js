import { Router } from "express";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";
import {
  createCoupon,
  getMyCoupons,
  toggleCoupon,
  previewCoupon,
} from "../controllers/couponController.js";

const router = Router();

router.post("/preview", protect, previewCoupon);
router.get("/mine", protect, requireAdmin, getMyCoupons);
router.post("/", protect, requireAdmin, createCoupon);
router.patch("/:id/toggle", protect, requireAdmin, toggleCoupon);

export default router;