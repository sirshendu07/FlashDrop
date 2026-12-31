import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import redis from "../config/redis.js";
import User from "../models/userModel.js";
import Product from "../models/productModel.js";
import { invalidateProductCache } from "../services/productCache.js";

// 27 items pulled from DummyJSON across 6 categories + 3 books below = 30 products
const DUMMY_SOURCES = [
  { source: "smartphones", category: "electronics", subCategory: "smartphones", limit: 3 },
  { source: "laptops", category: "electronics", subCategory: "laptops", limit: 3 },
  { source: "mens-shirts", category: "fashion", subCategory: "shirts", limit: 2 },
  { source: "mens-shoes", category: "fashion", subCategory: "footwear", limit: 2 },
  { source: "mens-watches", category: "fashion", subCategory: "watches", limit: 1 },
  { source: "home-decoration", category: "home", subCategory: "decor", limit: 2 },
  { source: "kitchen-accessories", category: "home", subCategory: "kitchen", limit: 2 },
  { source: "beauty", category: "beauty", subCategory: "makeup", limit: 2 },
  { source: "fragrances", category: "beauty", subCategory: "fragrances", limit: 2 },
  { source: "sports-accessories", category: "sports", subCategory: "gear", limit: 4 },
  { source: "groceries", category: "groceries", subCategory: "daily essentials", limit: 4 },
];

const SEED_BOOKS = [
  {
    name: "Designing Data-Intensive Applications",
    description: "The big ideas behind reliable, scalable, and maintainable distributed systems by Martin Kleppmann.",
    category: "books",
    subCategory: "software engineering",
    brand: "O'Reilly Media",
    tags: ["system-design", "databases", "backend", "distributed-systems"],
    mrpPaise: 249900,
    stock: 25,
    imageUrl: "https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg",
    imagePublicId: "seed/book/ddia",
  },
  {
    name: "Atomic Habits",
    description: "An easy and proven way to build good habits and break bad ones by James Clear.",
    category: "books",
    subCategory: "self-help",
    brand: "Avery Publishing",
    tags: ["productivity", "habits", "bestseller"],
    mrpPaise: 79900,
    stock: 40,
    imageUrl: "https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg",
    imagePublicId: "seed/book/atomic-habits",
  },
  {
    name: "Clean Code",
    description: "A handbook of agile software craftsmanship for writing readable, maintainable code by Robert C. Martin.",
    category: "books",
    subCategory: "software engineering",
    brand: "Prentice Hall",
    tags: ["programming", "clean-code", "engineering"],
    mrpPaise: 189900,
    stock: 20,
    imageUrl: "https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg",
    imagePublicId: "seed/book/clean-code",
  },
];

const toRealisticMrpPaise = (usdPrice) => {
  const rupees = Math.max(99, Math.round(Number(usdPrice || 10) * 85));
  const rounded = rupees >= 1000 ? Math.round(rupees / 100) * 100 - 1 : Math.round(rupees / 10) * 10 - 1;
  return Math.max(10000, rounded * 100);
};

const fetchDummyProducts = async () => {
  const results = [];

  for (const cfg of DUMMY_SOURCES) {
    const res = await fetch(`https://dummyjson.com/products/category/${cfg.source}?limit=${cfg.limit}`);
    if (!res.ok) throw new Error(`Failed fetching ${cfg.source}: HTTP ${res.status}`);
    const data = await res.json();

    for (const item of data.products || []) {
      results.push({
        name: item.title.trim(),
        description: item.description?.trim() || `${item.title} from FlashDrop catalog.`,
        category: cfg.category,
        subCategory: cfg.subCategory,
        brand: item.brand?.trim() || "FlashSelect",
        tags: (item.tags || [cfg.category, cfg.subCategory]).map((t) => String(t).toLowerCase()),
        mrpPaise: toRealisticMrpPaise(item.price),
        stock: Math.max(15, Math.min(60, Number(item.stock) || 25)),
        imageUrl: item.thumbnail || item.images?.[0],
        imagePublicId: `seed/dummy/${item.id}`,
      });
    }
  }

  return results;
};

const findTargetAdmin = async (emailArg) => {
  if (emailArg) {
    const admin = await User.findOne({ email: emailArg.toLowerCase(), role: "ADMIN" });
    if (!admin) throw new Error(`No ADMIN account found with email: ${emailArg}`);
    return admin;
  }

  // Prefer your real admin account over the testFlashDrop.js dummy admin
  const realAdmin = await User.findOne({
    role: "ADMIN",
    email: { $not: /@flashdrop\.test$/ },
  }).sort({ createdAt: 1 });

  if (realAdmin) return realAdmin;

  const fallbackAdmin = await User.findOne({ role: "ADMIN" }).sort({ createdAt: 1 });
  if (!fallbackAdmin) {
    throw new Error("No ADMIN user found. Create one first with scripts/createAdmin.js");
  }
  return fallbackAdmin;
};

const seed = async () => {
  const args = process.argv.slice(2);
  const resetFlag = args.includes("--reset");
  const emailArg = args.find((a) => !a.startsWith("--"));

  try {
    await connectDB();
    await redis.connect();

    const admin = await findTargetAdmin(emailArg);
    console.log(`Seeding products under Admin: ${admin.email}`);

    if (resetFlag) {
      const deleted = await Product.deleteMany({ imagePublicId: /^seed\// });
      console.log(`Removed ${deleted.deletedCount} previously seeded products.`);
    }

    const dummyItems = await fetchDummyProducts();
    const allItems = [...dummyItems, ...SEED_BOOKS];
    const offerExpiry = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days from now

    let inserted = 0;
    let skipped = 0;

    for (let i = 0; i < allItems.length; i++) {
      const item = allItems[i];
      const exists = await Product.exists({ name: item.name, createdBy: admin._id });
      if (exists) {
        skipped++;
        continue;
      }

      // Apply an active discount offer to every 3rd product (10 items total)
      const hasOffer = i % 3 === 0;
      const discountPercent = hasOffer ? [15, 20, 25, 30][i % 4] : null;
      const pricePaise = hasOffer
        ? Math.round((item.mrpPaise * (100 - discountPercent)) / 100)
        : item.mrpPaise;

      await Product.create({
        ...item,
        pricePaise,
        offer: hasOffer
          ? {
              label: `Flash Deal ${discountPercent}% Off`,
              discountPercent,
              expiresAt: offerExpiry,
            }
          : null,
        createdBy: admin._id,
        isActive: true,
      });
      inserted++;
    }

    await invalidateProductCache();

    console.log(`\nDone! Inserted: ${inserted} | Skipped (already existed): ${skipped}`);
    console.log("Redis product cache invalidated — refresh your frontend now.");
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await redis.quit();
    await mongoose.connection.close();
  }
};

seed();