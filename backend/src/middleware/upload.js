
import multer from "multer";
import { AppError } from "../utils/app-error.js";

const avatarTypes = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

const mediaTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav"
];

const statusTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime"
];

const createUploader = (allowedTypes, maxSize) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxSize,
      files: 1
    },
    fileFilter: (req, file, callback) => {
  const normalizedMimeType = file.mimetype
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (!allowedTypes.includes(normalizedMimeType)) {
    return callback(
      new AppError(400, "This file type is not supported")
    );
  }

  file.mimetype = normalizedMimeType;

  callback(null, true);
}
  });

const avatarUpload = createUploader(
  avatarTypes,
  5 * 1024 * 1024
);

const mediaUpload = createUploader(
  mediaTypes,
  25 * 1024 * 1024
);

const statusUpload = createUploader(
  statusTypes,
  25 * 1024 * 1024
);

export const uploadAvatar = avatarUpload.single("avatar");
export const uploadGroupImage = avatarUpload.single("image");
export const uploadChatMedia = mediaUpload.single("file");
export const uploadStatusMedia = statusUpload.single("file");
