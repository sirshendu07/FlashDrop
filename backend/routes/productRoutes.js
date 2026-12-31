import { Router } from "express";
import { protect, optionalProtect, requireAdmin } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import {
  createProduct,
  getMyProducts,
  updateProduct,
  setProductOffer,
  deleteProduct,
} from "../controllers/adminProductController.js";
import {
  listProducts,
  getProductById,
  getRecentlyViewed,
  getTrendingProducts,
} from "../controllers/productController.js";

const router = Router();

// Public & user read routes
router.get("/", listProducts);
router.get("/trending", getTrendingProducts);
router.get("/recently-viewed", protect, getRecentlyViewed);

// Admin routes
router.get("/mine", protect, requireAdmin, getMyProducts);
router.post("/", protect, requireAdmin, upload.single("image"), createProduct);
router.patch("/:id", protect, requireAdmin, upload.single("image"), updateProduct);
router.patch("/:id/offer", protect, requireAdmin, setProductOffer);
router.delete("/:id", protect, requireAdmin, deleteProduct);

// Single product detail (keep below static GET routes)
router.get("/:id", optionalProtect, getProductById);

export default router;