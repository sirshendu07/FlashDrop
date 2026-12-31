import validator from "validator";
import User from "../models/userModel.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendOtp, verifyOtp } from "../services/otpService.js";
import { comparePassword } from "../utils/password.js";
import {
  issueTokens,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokens,
} from "../services/tokenService.js";





export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name?.trim() || !email || !password) {
    throw new ApiError(400, "Name, email, and password are required");
  }
  if (!validator.isEmail(email)) {
    throw new ApiError(400, "Invalid email address");
  }
  if (password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters");
  }

  const cleanEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: cleanEmail });

  if (existing && existing.isVerified) {
    throw new ApiError(409, "Email already registered");
  }

  if (existing) {
    existing.name = name.trim();
    existing.password = password;
    await existing.save();
  } else {
    // always force USER role; admins are created only via scripts/createAdmin.js
    await User.create({ name: name.trim(), email: cleanEmail, password, role: "USER" });
  }

  await sendOtp(cleanEmail, "verify", "Verify your FlashDrop account");
  res.status(201).json({ message: "Signup successful. Check Gmail for your 6-digit OTP." });
});





export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body || {};
  if (!email || !otp) throw new ApiError(400, "Email and OTP are required");

  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });
  if (!user) throw new ApiError(404, "User not found");
  if (user.isVerified) throw new ApiError(400, "Email is already verified");

  await verifyOtp(cleanEmail, "verify", String(otp).trim());

  user.isVerified = true;
  await user.save();

  res.json({ message: "Email verified successfully. You can now log in." });
});




export const resendVerifyOtp = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email || !validator.isEmail(email)) {
    throw new ApiError(400, "Valid email is required");
  }

  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });
  if (!user) throw new ApiError(404, "User not found");
  if (user.isVerified) throw new ApiError(400, "Email is already verified");

  await sendOtp(cleanEmail, "verify", "Verify your FlashDrop account");
  res.json({ message: "New OTP sent to your Gmail." });
});




export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
  if (!user || !(await comparePassword(password, user.password))) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (!user.isVerified) {
    throw new ApiError(403, "Please verify your email before logging in");
  }

  const tokens = await issueTokens(user);
  res.json({
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    ...tokens,
  });
});



export const refresh = asyncHandler(async (req, res) => {
  const tokens = await rotateRefreshToken(req.body?.refreshToken);
  res.json(tokens);
});



export const logout = asyncHandler(async (req, res) => {
  await revokeRefreshToken(req.body?.refreshToken);
  res.json({ message: "Logged out successfully" });
});



export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");
  res.json({ user });
});




export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (!email || !validator.isEmail(email)) {
    throw new ApiError(400, "Valid email is required");
  }

  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });

  if (user && user.isVerified) {
    await sendOtp(cleanEmail, "reset", "Reset your FlashDrop password");
  }

  res.json({ message: "If that email is registered, a password reset OTP has been sent." });
});




export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body || {};
  if (!email || !otp || !newPassword) {
    throw new ApiError(400, "Email, OTP, and new password are required");
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters");
  }

  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });
  if (!user) throw new ApiError(404, "User not found");

  await verifyOtp(cleanEmail, "reset", String(otp).trim());

  user.password = newPassword;
  await user.save(); // triggers bcrypt pre-save hook
  await revokeAllRefreshTokens(user._id);

  res.json({ message: "Password updated. Please log in again." });
});



export const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body || {};
  if (!name?.trim() || name.trim().length < 2) {
    throw new ApiError(400, "Name must be at least 2 characters");
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { name: name.trim() } },
    { returnDocument: "after" }
  );
  if (!user) throw new ApiError(404, "User not found");

  res.json({
    message: "Profile updated",
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});



export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current password and new password are required");
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, "New password must be at least 6 characters");
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, "New password must be different from current password");
  }

  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw new ApiError(404, "User not found");

  const isMatch = await comparePassword(currentPassword, user.password);
  if (!isMatch) {
    throw new ApiError(401, "Current password is incorrect");
  }

  user.password = newPassword;
  await user.save(); // triggers bcrypt pre-save hook

  // Kick out all other devices, then issue fresh tokens for this device
  await revokeAllRefreshTokens(user._id);
  const tokens = await issueTokens(user);

  res.json({
    message: "Password changed successfully. Other sessions have been signed out.",
    ...tokens,
  });
});



export const logoutAll = asyncHandler(async (req, res) => {
  await revokeAllRefreshTokens(req.user.id);
  res.json({ message: "Signed out of all devices" });
});