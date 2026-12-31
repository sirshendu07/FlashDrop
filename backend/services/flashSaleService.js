import redis from "../config/redis.js";
import ApiError from "../utils/apiError.js";

export const HOLDS_KEY = "flash:holds";
const MAX_WAITLIST = 200;

export const stockKey = (saleId) => `flash:stock:${saleId}`;
export const buyersKey = (saleId) => `flash:buyers:${saleId}`;
export const waitlistKey = (saleId) => `flash:waitlist:${saleId}`;

const ttlUntil = (endsAt) =>
  Math.max(300, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 1000) + 3600);

export const initFlashStock = async (saleId, totalStock, endsAt) => {
  await redis.set(stockKey(saleId), String(totalStock), "EX", ttlUntil(endsAt));
};

export const getLiveStock = async (saleId) => {
  const val = await redis.get(stockKey(saleId));
  return Math.max(0, Number(val) || 0);
};

export const reserveFlashUnit = async (saleId, userId, endsAt) => {
  const added = await redis.sadd(buyersKey(saleId), userId);
  if (!added) {
    throw new ApiError(409, "Limit 1 per user — you already claimed this drop");
  }

  const remaining = await redis.decr(stockKey(saleId));
  if (remaining < 0) {
    await redis.incr(stockKey(saleId));
    const ttl = await redis.ttl(stockKey(saleId));
    if (ttl === -1) {
      await redis.expire(stockKey(saleId), ttlUntil(endsAt));
    }
    await redis.srem(buyersKey(saleId), userId);
    throw new ApiError(409, "Sold out! Join the waitlist for released stock.");
  }

  await redis.expire(buyersKey(saleId), ttlUntil(endsAt));
  return remaining;
};

export const rollbackFlashUnit = async (saleId, userId) => {
  await redis.incr(stockKey(saleId));
  await redis.srem(buyersKey(saleId), userId);
};

export const trackFlashHold = (orderId, expiresAt) =>
  redis.zadd(HOLDS_KEY, expiresAt.getTime(), orderId.toString());

export const clearFlashHold = (orderId) =>
  redis.zrem(HOLDS_KEY, orderId.toString());

export const joinWaitlist = async (saleId, email, endsAt) => {
  const key = waitlistKey(saleId);
  const size = await redis.scard(key);
  if (size >= MAX_WAITLIST) {
    throw new ApiError(429, "Waitlist is currently full");
  }
  await redis.sadd(key, email.toLowerCase());
  await redis.expire(key, ttlUntil(endsAt));
};