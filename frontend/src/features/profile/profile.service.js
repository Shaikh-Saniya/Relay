
import { apiClient } from "@/lib/api-client";

export const profileService = {
  getMyProfile: async () => {
    const response = await apiClient.get("/users/me");
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await apiClient.patch("/users/me", profileData);
    return response.data;
  },

  uploadAvatar: async (formData) => {
    // Let the browser/axios set the multipart Content-Type with boundary.
    const response = await apiClient.post("/users/me/avatar", formData);

    return response.data;
  },

  deleteAvatar: async () => {
    const response = await apiClient.delete("/users/me/avatar");
    return response.data;
  },

  getPublicProfile: async (userId) => {
    const response = await apiClient.get(`/users/${userId}`);
    return response.data;
  }
};
