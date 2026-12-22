import { User } from "../../models/user.js";
import { cloudinary } from "../../config/cloudinary.js";
import { AppError } from "../../utils/app-error.js";
import { validateProfileUpdate } from "./validation.js";

const getSafeProfile = (user) => ({
  id: user._id.toString(),
  name: user.name,
  username: user.username,
  email: user.email,
  phone: user.phone || "",
  about: user.about,
  avatar: user.avatar,
  theme: user.theme,
  createdAt: user.createdAt
});

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "exchango/avatars",
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });

export const getMyProfile = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  return getSafeProfile(user);
};

export const updateMyProfile = async (userId, data) => {
  const updates = validateProfileUpdate(data);

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    {
      new: true,
      runValidators: true
    }
  );

  if (!user) {
    throw new AppError(404, "User not found");
  }

  return getSafeProfile(user);
};

export const uploadMyAvatar = async (userId, file) => {
  if (!file) {
    throw new AppError(400, "Please select an image");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  const uploaded = await uploadToCloudinary(file.buffer);
  const oldPublicId = user.avatar?.publicId;

  try {
    user.avatar = {
      url: uploaded.secure_url,
      publicId: uploaded.public_id
    };

    await user.save();
  } catch (error) {
    await cloudinary.uploader.destroy(uploaded.public_id).catch(() => {});
    throw error;
  }

  if (oldPublicId) {
    try {
      await cloudinary.uploader.destroy(oldPublicId);
    } catch (error) {
      console.error("Old avatar cleanup failed:", error.message);
    }
  }

  return getSafeProfile(user);
};

export const deleteMyAvatar = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  const publicId = user.avatar?.publicId;

  user.avatar = {
    url: "",
    publicId: ""
  };

  await user.save();

  if (publicId) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error("Avatar cleanup failed:", error.message);
    }
  }

  return getSafeProfile(user);
};

export const getPublicProfile = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  return getSafeProfile(user);
};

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
    throw new AppError(
      404,
      "No registered user found with this email"
    );
  }

  return user;
};
