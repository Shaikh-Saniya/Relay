export const WALLPAPER_STORAGE_KEY = "exchango.wallpapers.v1";

export const WALLPAPER_TABS = [
  { id: "solid", label: "Solid" },
  { id: "gradient", label: "Gradients" },
  { id: "pattern", label: "Patterns" },
  { id: "custom", label: "Custom" }
];

export const WALLPAPER_PRESETS = [
  // Solids — SUNDOWN muted palette
  {
    id: "solid-charcoal",
    kind: "solid",
    name: "Dark charcoal",
    background: "#17131f"
  },
  {
    id: "solid-deep-plum",
    kind: "solid",
    name: "Deep plum",
    background: "#2a1b35"
  },
  {
    id: "solid-muted-violet",
    kind: "solid",
    name: "Muted violet",
    background: "#2b2440"
  },
  {
    id: "solid-dark-grey",
    kind: "solid",
    name: "Dark grey",
    background: "#1c1b24"
  },
  {
    id: "solid-soft-burgundy",
    kind: "solid",
    name: "Soft burgundy",
    background: "#2e1c29"
  },
  {
    id: "solid-midnight-navy",
    kind: "solid",
    name: "Midnight navy",
    background: "#14152a"
  },
  {
    id: "solid-obsidian",
    kind: "solid",
    name: "Obsidian",
    background: "#121018"
  },
  {
    id: "solid-deep-forest",
    kind: "solid",
    name: "Deep forest",
    background: "#1b211e"
  },
  {
    id: "solid-warm-ash",
    kind: "solid",
    name: "Warm ash",
    background: "#231f23"
  },

  // Gradients
  {
    id: "grad-plum-violet",
    kind: "gradient",
    name: "Plum to violet",
    background: "linear-gradient(135deg, #2b1f3d 0%, #4b357a 100%)"
  },
  {
    id: "grad-pink-violet",
    kind: "gradient",
    name: "Muted pink to violet",
    background: "linear-gradient(135deg, #5a3160 0%, #3b2a5c 100%)"
  },
  {
    id: "grad-charcoal-plum",
    kind: "gradient",
    name: "Charcoal to plum",
    background: "linear-gradient(160deg, #191520 0%, #3a2446 100%)"
  },
  {
    id: "grad-deep-purple",
    kind: "gradient",
    name: "Deep purple",
    background:
      "linear-gradient(135deg, #221735 0%, #463078 55%, #2b1e47 100%)"
  },
  {
    id: "grad-burgundy-plum",
    kind: "gradient",
    name: "Subtle burgundy to plum",
    background: "linear-gradient(135deg, #3b2138 0%, #2c2140 100%)"
  },
  {
    id: "grad-aesthetic-mist",
    kind: "gradient",
    name: "Aesthetic mist",
    background:
      "linear-gradient(135deg, #2d2442 0%, #5a3b6e 45%, #3d2a57 100%)"
  },
  {
    id: "grad-deep-ocean",
    kind: "gradient",
    name: "Deep ocean",
    background:
      "linear-gradient(135deg, #14213d 0%, #2a3d66 55%, #1b263b 100%)"
  },
  {
    id: "grad-sunset-fade",
    kind: "gradient",
    name: "Sunset fade",
    background:
      "linear-gradient(135deg, #2e1b2b 0%, #5a2e2e 55%, #3a1f2b 100%)"
  },
  {
    id: "grad-minimal-dawn",
    kind: "gradient",
    name: "Minimal dawn",
    background:
      "linear-gradient(135deg, #1c1a2b 0%, #3d2e4e 50%, #2a263a 100%)"
  },

  // Patterns (pure CSS, no external image requests)
  {
    id: "pattern-subtle-dots",
    kind: "pattern",
    name: "Subtle dots",
    background:
      "radial-gradient(circle at 1px 1px, rgba(240, 166, 198, 0.13) 1px, transparent 0) 0 0 / 18px 18px, linear-gradient(160deg, #1a1427 0%, #241b36 100%)"
  },
  {
    id: "pattern-geometric",
    kind: "pattern",
    name: "Geometric",
    background:
      "linear-gradient(135deg, rgba(125, 95, 184, 0.12) 25%, transparent 25%) 0 0 / 44px 44px, linear-gradient(225deg, rgba(189, 74, 126, 0.09) 25%, transparent 25%) 0 0 / 44px 44px, linear-gradient(160deg, #181322 0%, #241b36 100%)"
  },
  {
    id: "pattern-abstract",
    kind: "pattern",
    name: "Minimal abstract",
    background:
      "radial-gradient(ellipse at 20% 15%, rgba(125, 95, 184, 0.28), transparent 55%), radial-gradient(ellipse at 85% 80%, rgba(189, 74, 126, 0.2), transparent 55%), linear-gradient(150deg, #1b1428 0%, #231a35 100%)"
  },
  {
    id: "pattern-soft-grid",
    kind: "pattern",
    name: "Soft grid",
    background:
      "linear-gradient(rgba(240, 166, 198, 0.08) 1px, transparent 1px) 0 0 / 20px 20px, linear-gradient(90deg, rgba(240, 166, 198, 0.08) 1px, transparent 1px) 0 0 / 20px 20px, linear-gradient(160deg, #161123 0%, #221b34 100%)"
  },
  {
    id: "pattern-haze",
    kind: "pattern",
    name: "Aesthetic haze",
    background:
      "radial-gradient(circle at 30% 30%, rgba(189, 74, 126, 0.25), transparent 45%), radial-gradient(circle at 75% 70%, rgba(125, 95, 184, 0.2), transparent 45%), linear-gradient(140deg, #1a1427 0%, #261d36 100%)"
  },
  {
    id: "pattern-minimal-lines",
    kind: "pattern",
    name: "Minimal lines",
    background:
      "repeating-linear-gradient(0deg, transparent 0, transparent 2px, rgba(240, 166, 198, 0.06) 2px, rgba(240, 166, 198, 0.06) 4px), linear-gradient(160deg, #141020 0%, #1e172c 100%)"
  }
];

export const getPresetById = (presetId) =>
  WALLPAPER_PRESETS.find((preset) => preset.id === presetId) || null;

export const isValidWallpaper = (wallpaper) => {
  if (!wallpaper || typeof wallpaper !== "object") return false;

  if (wallpaper.type === "preset") {
    return typeof wallpaper.presetId === "string" && Boolean(getPresetById(wallpaper.presetId));
  }

  if (wallpaper.type === "upload") {
    return (
      typeof wallpaper.imageId === "string" && wallpaper.imageId.trim().length > 0
    );
  }

  return false;
};

export const sanitizeWallpaper = (wallpaper) =>
  isValidWallpaper(wallpaper) ? wallpaper : null;

export const sanitizeConversationWallpapers = (map) => {
  if (!map || typeof map !== "object" || Array.isArray(map)) return {};

  return Object.entries(map).reduce((result, [conversationId, wallpaper]) => {
    if (
      typeof conversationId === "string" &&
      conversationId.length > 0 &&
      isValidWallpaper(wallpaper)
    ) {
      result[conversationId] = wallpaper;
    }

    return result;
  }, {});
};

export const wallpaperDisplayName = (wallpaper) => {
  if (!wallpaper) return "SUNDOWN default";

  if (wallpaper.type === "preset") {
    return getPresetById(wallpaper.presetId)?.name || "Preset";
  }

  if (wallpaper.type === "upload") {
    return wallpaper.name || "Custom image";
  }

  return "SUNDOWN default";
};

export const WALLPAPER_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp"
];

export const MAX_WALLPAPER_IMAGE_SIZE = 8 * 1024 * 1024;

export const validateWallpaperImageFile = (file) => {
  if (!file) return "Choose an image file to upload.";

  if (!WALLPAPER_IMAGE_TYPES.includes(file.type)) {
    return "Unsupported format. Use JPG, JPEG, PNG or WebP.";
  }

  if (file.size > MAX_WALLPAPER_IMAGE_SIZE) {
    return "Image is too large. Maximum size is 8 MB.";
  }

  return "";
};
