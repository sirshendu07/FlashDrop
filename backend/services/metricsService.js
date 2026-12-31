import redis from "../config/redis.js";
import Product from "../models/productModel.js";
import FlashSale from "../models/flashSaleModel.js";
import Order from "../models/orderModel.js";
import { HOLDS_KEY } from "./flashSaleService.js";
import { CACHE_HIT_KEY, CACHE_MISS_KEY } from "./productCache.js";
import { getSseClientCount } from "./flashEvents.js";

const parseRedisInfo = (raw) => {
  const result = {};
  for (const line of String(raw || "").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf(":");
    if (idx > 0) result[line.slice(0, idx)] = line.slice(idx + 1).trim();
  }
  return result;
};

export const getSystemMetrics = async () => {
  const [
    [rawHits, rawMisses],
    activeOrderHolds,
    totalRedisKeys,
    memoryRaw,
    activeProducts,
    liveFlashSales,
    totalOrders,
    paidOrders,
    pendingOrders,
  ] = await Promise.all([
    redis.mget(CACHE_HIT_KEY, CACHE_MISS_KEY),
    redis.zcard(HOLDS_KEY),
    redis.dbsize(),
    redis.info("memory"),
    Product.countDocuments({ isActive: true }),
    FlashSale.countDocuments({ isActive: true, endsAt: { $gt: new Date() } }),
    Order.countDocuments(),
    Order.countDocuments({ status: "PAID" }),
    Order.countDocuments({ status: "PENDING" }),
  ]);

  const hits = Number(rawHits) || 0;
  const misses = Number(rawMisses) || 0;
  const totalLookups = hits + misses;
  const hitRatePercent = totalLookups ? Number(((hits / totalLookups) * 100).toFixed(1)) : 0;

  const mem = parseRedisInfo(memoryRaw);
  const usedBytes = Number(mem.used_memory) || 0;
  const maxBytes = Number(mem.maxmemory) || 0;

  return {
    cache: { hits, misses, totalLookups, hitRatePercent },
    redis: {
      usedMemoryHuman: mem.used_memory_human || "N/A",
      peakMemoryHuman: mem.used_memory_peak_human || "N/A",
      maxMemoryHuman: maxBytes > 0 ? mem.maxmemory_human : "30M (Free Tier)",
      memoryUsagePercent: maxBytes > 0 ? Number(((usedBytes / maxBytes) * 100).toFixed(1)) : null,
      totalKeys: totalRedisKeys,
      activeOrderHolds,
      liveSseClients: getSseClientCount(),
    },
    store: {
      activeProducts,
      liveFlashSales,
      totalOrders,
      paidOrders,
      pendingOrders,
    },
    uptimeSec: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
};

export const resetCacheMetrics = async () => {
  await redis.del(CACHE_HIT_KEY, CACHE_MISS_KEY);
};