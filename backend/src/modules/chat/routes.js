
import express from "express";

import { authenticate } from "../../middleware/auth.js";
import { uploadAvatar } from "../../middleware/upload.js";

import {
  getMyProfileController,
  updateMyProfileController,
  uploadMyAvatarController,
  deleteMyAvatarController,
  getPublicProfileController,
  searchUsersController
} from "./controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/me", getMyProfileController);
router.patch("/me", updateMyProfileController);

router.post(
  "/me/avatar",
  uploadAvatar,
  uploadMyAvatarController
);

router.delete("/me/avatar", deleteMyAvatarController);

// Keep this BEFORE /:userId
router.get("/search", searchUsersController);

router.get("/:userId", getPublicProfileController);

export default router;
