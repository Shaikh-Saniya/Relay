import { create } from "zustand";

import {
  WALLPAPER_STORAGE_KEY,
  isValidWallpaper,
  sanitizeConversationWallpapers,
  sanitizeWallpaper
} from "@/lib/wallpaper-presets";

const emptyState = () => ({
  defaultWallpaper: null,
  conversationWallpapers: {}
});

const readPersistedState = () => {
  if (typeof window === "undefined") return emptyState();

  try {
    const raw = window.localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (!raw) return emptyState();

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return emptyState();

    return {
      defaultWallpaper: sanitizeWallpaper(parsed.defaultWallpaper),
      conversationWallpapers: sanitizeConversationWallpapers(
        parsed.conversationWallpapers
      )
    };
  } catch {
    return emptyState();
  }
};

const persistState = (state) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      WALLPAPER_STORAGE_KEY,
      JSON.stringify({
        defaultWallpaper: state.defaultWallpaper || null,
        conversationWallpapers: state.conversationWallpapers || {}
      })
    );
  } catch {
    // Storage can be unavailable (private mode / quota). Keep in-memory state.
  }
};

export const useWallpaperStore = create((set, get) => ({
  ...emptyState(),
  hydrated: false,

  hydrate: () => {
    set({ ...readPersistedState(), hydrated: true });
  },

  setDefaultWallpaper: (wallpaper) => {
    const nextWallpaper = wallpaper === null ? null : sanitizeWallpaper(wallpaper);

    set((state) => {
      const nextState = { ...state, defaultWallpaper: nextWallpaper };
      persistState(nextState);
      return { defaultWallpaper: nextWallpaper };
    });
  },

  setConversationWallpaper: (conversationId, wallpaper) => {
    if (!conversationId) return;

    if (wallpaper !== null && !isValidWallpaper(wallpaper)) return;

    set((state) => {
      const nextMap = { ...state.conversationWallpapers };

      if (wallpaper === null) {
        delete nextMap[conversationId];
      } else {
        nextMap[conversationId] = wallpaper;
      }

      const nextState = { ...state, conversationWallpapers: nextMap };
      persistState(nextState);
      return { conversationWallpapers: nextMap };
    });
  },

  getWallpaper: (conversationId) => {
    const state = get();

    if (conversationId && state.conversationWallpapers[conversationId]) {
      return state.conversationWallpapers[conversationId];
    }

    return state.defaultWallpaper || null;
  },

  resetConversationWallpaper: (conversationId) => {
    if (!conversationId) return;

    set((state) => {
      if (!Object.prototype.hasOwnProperty.call(state.conversationWallpapers, conversationId)) {
        return state;
      }

      const nextMap = { ...state.conversationWallpapers };
      delete nextMap[conversationId];

      const nextState = { ...state, conversationWallpapers: nextMap };
      persistState(nextState);
      return { conversationWallpapers: nextMap };
    });
  },

  resetAllWallpapers: () => {
    set((state) => {
      const nextState = {
        ...state,
        defaultWallpaper: null,
        conversationWallpapers: {}
      };
      persistState(nextState);
      return { defaultWallpaper: null, conversationWallpapers: {} };
    });
  }
}));

export default useWallpaperStore;
