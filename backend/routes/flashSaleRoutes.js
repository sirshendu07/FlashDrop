import { Router } from "express";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";
import rateLimit from "../middleware/rateLimiter.js";
import {
  streamFlashStock,
  createFlashSale,
  listFlashSales,
  buyFlashSale,
  joinFlashWaitlist,
} from "../controllers/flashSaleController.js";

const router = Router();
const flashBuyLimiter = rateLimit({ prefix: "flashbuy", windowSec: 10, max: 5 });

router.get("/", listFlashSales);
router.get("/stream", streamFlashStock);
router.post("/", protect, requireAdmin, createFlashSale);
router.post("/:id/buy", protect, flashBuyLimiter, buyFlashSale);
router.post("/:id/waitlist", protect, joinFlashWaitlist);

export default router;