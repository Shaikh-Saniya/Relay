import express from "express";

import { authenticate } from "../../middleware/auth.js";
import {
  getNotificationsController,
  getUnreadCountController,
  markNotificationReadController,
  markAllNotificationsReadController
} from "./controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getNotificationsController);
router.get("/unread-count", getUnreadCountController);
router.patch("/read-all", markAllNotificationsReadController);
router.patch(
  "/:notificationId/read",
  markNotificationReadController
);

export default router;
