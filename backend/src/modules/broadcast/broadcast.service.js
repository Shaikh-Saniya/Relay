import crypto from "node:crypto";
import mongoose from "mongoose";

import { Broadcast } from "../../models/broadcast.js";
import { BroadcastList } from "../../models/broadcast-list.js";
import { Conversation } from "../../models/conversation.js";
import { Message } from "../../models/message.js";
import { Notification } from "../../models/notification.js";
import { User } from "../../models/user.js";
import { AppError } from "../../utils/app-error.js";
import {
  buildMessageContent,
  createConversation,
  getPopulatedMessage,
  sendMessage
} from "../chat/service.js";
import { deliverMessageToConversation } from "../chat/delivery.js";
import { createMessageNotifications } from "../notifications/service.js";

const participantFields =
  "_id name username email avatar about";

const toIdString = (value) => {
  if (!value) return null;

  if (typeof value === "string") {
    return value;
  }

  if (value._id) {
    return value._id.toString();
  }

  return value.toString();
};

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

const normalizeListName = (name) => {
  if (typeof name !== "string" || !name.trim()) {
    throw new AppError(400, "Broadcast list name is required");
  }

  const trimmed = name.trim();

  if (trimmed.length > 100) {
    throw new AppError(
      400,
      "Broadcast list name cannot exceed 100 characters"
    );
  }

  return trimmed;
};

const normalizeListRecipientIds = async (
  ownerId,
  recipientIds
) => {
  if (!Array.isArray(recipientIds)) {
    throw new AppError(400, "Recipients must be an array");
  }

  const ownerString = ownerId.toString();
  const uniqueIds = [
    ...new Set(
      recipientIds
        .map((id) =>
          id && typeof id === "object" && id._id
            ? id._id.toString()
            : String(id ?? "").trim()
        )
        .filter((id) => id && id !== ownerString)
    )
  ];

  if (uniqueIds.length === 0) {
    throw new AppError(400, "Select at least one recipient");
  }

  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new AppError(400, "One or more recipient IDs are invalid");
  }

  const users = await User.find({
    _id: { $in: uniqueIds }
  })
    .select("_id")
    .lean();

  if (users.length !== uniqueIds.length) {
    throw new AppError(404, "One or more recipients were not found");
  }

  return uniqueIds;
};

const normalizeBroadcastRecipientIds = (
  senderId,
  recipientIds
) => {
  if (!Array.isArray(recipientIds)) {
    throw new AppError(400, "Recipients must be an array");
  }

  const senderString = senderId.toString();
  const uniqueIds = [
    ...new Set(
      recipientIds
        .map((id) =>
          id && typeof id === "object" && id._id
            ? id._id.toString()
            : String(id ?? "").trim()
        )
        .filter((id) => id && id !== senderString)
    )
  ];

  if (uniqueIds.length === 0) {
    throw new AppError(400, "Select at least one recipient");
  }

  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new AppError(400, "One or more recipient IDs are invalid");
  }

  return uniqueIds;
};

const populateList = (query) =>
  query.populate("recipients", participantFields);

const populateBroadcast = (query) =>
  query.populate({
    path: "results.recipient",
    select: participantFields
  });

const buildBroadcastSummary = (
  broadcast,
  alreadyProcessed = false
) => {
  const results = Array.isArray(broadcast.results)
    ? broadcast.results
    : [];

  // Keep one result per recipient (the latest persisted outcome).
  const byRecipient = new Map();

  results.forEach((result) => {
    byRecipient.set(toIdString(result.recipient), result);
  });

  const mapResult = (result) => {
    const recipient = result.recipient;
    const recipientId = toIdString(recipient);
    const populatedRecipient = Boolean(recipient?._id);

    return {
      recipientId,
      recipient: populatedRecipient
        ? {
            _id: recipientId,
            name: recipient.name,
            username: recipient.username,
            email: recipient.email,
            avatar: recipient.avatar
          }
        : null,
      name: populatedRecipient ? recipient.name : null,
      conversationId: toIdString(result.conversation),
      messageId: toIdString(result.message),
      status: result.status,
      error: result.error || null
    };
  };

  const dedupedResults = [...byRecipient.values()];
  const sent = dedupedResults
    .filter((result) => result.status === "sent")
    .map(mapResult);
  const failed = dedupedResults
    .filter((result) => result.status === "failed")
    .map(mapResult);
  const totalRecipients = Array.isArray(broadcast.recipientIds)
    ? broadcast.recipientIds.length
    : dedupedResults.length;

  return {
    broadcastId: toIdString(broadcast._id),
    idempotencyKey: broadcast.idempotencyKey || null,
    status: broadcast.status,
    totalRecipients,
    sentCount: sent.length,
    failedCount: failed.length,
    sent,
    failed,
    completedAt: broadcast.completedAt || null,
    alreadyProcessed
  };
};

// --------------------------------
// SAVED BROADCAST LISTS
// --------------------------------

export const getBroadcastLists = async (ownerId) => {
  return populateList(
    BroadcastList.find({ owner: ownerId }).sort({
      createdAt: -1
    })
  ).lean();
};

export const createBroadcastList = async (
  ownerId,
  payload = {}
) => {
  const name = normalizeListName(payload.name);
  const recipients = await normalizeListRecipientIds(
    ownerId,
    payload.recipientIds ?? payload.recipients
  );

  const list = await BroadcastList.create({
    owner: ownerId,
    name,
    recipients
  });

  return populateList(
    BroadcastList.findById(list._id)
  ).lean();
};

export const updateBroadcastList = async (
  ownerId,
  listId,
  payload = {}
) => {
  if (!mongoose.isValidObjectId(listId)) {
    throw new AppError(400, "Invalid broadcast list");
  }

  const list = await BroadcastList.findOne({
    _id: listId,
    owner: ownerId
  });

  if (!list) {
    throw new AppError(404, "Broadcast list not found");
  }

  let hasUpdates = false;

  if (payload.name !== undefined) {
    list.name = normalizeListName(payload.name);
    hasUpdates = true;
  }

  if (
    payload.recipientIds !== undefined ||
    payload.recipients !== undefined
  ) {
    list.recipients = await normalizeListRecipientIds(
      ownerId,
      payload.recipientIds ?? payload.recipients
    );
    hasUpdates = true;
  }

  if (!hasUpdates) {
    throw new AppError(
      400,
      "Provide a list name or recipients to update"
    );
  }

  await list.save();

  return populateList(
    BroadcastList.findById(list._id)
  ).lean();
};

export const deleteBroadcastList = async (ownerId, listId) => {
  if (!mongoose.isValidObjectId(listId)) {
    throw new AppError(400, "Invalid broadcast list");
  }

  const list = await BroadcastList.findOneAndDelete({
    _id: listId,
    owner: ownerId
  });

  if (!list) {
    throw new AppError(404, "Broadcast list not found");
  }

  return {
    message: "Broadcast list deleted successfully"
  };
};

// --------------------------------
// SEND BROADCAST
// --------------------------------

export const sendBroadcast = async (
  senderId,
  payload = {},
  io = null
) => {
  let rawRecipientIds;

  if (
    payload.listId !== undefined &&
    payload.listId !== null &&
    payload.listId !== "" &&
    payload.recipientIds === undefined
  ) {
    if (!mongoose.isValidObjectId(payload.listId)) {
      throw new AppError(400, "Invalid broadcast list");
    }

    const list = await BroadcastList.findOne({
      _id: payload.listId,
      owner: senderId
    })
      .select("recipients")
      .lean();

    if (!list) {
      throw new AppError(404, "Broadcast list not found");
    }

    rawRecipientIds = list.recipients;
  } else {
    rawRecipientIds = payload.recipientIds;
  }

  const recipientIds = normalizeBroadcastRecipientIds(
    senderId,
    rawRecipientIds
  );

  const { messageText, messageType, attachment } =
    buildMessageContent(payload.text, getPayloadMedia(payload));

  let idempotencyKey;

  if (
    payload.idempotencyKey !== undefined &&
    payload.idempotencyKey !== null
  ) {
    if (
      typeof payload.idempotencyKey !== "string" ||
      !payload.idempotencyKey.trim()
    ) {
      throw new AppError(400, "Invalid idempotency key");
    }

    idempotencyKey = payload.idempotencyKey.trim();

    if (idempotencyKey.length > 150) {
      throw new AppError(400, "Idempotency key is too long");
    }
  } else {
    idempotencyKey = crypto.randomUUID();
  }

  let broadcast = await Broadcast.findOne({
    sender: senderId,
    idempotencyKey
  }).lean();

  if (broadcast?.status === "completed") {
    const populated = await populateBroadcast(
      Broadcast.findById(broadcast._id)
    ).lean();

    return buildBroadcastSummary(populated, true);
  }

  if (!broadcast) {
    try {
      const created = await Broadcast.create({
        sender: senderId,
        idempotencyKey,
        text: messageText,
        messageType,
        attachment,
        recipientIds,
        results: [],
        status: "processing"
      });

      broadcast = created.toObject();
    } catch (error) {
      if (error?.code !== 11000) {
        throw error;
      }

      broadcast = await Broadcast.findOne({
        sender: senderId,
        idempotencyKey
      }).lean();

      if (!broadcast) {
        throw error;
      }

      if (broadcast.status === "completed") {
        const populated = await populateBroadcast(
          Broadcast.findById(broadcast._id)
        ).lean();

        return buildBroadcastSummary(populated, true);
      }
    }
  }

  const broadcastId = broadcast._id;

  // On resume (same sender + idempotency key) always reuse the original
  // broadcast content and recipient set so the retried request cannot
  // change what was already authorized for this broadcast.
  const effectiveText = broadcast.text || "";
  const effectiveMessageType = broadcast.messageType || "text";
  const effectiveAttachment = broadcast.attachment || null;
  const effectiveRecipientIds = (
    Array.isArray(broadcast.recipientIds) &&
    broadcast.recipientIds.length > 0
      ? broadcast.recipientIds
      : recipientIds
  )
    .map(toIdString)
    .filter(Boolean);

  const media =
    effectiveMessageType === "gif" && effectiveAttachment?.url
      ? {
          gif: {
            url: effectiveAttachment.url,
            title: effectiveAttachment.fileName || "gif"
          }
        }
      : effectiveMessageType === "sticker" &&
          effectiveAttachment?.url
        ? {
            sticker: {
              url: effectiveAttachment.url
            }
          }
        : undefined;

  const currentResults = new Map();

  (broadcast.results || []).forEach((result) => {
    currentResults.set(toIdString(result.recipient), result);
  });

  for (const recipientId of effectiveRecipientIds) {
    const existingResult = currentResults.get(recipientId);

    if (existingResult?.status === "sent") {
      continue;
    }

    let result;

    try {
      const conversation = await createConversation(
        senderId,
        recipientId
      );

      const conversationId = toIdString(conversation);
      const messageKey = `broadcast:${broadcastId.toString()}:${recipientId}`;

      let message;
      let recoveredDuplicate = false;

      try {
        message = await sendMessage(
          senderId,
          conversationId,
          effectiveMessageType === "text" ? effectiveText : undefined,
          null,
          media,
          { idempotencyKey: messageKey }
        );
      } catch (error) {
        if (error?.code !== 11000) {
          throw error;
        }

        const existingMessage = await Message.findOne({
          sender: senderId,
          idempotencyKey: messageKey
        })
          .select("_id")
          .lean();

        if (!existingMessage) {
          throw error;
        }

        message = await getPopulatedMessage(existingMessage._id);

        if (!message) {
          throw error;
        }

        recoveredDuplicate = true;
      }

      if (recoveredDuplicate) {
        await Conversation.findByIdAndUpdate(conversationId, {
          $set: { lastMessage: message._id }
        });

        if (io) {
          io.to(`conversation:${conversationId}`).emit(
            "message:new",
            message
          );
        }

        const alreadyNotified = await Notification.exists({
          message: message._id
        });

        if (!alreadyNotified) {
          await createMessageNotifications(
            io,
            conversationId,
            message
          );
        }
      } else {
        await deliverMessageToConversation(
          io,
          conversationId,
          message
        );
      }

      result = {
        recipient: new mongoose.Types.ObjectId(recipientId),
        conversation: new mongoose.Types.ObjectId(conversationId),
        message: message._id,
        status: "sent",
        error: null
      };
    } catch (error) {
      result = {
        recipient: new mongoose.Types.ObjectId(recipientId),
        conversation: null,
        message: null,
        status: "failed",
        error: String(
          error?.message || "Unable to send broadcast"
        ).slice(0, 500)
      };
    }

    currentResults.set(recipientId, result);

    await Broadcast.updateOne(
      { _id: broadcastId },
      { $pull: { results: { recipient: result.recipient } } }
    );

    await Broadcast.updateOne(
      { _id: broadcastId },
      { $push: { results: result } }
    );
  }

  const hasFailures = [...currentResults.values()].some(
    (result) => result.status === "failed"
  );

  // Keep unfinished broadcasts resumable so retrying the same
  // idempotency key skips sent recipients and retries failed ones.
  const completed = await Broadcast.findByIdAndUpdate(
    broadcastId,
    {
      $set: {
        status: hasFailures ? "processing" : "completed",
        completedAt: hasFailures ? null : new Date()
      }
    },
    { returnDocument: "after" }
  );

  const populated = await populateBroadcast(
    Broadcast.findById(completed._id)
  ).lean();

  return buildBroadcastSummary(populated, false);
};
