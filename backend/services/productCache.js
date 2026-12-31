import redis from "../config/redis.js";

const LIST_VER_KEY = "products:list:ver";
const DETAIL_TTL = 120; // 2 min
const LIST_TTL = 60;    // 1 min

export const getListVersion = async () => (await redis.get(LIST_VER_KEY)) || "1";

export const getCachedProduct = async (id) => {
  const data = await redis.get(`product:${id}`);
  return data ? JSON.parse(data) : null;
};

export const setCachedProduct = async (id, product) => {
  await redis.set(`product:${id}`, JSON.stringify(product), "EX", DETAIL_TTL);
};

export const getCachedList = async (cacheKey) => {
  const data = await redis.get(cacheKey);
  return data ? JSON.parse(data) : null;
};

export const setCachedList = async (cacheKey, payload) => {
  await redis.set(cacheKey, JSON.stringify(payload), "EX", LIST_TTL);
};

export const invalidateProductCache = async (productId) => {
  // bump version so all filtered list keys expire naturally without SCAN/KEYS
  await redis.incr(LIST_VER_KEY);
  if (productId) {
    await redis.del(`product:${productId}`);
  }
};