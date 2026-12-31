import validator from "validator";
import redis from "../config/redis.js";
import Order from "../models/orderModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getHydratedCart, clearCart } from "../services/cartService.js";
import { claimCoupon, releaseCoupon } from "../services/couponService.js";
import { reserveProductsStock, releaseProductsStock } from "../services/stockService.js";
import { incrementTrending } from "../services/productInsights.js";
import { trackFlashHold, clearFlashHold } from "../services/flashSaleService.js";

const IDEM_TTL_SEC = 600; // 10 minutes
const REGULAR_HOLD_MS = 15 * 60 * 1000; // 15 minutes to complete payment

export const checkout = asyncHandler(async (req, res) => {
  const rawKey = req.headers["idempotency-key"];
  const { shippingAddress, couponCode } = req.body || {};

  if (!rawKey || String(rawKey).trim().length < 4) {
    throw new ApiError(400, "Idempotency-Key header is required");
  }
  if (!shippingAddress?.trim()) {
    throw new ApiError(400, "shippingAddress is required");
  }

  const idemKey = `idem:checkout:${req.user.id}:${String(rawKey).trim()}`;
  const locked = await redis.set(idemKey, "PENDING", "NX", "EX", IDEM_TTL_SEC);

  if (!locked) {
    const existing = await redis.get(idemKey);
    if (!existing || existing === "PENDING") {
      throw new ApiError(409, "Order is already being processed");
    }
    return res.status(200).json({ ...JSON.parse(existing), replayed: true });
  }

  let reservedItems = [];
  let claimedCoupon = null;
  let createdOrder = null;

  try {
    const cart = await getHydratedCart(req.user.id);
    if (!cart.items.length) throw new ApiError(400, "Your cart is empty");

    reservedItems = await reserveProductsStock(cart.items);

    if (couponCode) {
      claimedCoupon = await claimCoupon(couponCode, req.user.id, cart.subtotalPaise);
    }

    const discountPaise = claimedCoupon?.discountPaise || 0;
    const expiresAt = new Date(Date.now() + REGULAR_HOLD_MS);

    createdOrder = await Order.create({
      userId: req.user.id,
      type: "REGULAR",
      items: cart.items.map((i) => ({
        productId: i.productId,
        name: i.name,
        pricePaise: i.pricePaise,
        qty: i.qty,
        lineTotalPaise: i.lineTotalPaise,
      })),
      subtotalPaise: cart.subtotalPaise,
      discountPaise,
      totalPaise: cart.subtotalPaise - discountPaise,
      couponCode: claimedCoupon?.code || null,
      shippingAddress: shippingAddress.trim(),
      expiresAt,
    });

    await trackFlashHold(createdOrder._id, expiresAt);
    await clearCart(req.user.id);
    await redis.set(idemKey, JSON.stringify({ order: createdOrder }), "EX", IDEM_TTL_SEC);

    res.status(201).json({ order: createdOrder });
  } catch (err) {
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id });
    if (claimedCoupon) await releaseCoupon(claimedCoupon.code, req.user.id);
    if (reservedItems.length) await releaseProductsStock(reservedItems);
    await redis.del(idemKey);
    throw err;
  }
});

export const payOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validator.isMongoId(id)) throw new ApiError(400, "Invalid order ID");

  const order = await Order.findOneAndUpdate(
    {
      _id: id,
      userId: req.user.id,
      status: "PENDING",
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    },
    { $set: { status: "PAID", paidAt: new Date() } },
    { new: true }
  );

  if (!order) {
    const existing = await Order.findOne({ _id: id, userId: req.user.id }).lean();
    if (!existing) throw new ApiError(404, "Order not found");
    if (existing.status === "PAID") throw new ApiError(400, "Order is already paid");
    throw new ApiError(400, "Order is cancelled or payment window expired");
  }

  await clearFlashHold(order._id);

  for (const item of order.items) {
    await incrementTrending(item.productId.toString(), item.qty);
  }

  res.json({ message: "Payment successful", order });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ count: orders.length, orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  if (!validator.isMongoId(req.params.id)) throw new ApiError(400, "Invalid order ID");
  const order = await Order.findOne({ _id: req.params.id, userId: req.user.id }).lean();
  if (!order) throw new ApiError(404, "Order not found");
  res.json({ order });
});