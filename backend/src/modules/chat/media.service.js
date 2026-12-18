
import mongoose from "mongoose";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { v2 as cloudinary } from "cloudinary";
import { Conversation } from "../../models/conversation.js";
import { Message } from "../../models/message.js";
import { AppError } from "../../utils/app-error.js";

const participantFields = "_id name username email avatar about";

const getMessageType = (mimeType) => {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "document";
};

const assertMembership = async (userId, conversationId) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new AppError(400, "Invalid conversation");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId
  }).select("_id");

  if (!conversation) {
    throw new AppError(404, "Conversation not found");
  }

  return conversation;
};

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const resourceType = file.mimetype.startsWith("audio/")
      ? "video"
      : "auto";

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "exchango/chat-media",
        resource_type: resourceType,
        use_filename: false
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(file.buffer);
  });

export const uploadChatMessage = async (
  userId,
  conversationId,
  file
) => {
  await assertMembership(userId, conversationId);

  if (!file) {
    throw new AppError(400, "Please select a file");
  }

  const result = await uploadToCloudinary(file);

  try {
    const message = await Message.create({
      conversation: conversationId,
      sender: userId,
      text: "",
      messageType: getMessageType(file.mimetype),
      attachment: {
        url: result.secure_url,
        publicId: result.public_id,
        fileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        format: result.format || null
      }
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      $set: { lastMessage: message._id }
    });

    return Message.findById(message._id)
      .populate("sender", participantFields)
      .lean();
  } catch (error) {
    // Do not leave an orphaned Cloudinary file if DB saving fails.
    await cloudinary.uploader.destroy(result.public_id, {
      resource_type: result.resource_type
    }).catch(() => {});

    throw error;
  }
};

export const downloadChatAttachment = async (
  userId,
  conversationId,
  messageId,
  res
) => {
  await assertMembership(userId, conversationId);

  if (!mongoose.isValidObjectId(messageId)) {
    throw new AppError(400, "Invalid message");
  }

  const message = await Message.findOne({
    _id: messageId,
    conversation: conversationId,
    deletedFor: { $ne: userId },
    deletedForEveryone: false
  }).select("attachment messageType");

  if (!message?.attachment?.url) {
    throw new AppError(404, "Attachment not found");
  }

  const attachment = message.attachment;

  const response = await fetch(attachment.url);

  if (!response.ok || !response.body) {
    throw new AppError(502, "Unable to retrieve attachment");
  }

  res.setHeader(
    "Content-Type",
    attachment.mimeType || "application/octet-stream"
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename*=UTF-8''${encodeURIComponent(
      attachment.fileName
    )}`
  );

  res.setHeader("Content-Length", attachment.size);

  await pipeline(
    Readable.fromWeb(response.body),
    res
  );
};
