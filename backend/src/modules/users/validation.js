
import { AppError } from "../../utils/app-error.js";

export const validateProfileUpdate = (data) => {
  const allowedFields = ["name", "username", "about", "phone"];

  const keys = Object.keys(data);

  if (keys.length === 0) {
    throw new AppError(400, "Provide at least one field to update");
  }

  const invalidFields = keys.filter(
    (key) => !allowedFields.includes(key)
  );

  if (invalidFields.length > 0) {
    throw new AppError(400, "Invalid profile fields");
  }

  const updates = {};

  if (data.name !== undefined) {
    if (typeof data.name !== "string") {
      throw new AppError(400, "Name must be a string");
    }

    const name = data.name.trim();

    if (name.length < 2 || name.length > 60) {
      throw new AppError(400, "Name must be between 2 and 60 characters");
    }

    updates.name = name;
  }

  if (data.username !== undefined) {
    if (typeof data.username !== "string") {
      throw new AppError(400, "Username must be a string");
    }

    const username = data.username.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,30}$/.test(username)) {
      throw new AppError(
        400,
        "Username must be 3-30 characters and contain only letters, numbers or underscores"
      );
    }

    updates.username = username;
  }

  if (data.about !== undefined) {
    if (typeof data.about !== "string") {
      throw new AppError(400, "About must be a string");
    }

    const about = data.about.trim();

    if (about.length > 150) {
      throw new AppError(400, "About cannot exceed 150 characters");
    }

    updates.about = about;
  }

  if (data.phone !== undefined) {
    if (typeof data.phone !== "string") {
      throw new AppError(400, "Phone must be a string");
    }

    const phone = data.phone.trim();

    if (phone.length > 20) {
      throw new AppError(400, "Phone cannot exceed 20 characters");
    }

    if (phone && !/^[0-9+\-\s()]{3,20}$/.test(phone)) {
      throw new AppError(400, "Enter a valid phone number");
    }

    updates.phone = phone;
  }

  return updates;
};
