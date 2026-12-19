import { createMessageNotifications } from "../notifications/service.js";

/**
 * Emits a newly created message to its conversation room and creates
 * notifications for the other conversation participants.
 */
export const deliverMessageToConversation = async (
  io,
  conversationId,
  message
) => {
  if (!message) return;

  if (io) {
    io.to(`conversation:${conversationId}`).emit(
      "message:new",
      message
    );
  }

  await createMessageNotifications(io, conversationId, message);
};
