import multer from "multer";
import ApiError from "../utils/apiError.js";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new ApiError(400, "Only JPG, PNG, and WEBP images are allowed"));
    }
    cb(null, true);
  },
});

export default upload;