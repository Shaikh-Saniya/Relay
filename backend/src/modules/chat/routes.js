import express from "express";

import { authenticate } from "../../middleware/auth.js";
import {
  createConversationController,
  getConversationsController,
  getMessagesController,
  sendMessageController,
  editMessageController,
  deleteMessageForMeController,
  deleteMessageForEveryoneController,
  markMessageDeliveredController,
  markMessagesReadController
} from "./controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/conversations", getConversationsController);
router.post("/conversations", createConversationController);
router.get(
  "/conversations/:conversationId/messages",
  getMessagesController
);
router.post(
  "/conversations/:conversationId/messages",
  sendMessageController
);
router.patch(
  "/conversations/:conversationId/messages/read",
  markMessagesReadController
);
router.patch(
  "/conversations/:conversationId/messages/:messageId/delivered",
  markMessageDeliveredController
);
router.patch(
  "/conversations/:conversationId/messages/:messageId",
  editMessageController
);
router.delete(
  "/conversations/:conversationId/messages/:messageId/me",
  deleteMessageForMeController
);
router.delete(
  "/conversations/:conversationId/messages/:messageId/everyone",
  deleteMessageForEveryoneController
);

export default router;
