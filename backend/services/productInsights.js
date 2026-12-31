import redis from "../config/redis.js";

const RECENT_LIMIT = 10; // keep only last 10 viewed products
const RECENT_TTL = 7 * 24 * 60 * 60; // 7 days
const VIEWS_TTL = 30 * 24 * 60 * 60; // 30 days
const TRENDING_KEY = "trending:products";

export const trackProductView = async (productId, viewerId, userId) => {
  const viewsKey = `views:${productId}`;
  await redis.pfadd(viewsKey, viewerId); // HyperLogLog: unique viewers
  await redis.expire(viewsKey, VIEWS_TTL);

  if (userId) {
    const recentKey = `recent:${userId}`;
    await redis.lrem(recentKey, 0, productId);
    await redis.lpush(recentKey, productId);
    await redis.ltrim(recentKey, 0, RECENT_LIMIT - 1);
    await redis.expire(recentKey, RECENT_TTL);
  }
};

export const getUniqueViews = (productId) => redis.pfcount(`views:${productId}`);

export const getRecentlyViewedIds = (userId) =>
  redis.lrange(`recent:${userId}`, 0, RECENT_LIMIT - 1);

export const incrementTrending = (productId, qty = 1) =>
  redis.zincrby(TRENDING_KEY, qty, productId);

export const getTrendingIds = (limit = 10) =>
  redis.zrevrange(TRENDING_KEY, 0, limit - 1);