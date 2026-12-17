
import {
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  deleteMyAvatar,
  getPublicProfile
} from "./service.js";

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
