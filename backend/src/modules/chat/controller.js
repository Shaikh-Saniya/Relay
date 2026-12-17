
import {
  searchUsers,
  createConversation,
  getConversations,
  getMessages,
  sendMessage
} from "./service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : "Internal server error"
  });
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
      req.body.text
    );

    const io = req.app.get("io");

    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit(
        "message:new",
        message
      );
    }

    res.status(201).json({ success: true, message });
  } catch (error) {
    handleError(error, res);
  }
};
