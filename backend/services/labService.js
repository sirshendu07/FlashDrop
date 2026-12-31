import { performance } from "perf_hooks";
import mongoose from "mongoose";
import redis from "../config/redis.js";
import Product from "../models/productModel.js";
import FlashSale from "../models/flashSaleModel.js";
import Order from "../models/orderModel.js";
import {
  HOLDS_KEY,
  stockKey,
  buyersKey,
  initFlashStock,
  reserveFlashUnit,
  rollbackFlashUnit,
  trackFlashHold,
} from "./flashSaleService.js";

const percentile = (sorted, p) => {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(1));
};

export const runFlashConcurrencyLab = async ({ adminId, buyers = 50, stock = 3 }) => {
  const buyerCount = Math.min(100, Math.max(5, Math.floor(Number(buyers) || 50)));
  const stockCount = Math.min(20, Math.max(1, Math.floor(Number(stock) || 3)));

  let product = null;
  let sale = null;
  const createdOrderIds = [];

  try {
    product = await Product.create({
      name: `Lab Test Phone (${stockCount}u vs ${buyerCount}b)`,
      description: "Temporary concurrency benchmark item",
      category: "electronics",
      subCategory: "smartphones",
      brand: "FlashLab",
      mrpPaise: 5000000,
      pricePaise: 5000000,
      stock: 0,
      imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      imagePublicId: "demo/lab-temp",
      createdBy: adminId,
      isActive: false,
    });

    const endsAt = new Date(Date.now() + 5 * 60 * 1000);
    sale = await FlashSale.create({
      productId: product._id,
      createdBy: adminId,
      flashPricePaise: 2999900,
      totalStock: stockCount,
      startsAt: new Date(Date.now() - 1000),
      endsAt,
      isActive: false,
    });

    const saleId = sale._id.toString();
    await initFlashStock(saleId, stockCount, endsAt);

    const wallStart = performance.now();

    const outcomes = await Promise.all(
      Array.from({ length: buyerCount }, async (_, i) => {
        const buyerId = new mongoose.Types.ObjectId().toString();
        const t0 = performance.now();
        let reserved = false;
        let order = null;

        try {
          await reserveFlashUnit(saleId, buyerId, endsAt);
          reserved = true;

          const expiresAt = new Date(Date.now() + 2 * 60 * 1000);
          order = await Order.create({
            userId: buyerId,
            type: "FLASH",
            flashSaleId: sale._id,
            items: [{
              productId: product._id,
              name: product.name,
              pricePaise: sale.flashPricePaise,
              qty: 1,
              lineTotalPaise: sale.flashPricePaise,
            }],
            subtotalPaise: sale.flashPricePaise,
            discountPaise: 0,
            totalPaise: sale.flashPricePaise,
            shippingAddress: `Lab Buyer #${i + 1}, Kolkata`,
            expiresAt,
          });

          createdOrderIds.push(order._id.toString());
          await trackFlashHold(order._id, expiresAt);

          return {
            buyer: `Buyer #${i + 1}`,
            status: 201,
            latencyMs: Number((performance.now() - t0).toFixed(1)),
            message: "Unit reserved",
          };
        } catch (err) {
          if (order) await Order.deleteOne({ _id: order._id });
          if (reserved) await rollbackFlashUnit(saleId, buyerId);

          return {
            buyer: `Buyer #${i + 1}`,
            status: err.statusCode || 500,
            latencyMs: Number((performance.now() - t0).toFixed(1)),
            message: err.message,
          };
        }
      })
    );

    const totalWallMs = Number((performance.now() - wallStart).toFixed(1));
    const [dbOrdersCount, rawStock, redisBuyersCount] = await Promise.all([
      Order.countDocuments({ flashSaleId: sale._id }),
      redis.get(stockKey(saleId)),
      redis.scard(buyersKey(saleId)),
    ]);

    const winners = outcomes.filter((o) => o.status === 201).length;
    const soldOut = outcomes.filter((o) => o.status === 409).length;
    const errors = outcomes.length - winners - soldOut;
    const redisRemainingStock = Number(rawStock);

    const expectedWinners = Math.min(buyerCount, stockCount);
    const expectedRemaining = stockCount - expectedWinners;
    const reconciled =
      errors === 0 &&
      winners === expectedWinners &&
      soldOut === buyerCount - expectedWinners &&
      dbOrdersCount === expectedWinners &&
      redisBuyersCount === expectedWinners &&
      redisRemainingStock === expectedRemaining;

    const sortedLatencies = outcomes.map((o) => o.latencyMs).sort((a, b) => a - b);
    const avgMs = Number(
      (sortedLatencies.reduce((sum, v) => sum + v, 0) / sortedLatencies.length).toFixed(1)
    );

    return {
      config: { buyers: buyerCount, stock: stockCount },
      summary: {
        winners,
        soldOut,
        errors,
        dbOrdersCount,
        redisRemainingStock,
        redisBuyersCount,
        oversold: Math.max(0, dbOrdersCount - stockCount),
        reconciled,
      },
      latency: {
        totalWallMs,
        avgMs,
        p50Ms: percentile(sortedLatencies, 50),
        p95Ms: percentile(sortedLatencies, 95),
        maxMs: sortedLatencies[sortedLatencies.length - 1] || 0,
      },
      outcomes,
    };
  } finally {
    if (sale) {
      const saleId = sale._id.toString();
      await Promise.allSettled([
        Order.deleteMany({ flashSaleId: sale._id }),
        FlashSale.deleteOne({ _id: sale._id }),
        redis.del(stockKey(saleId), buyersKey(saleId)),
        createdOrderIds.length ? redis.zrem(HOLDS_KEY, ...createdOrderIds) : Promise.resolve(),
      ]);
    }
    if (product) {
      await Product.deleteOne({ _id: product._id }).catch(() => {});
    }
  }
};