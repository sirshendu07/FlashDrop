import validator from "validator";
import Product from "../models/productModel.js";
import FlashSale from "../models/flashSaleModel.js";
import Order from "../models/orderModel.js";
import User from "../models/userModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { invalidateProductCache } from "../services/productCache.js";
import {
  initFlashStock,
  getLiveStock,
  reserveFlashUnit,
  rollbackFlashUnit,
  trackFlashHold,
  joinWaitlist,
} from "../services/flashSaleService.js";
import { publishStockUpdate, registerSseClient } from "../services/flashEvents.js";

const HOLD_MS = 2 * 60 * 1000;

export const streamFlashStock = asyncHandler(async (req, res) => {
  await registerSseClient(req, res);
});

export const createFlashSale = asyncHandler(async (req, res) => {
  const { productId, startsAt, endsAt } = req.body || {};
  const flashPricePaise = Number(req.body?.flashPricePaise);
  const totalStock = Number(req.body?.totalStock);

  if (!validator.isMongoId(String(productId || ""))) {
    throw new ApiError(400, "Valid productId is required");
  }
  if (!Number.isInteger(flashPricePaise) || flashPricePaise < 100) {
    throw new ApiError(400, "flashPricePaise must be an integer >= 100");
  }
  if (!Number.isInteger(totalStock) || totalStock < 1) {
    throw new ApiError(400, "totalStock must be an integer >= 1");
  }

  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start || end <= new Date()) {
    throw new ApiError(400, "Provide valid startsAt and future endsAt dates");
  }

  const product = await Product.findOneAndUpdate(
    { _id: productId, createdBy: req.user.id, isActive: true, stock: { $gte: totalStock } },
    { $inc: { stock: -totalStock } },
    { returnDocument: "after" }
  );

  if (!product) {
    throw new ApiError(400, "Product not found, not owned by you, or insufficient stock");
  }

  try {
    const sale = await FlashSale.create({
      productId,
      createdBy: req.user.id,
      flashPricePaise,
      totalStock,
      startsAt: start,
      endsAt: end,
    });
    await initFlashStock(sale._id, totalStock, end);
    await invalidateProductCache(productId);
    await publishStockUpdate({ saleId: sale._id, remainingStock: totalStock, reason: "CREATED" });

    res.status(201).json({ sale, remainingStock: totalStock });
  } catch (err) {
    await Product.updateOne({ _id: productId }, { $inc: { stock: totalStock } });
    throw err;
  }
});

export const listFlashSales = asyncHandler(async (req, res) => {
  const sales = await FlashSale.find({ isActive: true, endsAt: { $gt: new Date() } })
    .populate("productId", "name brand imageUrl mrpPaise category")
    .sort({ startsAt: 1 })
    .lean();

  const withStock = await Promise.all(
    sales.map(async (sale) => ({
      ...sale,
      remainingStock: await getLiveStock(sale._id),
    }))
  );
  res.json({ count: withStock.length, sales: withStock });
});

export const buyFlashSale = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { shippingAddress } = req.body || {};

  if (!validator.isMongoId(id)) throw new ApiError(400, "Invalid flash sale ID");
  if (!shippingAddress?.trim()) throw new ApiError(400, "shippingAddress is required");

  const sale = await FlashSale.findById(id).populate("productId", "name").lean();
  if (!sale || !sale.isActive) throw new ApiError(404, "Flash sale not found");

  const now = new Date();
  if (now < sale.startsAt) throw new ApiError(400, "Flash sale has not started yet");
  if (now > sale.endsAt) throw new ApiError(400, "Flash sale has ended");

  const remaining = await reserveFlashUnit(id, req.user.id, sale.endsAt);
  let createdOrder = null;

  try {
    const expiresAt = new Date(Date.now() + HOLD_MS);
    createdOrder = await Order.create({
      userId: req.user.id,
      type: "FLASH",
      flashSaleId: sale._id,
      items: [{
        productId: sale.productId._id,
        name: sale.productId.name,
        pricePaise: sale.flashPricePaise,
        qty: 1,
        lineTotalPaise: sale.flashPricePaise,
      }],
      subtotalPaise: sale.flashPricePaise,
      discountPaise: 0,
      totalPaise: sale.flashPricePaise,
      shippingAddress: shippingAddress.trim(),
      expiresAt,
    });

    await trackFlashHold(createdOrder._id, expiresAt);
    await publishStockUpdate({
      saleId: id,
      remainingStock: remaining,
      reason: remaining === 0 ? "SOLD_OUT" : "CLAIMED",
    });

    res.status(201).json({
      message: "Unit reserved! Complete payment within 2 minutes.",
      remainingStock: remaining,
      order: createdOrder,
    });
  } catch (err) {
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id });
    await rollbackFlashUnit(id, req.user.id);
    throw err;
  }
});

export const joinFlashWaitlist = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validator.isMongoId(id)) throw new ApiError(400, "Invalid flash sale ID");

  const sale = await FlashSale.findById(id).lean();
  if (!sale || !sale.isActive || new Date() > sale.endsAt) {
    throw new ApiError(404, "Active flash sale not found");
  }

  const user = await User.findById(req.user.id).select("email").lean();
  if (!user) throw new ApiError(404, "User not found");

  await joinWaitlist(id, user.email, sale.endsAt);
  res.json({ message: "Added to waitlist. You'll be emailed if a unit frees up." });
});