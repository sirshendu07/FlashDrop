import mongoose from "mongoose";

export const CATEGORIES = [
  "electronics",
  "fashion",
  "home",
  "beauty",
  "books",
  "sports",
  "groceries",
];

const offerSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true }, // e.g. "Festive 20% Off"
    discountPercent: { type: Number, min: 1, max: 90 },
    expiresAt: { type: Date },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES, lowercase: true },
    subCategory: { type: String, required: true, trim: true, lowercase: true },
    brand: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    mrpPaise: { type: Number, required: true, min: 100 },
    pricePaise: { type: Number, required: true, min: 100 },
    offer: { type: offerSchema, default: null },
    stock: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, required: true },
    imagePublicId: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, subCategory: 1, pricePaise: 1 });
productSchema.index({ createdBy: 1 });

export default mongoose.model("Product", productSchema);