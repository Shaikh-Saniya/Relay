import { ZodError } from "zod";
import multer from "multer";
import { AppError } from "../utils/app-error.js";

export const errorHandler = (error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON"
    });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Invalid input",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Email or username already exists"
    });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  console.error(error);
  if (error instanceof multer.MulterError) {
  return res.status(400).json({
    success: false,
    message:
      error.code === "LIMIT_FILE_SIZE"
        ? "File size cannot exceed 25 MB"
        : "File upload failed"
  });
}

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};