import validator from "validator";
import Coupon from "../models/couponModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getHydratedCart } from "../services/cartService.js";
import { previewCouponDiscount } from "../services/couponService.js";

export const createCoupon = asyncHandler(async (req, res) => {
  const { code, expiresAt } = req.body || {};
  const discountPercent = Number(req.body?.discountPercent);
  const maxDiscountPaise = Number(req.body?.maxDiscountPaise);
  const minOrderPaise = Number(req.body?.minOrderPaise ?? 0);
  const maxUses = Number(req.body?.maxUses);

  if (!code?.trim() || !/^[A-Z0-9_-]{3,20}$/i.test(code.trim())) {
    throw new ApiError(400, "Code must be 3-20 letters, numbers, _ or -");
  }
  if (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 90) {
    throw new ApiError(400, "discountPercent must be an integer between 1 and 90");
  }
  if (!Number.isInteger(maxDiscountPaise) || maxDiscountPaise < 100) {
    throw new ApiError(400, "maxDiscountPaise must be an integer >= 100");
  }
  if (!Number.isInteger(minOrderPaise) || minOrderPaise < 0) {
    throw new ApiError(400, "minOrderPaise must be an integer >= 0");
  }
  if (!Number.isInteger(maxUses) || maxUses < 1) {
    throw new ApiError(400, "maxUses must be an integer >= 1");
  }

  const expiry = new Date(expiresAt);
  if (!expiresAt || Number.isNaN(expiry.getTime()) || expiry <= new Date()) {
    throw new ApiError(400, "expiresAt must be a valid future date");
  }

  const coupon = await Coupon.create({
    code: code.trim().toUpperCase(),
    discountPercent,
    maxDiscountPaise,
    minOrderPaise,
    maxUses,
    expiresAt: expiry,
    createdBy: req.user.id,
  });

  res.status(201).json({ coupon });
});

export const getMyCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
  res.json({ count: coupons.length, coupons });
});

export const toggleCoupon = asyncHandler(async (req, res) => {
  if (!validator.isMongoId(req.params.id)) throw new ApiError(400, "Invalid coupon ID");
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, "Coupon not found");
  if (coupon.createdBy.toString() !== req.user.id) {
    throw new ApiError(403, "You can only manage coupons you created");
  }

  coupon.isActive = !coupon.isActive;
  await coupon.save();
  res.json({ coupon });
});

export const previewCoupon = asyncHandler(async (req, res) => {
  const cart = await getHydratedCart(req.user.id);
  if (!cart.items.length) throw new ApiError(400, "Your cart is empty");

  const result = await previewCouponDiscount(req.body?.code, req.user.id, cart.subtotalPaise);
  res.json({ subtotalPaise: cart.subtotalPaise, ...result });
});