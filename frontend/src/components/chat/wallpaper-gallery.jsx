"use client";

import { Icon } from "@/components/ui/icons";
import { WALLPAPER_PRESETS } from "@/lib/wallpaper-presets";

export default function WallpaperGallery({ tab, selected, onSelect }) {
  const presets = WALLPAPER_PRESETS.filter((preset) => preset.kind === tab);

  if (presets.length === 0) {
    return (
      <p className="rounded-[14px] border border-sd-border bg-sd-input/50 p-4 text-xs text-sd-muted">
        No presets in this category.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {presets.map((preset) => {
        const isSelected =
          selected?.type === "preset" && selected.presetId === preset.id;

        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect({ type: "preset", presetId: preset.id })}
            aria-pressed={isSelected}
            title={preset.name}
            className={`group relative overflow-hidden rounded-[14px] border p-1 text-left transition-all ${
              isSelected
                ? "border-sd-pink ring-2 ring-sd-primary/50"
                : "border-sd-border hover:border-sd-raised-hover"
            }`}
          >
            <span
              aria-hidden="true"
              className="block h-20 w-full rounded-[10px] border border-white/5"
              style={{ background: preset.background }}
            />

            <span className="mt-1.5 block truncate px-0.5 pb-0.5 text-[11px] font-medium text-sd-text">
              {preset.name}
            </span>

            {isSelected && (
              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-sd-pink text-[#22102b] shadow-[0_4px_10px_rgba(8,5,14,0.45)]">
                <Icon name="check" size={12} strokeWidth={2.6} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
