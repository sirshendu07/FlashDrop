import validator from "validator";
import Product, { CATEGORIES } from "../models/productModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  getListVersion,
  getCachedProduct,
  setCachedProduct,
  getCachedList,
  setCachedList,
} from "../services/productCache.js";
import {
  trackProductView,
  getUniqueViews,
  getRecentlyViewedIds,
  getTrendingIds,
} from "../services/productInsights.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { pricePaise: 1 },
  price_desc: { pricePaise: -1 },
};

const fetchOrderedProducts = async (ids) => {
  if (!ids.length) return [];
  const docs = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const byId = new Map(docs.map((p) => [p._id.toString(), p]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
};

export const listProducts = asyncHandler(async (req, res) => {
  const { category, subCategory, brand, q, minPricePaise, maxPricePaise, onOffer, sort = "newest" } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 12));

  if (category && !CATEGORIES.includes(category.toLowerCase())) {
    throw new ApiError(400, `Invalid category. Use: ${CATEGORIES.join(", ")}`);
  }

  const ver = await getListVersion();
  const cacheKey = `products:list:v${ver}:${JSON.stringify({
    category, subCategory, brand, q, minPricePaise, maxPricePaise, onOffer, sort, page, limit,
  })}`;

  const cached = await getCachedList(cacheKey);
  if (cached) return res.json({ ...cached, fromCache: true });

  const filter = { isActive: true };
  if (category) filter.category = category.toLowerCase();
  if (subCategory) filter.subCategory = subCategory.toLowerCase().trim();
  if (brand) filter.brand = new RegExp(`^${escapeRegex(brand.trim())}$`, "i");
  if (onOffer === "true") filter.offer = { $ne: null };

  if (minPricePaise || maxPricePaise) {
    filter.pricePaise = {};
    if (minPricePaise) filter.pricePaise.$gte = Number(minPricePaise);
    if (maxPricePaise) filter.pricePaise.$lte = Number(maxPricePaise);
  }
  if (q?.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ name: regex }, { brand: regex }, { subCategory: regex }, { tags: regex }];
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_MAP[sort] || SORT_MAP.newest)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const payload = { page, limit, total, totalPages: Math.ceil(total / limit), products };
  await setCachedList(cacheKey, payload);
  res.json({ ...payload, fromCache: false });
});

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!validator.isMongoId(id)) throw new ApiError(400, "Invalid product ID");

  let product = await getCachedProduct(id);
  let fromCache = true;

  if (!product) {
    product = await Product.findOne({ _id: id, isActive: true }).lean();
    if (!product) throw new ApiError(404, "Product not found");
    await setCachedProduct(id, product);
    fromCache = false;
  }

  const viewerId = req.user?.id || req.ip;
  await trackProductView(id, viewerId, req.user?.id);
  const uniqueViews = await getUniqueViews(id);

  res.json({ product, uniqueViews, fromCache });
});

export const getRecentlyViewed = asyncHandler(async (req, res) => {
  const ids = await getRecentlyViewedIds(req.user.id);
  const products = await fetchOrderedProducts(ids);
  res.json({ count: products.length, products });
});

export const getTrendingProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const ids = await getTrendingIds(limit);
  const products = await fetchOrderedProducts(ids);
  res.json({ count: products.length, products });
});