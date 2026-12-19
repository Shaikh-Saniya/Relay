import { apiClient } from "@/lib/api-client";

export const notificationService = {
  async getNotifications(page = 1) {
    const response = await apiClient.get("/notifications", {
      params: { page }
    });

    return response.data.notifications;
  },

  async getUnreadCount() {
    const response = await apiClient.get("/notifications/unread-count");

    return response.data.unreadCount;
  },

  async markAsRead(notificationId) {
    const response = await apiClient.patch(
      `/notifications/${notificationId}/read`
    );

    return response.data.notification;
  },

  async markAllAsRead() {
    const response = await apiClient.patch("/notifications/read-all");

    return response.data;
  }
};
