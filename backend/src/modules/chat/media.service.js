
import mongoose from "mongoose";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { Conversation } from "../../models/conversation.js";
import { Message } from "../../models/message.js";
import { AppError } from "../../utils/app-error.js";
import { validateReplyTarget } from "./service.js";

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
const getCloudinaryResourceType = (mimeType) => {
  if (mimeType.startsWith("image/")) {
    return "image";
  }

  if (
    mimeType.startsWith("audio/") ||
    mimeType.startsWith("video/")
  ) {
    return "video";
  }

  return "raw";
};

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const resourceType = getCloudinaryResourceType(file.mimetype);

    const safeFileName = file.originalname.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    const publicId =
      `${Date.now()}-${crypto.randomUUID()}-${safeFileName}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "exchango/chat-media",
        resource_type: resourceType,
        public_id: publicId,
        use_filename: false
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    (error, result) => {
  if (error) return reject(error);

  console.log("Cloudinary upload details:", {
    resourceType: result.resource_type,
    format: result.format,
    publicId: result.public_id,
    url: result.secure_url
  });

  resolve(result);
}

    stream.end(file.buffer);
  });
export const uploadChatMessage = async (
  userId,
  conversationId,
  file,
  replyTo
) => {
  await assertMembership(userId, conversationId);

  if (!file) {
    throw new AppError(400, "Please select a file");
  }

  const replyTargetId = await validateReplyTarget(
    conversationId,
    replyTo
  );

  const result = await uploadToCloudinary(file);

  try {
    const message = await Message.create({
      conversation: conversationId,
      sender: userId,
      text: "",
      messageType: getMessageType(file.mimetype),
      replyTo: replyTargetId,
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
      .populate([
        { path: "sender", select: participantFields },
        {
          path: "replyTo",
          select: "text messageType deletedForEveryone sender attachment",
          populate: { path: "sender", select: "_id name" }
        }
      ])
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

  let response;

  try {
    response = await fetch(attachment.url);
  } catch (error) {
    console.error("Cloudinary download request failed:", error);

    throw new AppError(502, "Unable to connect to attachment storage");
  }

  if (!response.ok || !response.body) {
  console.error("Cloudinary download failed:", {
    status: response.status,
    statusText: response.statusText,
    cloudinaryError: response.headers.get("x-cld-error"),
    contentType: response.headers.get("content-type"),
    url: attachment.url
  });

  throw new AppError(502, "Unable to retrieve attachment from storage");
}

  const fileName = attachment.fileName || "download";
  const encodedFileName = encodeURIComponent(fileName);

  res.setHeader(
    "Content-Type",
    attachment.mimeType || "application/octet-stream"
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename*=UTF-8''${encodedFileName}`
  );

  // Do not use attachment.size as Content-Length.
  // Stream the complete upstream response without imposing a download limit.

  try {
    await pipeline(
      Readable.fromWeb(response.body),
      res
    );
  } catch (error) {
    console.error("Attachment download stream failed:", error);

    if (!res.destroyed) {
      res.destroy(error);
    }
  }
};

export const createGroupConversation = async (
  currentUserId,
  groupName,
  memberIds
) => {
  if (
    typeof groupName !== "string" ||
    !groupName.trim()
  ) {
    throw new AppError(400, "Group name is required");
  }

  if (groupName.trim().length > 100) {
    throw new AppError(400, "Group name cannot exceed 100 characters");
  }

  if (!Array.isArray(memberIds)) {
    throw new AppError(400, "Members must be an array");
  }

  // Include creator automatically and remove duplicates.
  const uniqueMemberIds = [
    ...new Set([
      currentUserId.toString(),
      ...memberIds.map((id) => id.toString())
    ])
  ];

  if (uniqueMemberIds.length < 2) {
    throw new AppError(
      400,
      "A group must contain at least 2 members including you"
    );
  }

  const invalidId = uniqueMemberIds.some(
    (id) => !mongoose.isValidObjectId(id)
  );

  if (invalidId) {
    throw new AppError(400, "One or more member IDs are invalid");
  }

  const users = await User.find({
    _id: { $in: uniqueMemberIds }
  }).select("_id");

  if (users.length !== uniqueMemberIds.length) {
    throw new AppError(404, "One or more users were not found");
  }

  const conversation = await Conversation.create({
    participants: uniqueMemberIds,
    isGroup: true,
    groupName: groupName.trim(),
    createdBy: currentUserId,
    admins: [currentUserId]
  });

  return populateConversation(
    Conversation.findById(conversation._id)
  );
};

