import validator from "validator";
import Product from "../models/productModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  MAX_QTY_PER_ITEM,
  getRawCart,
  setCartItem,
  removeCartItem,
  clearCart,
  getHydratedCart,
} from "../services/cartService.js";

const validateProductAndStock = async (productId, targetQty) => {
  if (!validator.isMongoId(productId)) throw new ApiError(400, "Invalid product ID");
  if (!Number.isInteger(targetQty) || targetQty < 1 || targetQty > MAX_QTY_PER_ITEM) {
    throw new ApiError(400, `Quantity must be an integer between 1 and ${MAX_QTY_PER_ITEM}`);
  }

  const product = await Product.findOne({ _id: productId, isActive: true }).select("stock").lean();
  if (!product) throw new ApiError(404, "Product not found");
  if (product.stock < targetQty) {
    throw new ApiError(400, `Only ${product.stock} left in stock`);
  }
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getHydratedCart(req.user.id);
  res.json(cart);
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body || {};
  const addQty = Number(req.body?.qty ?? 1);
  if (!Number.isInteger(addQty) || addQty < 1) {
    throw new ApiError(400, "qty must be a positive integer");
  }

  const raw = await getRawCart(req.user.id);
  const newQty = (Number(raw[productId]) || 0) + addQty;
  await validateProductAndStock(productId, newQty);

  await setCartItem(req.user.id, productId, newQty);
  const cart = await getHydratedCart(req.user.id);
  res.status(200).json(cart);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const qty = Number(req.body?.qty);

  if (!validator.isMongoId(productId)) throw new ApiError(400, "Invalid product ID");
  if (qty === 0) {
    await removeCartItem(req.user.id, productId);
  } else {
    await validateProductAndStock(productId, qty);
    await setCartItem(req.user.id, productId, qty);
  }

  const cart = await getHydratedCart(req.user.id);
  res.json(cart);
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!validator.isMongoId(productId)) throw new ApiError(400, "Invalid product ID");

  await removeCartItem(req.user.id, productId);
  const cart = await getHydratedCart(req.user.id);
  res.json(cart);
});

export const emptyCart = asyncHandler(async (req, res) => {
  await clearCart(req.user.id);
  res.json({ items: [], itemCount: 0, subtotalPaise: 0 });
});