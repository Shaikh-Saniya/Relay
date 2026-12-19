
import {
  searchUsers,
  createConversation,
  createGroupConversation,
  getConversations,
  getArchivedConversations,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessageForMe,
  deleteMessageForEveryone,
  pinMessage,
  unpinMessage,
  getPinnedMessages,
  markMessageDelivered,
  markMessagesRead,
  reactToMessage,
  searchMessages,
  setArchivePreference,
  setFavouritePreference,
  setMutePreference,
  clearMutePreference,
  getGroupDetails,
  updateGroupDetails,
  addGroupMembers,
  removeGroupMember,
  leaveGroup,
  updateGroupAdmin
} from "./service.js";
import {
  uploadChatMessage,
  downloadChatAttachment
} from "./media.service.js";
import { searchGifs } from "./gif.service.js";
import { createMessageNotifications } from "../notifications/service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Internal server error"
  });
};

const buildStatusPayload = (conversationId, message) => ({
  conversationId: String(conversationId),
  messageId: message._id.toString(),
  status: message.status,
  deliveredAt: message.deliveredAt || null,
  readAt: message.readAt || null
});

const emitStatusUpdate = (io, conversationId, message) => {
  if (!io) return;

  const payload = buildStatusPayload(conversationId, message);

  io.to(`conversation:${conversationId}`).emit(
    "message:status",
    payload
  );

  const senderId = message.sender?._id?.toString();

  if (senderId) {
    io.to(`user:${senderId}`).emit("message:status", payload);
  }
};

export const searchUsersController = async (req, res) => {
  try {
    const users = await searchUsers(req.user.id, req.query.q);

    res.json({ success: true, users });
  } catch (error) {
    handleError(error, res);
  }
};

export const createConversationController = async (req, res) => {
  try {
    const conversation = await createConversation(
      req.user.id,
      req.body.userId
    );

    res.status(200).json({ success: true, conversation });
  } catch (error) {
    handleError(error, res);
  }
};

export const createGroupConversationController = async (req, res) => {
  try {
    const conversation = await createGroupConversation(
      req.user.id,
      req.body.groupName,
      req.body.memberIds
    );

    res.status(201).json({
      success: true,
      conversation
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getConversationsController = async (req, res) => {
  try {
    const conversations = await getConversations(req.user.id);

    res.json({ success: true, conversations });
  } catch (error) {
    handleError(error, res);
  }
};

export const getMessagesController = async (req, res) => {
  try {
    const messages = await getMessages(
      req.user.id,
      req.params.conversationId,
      req.query.page
    );

    res.json({ success: true, messages });
  } catch (error) {
    handleError(error, res);
  }
};

export const sendMessageController = async (req, res) => {
  try {
    const message = await sendMessage(
      req.user.id,
      req.params.conversationId,
      req.body.text,
      req.body.replyTo,
      req.body
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:new",
        message
      );
    }

    await createMessageNotifications(
      io,
      req.params.conversationId,
      message
    );

    res.status(201).json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const searchGifsController = async (req, res) => {
  try {
    const gifs = await searchGifs(req.query.q);

    res.json({ success: true, gifs });
  } catch (error) {
    handleError(error, res);
  }
};

export const editMessageController = async (req, res) => {
  try {
    const message = await editMessage(
      req.user.id,
      req.params.conversationId,
      req.params.messageId,
      req.body.text
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:updated",
        message
      );
    }

    res.json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const deleteMessageForMeController = async (req, res) => {
  try {
    const message = await deleteMessageForMe(
      req.user.id,
      req.params.conversationId,
      req.params.messageId
    );

    res.json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const deleteMessageForEveryoneController = async (req, res) => {
  try {
    const message = await deleteMessageForEveryone(
      req.user.id,
      req.params.conversationId,
      req.params.messageId
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:deleted",
        message
      );
    }

    res.json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const getPinnedMessagesController = async (req, res) => {
  try {
    const messages = await getPinnedMessages(
      req.user.id,
      req.params.conversationId
    );

    res.json({ success: true, messages });
  } catch (error) {
    handleError(error, res);
  }
};

export const pinMessageController = async (req, res) => {
  try {
    const message = await pinMessage(
      req.user.id,
      req.params.conversationId,
      req.params.messageId
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:pinned",
        message
      );
    }

    res.json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const unpinMessageController = async (req, res) => {
  try {
    const message = await unpinMessage(
      req.user.id,
      req.params.conversationId,
      req.params.messageId
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:unpinned",
        message
      );
    }

    res.json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const markMessageDeliveredController = async (req, res) => {
  try {
    const { message, updated } = await markMessageDelivered(
      req.user.id,
      req.params.conversationId,
      req.params.messageId
    );

    const io = req.app.get("io");

    if (io && updated) {
      emitStatusUpdate(io, req.params.conversationId, message);
    }

    res.json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};

export const markMessagesReadController = async (req, res) => {
  try {
    const messages = await markMessagesRead(
      req.user.id,
      req.params.conversationId
    );

    const io = req.app.get("io");

    if (io) {
      messages.forEach((message) => {
        emitStatusUpdate(io, req.params.conversationId, message);
      });
    }

    res.json({ success: true, messages });
  } catch (error) {
    handleError(error, res);
  }
};


export const uploadChatMessageController = async (req, res) => {
  try {
    const message = await uploadChatMessage(
      req.user.id,
      req.params.conversationId,
      req.file,
      req.body.replyTo
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:new",
        message
      );
    }

    await createMessageNotifications(
      io,
      req.params.conversationId,
      message
    );

    res.status(201).json({
      success: true,
      message
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const downloadChatAttachmentController = async (req, res) => {
  try {
    await downloadChatAttachment(
      req.user.id,
      req.params.conversationId,
      req.params.messageId,
      res
    );
  } catch (error) {
    if (res.headersSent) {
      return res.destroy(error);
    }

    handleError(error, res);
  }
};


const emitGroupUpdate = (io, conversationId, conversation) => {
  if (!io) return;

  const payload = {
    conversationId: conversationId.toString(),
    conversation
  };

  io.to(`conversation:${conversationId}`).emit(
    "group:updated",
    payload
  );

  conversation.participants.forEach((participant) => {
    const userId = participant._id
      ? participant._id.toString()
      : participant.toString();

    io.to(`user:${userId}`).emit("group:updated", payload);
  });
};

const removeUserFromGroupRoom = (io, conversationId, userId) => {
  if (!io) return;

  const room = `conversation:${conversationId}`;

  io.in(`user:${userId}`).socketsLeave(room);

  io.to(`user:${userId}`).emit("group:removed", {
    conversationId: conversationId.toString()
  });
};

export const getGroupDetailsController = async (req, res) => {
  try {
    const conversation = await getGroupDetails(
      req.user.id,
      req.params.conversationId
    );

    res.json({ success: true, conversation });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateGroupDetailsController = async (req, res) => {
  try {
    const conversation = await updateGroupDetails(
      req.user.id,
      req.params.conversationId,
      req.body,
      req.file
    );

    const io = req.app.get("io");

    emitGroupUpdate(io, conversation._id, conversation);

    res.json({ success: true, conversation });
  } catch (error) {
    handleError(error, res);
  }
};

export const addGroupMembersController = async (req, res) => {
  try {
    const conversation = await addGroupMembers(
      req.user.id,
      req.params.conversationId,
      req.body.memberIds
    );

    const io = req.app.get("io");

    emitGroupUpdate(io, conversation._id, conversation);

    res.json({ success: true, conversation });
  } catch (error) {
    handleError(error, res);
  }
};

export const removeGroupMemberController = async (req, res) => {
  try {
    const result = await removeGroupMember(
      req.user.id,
      req.params.conversationId,
      req.params.userId
    );

    const io = req.app.get("io");

    removeUserFromGroupRoom(
      io,
      req.params.conversationId,
      result.removedMemberId
    );

    emitGroupUpdate(
      io,
      result.conversation._id,
      result.conversation
    );

    res.json({
      success: true,
      conversation: result.conversation
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const leaveGroupController = async (req, res) => {
  try {
    const result = await leaveGroup(
      req.user.id,
      req.params.conversationId
    );

    const io = req.app.get("io");

    removeUserFromGroupRoom(
      io,
      req.params.conversationId,
      result.removedMemberId
    );

    emitGroupUpdate(
      io,
      result.conversation._id,
      result.conversation
    );

    res.json({
      success: true,
      conversation: result.conversation
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateGroupAdminController = async (req, res) => {
  try {
    const conversation = await updateGroupAdmin(
      req.user.id,
      req.params.conversationId,
      req.params.userId,
      req.body.isAdmin
    );

    const io = req.app.get("io");

    emitGroupUpdate(io, conversation._id, conversation);

    res.json({ success: true, conversation });
  } catch (error) {
    handleError(error, res);
  }
};


// --------------------------------
// MESSAGE REACTIONS
// --------------------------------

export const reactToMessageController = async (req, res) => {
  try {
    const reactions = await reactToMessage(
      req.user.id,
      req.params.conversationId,
      req.params.messageId,
      req.body.emoji
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message-reaction-updated",
        {
          conversationId: String(req.params.conversationId),
          messageId: String(req.params.messageId),
          reactions
        }
      );
    }

    res.json({ success: true, reactions });
  } catch (error) {
    handleError(error, res);
  }
};

// --------------------------------
// MESSAGE SEARCH
// --------------------------------

export const searchMessagesController = async (req, res) => {
  try {
    const messages = await searchMessages(
      req.user.id,
      req.query.q,
      req.query.conversationId,
      req.query.page
    );

    res.json({ success: true, messages });
  } catch (error) {
    handleError(error, res);
  }
};

// --------------------------------
// CONVERSATION PREFERENCES
// --------------------------------

export const getArchivedConversationsController = async (req, res) => {
  try {
    const conversations = await getArchivedConversations(req.user.id);

    res.json({ success: true, conversations });
  } catch (error) {
    handleError(error, res);
  }
};

export const favouriteConversationController = async (req, res) => {
  try {
    const preference = await setFavouritePreference(
      req.user.id,
      req.params.conversationId,
      req.body.isFavourite
    );

    res.json({ success: true, ...preference });
  } catch (error) {
    handleError(error, res);
  }
};

export const archiveConversationController = async (req, res) => {
  try {
    const preference = await setArchivePreference(
      req.user.id,
      req.params.conversationId,
      req.body.isArchived
    );

    res.json({ success: true, ...preference });
  } catch (error) {
    handleError(error, res);
  }
};

export const muteConversationController = async (req, res) => {
  try {
    const preference = await setMutePreference(
      req.user.id,
      req.params.conversationId,
      req.body.durationMinutes
    );

    res.json({ success: true, ...preference });
  } catch (error) {
    handleError(error, res);
  }
};

export const unmuteConversationController = async (req, res) => {
  try {
    const preference = await clearMutePreference(
      req.user.id,
      req.params.conversationId
    );

    res.json({ success: true, ...preference });
  } catch (error) {
    handleError(error, res);
  }
};
