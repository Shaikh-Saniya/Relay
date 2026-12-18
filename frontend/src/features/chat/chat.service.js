import { apiClient } from "@/lib/api-client";

export const chatService = {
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

  async getMessages(conversationId) {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/messages`
    );

    return response.data.messages;
  },

  async sendMessage(conversationId, text) {
    const response = await apiClient.post(
      `/chat/conversations/${conversationId}/messages`,
      { text }
    );

    return response.data.message;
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

  async uploadMedia(conversationId, file) {
  const formData = new FormData();
  formData.append("file", file);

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
