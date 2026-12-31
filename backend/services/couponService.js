import redis from "../config/redis.js";
import Coupon from "../models/couponModel.js";
import ApiError from "../utils/apiError.js";

const usedKey = (code) => `coupon:used:${code}`;

const computeDiscount = (coupon, subtotalPaise) => {
  const raw = Math.round((subtotalPaise * coupon.discountPercent) / 100);
  return Math.min(raw, coupon.maxDiscountPaise, subtotalPaise);
};

export const previewCouponDiscount = async (rawCode, userId, subtotalPaise) => {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw new ApiError(400, "Coupon code is required");

  const coupon = await Coupon.findOne({ code, isActive: true }).lean();
  if (!coupon) throw new ApiError(404, "Invalid or inactive coupon");
  if (coupon.expiresAt <= new Date()) throw new ApiError(400, "Coupon has expired");
  if (coupon.usedCount >= coupon.maxUses) throw new ApiError(400, "Coupon usage limit reached");
  if (subtotalPaise < coupon.minOrderPaise) {
    throw new ApiError(400, `Minimum order of ₹${coupon.minOrderPaise / 100} required`);
  }

  const alreadyUsed = await redis.sismember(usedKey(code), userId);
  if (alreadyUsed) throw new ApiError(409, "You have already used this coupon");

  const discountPaise = computeDiscount(coupon, subtotalPaise);
  return { code, discountPaise, finalPaise: subtotalPaise - discountPaise };
};

// Called during checkout (Step 5C) to atomically claim 1 use per user
export const claimCoupon = async (rawCode, userId, subtotalPaise) => {
  const { code, discountPaise } = await previewCouponDiscount(rawCode, userId, subtotalPaise);

  const added = await redis.sadd(usedKey(code), userId);
  if (!added) throw new ApiError(409, "You have already used this coupon");

  const updated = await Coupon.findOneAndUpdate(
    {
      code,
      isActive: true,
      expiresAt: { $gt: new Date() },
      $expr: { $lt: ["$usedCount", "$maxUses"] },
    },
    { $inc: { usedCount: 1 } },
    { new: true }
  );

  if (!updated) {
    await redis.srem(usedKey(code), userId);
    throw new ApiError(409, "Coupon is no longer available");
  }

  const ttlSec = Math.max(60, Math.ceil((updated.expiresAt.getTime() - Date.now()) / 1000));
  await redis.expire(usedKey(code), ttlSec);
  return { code, discountPaise };
};

export const releaseCoupon = async (code, userId) => {
  if (!code) return;
  await redis.srem(usedKey(code), userId);
  await Coupon.updateOne({ code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
};