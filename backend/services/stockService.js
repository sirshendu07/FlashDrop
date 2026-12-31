import Product from "../models/productModel.js";
import ApiError from "../utils/apiError.js";
import { invalidateProductCache } from "./productCache.js";

export const releaseProductsStock = async (items) => {
  for (const item of items) {
    await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.qty } });
    await invalidateProductCache(item.productId);
  }
};

// Atomically deduct stock per item; roll back earlier items if any item runs out
export const reserveProductsStock = async (items) => {
  const reserved = [];

  for (const item of items) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.productId, isActive: true, stock: { $gte: item.qty } },
      { $inc: { stock: -item.qty } },
      { new: true }
    );

    if (!updated) {
      await releaseProductsStock(reserved);
      throw new ApiError(409, `Insufficient stock for ${item.name}`);
    }
    reserved.push(item);
  }

  for (const item of reserved) {
    await invalidateProductCache(item.productId);
  }
  return reserved;
};