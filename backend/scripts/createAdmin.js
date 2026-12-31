import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/userModel.js";

const [name, email, password] = process.argv.slice(2);

if (!name || !email || !password) {
  console.log('Usage: node scripts/createAdmin.js "Name" email@gmail.com "password"');
  process.exit(1);
}

const createAdmin = async () => {
  try {
    await connectDB();
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      console.log("Account already exists with this email");
      return;
    }

    const admin = await User.create({
      name: name.trim(),
      email,
      password,
      role: "ADMIN",
      isVerified: true, // created locally by us, so skip OTP
    });
    console.log("Admin created:", admin.email, admin._id.toString());
  } catch (err) {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

createAdmin();