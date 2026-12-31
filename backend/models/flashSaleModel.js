import mongoose from "mongoose";

const flashSaleSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    flashPricePaise: { type: Number, required: true, min: 100 },
    totalStock: { type: Number, required: true, min: 1 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

flashSaleSchema.index({ isActive: 1, startsAt: 1, endsAt: 1 });

export default mongoose.model("FlashSale", flashSaleSchema);