import "dotenv/config";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import redis from "../config/redis.js";
import User from "../models/userModel.js";
import Product from "../models/productModel.js";
import FlashSale from "../models/flashSaleModel.js";
import Order from "../models/orderModel.js";
import { initFlashStock, stockKey } from "../services/flashSaleService.js";

const BASE_URL = `http://127.0.0.1:${process.env.PORT || 5000}`;

const ensureUser = async (name, email, role = "USER") => {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ name, email, password: "TestUser123", role, isVerified: true });
  }
  return user;
};

const runTest = async () => {
  try {
    await connectDB();
    await redis.connect();

    const admin = await ensureUser("Drop Admin", "dropadmin@flashdrop.test", "ADMIN");
    const buyers = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        ensureUser(`Buyer ${i + 1}`, `buyer${i + 1}@flashdrop.test`, "USER")
      )
    );

    const product = await Product.create({
      name: "FlashDrop 1-Unit Test Phone",
      description: "Concurrency test item",
      category: "electronics",
      subCategory: "smartphones",
      brand: "FlashTest",
      mrpPaise: 5000000,
      pricePaise: 5000000,
      stock: 0,
      imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      imagePublicId: "demo/sample",
      createdBy: admin._id,
    });

    const sale = await FlashSale.create({
      productId: product._id,
      createdBy: admin._id,
      flashPricePaise: 2999900,
      totalStock: 1,
      startsAt: new Date(Date.now() - 5000),
      endsAt: new Date(Date.now() + 10 * 60 * 1000),
    });
    await initFlashStock(sale._id, 1, sale.endsAt);

    console.log(`\nFiring 10 simultaneous BUY requests for 1 unit (Sale ID: ${sale._id})...\n`);

    const results = await Promise.all(
      buyers.map(async (buyer, idx) => {
        const token = jwt.sign(
          { id: buyer._id.toString(), role: buyer.role },
          process.env.JWT_ACCESS_SECRET,
          { expiresIn: "15m" }
        );
        const res = await fetch(`${BASE_URL}/api/flash-sales/${sale._id}/buy`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ shippingAddress: `House ${idx + 1}, Kolkata` }),
        });
        const body = await res.json();
        return { buyer: `Buyer ${idx + 1}`, status: res.status, message: body.message || body.error };
      })
    );

    results.forEach((r) => console.log(`${r.buyer.padEnd(9)} -> HTTP ${r.status} | ${r.message}`));

    const winners = results.filter((r) => r.status === 201).length;
    const soldOut = results.filter((r) => r.status === 409).length;
    const dbOrders = await Order.countDocuments({ flashSaleId: sale._id });
    const liveStock = await redis.get(stockKey(sale._id));

    console.log(`\n--- PROOF SUMMARY ---`);
    console.log(`Winners (201): ${winners} | Sold Out (409): ${soldOut}`);
    console.log(`Orders in MongoDB: ${dbOrders} | Remaining Redis Stock: ${liveStock}`);
  } finally {
    await redis.quit();
    await mongoose.connection.close();
  }
};

runTest();