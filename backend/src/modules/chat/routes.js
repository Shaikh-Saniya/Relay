
import express from "express";

import { authenticate } from "../../middleware/auth.js";
import { uploadChatMedia } from "../../middleware/upload.js";

import {
  createConversationController,
  getConversationsController,
  getMessagesController,
  sendMessageController,
  editMessageController,
  deleteMessageForMeController,
  deleteMessageForEveryoneController,
  markMessageDeliveredController,
  markMessagesReadController,
  uploadChatMessageController,
  downloadChatAttachmentController,
  createGroupConversationController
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

router.post(
  "/conversations/:conversationId/media",
  uploadChatMedia,
  uploadChatMessageController
);

router.get(
  "/conversations/:conversationId/messages/:messageId/download",
  downloadChatAttachmentController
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

router.post(
  "/conversations/group",
  createGroupConversationController
);

export default router;
