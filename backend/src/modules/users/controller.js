
import {
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  deleteMyAvatar,
  getPublicProfile,
  searchUsers
} from "./service.js";

import { AppError } from "../../utils/app-error.js";

export const getMyProfileController = async (req, res, next) => {
  try {
    const user = await getMyProfile(req.user.id);

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfileController = async (req, res, next) => {
  try {
    const user = await updateMyProfile(req.user.id, req.body);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user
    });
  } catch (error) {
    next(error);
  }
};

export const uploadMyAvatarController = async (req, res, next) => {
  try {
    const user = await uploadMyAvatar(req.user.id, req.file);

    res.status(200).json({
      success: true,
      message: "Profile picture updated successfully",
      user
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMyAvatarController = async (req, res, next) => {
  try {
    const user = await deleteMyAvatar(req.user.id);

    res.status(200).json({
      success: true,
      message: "Profile picture removed successfully",
      user
    });
  } catch (error) {
    next(error);
  }
};

export const getPublicProfileController = async (req, res, next) => {
  try {
    const user = await getPublicProfile(req.params.userId);

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const searchUsersController = async (req, res, next) => {
  try {
    const { email } = req.query;

    if (typeof email !== "string" || !email.trim()) {
      throw new AppError(400, "Please enter an email address");
    }

    const user = await searchUsers(email, req.user.id);

    res.status(200).json({
      success: true,
      message: "User found successfully",
      user
    });
  } catch (error) {
    next(error);
  }
};
