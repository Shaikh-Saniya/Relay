
import {
  createScheduledMessage,
  getScheduledMessages,
  updateScheduledMessage,
  cancelScheduledMessage,
  retryScheduledMessage
} from "./scheduled-message.service.js";

const handleError = (error, res) => {
  console.error(error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Internal server error"
  });
};

const emitScheduledUpdate = (io, userId, scheduledMessage) => {
  if (!io || !scheduledMessage?._id) return;

  io.to(`user:${userId}`).emit(
    "scheduled-message:updated",
    scheduledMessage
  );
};

export const createScheduledMessageController = async (
  req,
  res
) => {
  try {
    const scheduledMessage = await createScheduledMessage(
      req.user.id,
      req.params.conversationId,
      req.body
    );

    emitScheduledUpdate(
      req.app.get("io"),
      req.user.id,
      scheduledMessage
    );

    res.status(201).json({
      success: true,
      scheduledMessage
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const getScheduledMessagesController = async (
  req,
  res
) => {
  try {
    const scheduledMessages = await getScheduledMessages(
      req.user.id,
      req.query.conversationId
    );

    res.json({
      success: true,
      count: scheduledMessages.length,
      scheduledMessages
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const updateScheduledMessageController = async (
  req,
  res
) => {
  try {
    const scheduledMessage = await updateScheduledMessage(
      req.user.id,
      req.params.scheduledMessageId,
      req.body
    );

    emitScheduledUpdate(
      req.app.get("io"),
      req.user.id,
      scheduledMessage
    );

    res.json({
      success: true,
      scheduledMessage
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const cancelScheduledMessageController = async (
  req,
  res
) => {
  try {
    const scheduledMessage = await cancelScheduledMessage(
      req.user.id,
      req.params.scheduledMessageId
    );

    emitScheduledUpdate(
      req.app.get("io"),
      req.user.id,
      scheduledMessage
    );

    res.json({
      success: true,
      scheduledMessage
    });
  } catch (error) {
    handleError(error, res);
  }
};

export const retryScheduledMessageController = async (
  req,
  res
) => {
  try {
    const scheduledMessage = await retryScheduledMessage(
      req.user.id,
      req.params.scheduledMessageId,
      req.body
    );

    emitScheduledUpdate(
      req.app.get("io"),
      req.user.id,
      scheduledMessage
    );

    res.json({
      success: true,
      scheduledMessage
    });
  } catch (error) {
    handleError(error, res);
  }
};
