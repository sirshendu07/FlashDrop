import ApiError from "../utils/apiError.js";

export const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.name === "CastError") {
    status = 400;
    message = "Invalid ID format";
  } else if (err.code === 11000) {
    status = 409;
    message = "Record already exists";
  } else if (err.name === "MulterError") {
    status = 400;
  }

  res.status(status).json({
    error: status === 500 && process.env.NODE_ENV === "production"
      ? "Internal server error"
      : message,
  });
};