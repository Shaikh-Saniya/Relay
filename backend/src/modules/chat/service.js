import mongoose from "mongoose";

import { Conversation } from "../../models/conversation.js";
import { Message } from "../../models/message.js";
import { User } from "../../models/user.js";
import { AppError } from "../../utils/app-error.js";


const participantFields =
  "_id name username email avatar about";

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

export const getConversations = async (currentUserId) => {
  return populateConversation(
    Conversation.find({ participants: currentUserId })
  )
    .sort({ updatedAt: -1 })
    .lean();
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
    .populate("sender", participantFields)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return messages.reverse();
};

export const sendMessage = async (
  currentUserId,
  conversationId,
  text
) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw new AppError(400, "Invalid conversation");
  }

  if (typeof text !== "string" || !text.trim()) {
    throw new AppError(400, "Message cannot be empty");
  }

  const messageText = text.trim();

  if (messageText.length > 5000) {
    throw new AppError(400, "Message cannot exceed 5000 characters");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: currentUserId
  }).select("_id");

  if (!conversation) {
    throw new AppError(404, "Conversation not found");
  }

  const message = await Message.create({
    conversation: conversationId,
    sender: currentUserId,
    text: messageText
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    $set: { lastMessage: message._id }
  });

  return Message.findById(message._id)
    .populate("sender", participantFields)
    .lean();
};

const getPopulatedMessage = (messageId) =>
  Message.findById(messageId)
    .populate("sender", participantFields)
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

  const eligibleMessages = await Message.find({
    conversation: conversationId,
    sender: { $ne: currentUserId },
    status: { $ne: "read" }
  }).select("_id deliveredAt");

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
            readAt,
            deliveredAt: message.deliveredAt || readAt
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
