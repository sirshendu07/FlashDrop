import redis from "../config/redis.js";
import Order from "../models/orderModel.js";
import FlashSale from "../models/flashSaleModel.js";
import Product from "../models/productModel.js";
import { sendMail } from "../config/mailer.js";
import { invalidateProductCache } from "./productCache.js";
import { releaseProductsStock } from "./stockService.js";
import { releaseCoupon } from "./couponService.js";
import {
  HOLDS_KEY,
  waitlistKey,
  getLiveStock,
  rollbackFlashUnit,
  clearFlashHold,
} from "./flashSaleService.js";
import { publishStockUpdate } from "./flashEvents.js";

const notifyWaitlist = async (sale) => {
  const emails = await redis.spop(waitlistKey(sale._id), 20);
  if (!emails?.length) return;

  const productName = sale.productId?.name || "a FlashDrop item";
  await Promise.allSettled(
    emails.map((to) =>
      sendMail({
        to,
        subject: `Back in stock: ${productName}`,
        text: `A reserved unit for ${productName} was just released! Hurry back to FlashDrop before it sells out again.`,
      })
    )
  );
};

export const sweepExpiredHolds = async () => {
  const expiredIds = await redis.zrangebyscore(HOLDS_KEY, 0, Date.now(), "LIMIT", 0, 20);

  for (const orderId of expiredIds) {
    const order = await Order.findOneAndUpdate(
      { _id: orderId, status: "PENDING", expiresAt: { $lte: new Date() } },
      { $set: { status: "CANCELLED" } },
      { returnDocument: "after" }
    );

    if (order) {
      if (order.type === "FLASH") {
        const sale = await FlashSale.findById(order.flashSaleId)
          .populate("productId", "name")
          .lean();

        if (sale && sale.isActive && sale.endsAt > new Date()) {
          await rollbackFlashUnit(sale._id.toString(), order.userId.toString());
          const liveStock = await getLiveStock(sale._id.toString());
          await publishStockUpdate({
            saleId: sale._id,
            remainingStock: liveStock,
            reason: "RESTOCKED",
          });
          await notifyWaitlist(sale);
        } else if (order.items[0]?.productId) {
          await Product.updateOne({ _id: order.items[0].productId }, { $inc: { stock: 1 } });
          await invalidateProductCache(order.items[0].productId);
        }
      } else {
        await releaseProductsStock(order.items);
        if (order.couponCode) {
          await releaseCoupon(order.couponCode, order.userId.toString());
        }
      }
      console.log(`Released expired ${order.type.toLowerCase()} hold: ${orderId}`);
    }

    await clearFlashHold(orderId);
  }
};

export const startHoldSweeper = (intervalMs = 10000) => {
  let running = false;
  return setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await sweepExpiredHolds();
    } catch (err) {
      console.error("Hold sweeper error:", err.message);
    } finally {
      running = false;
    }
  }, intervalMs);
};