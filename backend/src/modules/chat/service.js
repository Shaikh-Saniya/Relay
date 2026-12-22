import mongoose from "mongoose";

import { Conversation } from "../../models/conversation.js";
import { Message } from "../../models/message.js";
import { User } from "../../models/user.js";
import { ConversationPreference } from "../../models/conversation-preference.js";
import { cloudinary } from "../../config/cloudinary.js";
import { AppError } from "../../utils/app-error.js";


const participantFields =
  "_id name username email avatar about";

const replyToFields =
  "text messageType deletedForEveryone sender attachment";

const messagePopulate = [
  { path: "sender", select: participantFields },
  { path: "replyTo", select: replyToFields }
];

export const ALLOWED_REACTION_EMOJIS = [
  "👍", "❤️", "😂", "😮", "😢", "🙏",
  "🔥", "🎉", "😍", "🤣", "😘", "😎",
  "😭", "👏", "🙌", "💪", "✨", "💯",
  "🤔", "😅", "😊", "🥳", "😡", "👌"
];

const populateConversation = (query) =>
  query
    .populate("participants", participantFields)
    .populate({
      path: "lastMessage",
      populate: {
        path: "sender",
        select: participantFields
      }
    });

export const searchUsers = async (email, currentUserId) => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    throw new AppError(400, "Email is required");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalizedEmail)) {
    throw new AppError(400, "Please enter a valid email address");
  }

  const user = await User.findOne({
    email: normalizedEmail,
    _id: { $ne: currentUserId }
  }).select(participantFields);

  if (!user) {
    throw new AppError(
      404,
      "No registered user found with this email"
    );
  }

  return user;
};

export const createConversation = async (
  currentUserId,
  targetUserId
) => {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new AppError(400, "Invalid user");
  }

  if (currentUserId === targetUserId) {
    throw new AppError(400, "You cannot start a conversation with yourself");
  }

  const targetUser = await User.findById(targetUserId).select("_id");

  if (!targetUser) {
    throw new AppError(404, "User not found");
  }

  const existingConversation = await Conversation.findOne({
    participants: {
      $all: [currentUserId, targetUserId],
      $size: 2
    }
  });

  if (existingConversation) {
    return populateConversation(
      Conversation.findById(existingConversation._id)
    );
  }

  const conversation = await Conversation.create({
    participants: [currentUserId, targetUserId]
  });

  return populateConversation(
    Conversation.findById(conversation._id)
  );
};

export const createGroupConversation = async (
  currentUserId,
  groupName,
  memberIds
) => {
  if (typeof groupName !== "string" || !groupName.trim()) {
    throw new AppError(400, "Group name is required");
  }

  if (groupName.trim().length > 100) {
    throw new AppError(400, "Group name cannot exceed 100 characters");
  }

  if (!Array.isArray(memberIds)) {
    throw new AppError(400, "Member IDs must be an array");
  }

  const uniqueIds = [
    ...new Set([currentUserId.toString(), ...memberIds.map(String)])
  ];

  if (uniqueIds.length < 2) {
    throw new AppError(400, "A group must have at least 2 members");
  }

  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new AppError(400, "Invalid member ID");
  }

  const users = await User.find({
    _id: { $in: uniqueIds }
  }).select("_id");

  if (users.length !== uniqueIds.length) {
    throw new AppError(404, "One or more users were not found");
  }

  const conversation = await Conversation.create({
    participants: uniqueIds,
    isGroup: true,
    groupName: groupName.trim(),
    createdBy: currentUserId,
    admins: [currentUserId]
  });

  return populateConversation(
    Conversation.findById(conversation._id)
  );
};

export const getConversations = async (currentUserId) => {
  const conversations = await populateConversation(
    Conversation.find({ participants: currentUserId })
  )
    .sort({ updatedAt: -1 })
    .lean();

  const preferences = await ConversationPreference.find({
    user: currentUserId
  }).lean();

  const preferenceMap = new Map(
    preferences.map((preference) => [
      preference.conversation.toString(),
      preference
    ])
  );

  const currentUserObjectId = new mongoose.Types.ObjectId(currentUserId);
  const conversationIds = conversations.map(
    (conversation) => conversation._id
  );

  const unreadCounts = conversationIds.length
    ? await Message.aggregate([
        {
          $match: {
            conversation: { $in: conversationIds },
            sender: { $ne: currentUserObjectId },
            deletedForEveryone: { $ne: true },
            deletedFor: { $ne: currentUserObjectId },
            readBy: { $ne: currentUserObjectId },
            $or: [
              { status: { $ne: "read" } },
              { "readBy.0": { $exists: true } }
            ]
          }
        },
        {
          $group: {
            _id: "$conversation",
            count: { $sum: 1 }
          }
        }
      ])
    : [];

  const unreadCountMap = new Map(
    unreadCounts.map((entry) => [
      entry._id.toString(),
      entry.count
    ])
  );

  const now = new Date();

  return conversations.map((conversation) => {
    const conversationId = conversation._id.toString();
    const preference = preferenceMap.get(conversationId);

    const isMuted = Boolean(preference?.isMuted) && (
      !preference?.mutedUntil ||
      new Date(preference.mutedUntil) > now
    );

    return {
      ...conversation,
      isArchived: Boolean(preference?.isArchived),
      isFavourite: Boolean(preference?.isFavourite),
      isMuted,
      mutedUntil: preference?.mutedUntil || null,
      unreadCount: unreadCountMap.get(conversationId) || 0
    };
  });
};

export const getMessages = async (
  currentUserId,
  conversationId,
  pageNumber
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

  const page = Math.max(Number.parseInt(pageNumber, 10) || 1, 1);
  const limit = 50;

  const messages = await Message.find({
    conversation: conversationId,
    deletedFor: { $ne: currentUserId }
  })
    .populate(messagePopulate)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return messages.reverse();
};

export const validateReplyTarget = async (
  conversationId,
  replyTo
) => {
  if (replyTo === undefined || replyTo === null || replyTo === "") {
    return null;
  }

  if (!mongoose.isValidObjectId(replyTo)) {
    throw new AppError(400, "Invalid reply reference");
  }

  const original = await Message.findOne({
    _id: replyTo,
    conversation: conversationId
  }).select("_id");

  if (!original) {
    throw new AppError(400, "Reply message not found");
  }

  return original._id;
};

// Provider hosts allowed for URL-based media messages. GIFs and GIPHY
// stickers stay on the provider CDN (no re-upload); Cloudinary stickers
// are hosted on our own Cloudinary account.
const ALLOWED_GIF_HOSTS = ["giphy.com", "tenor.com", "tenorapis.com"];
const ALLOWED_STICKER_HOSTS = ["cloudinary.com", "giphy.com"];
const ALLOWED_GROUP_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];
const MAX_GROUP_IMAGE_SIZE = 5 * 1024 * 1024;

const uploadGroupImageToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "exchango/group-icons",
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });

const validateMediaUrl = (url, allowedHosts, label) => {
  if (typeof url !== "string" || !url.trim() || url.length > 2000) {
    throw new AppError(400, `Invalid ${label} URL`);
  }

  let parsed;

  try {
    parsed = new URL(url);
  } catch {
    throw new AppError(400, `Invalid ${label} URL`);
  }

  if (parsed.protocol !== "https:") {
    throw new AppError(400, `${label} URL must use HTTPS`);
  }

  const host = parsed.hostname.toLowerCase();

  const isAllowed = allowedHosts.some(
    (allowedHost) =>
      host === allowedHost || host.endsWith(`.${allowedHost}`)
  );

  if (!isAllowed) {
    throw new AppError(
      400,
      `${label} URL is not from an allowed provider`
    );
  }

  return url;
};

const buildGifAttachment = (gif) => {
  const url = validateMediaUrl(gif.url, ALLOWED_GIF_HOSTS, "GIF");

  return {
    url,
    publicId: null,
    fileName:
      typeof gif.title === "string" && gif.title.trim()
        ? gif.title.trim().slice(0, 100)
        : "gif",
    mimeType: "image/gif",
    size: null,
    format: "gif"
  };
};

const buildStickerAttachment = (sticker) => {
  const url = validateMediaUrl(
    sticker.url,
    ALLOWED_STICKER_HOSTS,
    "Sticker"
  );

  const host = new URL(url).hostname.toLowerCase();
  const isGiphyUrl = host === "giphy.com" || host.endsWith(".giphy.com");

  return {
    url,
    publicId: null,
    fileName: "sticker",
    mimeType: isGiphyUrl ? "image/webp" : "image/png",
    size: null,
    format: isGiphyUrl ? "webp" : null
  };
};

export const buildMessageContent = (text, media) => {
  const hasText = typeof text === "string" && Boolean(text.trim());
  const hasGif = Boolean(media?.gif);
  const hasSticker = Boolean(media?.sticker);

  const contentCount = [hasText, hasGif, hasSticker].filter(
    Boolean
  ).length;

  if (contentCount === 0) {
    throw new AppError(400, "Message cannot be empty");
  }

  if (contentCount > 1) {
    throw new AppError(
      400,
      "Send text, a GIF, or a sticker — not a mix"
    );
  }

  let messageText = "";
  let messageType = "text";
  let attachment = null;

  if (hasText) {
    messageText = text.trim();

    if (messageText.length > 5000) {
      throw new AppError(
        400,
        "Message cannot exceed 5000 characters"
      );
    }
  } else if (hasGif) {
    messageType = "gif";
    attachment = buildGifAttachment(media.gif);
  } else {
    messageType = "sticker";
    attachment = buildStickerAttachment(media.sticker);
  }

  return { messageText, messageType, attachment };
};

export const sendMessage = async (
  currentUserId,
  conversationId,
  text,
  replyTo,
  media,
  options = {}
) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new AppError(400, "Invalid conversation");
  }

  const { messageText, messageType, attachment } =
    buildMessageContent(text, media);

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: currentUserId
  }).select("_id");

  if (!conversation) {
    throw new AppError(404, "Conversation not found");
  }

  const replyTargetId = await validateReplyTarget(
    conversationId,
    replyTo
  );

  const message = await Message.create({
    conversation: conversationId,
    sender: currentUserId,
    text: messageText,
    messageType,
    attachment,
    replyTo: replyTargetId,
    scheduledMessage: options.scheduledMessageId || null,
    idempotencyKey: options.idempotencyKey || null
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    $set: { lastMessage: message._id }
  });

  return getPopulatedMessage(message._id);
};

export const getPopulatedMessage = (messageId) =>
  Message.findById(messageId)
    .populate(messagePopulate)
    .lean();

const assertConversationMembership = async (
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

const getConversationMessage = async (conversationId, messageId) => {
  if (!mongoose.isValidObjectId(messageId)) {
    throw new AppError(400, "Invalid message");
  }

  const message = await Message.findOne({
    _id: messageId,
    conversation: conversationId
  });

  if (!message) {
    throw new AppError(404, "Message not found");
  }

  return message;
};

export const editMessage = async (
  currentUserId,
  conversationId,
  messageId,
  text
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  if (message.sender.toString() !== currentUserId.toString()) {
    throw new AppError(403, "You can only edit your own messages");
  }

  if (message.deletedForEveryone) {
    throw new AppError(400, "Deleted messages cannot be edited");
  }

  if (typeof text !== "string" || !text.trim()) {
    throw new AppError(400, "Message cannot be empty");
  }

  const messageText = text.trim();

  if (messageText.length > 5000) {
    throw new AppError(400, "Message cannot exceed 5000 characters");
  }

  message.text = messageText;
  message.editedAt = new Date();

  await message.save();

  return getPopulatedMessage(message._id);
};

export const deleteMessageForMe = async (
  currentUserId,
  conversationId,
  messageId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  await Message.updateOne(
    { _id: message._id },
    { $addToSet: { deletedFor: currentUserId } }
  );

  return getPopulatedMessage(message._id);
};

export const deleteMessageForEveryone = async (
  currentUserId,
  conversationId,
  messageId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  if (message.sender.toString() !== currentUserId.toString()) {
    throw new AppError(
      403,
      "You can only delete your own messages for everyone"
    );
  }

  if (message.deletedForEveryone) {
    throw new AppError(
      400,
      "Message has already been deleted for everyone"
    );
  }

  message.deletedForEveryone = true;
  message.text = "This message was deleted.";
  message.isPinned = false;
  message.pinnedBy = null;
  message.pinnedAt = null;

  await message.save();

  return getPopulatedMessage(message._id);
};

export const markMessageDelivered = async (
  currentUserId,
  conversationId,
  messageId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  if (message.sender.toString() === currentUserId.toString()) {
    throw new AppError(
      400,
      "You cannot acknowledge your own message"
    );
  }

  const updatedMessage = await Message.findOneAndUpdate(
    { _id: message._id, status: "sent" },
    {
      $set: {
        status: "delivered",
        deliveredAt: new Date()
      }
    },
    { returnDocument: "after" }
  );

  const populatedMessage = await getPopulatedMessage(message._id);

  return {
    message: populatedMessage,
    updated: Boolean(updatedMessage)
  };
};

export const markMessagesRead = async (
  currentUserId,
  conversationId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const currentUserObjectId = new mongoose.Types.ObjectId(currentUserId);

  // A message is unread for a specific user until it is either marked
  // read globally (legacy messages) or the user is added to readBy.
  // In groups, earlier readers set status to "read"; another member is
  // still unread until their own ID is present in readBy.
  const eligibleMessages = await Message.find({
    conversation: conversationId,
    sender: { $ne: currentUserObjectId },
    readBy: { $ne: currentUserObjectId },
    $or: [
      { status: { $ne: "read" } },
      { "readBy.0": { $exists: true } }
    ]
  }).select("_id deliveredAt readAt");

  if (eligibleMessages.length === 0) {
    return [];
  }

  const readAt = new Date();

  await Message.bulkWrite(
    eligibleMessages.map((message) => ({
      updateOne: {
        filter: { _id: message._id },
        update: {
          $set: {
            status: "read",
            readAt: message.readAt || readAt,
            deliveredAt: message.deliveredAt || readAt
          },
          $addToSet: {
            readBy: currentUserObjectId
          }
        }
      }
    }))
  );

  return Message.find({
    _id: { $in: eligibleMessages.map((message) => message._id) }
  })
    .populate("sender", participantFields)
    .lean();
};


const getGroupConversation = async (currentUserId, conversationId) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new AppError(400, "Invalid conversation");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: currentUserId,
    isGroup: true
  });

  if (!conversation) {
    throw new AppError(404, "Group not found");
  }

  return conversation;
};

const assertGroupAdmin = (conversation, userId) => {
  const isAdmin = conversation.admins.some(
    (adminId) => adminId.toString() === userId.toString()
  );

  if (!isAdmin) {
    throw new AppError(403, "Only group admins can perform this action");
  }
};

const populateGroup = (conversationId) =>
  populateConversation(
    Conversation.findById(conversationId)
  );

export const getGroupDetails = async (currentUserId, conversationId) => {
  const conversation = await getGroupConversation(
    currentUserId,
    conversationId
  );

  return populateGroup(conversation._id);
};

export const updateGroupDetails = async (
  currentUserId,
  conversationId,
  updates,
  file
) => {
  const conversation = await getGroupConversation(
    currentUserId,
    conversationId
  );

  assertGroupAdmin(conversation, currentUserId);

  const allowedUpdates = {};

  if (file) {
    if (!ALLOWED_GROUP_IMAGE_TYPES.includes(file.mimetype)) {
      throw new AppError(
        400,
        "Group image must be a JPG, PNG or WebP file"
      );
    }

    if (!file.buffer?.length) {
      throw new AppError(400, "Invalid group image");
    }

    if (file.size > MAX_GROUP_IMAGE_SIZE) {
      throw new AppError(400, "Group image must not exceed 5 MB");
    }
  }

  if (updates.groupName !== undefined) {
    if (
      typeof updates.groupName !== "string" ||
      !updates.groupName.trim()
    ) {
      throw new AppError(400, "Group name cannot be empty");
    }

    if (updates.groupName.trim().length > 100) {
      throw new AppError(400, "Group name cannot exceed 100 characters");
    }

    allowedUpdates.groupName = updates.groupName.trim();
  }

  if (!file && updates.groupImage !== undefined) {
    if (
      updates.groupImage !== null &&
      typeof updates.groupImage !== "string"
    ) {
      throw new AppError(400, "Invalid group image");
    }

    allowedUpdates.groupImage = updates.groupImage;
  }

  if (!file && Object.keys(allowedUpdates).length === 0) {
    throw new AppError(400, "No valid group updates provided");
  }

  let uploadedImage = null;

  if (file) {
    try {
      uploadedImage = await uploadGroupImageToCloudinary(file.buffer);
    } catch (error) {
      console.error("Group image upload failed:", error.message);
      throw new AppError(502, "Unable to upload group image");
    }

    if (!uploadedImage?.secure_url) {
      throw new AppError(502, "Unable to upload group image");
    }

    allowedUpdates.groupImage = uploadedImage.secure_url;
  }

  Object.assign(conversation, allowedUpdates);

  try {
    await conversation.save();
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedImage.public_id)
        .catch(() => {});
    }

    throw error;
  }

  return populateGroup(conversation._id);
};

export const addGroupMembers = async (
  currentUserId,
  conversationId,
  memberIds
) => {
  const conversation = await getGroupConversation(
    currentUserId,
    conversationId
  );

  assertGroupAdmin(conversation, currentUserId);

  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    throw new AppError(400, "Select at least one member");
  }

  const uniqueIds = [...new Set(memberIds.map(String))];

  if (uniqueIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new AppError(400, "Invalid member ID");
  }

  const existingIds = new Set(
    conversation.participants.map((id) => id.toString())
  );

  const newIds = uniqueIds.filter((id) => !existingIds.has(id));

  if (newIds.length === 0) {
    throw new AppError(400, "All selected users are already members");
  }

  const users = await User.find({
    _id: { $in: newIds }
  }).select("_id");

  if (users.length !== newIds.length) {
    throw new AppError(404, "One or more users were not found");
  }

  conversation.participants.push(...newIds);
  await conversation.save();

  return populateGroup(conversation._id);
};

export const removeGroupMember = async (
  currentUserId,
  conversationId,
  memberId
) => {
  const conversation = await getGroupConversation(
    currentUserId,
    conversationId
  );

  assertGroupAdmin(conversation, currentUserId);

  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError(400, "Invalid member ID");
  }

  if (!conversation.participants.some(
    (id) => id.toString() === memberId.toString()
  )) {
    throw new AppError(404, "Member not found in this group");
  }

  if (memberId.toString() === currentUserId.toString()) {
    throw new AppError(400, "Use the leave group option to leave");
  }

  const isAdmin = conversation.admins.some(
    (id) => id.toString() === memberId.toString()
  );

  if (
    isAdmin &&
    conversation.admins.length === 1
  ) {
    throw new AppError(400, "Promote another admin before removing this admin");
  }

  conversation.participants = conversation.participants.filter(
    (id) => id.toString() !== memberId.toString()
  );

  conversation.admins = conversation.admins.filter(
    (id) => id.toString() !== memberId.toString()
  );

  await conversation.save();

  return {
    conversation: await populateGroup(conversation._id),
    removedMemberId: memberId.toString()
  };
};

export const leaveGroup = async (
  currentUserId,
  conversationId
) => {
  const conversation = await getGroupConversation(
    currentUserId,
    conversationId
  );

  const isAdmin = conversation.admins.some(
    (id) => id.toString() === currentUserId.toString()
  );

  if (isAdmin && conversation.admins.length === 1) {
    throw new AppError(
      400,
      "Promote another admin before leaving the group"
    );
  }

  conversation.participants = conversation.participants.filter(
    (id) => id.toString() !== currentUserId.toString()
  );

  conversation.admins = conversation.admins.filter(
    (id) => id.toString() !== currentUserId.toString()
  );

  await conversation.save();

  return {
    conversation: await populateGroup(conversation._id),
    removedMemberId: currentUserId.toString()
  };
};

export const updateGroupAdmin = async (
  currentUserId,
  conversationId,
  memberId,
  makeAdmin
) => {
  const conversation = await getGroupConversation(
    currentUserId,
    conversationId
  );

  assertGroupAdmin(conversation, currentUserId);

  if (!mongoose.isValidObjectId(memberId)) {
    throw new AppError(400, "Invalid member ID");
  }

  const isMember = conversation.participants.some(
    (id) => id.toString() === memberId.toString()
  );

  if (!isMember) {
    throw new AppError(404, "Member not found in this group");
  }

  if (typeof makeAdmin !== "boolean") {
    throw new AppError(400, "isAdmin must be true or false");
  }

  const alreadyAdmin = conversation.admins.some(
    (id) => id.toString() === memberId.toString()
  );

  if (makeAdmin && !alreadyAdmin) {
    conversation.admins.push(memberId);
  } else if (!makeAdmin && alreadyAdmin) {
    if (conversation.admins.length === 1) {
      throw new AppError(400, "A group must have at least one admin");
    }

    conversation.admins = conversation.admins.filter(
      (id) => id.toString() !== memberId.toString()
    );
  }

  await conversation.save();

  return populateGroup(conversation._id);
};


// --------------------------------
// MESSAGE REACTIONS
// --------------------------------

export const reactToMessage = async (
  currentUserId,
  conversationId,
  messageId,
  emoji
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  if (message.deletedForEveryone) {
    throw new AppError(
      400,
      "Deleted messages cannot be reacted to"
    );
  }

  if (
    typeof emoji !== "string" ||
    !ALLOWED_REACTION_EMOJIS.includes(emoji)
  ) {
    throw new AppError(400, "Invalid reaction emoji");
  }

  const userId = new mongoose.Types.ObjectId(currentUserId);

  // Documents created before the reactions field existed may be
  // missing the field or hold an explicit null, so never assume
  // the hydrated value is an array.
  const existingReactions = Array.isArray(message.reactions)
    ? message.reactions
    : [];

  const existing = existingReactions.find(
    (reaction) => reaction.user.toString() === currentUserId
  );

  if (existing && existing.emoji === emoji) {
    // Selecting the same emoji again removes the reaction.
    await Message.updateOne(
      { _id: message._id },
      { $pull: { reactions: { user: userId } } }
    );
  } else {
    // Atomically replace any existing reaction from this user.
    // $ifNull keeps the pipeline safe for missing/null reactions.
    await Message.updateOne(
      { _id: message._id },
      [
        {
          $set: {
            reactions: {
              $concatArrays: [
                {
                  $filter: {
                    input: { $ifNull: ["$reactions", []] },
                    as: "item",
                    cond: {
                      $ne: ["$$item.user", userId]
                    }
                  }
                },
                [{ user: userId, emoji, createdAt: new Date() }]
              ]
            }
          }
        }
      ],
      { updatePipeline: true }
    );
  }

  const updated = await Message.findById(message._id)
    .select("reactions")
    .lean();

  return updated.reactions || [];
};

// --------------------------------
// MESSAGE PINNING
// --------------------------------

export const pinMessage = async (
  currentUserId,
  conversationId,
  messageId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  if (message.deletedForEveryone) {
    throw new AppError(400, "Deleted messages cannot be pinned");
  }

  const hiddenForCurrentUser = Array.isArray(message.deletedFor)
    ? message.deletedFor.some(
        (userId) => userId.toString() === currentUserId.toString()
      )
    : false;

  if (hiddenForCurrentUser) {
    throw new AppError(404, "Message not found");
  }

  if (!message.isPinned) {
    return Message.findOneAndUpdate(
      { _id: messageId },
      {
        $set: {
          isPinned: true,
          pinnedBy: currentUserId,
          pinnedAt: new Date()
        }
      },
      { new: true }
    )
      .populate(messagePopulate)
      .lean();
  }

  return getPopulatedMessage(message._id);
};

export const unpinMessage = async (
  currentUserId,
  conversationId,
  messageId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  const message = await getConversationMessage(
    conversationId,
    messageId
  );

  if (message.isPinned) {
    return Message.findOneAndUpdate(
      { _id: messageId },
      {
        $set: {
          isPinned: false,
          pinnedBy: null,
          pinnedAt: null
        }
      },
      { new: true }
    )
      .populate(messagePopulate)
      .lean();
  }

  return getPopulatedMessage(message._id);
};

export const getPinnedMessages = async (
  currentUserId,
  conversationId
) => {
  await assertConversationMembership(currentUserId, conversationId);

  return Message.find({
    conversation: conversationId,
    isPinned: true,
    deletedForEveryone: false,
    deletedFor: { $ne: currentUserId }
  })
    .populate(messagePopulate)
    .sort({ pinnedAt: -1, createdAt: -1 })
    .lean();
};

// --------------------------------
// MESSAGE SEARCH
// --------------------------------

const escapeRegExp = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchMessages = async (
  currentUserId,
  query,
  conversationId,
  pageNumber
) => {
  if (typeof query !== "string" || !query.trim()) {
    throw new AppError(400, "Search query is required");
  }

  const normalizedQuery = query.trim();

  if (normalizedQuery.length > 200) {
    throw new AppError(400, "Search query is too long");
  }

  const filter = {
    deletedForEveryone: false,
    deletedFor: { $ne: currentUserId },
    text: {
      $regex: escapeRegExp(normalizedQuery),
      $options: "i"
    }
  };

  if (conversationId) {
    await assertConversationMembership(
      currentUserId,
      conversationId
    );

    filter.conversation = conversationId;
  }

  const page = Math.max(Number.parseInt(pageNumber, 10) || 1, 1);
  const limit = 20;

  return Message.find(filter)
    .populate("sender", participantFields)
    .populate({
      path: "conversation",
      select: "participants isGroup groupName groupImage"
    })
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
};

// --------------------------------
// CONVERSATION PREFERENCES
// (archive and mute)
// --------------------------------

const upsertPreference = async (
  currentUserId,
  conversationId,
  updates
) => {
  await assertConversationMembership(currentUserId, conversationId);

  return ConversationPreference.findOneAndUpdate(
    { user: currentUserId, conversation: conversationId },
    { $set: updates },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true
    }
  ).lean();
};

export const setArchivePreference = async (
  currentUserId,
  conversationId,
  isArchived
) => {
  if (typeof isArchived !== "boolean") {
    throw new AppError(400, "isArchived must be true or false");
  }

  const preference = await upsertPreference(
    currentUserId,
    conversationId,
    { isArchived }
  );

  return {
    conversationId: String(conversationId),
    isArchived: preference.isArchived,
    isMuted: preference.isMuted,
    mutedUntil: preference.mutedUntil || null
  };
};

export const setFavouritePreference = async (
  currentUserId,
  conversationId,
  isFavourite
) => {
  if (typeof isFavourite !== "boolean") {
    throw new AppError(400, "isFavourite must be true or false");
  }

  const preference = await upsertPreference(
    currentUserId,
    conversationId,
    { isFavourite }
  );

  return {
    conversationId: String(conversationId),
    isArchived: preference.isArchived,
    isFavourite: preference.isFavourite,
    isMuted: preference.isMuted,
    mutedUntil: preference.mutedUntil || null
  };
};

export const setMutePreference = async (
  currentUserId,
  conversationId,
  durationMinutes
) => {
  let mutedUntil = null;

  if (
    durationMinutes !== undefined &&
    durationMinutes !== null &&
    durationMinutes !== ""
  ) {
    const minutes = Number(durationMinutes);

    if (
      !Number.isInteger(minutes) ||
      minutes <= 0 ||
      minutes > 525600
    ) {
      throw new AppError(
        400,
        "Mute duration must be between 1 minute and 1 year"
      );
    }

    mutedUntil = new Date(Date.now() + minutes * 60 * 1000);
  }

  const preference = await upsertPreference(
    currentUserId,
    conversationId,
    { isMuted: true, mutedUntil }
  );

  return {
    conversationId: String(conversationId),
    isArchived: preference.isArchived,
    isMuted: preference.isMuted,
    mutedUntil: preference.mutedUntil || null
  };
};

export const clearMutePreference = async (
  currentUserId,
  conversationId
) => {
  const preference = await upsertPreference(
    currentUserId,
    conversationId,
    { isMuted: false, mutedUntil: null }
  );

  return {
    conversationId: String(conversationId),
    isArchived: preference.isArchived,
    isMuted: preference.isMuted,
    mutedUntil: preference.mutedUntil || null
  };
};

export const getArchivedConversations = async (currentUserId) => {
  const preferences = await ConversationPreference.find({
    user: currentUserId,
    isArchived: true
  }).select("conversation");

  const conversationIds = preferences.map(
    (preference) => preference.conversation
  );

  if (conversationIds.length === 0) {
    return [];
  }

  return populateConversation(
    Conversation.find({
      _id: { $in: conversationIds },
      participants: currentUserId
    })
  )
    .sort({ updatedAt: -1 })
    .lean();
};
