import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    pricePaise: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    lineTotalPaise: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["REGULAR", "FLASH"], default: "REGULAR" },
    flashSaleId: { type: mongoose.Schema.Types.ObjectId, ref: "FlashSale", default: null },
    items: { type: [orderItemSchema], required: true },
    subtotalPaise: { type: Number, required: true },
    discountPaise: { type: Number, default: 0 },
    totalPaise: { type: Number, required: true },
    couponCode: { type: String, default: null },
    shippingAddress: { type: String, required: true, trim: true },
    status: { type: String, enum: ["PENDING", "PAID", "CANCELLED"], default: "PENDING" },
    expiresAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("Order", orderSchema);