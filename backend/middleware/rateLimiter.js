import redis from "../config/redis.js";
import ApiError from "../utils/apiError.js";

const rateLimit = ({ prefix, windowSec, max }) => async (req, res, next) => {
  try {
    const id = req.user?.id || req.ip;
    const key = `rl:${prefix}:${id}`;

    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, windowSec);
    }

    if (count > max) {
      return next(new ApiError(429, "Too many requests. Please try again later."));
    }
    next();
  } catch (err) {
    next(err);
  }
};

export default rateLimit;