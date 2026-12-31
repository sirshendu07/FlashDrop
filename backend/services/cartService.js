import redis from "../config/redis.js";
import Product from "../models/productModel.js";
import ApiError from "../utils/apiError.js";

const CART_TTL = 7 * 24 * 60 * 60; // 7 days
export const MAX_CART_ITEMS = 20;
export const MAX_QTY_PER_ITEM = 10;

const cartKey = (userId) => `cart:${userId}`;

export const getRawCart = (userId) => redis.hgetall(cartKey(userId));

export const setCartItem = async (userId, productId, qty) => {
  const key = cartKey(userId);
  const existing = await redis.hexists(key, productId);

  if (!existing) {
    const size = await redis.hlen(key);
    if (size >= MAX_CART_ITEMS) {
      throw new ApiError(400, `Cart cannot hold more than ${MAX_CART_ITEMS} different items`);
    }
  }

  await redis.hset(key, productId, String(qty));
  await redis.expire(key, CART_TTL);
};

export const removeCartItem = (userId, productId) =>
  redis.hdel(cartKey(userId), productId);

export const clearCart = (userId) => redis.del(cartKey(userId));

export const getHydratedCart = async (userId) => {
  const raw = await getRawCart(userId);
  const ids = Object.keys(raw);
  if (!ids.length) return { items: [], itemCount: 0, subtotalPaise: 0 };

  const products = await Product.find({ _id: { $in: ids }, isActive: true })
    .select("name brand imageUrl mrpPaise pricePaise stock offer")
    .lean();

  const byId = new Map(products.map((p) => [p._id.toString(), p]));
  const items = [];
  const staleIds = [];
  let subtotalPaise = 0;

  for (const id of ids) {
    const product = byId.get(id);
    if (!product) {
      staleIds.push(id);
      continue;
    }
    const qty = Number(raw[id]);
    const lineTotalPaise = product.pricePaise * qty;
    subtotalPaise += lineTotalPaise;
    items.push({
      productId: id,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      mrpPaise: product.mrpPaise,
      pricePaise: product.pricePaise,
      stock: product.stock,
      qty,
      lineTotalPaise,
      inStock: product.stock >= qty,
    });
  }

  if (staleIds.length) await redis.hdel(cartKey(userId), ...staleIds);
  return { items, itemCount: items.reduce((sum, i) => sum + i.qty, 0), subtotalPaise };
};