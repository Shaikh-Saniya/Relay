
import jwt from "jsonwebtoken";
import { User } from "../models/user.js";
import { AppError } from "../utils/app-error.js";

export const authenticate = async (req, res, next) => {
  try {
    const cookieName = process.env.COOKIE_NAME || "exchango_session";

    const token = req.cookies?.[cookieName];

    if (!token) {
      throw new AppError(401, "Please log in to continue");
    }

    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET is not configured correctly");
    }

    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new AppError(401, "User account not found");
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone || "",
      avatar: user.avatar,
      about: user.about,
      theme: user.theme
    };

    next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      return next(
        new AppError(401, "Session expired. Please log in again")
      );
    }

    next(error);
  }
};
