
import { User } from "../../models/user.js";
import { AppError } from "../../utils/app-error.js";

export const searchUsers = async (email, currentUserId) => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    throw new AppError(400, "Email is required");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalizedEmail)) {
    throw new AppError(400, "Please enter a valid email address");
  }

  const user = await User.findOne({
    email: normalizedEmail,
    _id: { $ne: currentUserId }
  }).select("_id name username email avatar about");

  if (!user) {
    throw new AppError(404, "No registered user found with this email");
  }

  return user;
};
