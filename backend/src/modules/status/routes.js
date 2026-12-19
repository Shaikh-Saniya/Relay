import express from "express";

import { authenticate } from "../../middleware/auth.js";
import { uploadStatusMedia } from "../../middleware/upload.js";
import {
  createStatusController,
  getStatusesController,
  recordStatusViewController,
  getStatusViewersController,
  deleteStatusController
} from "./controller.js";

const router = express.Router();

router.use(authenticate);

router.post("/", uploadStatusMedia, createStatusController);
router.get("/", getStatusesController);
router.post("/:statusId/view", recordStatusViewController);
router.get("/:statusId/viewers", getStatusViewersController);
router.delete("/:statusId", deleteStatusController);

export default router;
