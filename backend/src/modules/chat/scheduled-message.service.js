import mongoose from "mongoose";

import { Conversation } from "../../models/conversation.js";
import { ScheduledMessage } from "../../models/scheduled-message.js";
import { AppError } from "../../utils/app-error.js";
import {
  buildMessageContent,
  validateReplyTarget
} from "./service.js";

const participantFields = "_id name username email avatar about";

const scheduledMessagePopulate = [
  { path: "sender", select: participantFields },
  {
    path: "conversation",
    select: "participants isGroup groupName groupImage",
    populate: {
      path: "participants",
      select: participantFields
    }
  }
];

const getPopulatedScheduledMessage = (scheduledMessageId) =>
  ScheduledMessage.findById(scheduledMessageId)
    .populate(scheduledMessagePopulate)
    .lean();

export { getPopulatedScheduledMessage };

const getPayloadMedia = (payload = {}) => {
  if (payload.media && typeof payload.media === "object") {
    return payload.media;
  }

  if (payload.gif || payload.sticker) {
    return {
      gif: payload.gif,
      sticker: payload.sticker
    };
  }

  return undefined;
};

const parseScheduledAt = (value) => {
  if (value === undefined || value === null || value === "") {
    throw new AppError(400, "Scheduled date and time is required");
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, "Invalid scheduled date and time");
  }

  if (date.getTime() <= Date.now()) {
    throw new AppError(
      400,
      "Scheduled date and time must be in the future"
    );
  }

  return date;
};

const assertScheduledConversation = async (
  currentUserId,
  conversationId
) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new AppError(400, "Invalid conversation");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: currentUserId
  }).select("_id");

  if (!conversation) {
    throw new AppError(404, "Conversation not found");
  }

  return conversation;
};

const getOwnedScheduledMessage = async (
  currentUserId,
  scheduledMessageId
) => {
  if (!mongoose.isValidObjectId(scheduledMessageId)) {
    throw new AppError(400, "Invalid scheduled message");
  }

  const scheduledMessage = await ScheduledMessage.findOne({
    _id: scheduledMessageId,
    sender: currentUserId
  });

  if (!scheduledMessage) {
    throw new AppError(404, "Scheduled message not found");
  }

  return scheduledMessage;
};

export const createScheduledMessage = async (
  currentUserId,
  conversationId,
  payload = {}
) => {
  await assertScheduledConversation(currentUserId, conversationId);

  const scheduledAt = parseScheduledAt(payload.scheduledAt);

  const { messageText, messageType, attachment } =
    buildMessageContent(payload.text, getPayloadMedia(payload));

  const replyTargetId = await validateReplyTarget(
    conversationId,
    payload.replyTo
  );

  const scheduledMessage = await ScheduledMessage.create({
    sender: currentUserId,
    conversation: conversationId,
    text: messageText,
    messageType,
    attachment,
    replyTo: replyTargetId,
    scheduledAt,
    status: "scheduled"
  });

  return getPopulatedScheduledMessage(scheduledMessage._id);
};

export const getScheduledMessages = async (
  currentUserId,
  conversationId
) => {
  const filter = { sender: currentUserId };

  if (conversationId) {
    if (!mongoose.isValidObjectId(conversationId)) {
      throw new AppError(400, "Invalid conversation");
    }

    filter.conversation = conversationId;
  }

  return ScheduledMessage.find(filter)
    .populate(scheduledMessagePopulate)
    .sort({ scheduledAt: 1, createdAt: -1 })
    .lean();
};

export const updateScheduledMessage = async (
  currentUserId,
  scheduledMessageId,
  payload = {}
) => {
  const scheduledMessage = await getOwnedScheduledMessage(
    currentUserId,
    scheduledMessageId
  );

  if (scheduledMessage.status !== "scheduled") {
    throw new AppError(
      400,
      "Only scheduled messages can be edited or rescheduled"
    );
  }

  const updates = {};

  if (payload.scheduledAt !== undefined) {
    updates.scheduledAt = parseScheduledAt(payload.scheduledAt);
  }

  const hasContentUpdate =
    payload.text !== undefined ||
    payload.media !== undefined ||
    payload.gif !== undefined ||
    payload.sticker !== undefined;

  if (hasContentUpdate) {
    const { messageText, messageType, attachment } =
      buildMessageContent(
        payload.text,
        getPayloadMedia(payload)
      );

    updates.text = messageText;
    updates.messageType = messageType;
    updates.attachment = attachment;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError(
      400,
      "Provide a new message or scheduled date and time"
    );
  }

  Object.assign(updates, {
    attempts: 0,
    processingAt: null,
    lastAttemptAt: null,
    nextAttemptAt: null,
    failedAt: null,
    lastError: null
  });

  const updated = await ScheduledMessage.findOneAndUpdate(
    {
      _id: scheduledMessage._id,
      sender: currentUserId,
      status: "scheduled"
    },
    { $set: updates },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError(
      400,
      "Only scheduled messages can be edited or rescheduled"
    );
  }

  return getPopulatedScheduledMessage(updated._id);
};

export const cancelScheduledMessage = async (
  currentUserId,
  scheduledMessageId
) => {
  if (!mongoose.isValidObjectId(scheduledMessageId)) {
    throw new AppError(400, "Invalid scheduled message");
  }

  const cancelled = await ScheduledMessage.findOneAndUpdate(
    {
      _id: scheduledMessageId,
      sender: currentUserId,
      status: { $in: ["scheduled", "failed"] }
    },
    {
      $set: {
        status: "cancelled",
        cancelledAt: new Date(),
        processingAt: null,
        nextAttemptAt: null
      }
    },
    { returnDocument: "after" }
  );

  if (!cancelled) {
    const existing = await ScheduledMessage.findOne({
      _id: scheduledMessageId,
      sender: currentUserId
    })
      .select("status")
      .lean();

    if (!existing) {
      throw new AppError(404, "Scheduled message not found");
    }

    if (existing.status === "cancelled") {
      throw new AppError(400, "Scheduled message is already cancelled");
    }

    throw new AppError(
      400,
      "This scheduled message can no longer be cancelled"
    );
  }

  return getPopulatedScheduledMessage(cancelled._id);
};

export const retryScheduledMessage = async (
  currentUserId,
  scheduledMessageId,
  payload = {}
) => {
  if (!mongoose.isValidObjectId(scheduledMessageId)) {
    throw new AppError(400, "Invalid scheduled message");
  }

  const scheduledMessage = await getOwnedScheduledMessage(
    currentUserId,
    scheduledMessageId
  );

  if (scheduledMessage.status !== "failed") {
    throw new AppError(
      400,
      "Only failed scheduled messages can be retried"
    );
  }

  const conversation = await Conversation.findOne({
    _id: scheduledMessage.conversation,
    participants: currentUserId
  }).select("_id");

  if (!conversation) {
    throw new AppError(
      400,
      "You are no longer a participant in this conversation"
    );
  }

  const scheduledAt =
    payload.scheduledAt !== undefined
      ? parseScheduledAt(payload.scheduledAt)
      : new Date();

  const retried = await ScheduledMessage.findOneAndUpdate(
    {
      _id: scheduledMessage._id,
      sender: currentUserId,
      status: "failed"
    },
    {
      $set: {
        status: "scheduled",
        scheduledAt,
        attempts: 0,
        processingAt: null,
        lastAttemptAt: null,
        nextAttemptAt: null,
        failedAt: null,
        cancelledAt: null,
        lastError: null
      }
    },
    { returnDocument: "after" }
  );

  if (!retried) {
    throw new AppError(
      400,
      "Only failed scheduled messages can be retried"
    );
  }

  return getPopulatedScheduledMessage(retried._id);
};
