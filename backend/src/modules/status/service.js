import mongoose from "mongoose";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

import { Conversation } from "../../models/conversation.js";
import { Status } from "../../models/status.js";
import { AppError } from "../../utils/app-error.js";

const STATUS_DURATION_MS = 24 * 60 * 60 * 1000;
const MAX_STATUS_TEXT_LENGTH = 2000;

const getCloudinaryResourceType = (mimeType) =>
  mimeType.startsWith("image/") ? "image" : "video";

const uploadStatusMedia = (file) =>
  new Promise((resolve, reject) => {
    const publicId = `status-${Date.now()}-${crypto.randomUUID()}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "exchango/statuses",
        resource_type: getCloudinaryResourceType(file.mimetype),
        public_id: publicId,
        use_filename: false
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(file.buffer);
  });

const getActiveStatus = async (statusId) => {
  if (!mongoose.isValidObjectId(statusId)) {
    throw new AppError(400, "Invalid status");
  }

  const status = await Status.findOne({
    _id: statusId,
    expiresAt: { $gt: new Date() }
  });

  if (!status) {
    throw new AppError(404, "Status not found");
  }

  return status;
};

export const createStatus = async (userId, { text, file }) => {
  const hasText = typeof text === "string" && Boolean(text.trim());

  if (!hasText && !file) {
    throw new AppError(400, "Add text or media for your status");
  }

  if (hasText && file) {
    throw new AppError(
      400,
      "A status can contain text or media, not both"
    );
  }

  let type = "text";
  let statusText = "";
  let mediaUrl = null;
  let mediaPublicId = null;

  if (hasText) {
    statusText = text.trim();

    if (statusText.length > MAX_STATUS_TEXT_LENGTH) {
      throw new AppError(
        400,
        `Status text cannot exceed ${MAX_STATUS_TEXT_LENGTH} characters`
      );
    }
  } else {
    const mimeType = file.mimetype.split(";")[0].trim().toLowerCase();

    if (mimeType.startsWith("image/")) {
      type = "image";
    } else if (mimeType.startsWith("video/")) {
      type = "video";
    } else {
      throw new AppError(400, "Status media must be an image or video");
    }

    const result = await uploadStatusMedia({ ...file, mimetype: mimeType });

    mediaUrl = result.secure_url;
    mediaPublicId = result.public_id;
  }

  let status;

  try {
    status = await Status.create({
      user: userId,
      type,
      text: statusText,
      mediaUrl,
      mediaPublicId,
      expiresAt: new Date(Date.now() + STATUS_DURATION_MS)
    });
  } catch (error) {
    // Do not leave orphaned Cloudinary media when saving fails.
    if (mediaPublicId) {
      await cloudinary.uploader
        .destroy(mediaPublicId, { resource_type: type === "image" ? "image" : "video" })
        .catch(() => {});
    }

    throw error;
  }

  return status.toObject();
};

export const getStatuses = async (userId) => {
  const conversations = await Conversation.find({
    participants: userId
  })
    .select("participants")
    .lean();

  const contactIds = new Set([userId.toString()]);

  conversations.forEach((conversation) => {
    conversation.participants.forEach((participant) => {
      const participantId = participant.toString();

      if (participantId !== userId.toString()) {
        contactIds.add(participantId);
      }
    });
  });

  const statuses = await Status.find({
    user: { $in: [...contactIds] },
    expiresAt: { $gt: new Date() }
  })
    .populate("user", "_id name avatar")
    .sort({ createdAt: 1 })
    .lean();

  const groupMap = new Map();

  statuses.forEach((status) => {
    const ownerId = status.user?._id?.toString() || status.user?.toString();

    if (!groupMap.has(ownerId)) {
      groupMap.set(ownerId, {
        user: status.user,
        isMine: ownerId === userId.toString(),
        statuses: []
      });
    }

    const group = groupMap.get(ownerId);

    const hasUnseen =
      !group.isMine &&
      !status.viewers.some(
        (viewer) => viewer.user.toString() === userId.toString()
      );

    group.statuses.push({ ...status, hasUnseen });
  });

  const groups = [...groupMap.values()].sort((first, second) => {
    if (first.isMine !== second.isMine) {
      return first.isMine ? -1 : 1;
    }

    const firstTime = new Date(
      first.statuses[first.statuses.length - 1].createdAt
    );
    const secondTime = new Date(
      second.statuses[second.statuses.length - 1].createdAt
    );

    return secondTime - firstTime;
  });

  return groups;
};

export const recordStatusView = async (viewerId, statusId) => {
  const status = await getActiveStatus(statusId);

  const ownerId = status.user.toString();

  if (ownerId === viewerId) {
    throw new AppError(400, "You cannot view your own status as a viewer");
  }

  const sharesConversation = await Conversation.exists({
    participants: { $all: [viewerId, ownerId] }
  });

  if (!sharesConversation) {
    throw new AppError(403, "You can only view contacts' statuses");
  }

  const viewerObjectId = new mongoose.Types.ObjectId(viewerId);

  // The filter prevents duplicate viewer records.
  await Status.updateOne(
    {
      _id: status._id,
      viewers: { $not: { $elemMatch: { user: viewerObjectId } } }
    },
    {
      $push: {
        viewers: { user: viewerObjectId, viewedAt: new Date() }
      }
    }
  );

  return { success: true };
};

export const getStatusViewers = async (ownerId, statusId) => {
  const status = await getActiveStatus(statusId);

  if (status.user.toString() !== ownerId.toString()) {
    throw new AppError(403, "You can only view your own status viewers");
  }

  await status.populate("viewers.user", "_id name avatar");

  return status.viewers;
};

export const deleteStatus = async (ownerId, statusId) => {
  if (!mongoose.isValidObjectId(statusId)) {
    throw new AppError(400, "Invalid status");
  }

  const status = await Status.findOne({
    _id: statusId,
    user: ownerId
  });

  if (!status) {
    throw new AppError(404, "Status not found");
  }

  if (status.mediaPublicId) {
    await cloudinary.uploader
      .destroy(status.mediaPublicId, {
        resource_type: status.type === "image" ? "image" : "video"
      })
      .catch(() => {});
  }

  await status.deleteOne();

  return { success: true };
};
