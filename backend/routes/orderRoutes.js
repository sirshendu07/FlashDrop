import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import rateLimit from "../middleware/rateLimiter.js";
import { checkout, payOrder, getMyOrders, getOrderById } from "../controllers/orderController.js";

const router = Router();
const checkoutLimiter = rateLimit({ prefix: "checkout", windowSec: 60, max: 10 });

router.use(protect);

router.post("/checkout", checkoutLimiter, checkout);
router.post("/:id/pay", payOrder);
router.get("/", getMyOrders);
router.get("/:id", getOrderById);

export default router;