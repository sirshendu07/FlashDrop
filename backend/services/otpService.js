import crypto from "crypto";
import redis from "../config/redis.js";
import ApiError from "../utils/apiError.js";
import { sendMail } from "../config/mailer.js";

const OTP_TTL_SEC = 300; // 5 minutes
const COOLDOWN_SEC = 60;
const MAX_TRIES = 5;

const hashOtp = (otp) =>
  crypto.createHash("sha256").update(otp).digest("hex");

const getKeys = (email, purpose) => {
  const clean = email.toLowerCase().trim();
  return {
    clean,
    otpKey: `otp:${purpose}:${clean}`,
    triesKey: `otp:tries:${purpose}:${clean}`,
    cooldownKey: `otp:cooldown:${purpose}:${clean}`,
  };
};

export const sendOtp = async (email, purpose, subject) => {
  const { clean, otpKey, triesKey, cooldownKey } = getKeys(email, purpose);

  const locked = await redis.set(cooldownKey, "1", "NX", "EX", COOLDOWN_SEC);
  if (!locked) {
    throw new ApiError(429, "Please wait 60 seconds before requesting another OTP");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  await redis.set(otpKey, hashOtp(otp), "EX", OTP_TTL_SEC);
  await redis.del(triesKey);

  try {
    await sendMail({
      to: clean,
      subject,
      text: `Your FlashDrop OTP is ${otp}. It expires in 5 minutes.`,
    });
  } catch (err) {
    await redis.del(otpKey, triesKey, cooldownKey);
    throw err;
  }
};

export const verifyOtp = async (email, purpose, otp) => {
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
    throw new ApiError(400, "OTP must be a 6-digit code");
  }

  const { otpKey, triesKey, cooldownKey } = getKeys(email, purpose);
  const storedHash = await redis.get(otpKey);
  if (!storedHash) {
    throw new ApiError(400, "OTP expired or not found");
  }

  if (storedHash !== hashOtp(otp)) {
    const tries = await redis.incr(triesKey);
    if (tries === 1) await redis.expire(triesKey, OTP_TTL_SEC);
    if (tries >= MAX_TRIES) {
      await redis.del(otpKey, triesKey);
      throw new ApiError(429, "Too many wrong attempts. Request a new OTP");
    }
    throw new ApiError(400, `Invalid OTP (${MAX_TRIES - tries} attempts left)`);
  }

  await redis.del(otpKey, triesKey, cooldownKey);
};