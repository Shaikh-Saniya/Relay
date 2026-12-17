
import { create } from "zustand";
import { authService } from "@/features/authentication/auth.service";

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  // Update authenticated user information
  setUser: (user) => {
    set({ user });
  },

  register: async (userData) => {
    const result = await authService.register(userData);

    set({
      user: result.user,
      isAuthenticated: true,
      isLoading: false
    });

    return result;
  },

  login: async (credentials) => {
    const result = await authService.login(credentials);

    set({
      user: result.user,
      isAuthenticated: true,
      isLoading: false
    });

    return result;
  },

  logout: async () => {
    await authService.logout();

    set({
      user: null,
      isAuthenticated: false,
      isLoading: false
    });
  },

  loadCurrentUser: async () => {
    try {
      const result = await authService.getCurrentUser();

      set({
        user: result.user,
        isAuthenticated: true,
        isLoading: false
      });
    } catch (error) {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false
      });
    }
  }
}));
