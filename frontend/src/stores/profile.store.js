
import { create } from "zustand";

import { profileService } from "@/features/profile/profile.service";
import { useAuthStore } from "@/stores/auth.store";

export const useProfileStore = create((set) => ({
  profile: null,
  isLoading: false,
  isUpdating: false,
  error: null,

  loadProfile: async () => {
    set({
      isLoading: true,
      error: null
    });

    try {
      const result = await profileService.getMyProfile();

      set({
        profile: result.user,
        isLoading: false
      });

      useAuthStore.getState().setUser(result.user);

      return result.user;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to load profile",
        isLoading: false
      });

      throw error;
    }
  },

  updateProfile: async (profileData) => {
    set({
      isUpdating: true,
      error: null
    });

    try {
      const result = await profileService.updateProfile(profileData);

      set({
        profile: result.user,
        isUpdating: false
      });

      useAuthStore.getState().setUser(result.user);

      return result.user;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to update profile",
        isUpdating: false
      });

      throw error;
    }
  },

  uploadAvatar: async (formData) => {
    set({
      isUpdating: true,
      error: null
    });

    try {
      const result = await profileService.uploadAvatar(formData);

      set({
        profile: result.user,
        isUpdating: false
      });

      useAuthStore.getState().setUser(result.user);

      return result.user;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to upload image",
        isUpdating: false
      });

      throw error;
    }
  },

  deleteAvatar: async () => {
    set({
      isUpdating: true,
      error: null
    });

    try {
      const result = await profileService.deleteAvatar();

      set({
        profile: result.user,
        isUpdating: false
      });

      useAuthStore.getState().setUser(result.user);

      return result.user;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to delete image",
        isUpdating: false
      });

      throw error;
    }
  }
}));
