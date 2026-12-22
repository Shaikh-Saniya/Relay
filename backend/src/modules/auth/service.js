import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../../models/user.js";
import { AppError } from "../../utils/app-error.js";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }

  return secret;
};

// REGISTER
export const registerUser = async (data) => {
  const existingUser = await User.findOne({
    $or: [
      { email: data.email.toLowerCase() },
      { username: data.username.toLowerCase() }
    ]
  });

  if (existingUser) {
    throw new AppError(409, "Email or username already exists");
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const user = await User.create({
    name: data.name,
    username: data.username.toLowerCase(),
    email: data.email.toLowerCase(),
    password: hashedPassword
  });

  return createAuthResult(user);
};

// LOGIN
export const loginUser = async (data) => {
  const user = await User.findOne({
    email: data.email.toLowerCase()
  }).select("+password");

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const passwordValid = await bcrypt.compare(
    data.password,
    user.password
  );

  if (!passwordValid) {
    throw new AppError(401, "Invalid email or password");
  }

  return createAuthResult(user);
};

// CREATE JWT AND SAFE USER RESPONSE
const createAuthResult = (user) => {
  const token = jwt.sign(
    { userId: user._id.toString() },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

  const safeUser = {
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone || "",
    avatar: user.avatar,
    about: user.about,
    theme: user.theme
  };

  return { token, user: safeUser };
};