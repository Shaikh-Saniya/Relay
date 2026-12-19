
import { apiClient } from "@/lib/api-client";

export const chatService = {
  // -------------------------------
  // CONVERSATIONS
  // -------------------------------

  async getConversations() {
    const response = await apiClient.get("/chat/conversations");
    return response.data.conversations;
  },

  async createConversation(userId) {
    const response = await apiClient.post("/chat/conversations", {
      userId
    });

    return response.data.conversation;
  },

  async createGroupConversation(groupName, memberIds) {
    const response = await apiClient.post("/chat/conversations/group", {
      groupName,
      memberIds
    });

    return response.data.conversation || response.data.group;
  },

  async getArchivedConversations() {
    const response = await apiClient.get("/chat/conversations/archived");

    return response.data.conversations;
  },

  async archiveConversation(conversationId, isArchived) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/archive`,
      { isArchived }
    );

    return response.data;
  },

  async muteConversation(conversationId, durationMinutes) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/mute`,
      durationMinutes ? { durationMinutes } : {}
    );

    return response.data;
  },

  async unmuteConversation(conversationId) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/unmute`
    );

    return response.data;
  },

  async setFavourite(conversationId, isFavourite) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/favourite`,
      { isFavourite }
    );

    return response.data;
  },

  // -------------------------------
  // GROUP MANAGEMENT
  // -------------------------------

  async getGroupDetails(conversationId) {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/group`
    );

    return response.data.group || response.data.conversation;
  },

  async updateGroupDetails(conversationId, updates) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/group`,
      updates
    );

    return response.data.group || response.data.conversation;
  },

  async updateGroupImage(conversationId, file) {
    const formData = new FormData();
    formData.append("image", file);

    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/group`,
      formData,
      {
        headers: {
          "Content-Type": undefined
        }
      }
    );

    return response.data.group || response.data.conversation;
  },

  async addGroupMembers(conversationId, memberIds) {
    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/group/members`,
      { memberIds }
    );

    return response.data.group || response.data.conversation;
  },

  async removeGroupMember(conversationId, userId) {
    const response = await apiClient.delete(
      `/chat/conversations/${conversationId}/group/members/${userId}`
    );

    return response.data.group || response.data.conversation;
  },

  async leaveGroup(conversationId) {
    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/group/leave`
    );

    return response.data;
  },

  async updateGroupAdmin(conversationId, userId, isAdmin) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/group/admins/${userId}`,
      { isAdmin }
    );

    return response.data.group || response.data.conversation;
  },

  // -------------------------------
  // MESSAGES
  // -------------------------------

  async getMessages(conversationId, page = 1) {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/messages`,
      { params: { page } }
    );

    return response.data.messages;
  },

  async getPinnedMessages(conversationId) {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/pinned-messages`
    );

    return response.data.messages;
  },

  async pinMessage(conversationId, messageId) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/messages/${messageId}/pin`
    );

    return response.data.message;
  },

  async unpinMessage(conversationId, messageId) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/messages/${messageId}/unpin`
    );

    return response.data.message;
  },

  async sendMessage(conversationId, text, replyTo, media) {
    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/messages`,
      {
        text,
        ...(replyTo ? { replyTo } : {}),
        ...(media || {})
      }
    );

    return response.data.message;
  },

  async searchGifs(query) {
    const response = await apiClient.get("/chat/gif-search", {
      params: { q: query }
    });

    return response.data.gifs;
  },

  async reactToMessage(conversationId, messageId, emoji) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/messages/${messageId}/reactions`,
      { emoji }
    );

    return response.data.reactions;
  },

  async searchMessages(query, conversationId, page = 1) {
    const response = await apiClient.get("/chat/messages/search", {
      params: {
        q: query,
        ...(conversationId ? { conversationId } : {}),
        page
      }
    });

    return response.data.messages;
  },

  async editMessage(conversationId, messageId, text) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/messages/${messageId}`,
      { text }
    );

    return response.data.message;
  },

  async deleteMessageForMe(conversationId, messageId) {
    const response = await apiClient.delete(
      `/chat/conversations/${conversationId}/messages/${messageId}/me`
    );

    return response.data.message;
  },

  async deleteMessageForEveryone(conversationId, messageId) {
    const response = await apiClient.delete(
      `/chat/conversations/${conversationId}/messages/${messageId}/everyone`
    );

    return response.data.message;
  },

  async acknowledgeDelivery(conversationId, messageId) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/messages/${messageId}/delivered`
    );

    return response.data.message;
  },

  async markMessagesAsRead(conversationId) {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}/messages/read`
    );

    return response.data.messages;
  },

  // -------------------------------
  // SCHEDULED MESSAGES
  // -------------------------------

  async getScheduledMessages() {
    const response = await apiClient.get("/chat/scheduled-messages");

    return response.data.scheduledMessages || [];
  },

  async createScheduledMessage(conversationId, payload) {
    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/scheduled-messages`,
      payload
    );

    return response.data.scheduledMessage;
  },

  async updateScheduledMessage(scheduledMessageId, updates) {
    const response = await apiClient.patch(
      `/chat/scheduled-messages/${scheduledMessageId}`,
      updates
    );

    return response.data.scheduledMessage;
  },

  async cancelScheduledMessage(scheduledMessageId) {
    const response = await apiClient.post(
      `/chat/scheduled-messages/${scheduledMessageId}/cancel`
    );

    return response.data.scheduledMessage;
  },

  async retryScheduledMessage(scheduledMessageId) {
    const response = await apiClient.post(
      `/chat/scheduled-messages/${scheduledMessageId}/retry`
    );

    return response.data.scheduledMessage;
  },

  // -------------------------------
  // BROADCAST MESSAGES
  // -------------------------------

  async getBroadcastLists() {
    const response = await apiClient.get("/broadcasts/lists");

    return response.data.lists || [];
  },

  async createBroadcastList(name, recipientIds) {
    const response = await apiClient.post("/broadcasts/lists", {
      name,
      recipientIds
    });

    return response.data.list;
  },

  async updateBroadcastList(listId, updates) {
    const response = await apiClient.patch(
      `/broadcasts/lists/${listId}`,
      updates
    );

    return response.data.list;
  },

  async deleteBroadcastList(listId) {
    const response = await apiClient.delete(
      `/broadcasts/lists/${listId}`
    );

    return response.data;
  },

  async sendBroadcast(payload) {
    const response = await apiClient.post("/broadcasts/send", payload);

    return response.data.broadcast;
  },

  // -------------------------------
  // MEDIA
  // -------------------------------

  async uploadMedia(conversationId, file, replyTo) {
    const formData = new FormData();
    formData.append("file", file);

    if (replyTo) {
      formData.append("replyTo", replyTo);
    }

    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/media`,
      formData
    );

    return response.data.message;
  },

  async downloadMedia(conversationId, messageId, fileName) {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/messages/${messageId}/download`,
      { responseType: "blob" }
    );

    const blobUrl = URL.createObjectURL(response.data);
    const link = document.createElement("a");

    link.href = blobUrl;
    link.download = fileName || "download";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  }
};
