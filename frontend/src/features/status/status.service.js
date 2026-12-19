import { apiClient } from "@/lib/api-client";

export const statusService = {
  async getStatuses() {
    const response = await apiClient.get("/statuses");

    return response.data.groups;
  },

  async createStatus({ text, file }) {
    const formData = new FormData();

    if (file) {
      formData.append("file", file);
    }

    if (text) {
      formData.append("text", text);
    }

    const response = await apiClient.post("/statuses", formData);

    return response.data.status;
  },

  async recordView(statusId) {
    const response = await apiClient.post(
      `/statuses/${statusId}/view`
    );

    return response.data;
  },

  async getViewers(statusId) {
    const response = await apiClient.get(
      `/statuses/${statusId}/viewers`
    );

    return response.data.viewers;
  },

  async deleteStatus(statusId) {
    const response = await apiClient.delete(`/statuses/${statusId}`);

    return response.data;
  }
};
