"use client";

import { useEffect, useState } from "react";

import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import Modal from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import WallpaperPicker from "@/components/chat/wallpaper-picker";
import WallpaperPreview from "@/components/chat/wallpaper-preview";
import { useWallpaperStore } from "@/stores/wallpaper.store";
import { wallpaperDisplayName } from "@/lib/wallpaper-presets";

export default function WallpaperSettings() {
  const hydrate = useWallpaperStore((state) => state.hydrate);
  const defaultWallpaper = useWallpaperStore((state) => state.defaultWallpaper);
  const conversationWallpapers = useWallpaperStore(
    (state) => state.conversationWallpapers
  );
  const setDefaultWallpaper = useWallpaperStore(
    (state) => state.setDefaultWallpaper
  );
  const resetAllWallpapers = useWallpaperStore(
    (state) => state.resetAllWallpapers
  );

  const { toast } = useToast();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const overrideCount = Object.keys(conversationWallpapers).length;
  const hasAnyWallpaper = Boolean(defaultWallpaper) || overrideCount > 0;

  const handleResetDefault = () => {
    setDefaultWallpaper(null);
    toast({
      title: "Wallpaper reset",
      description: "Chats without their own wallpaper use the SUNDOWN background."
    });
  };

  const handleResetAll = () => {
    resetAllWallpapers();
    setConfirmResetAll(false);
    toast({
      title: "All wallpapers reset",
      description: "Every chat uses the original SUNDOWN background."
    });
  };

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[20px] border border-sd-border p-5 sd-grad-card sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#6b51a8]/25 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <span className="sd-grad-chip inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f8d8e7]">
              Appearance
            </span>

            <h2 className="mt-3 font-display text-2xl tracking-[0.03em] text-sd-text">
              Chat wallpaper
            </h2>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-sd-muted">
              Pick a backdrop for your message area. Your default wallpaper
              applies to every conversation unless that chat has its own
              override.
            </p>

            <p className="mt-3 text-xs text-sd-muted">
              Current default:{" "}
              <span className="font-medium text-sd-text">
                {wallpaperDisplayName(defaultWallpaper)}
              </span>
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Btn
                variant="violet"
                size="sm"
                onClick={() => setPickerOpen(true)}
              >
                <Icon name="palette" size={15} />
                {defaultWallpaper ? "Change wallpaper" : "Choose wallpaper"}
              </Btn>

              <Btn
                variant="outline"
                size="sm"
                disabled={!defaultWallpaper}
                onClick={handleResetDefault}
              >
                <Icon name="reset" size={14} />
                Reset default
              </Btn>
            </div>
          </div>

          <div className="w-full shrink-0 lg:w-[280px]">
            <WallpaperPreview wallpaper={defaultWallpaper} />
          </div>
        </div>
      </div>

      <div className="rounded-[20px] border border-sd-border bg-sd-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-lg">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-sd-text">
              <Icon name="chats" size={16} className="text-sd-pink" />
              Per-conversation wallpapers
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-sd-muted">
              {overrideCount > 0
                ? `${overrideCount} conversation${
                    overrideCount === 1 ? "" : "s"
                  } ${
                    overrideCount === 1 ? "has" : "have"
                  } a custom wallpaper. Open a chat and choose ⋮ → Wallpaper to change or reset a single conversation.`
                : "No per-chat overrides yet. Open a conversation and choose ⋮ → Wallpaper to give that chat its own backdrop."}
            </p>
          </div>

          <Btn
            variant="outline"
            size="sm"
            disabled={!hasAnyWallpaper}
            onClick={() => setConfirmResetAll(true)}
            className="border-sd-danger/40 text-sd-danger hover:border-sd-danger/60 hover:bg-sd-danger/10"
          >
            <Icon name="trash" size={14} />
            Reset all wallpapers
          </Btn>
        </div>
      </div>

      <WallpaperPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        currentWallpaper={defaultWallpaper}
        title="Chat wallpaper"
        description="Choose the default wallpaper behind messages in all conversations."
        resetLabel="Reset to default"
        canReset={Boolean(defaultWallpaper)}
        onApply={(wallpaper) => {
          setDefaultWallpaper(wallpaper);
          setPickerOpen(false);
          toast({
            title: wallpaper ? "Wallpaper applied" : "Wallpaper reset",
            description: wallpaper
              ? `${wallpaperDisplayName(wallpaper)} is now the default chat wallpaper.`
              : "Using the original SUNDOWN background."
          });
        }}
        onReset={() => {
          setDefaultWallpaper(null);
          setPickerOpen(false);
          toast({
            title: "Wallpaper reset",
            description: "Using the original SUNDOWN background."
          });
        }}
      />

      <Modal
        open={confirmResetAll}
        onClose={() => setConfirmResetAll(false)}
        title="Reset all wallpapers?"
        className="max-w-sm"
      >
        <p className="text-sm leading-relaxed text-sd-muted">
          This removes your default wallpaper and every per-conversation
          override. All chats return to the original SUNDOWN background.
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <Btn
            variant="ghost"
            size="sm"
            onClick={() => setConfirmResetAll(false)}
          >
            Cancel
          </Btn>
          <Btn variant="danger" size="sm" onClick={handleResetAll}>
            <Icon name="trash" size={14} />
            Reset all
          </Btn>
        </div>
      </Modal>
    </div>
  );
}
