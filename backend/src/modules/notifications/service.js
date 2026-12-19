import mongoose from "mongoose";

import { Conversation } from "../../models/conversation.js";
import { ConversationPreference } from "../../models/conversation-preference.js";
import { Notification } from "../../models/notification.js";
import { AppError } from "../../utils/app-error.js";

const NOTIFICATION_PREVIEW_LENGTH = 200;

const getMessagePreview = (message) => {
  if (message.deletedForEveryone) {
    return "This message was deleted.";
  }

  if (message.text?.trim()) {
    return message.text.trim().slice(0, NOTIFICATION_PREVIEW_LENGTH);
  }

  switch (message.messageType) {
    case "image":
      return "📷 Photo";
    case "video":
      return "🎥 Video";
    case "audio":
      return "🎙 Voice message";
    case "gif":
      return "🎞 GIF";
    case "sticker":
      return "⭐ Sticker";
    default:
      return "📎 Document";
  }
};

const isConversationMuted = (preference, now) =>
  Boolean(preference?.isMuted) && (
    !preference?.mutedUntil ||
    new Date(preference.mutedUntil) > now
  );

/**
 * Creates notifications for every participant except the sender
 * and emits `new-notification` to each recipient's user room.
 * Muted conversations are skipped. Never throws: notification
 * failures must not break the message send flow.
 */
export const createMessageNotifications = async (
  io,
  conversationId,
  message
) => {
  try {
    const conversation = await Conversation.findById(conversationId)
      .select("participants isGroup")
      .lean();

    if (!conversation) return;

    const senderId = message.sender?._id
      ? message.sender._id.toString()
      : message.sender.toString();

    const recipientIds = conversation.participants
      .map((participant) => participant.toString())
      .filter((participantId) => participantId !== senderId);

    if (recipientIds.length === 0) return;

    const preferences = await ConversationPreference.find({
      user: { $in: recipientIds },
      conversation: conversationId
    }).lean();

    const preferenceMap = new Map(
      preferences.map((preference) => [
        preference.user.toString(),
        preference
      ])
    );

    const now = new Date();
    const preview = getMessagePreview(message);

    const documents = recipientIds
      .filter(
        (recipientId) =>
          !isConversationMuted(preferenceMap.get(recipientId), now)
      )
      .map((recipientId) => ({
        recipient: recipientId,
        sender: senderId,
        conversation: conversationId,
        message: message._id,
        type: conversation.isGroup ? "group_message" : "direct_message",
        text: preview,
        isRead: false
      }));

    if (documents.length === 0) return;

    const created = await Notification.insertMany(documents);

    if (!io) return;

    created.forEach((notification) => {
      io.to(`user:${notification.recipient.toString()}`).emit(
        "new-notification",
        {
          _id: notification._id,
          sender: notification.sender,
          conversation: notification.conversation,
          message: notification.message,
          type: notification.type,
          text: notification.text,
          isRead: false,
          createdAt: notification.createdAt
        }
      );
    });
  } catch (error) {
    console.error("Notification creation failed:", error);
  }
};

export const getNotifications = async (currentUserId, pageNumber) => {
  const page = Math.max(Number.parseInt(pageNumber, 10) || 1, 1);
  const limit = 30;

  return Notification.find({ recipient: currentUserId })
    .populate("sender", "_id name avatar")
    .populate({
      path: "conversation",
      select: "participants isGroup groupName groupImage"
    })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
};

export const getUnreadCount = async (currentUserId) => {
  return Notification.countDocuments({
    recipient: currentUserId,
    isRead: false
  });
};

export const markNotificationRead = async (
  currentUserId,
  notificationId
) => {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new AppError(400, "Invalid notification");
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: currentUserId },
    { $set: { isRead: true } },
    { returnDocument: "after" }
  ).lean();

  if (!notification) {
    throw new AppError(404, "Notification not found");
  }

  return notification;
};

export const markAllNotificationsRead = async (currentUserId) => {
  const result = await Notification.updateMany(
    { recipient: currentUserId, isRead: false },
    { $set: { isRead: true } }
  );

  return { modifiedCount: result.modifiedCount || 0 };
};
