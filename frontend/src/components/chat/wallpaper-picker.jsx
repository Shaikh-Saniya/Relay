"use client";

import { useEffect, useRef, useState } from "react";

import { Btn } from "@/components/ui/btn";
import Modal from "@/components/ui/modal";
import { Icon } from "@/components/ui/icons";
import { deleteWallpaperImage } from "@/lib/wallpaper-db";
import {
  WALLPAPER_TABS,
  getPresetById,
  wallpaperDisplayName
} from "@/lib/wallpaper-presets";
import WallpaperGallery from "@/components/chat/wallpaper-gallery";
import WallpaperPreview from "@/components/chat/wallpaper-preview";
import WallpaperUpload from "@/components/chat/wallpaper-upload";

const sameWallpaper = (a, b) => {
  if (!a && !b) return true;
  if (!a || !b) return false;

  if (a.type !== b.type) return false;

  if (a.type === "preset") return a.presetId === b.presetId;

  return a.imageId === b.imageId;
};

export default function WallpaperPicker({
  open,
  onClose,
  currentWallpaper = null,
  title = "Chat wallpaper",
  description = "",
  resetLabel = "Reset to default",
  canReset = true,
  onApply,
  onReset
}) {
  const [activeTab, setActiveTab] = useState("solid");
  const [selected, setSelected] = useState(currentWallpaper);
  const pendingIdsRef = useRef([]);

  useEffect(() => {
    if (!open) return;

    const preset =
      currentWallpaper?.type === "preset"
        ? getPresetById(currentWallpaper.presetId)
        : null;

    setSelected(currentWallpaper || null);
    setActiveTab(
      currentWallpaper?.type === "upload" ? "custom" : preset?.kind || "solid"
    );
    pendingIdsRef.current = [];
  }, [open, currentWallpaper]);

  useEffect(
    () => () => {
      const pending = pendingIdsRef.current;
      pendingIdsRef.current = [];
      pending.forEach((imageId) => {
        deleteWallpaperImage(imageId);
      });
    },
    []
  );

  const cleanupPending = (keepImageId = null) => {
    const pending = pendingIdsRef.current;
    pendingIdsRef.current = [];
    pending.forEach((imageId) => {
      if (imageId !== keepImageId) {
        deleteWallpaperImage(imageId);
      }
    });
  };

  const handleClose = () => {
    cleanupPending(null);
    onClose?.();
  };

  const handleUploaded = (wallpaper) => {
    pendingIdsRef.current.push(wallpaper.imageId);
    setSelected(wallpaper);
  };

  const handleApply = () => {
    if (!selected) return;

    cleanupPending(
      selected.type === "upload" ? selected.imageId : null
    );
    onApply?.(selected);
  };

  const handleReset = () => {
    cleanupPending(null);
    if (onReset) {
      onReset();
    } else {
      onApply?.(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      className="max-w-3xl"
    >
      {description && (
        <p className="-mt-1 mb-4 text-xs leading-relaxed text-sd-muted">
          {description}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label="Wallpaper categories"
            className="mb-3 flex flex-wrap gap-1 rounded-full border border-sd-border bg-sd-input/60 p-1"
          >
            {WALLPAPER_TABS.map((tab) => {
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    isActive
                      ? "sd-grad-active text-sd-pink shadow-[inset_0_0_0_1px_rgba(240,166,198,0.12)]"
                      : "text-sd-muted hover:text-sd-text"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="max-h-[320px] overflow-y-auto pr-1">
            {activeTab === "custom" ? (
              <WallpaperUpload
                selectedUpload={
                  selected?.type === "upload" ? selected : null
                }
                onUploaded={handleUploaded}
              />
            ) : (
              <WallpaperGallery
                tab={activeTab}
                selected={selected}
                onSelect={setSelected}
              />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sd-border pt-4">
            <Btn
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={!canReset}
            >
              <Icon name="reset" size={14} />
              {resetLabel}
            </Btn>

            <div className="flex items-center gap-2">
              <Btn variant="ghost" size="sm" onClick={handleClose}>
                Cancel
              </Btn>
              <Btn
                variant="violet"
                size="sm"
                onClick={handleApply}
                disabled={!selected || sameWallpaper(selected, currentWallpaper)}
              >
                <Icon name="check" size={14} />
                Apply
              </Btn>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sd-muted">
              Live preview
            </span>
            <span
              title={wallpaperDisplayName(selected)}
              className="max-w-[150px] truncate rounded-full sd-grad-chip px-2 py-0.5 text-[10px] font-medium"
            >
              {wallpaperDisplayName(selected)}
            </span>
          </div>

          <WallpaperPreview wallpaper={selected} />

          <p className="mt-2 text-[11px] leading-relaxed text-sd-faint">
            Wallpaper only appears behind messages. Header, sidebar and
            composer stay in SUNDOWN.
          </p>
        </div>
      </div>
    </Modal>
  );
}
