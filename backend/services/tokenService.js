import crypto from "crypto";
import jwt from "jsonwebtoken";
import redis from "../config/redis.js";
import User from "../models/userModel.js";
import ApiError from "../utils/apiError.js";



const ACCESS_EXPIRES = "15m";
const REFRESH_TTL_SEC = 7 * 24 * 60 * 60; // 7 days



const refreshKey = (userId, jti) => `refresh:${userId}:${jti}`;



const verifyRefreshPayload = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }
};



export const issueTokens = async (user) => {
  const jti = crypto.randomUUID();

  const accessToken = jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES }
  );

  const refreshToken = jwt.sign(
    { id: user._id.toString(), jti },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TTL_SEC }
  );

  await redis.set(refreshKey(user._id, jti), "1", "EX", REFRESH_TTL_SEC);
  return { accessToken, refreshToken };
};




export const rotateRefreshToken = async (refreshToken) => {
  if (!refreshToken) throw new ApiError(400, "Refresh token is required");

  const { id, jti } = verifyRefreshPayload(refreshToken);
  const deleted = await redis.del(refreshKey(id, jti));
  if (!deleted) {
    throw new ApiError(401, "Refresh token revoked or already used");
  }

  const user = await User.findById(id);
  if (!user) throw new ApiError(401, "User no longer exists");

  return issueTokens(user);
};





export const revokeRefreshToken = async (refreshToken) => {
  if (!refreshToken) throw new ApiError(400, "Refresh token is required");
  const { id, jti } = verifyRefreshPayload(refreshToken);
  await redis.del(refreshKey(id, jti));
};


export const revokeAllRefreshTokens = async (userId) => {
  let cursor = "0";
  const pattern = `refresh:${userId}:*`;

  do {
    const [nextCursor, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 100);
    cursor = nextCursor;
    if (keys.length) {
      await redis.del(...keys);
    }
  } while (cursor !== "0");
};