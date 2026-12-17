
import multer from "multer";
import { AppError } from "../utils/app-error.js";

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new AppError(400, "Only JPG, PNG and WebP images are allowed")
      );
    }

    callback(null, true);
  }
});

export const uploadAvatar = upload.single("avatar");
