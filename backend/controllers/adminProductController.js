import validator from "validator";
import Product, { CATEGORIES } from "../models/productModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadImageBuffer, deleteImage } from "../config/cloudinary.js";
import { invalidateProductCache } from "../services/productCache.js";

const parseTags = (raw) => {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(",");
  return list.map((t) => t.trim().toLowerCase()).filter(Boolean);
};

const findOwnedProduct = async (productId, adminId) => {
  if (!validator.isMongoId(productId)) throw new ApiError(400, "Invalid product ID");
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, "Product not found");
  if (product.createdBy.toString() !== adminId) {
    throw new ApiError(403, "You can only modify products you created");
  }
  return product;
};

export const createProduct = asyncHandler(async (req, res) => {
  const { name, description, category, subCategory, brand, tags } = req.body || {};
  const mrpPaise = Number(req.body?.mrpPaise);
  const pricePaise = Number(req.body?.pricePaise ?? mrpPaise);
  const stock = Number(req.body?.stock);

  if (!name?.trim() || !description?.trim() || !subCategory?.trim() || !brand?.trim()) {
    throw new ApiError(400, "Name, description, subCategory, and brand are required");
  }
  if (!CATEGORIES.includes(String(category).toLowerCase())) {
    throw new ApiError(400, `Category must be one of: ${CATEGORIES.join(", ")}`);
  }
  if (!Number.isInteger(mrpPaise) || !Number.isInteger(pricePaise) || mrpPaise < 100 || pricePaise < 100) {
    throw new ApiError(400, "mrpPaise and pricePaise must be integers >= 100");
  }
  if (pricePaise > mrpPaise) throw new ApiError(400, "Selling price cannot exceed MRP");
  if (!Number.isInteger(stock) || stock < 0) throw new ApiError(400, "Stock must be an integer >= 0");
  if (!req.file) throw new ApiError(400, "Product image is required");

  const uploaded = await uploadImageBuffer(req.file.buffer);
  try {
    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      category: category.toLowerCase(),
      subCategory: subCategory.trim().toLowerCase(),
      brand: brand.trim(),
      tags: parseTags(tags),
      mrpPaise,
      pricePaise,
      stock,
      ...uploaded,
      createdBy: req.user.id,
    });
    await invalidateProductCache();
    res.status(201).json({ product });
  } catch (err) {
    await deleteImage(uploaded.imagePublicId);
    throw err;
  }
});

export const getMyProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
  res.json({ count: products.length, products });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await findOwnedProduct(req.params.id, req.user.id);
  const { name, description, category, subCategory, brand, tags, isActive } = req.body || {};

  if (name?.trim()) product.name = name.trim();
  if (description?.trim()) product.description = description.trim();
  if (subCategory?.trim()) product.subCategory = subCategory.trim().toLowerCase();
  if (brand?.trim()) product.brand = brand.trim();
  if (tags !== undefined) product.tags = parseTags(tags);
  if (isActive !== undefined) product.isActive = isActive === true || isActive === "true";

  if (category) {
    if (!CATEGORIES.includes(category.toLowerCase())) {
      throw new ApiError(400, `Category must be one of: ${CATEGORIES.join(", ")}`);
    }
    product.category = category.toLowerCase();
  }

  if (req.body?.mrpPaise !== undefined) {
    const mrpPaise = Number(req.body.mrpPaise);
    if (!Number.isInteger(mrpPaise) || mrpPaise < 100) {
      throw new ApiError(400, "mrpPaise must be an integer >= 100");
    }
    product.mrpPaise = mrpPaise;
  }

  if (req.body?.pricePaise !== undefined) {
    const pricePaise = Number(req.body.pricePaise);
    if (!Number.isInteger(pricePaise) || pricePaise < 100) {
      throw new ApiError(400, "pricePaise must be an integer >= 100");
    }
    product.pricePaise = pricePaise;
  }

  if (product.pricePaise > product.mrpPaise) {
    throw new ApiError(400, "Selling price cannot exceed MRP");
  }

  if (req.body?.stock !== undefined) {
    const stock = Number(req.body.stock);
    if (!Number.isInteger(stock) || stock < 0) throw new ApiError(400, "Invalid stock");
    product.stock = stock;
  }

  let oldPublicId = null;
  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer);
    oldPublicId = product.imagePublicId;
    product.imageUrl = uploaded.imageUrl;
    product.imagePublicId = uploaded.imagePublicId;
  }

  await product.save();
  if (oldPublicId) await deleteImage(oldPublicId);
  await invalidateProductCache(product._id);

  res.json({ product });
});

export const setProductOffer = asyncHandler(async (req, res) => {
  const product = await findOwnedProduct(req.params.id, req.user.id);
  const { label, discountPercent, expiresAt, remove } = req.body || {};

  if (remove) {
    product.offer = null;
    product.pricePaise = product.mrpPaise;
  } else {
    const pct = Number(discountPercent);
    if (!Number.isFinite(pct) || pct < 1 || pct > 90) {
      throw new ApiError(400, "discountPercent must be between 1 and 90");
    }
    const expiry = expiresAt ? new Date(expiresAt) : undefined;
    if (expiry && (Number.isNaN(expiry.getTime()) || expiry <= new Date())) {
      throw new ApiError(400, "expiresAt must be a valid future date");
    }
    product.offer = { label: label?.trim() || `${pct}% Off`, discountPercent: pct, expiresAt: expiry };
    product.pricePaise = Math.round((product.mrpPaise * (100 - pct)) / 100);
  }

  await product.save();
  await invalidateProductCache(product._id);
  res.json({ product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await findOwnedProduct(req.params.id, req.user.id);
  await deleteImage(product.imagePublicId);
  await product.deleteOne();
  await invalidateProductCache(product._id);
  res.json({ message: "Product deleted" });
});