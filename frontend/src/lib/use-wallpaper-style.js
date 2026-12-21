"use client";

import { useEffect, useState } from "react";

import { getWallpaperImageUrl } from "@/lib/wallpaper-db";
import { getPresetById } from "@/lib/wallpaper-presets";

/**
 * Resolves a stored wallpaper into a CSS `background` value.
 * Preset backgrounds are pure CSS; uploaded images resolve to an IndexedDB
 * blob URL that is revoked when the wallpaper changes or unmounts.
 */
export const useWallpaperStyle = (wallpaper) => {
  const imageId =
    wallpaper?.type === "upload" ? wallpaper.imageId || null : null;
  const preset =
    wallpaper?.type === "preset" ? getPresetById(wallpaper.presetId) : null;

  const [resolved, setResolved] = useState({ imageId: null, url: null });

  useEffect(() => {
    if (!imageId) {
      setResolved({ imageId: null, url: null });
      return undefined;
    }

    let cancelled = false;
    let objectUrl = null;

    getWallpaperImageUrl(imageId)
      .then((url) => {
        if (cancelled) {
          if (url) URL.revokeObjectURL(url);
          return;
        }

        objectUrl = url;
        setResolved({ imageId, url });
      })
      .catch(() => {
        if (!cancelled) {
          setResolved({ imageId, url: null });
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId]);

  if (preset?.background) return preset.background;

  if (imageId && resolved.imageId === imageId && resolved.url) {
    return `url("${resolved.url}") center / cover no-repeat #15111f`;
  }

  return null;
};

export default useWallpaperStyle;
