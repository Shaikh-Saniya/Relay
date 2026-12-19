
import express from "express";

import { authenticate } from "../../middleware/auth.js";
import {
  uploadChatMedia,
  uploadGroupImage
} from "../../middleware/upload.js";

import {
  searchUsersController,
  createConversationController,
  createGroupConversationController,
  getConversationsController,
  getArchivedConversationsController,
  getMessagesController,
  sendMessageController,
  editMessageController,
  deleteMessageForMeController,
  deleteMessageForEveryoneController,
  getPinnedMessagesController,
  pinMessageController,
  unpinMessageController,
  markMessageDeliveredController,
  markMessagesReadController,
  reactToMessageController,
  searchMessagesController,
  searchGifsController,
  archiveConversationController,
  favouriteConversationController,
  muteConversationController,
  unmuteConversationController,
  uploadChatMessageController,
  downloadChatAttachmentController,
  getGroupDetailsController,
  updateGroupDetailsController,
  addGroupMembersController,
  removeGroupMemberController,
  leaveGroupController,
  updateGroupAdminController
} from "./controller.js";
import {
  createScheduledMessageController,
  getScheduledMessagesController,
  updateScheduledMessageController,
  cancelScheduledMessageController,
  retryScheduledMessageController
} from "./scheduled-message.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/conversations", getConversationsController);
router.get(
  "/conversations/archived",
  getArchivedConversationsController
);
router.post("/conversations", createConversationController);

router.get("/messages/search", searchMessagesController);

router.get("/gif-search", searchGifsController);

router.get(
  "/conversations/:conversationId/messages",
  getMessagesController
);

router.post(
  "/conversations/:conversationId/messages",
  sendMessageController
);

router.get(
  "/conversations/:conversationId/pinned-messages",
  getPinnedMessagesController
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
  "/conversations/:conversationId/messages/:messageId/reactions",
  reactToMessageController
);

router.patch(
  "/conversations/:conversationId/messages/:messageId/pin",
  pinMessageController
);

router.patch(
  "/conversations/:conversationId/messages/:messageId/unpin",
  unpinMessageController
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

router.patch(
  "/conversations/:conversationId/favourite",
  favouriteConversationController
);

router.patch(
  "/conversations/:conversationId/archive",
  archiveConversationController
);

router.patch(
  "/conversations/:conversationId/mute",
  muteConversationController
);

router.patch(
  "/conversations/:conversationId/unmute",
  unmuteConversationController
);

router.post(
  "/conversations/group",
  createGroupConversationController
);

router.get(
  "/conversations/:conversationId/group",
  getGroupDetailsController
);

router.patch(
  "/conversations/:conversationId/group",
  uploadGroupImage,
  updateGroupDetailsController
);

router.post(
  "/conversations/:conversationId/group/members",
  addGroupMembersController
);

router.delete(
  "/conversations/:conversationId/group/members/:userId",
  removeGroupMemberController
);

router.post(
  "/conversations/:conversationId/group/leave",
  leaveGroupController
);

router.patch(
  "/conversations/:conversationId/group/admins/:userId",
  updateGroupAdminController
);

// --------------------------------
// SCHEDULED MESSAGES
// --------------------------------

router.get(
  "/scheduled-messages",
  getScheduledMessagesController
);

router.post(
  "/conversations/:conversationId/scheduled-messages",
  createScheduledMessageController
);

router.patch(
  "/scheduled-messages/:scheduledMessageId",
  updateScheduledMessageController
);

router.post(
  "/scheduled-messages/:scheduledMessageId/cancel",
  cancelScheduledMessageController
);

router.post(
  "/scheduled-messages/:scheduledMessageId/retry",
  retryScheduledMessageController
);


export default router;
