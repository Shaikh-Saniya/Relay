"use client";

import { cn } from "@/lib/utils";
import { useWallpaperStyle } from "@/lib/use-wallpaper-style";

export default function WallpaperPreview({ wallpaper, className = "" }) {
  const background = useWallpaperStyle(wallpaper);
  const hasWallpaper = Boolean(background);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[16px] border border-sd-border",
        className
      )}
      style={hasWallpaper ? { background } : undefined}
    >
      {!hasWallpaper && (
        <div aria-hidden="true" className="sd-page-bg absolute inset-0" />
      )}

      {hasWallpaper && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0b0810]/55"
        />
      )}

      <div className="relative z-10 flex h-full min-h-[230px] flex-col justify-end gap-2.5 p-3.5">
        <p className="max-w-[78%] self-start rounded-[16px] rounded-bl-md bg-sd-bubble-in/95 px-3 py-2 text-[11px] text-sd-text shadow-[0_2px_10px_rgba(8,5,14,0.25)]">
          Hey! How does the new wallpaper look?
        </p>

        <p className="max-w-[78%] self-end rounded-[16px] rounded-br-md sd-grad-bubble-out px-3 py-2 text-[11px] text-white shadow-[0_2px_10px_rgba(8,5,14,0.25)]">
          SUNDOWN all the way.
        </p>

        <div className="flex max-w-[86%] items-center gap-2.5 self-end rounded-[16px] rounded-br-md sd-grad-bubble-media px-3 py-2 text-white shadow-[0_2px_10px_rgba(8,5,14,0.25)]">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#6d4fc0]">
            <svg
              aria-hidden="true"
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="translate-x-[1px]"
            >
              <path d="M7 4.5l12 7.5-12 7.5z" />
            </svg>
          </span>

          <span className="flex h-5 items-center gap-[2.5px]">
            {[40, 70, 50, 90, 60, 35, 80, 55, 95, 45, 65, 50, 85, 40].map(
              (height, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  style={{ height: `${height}%` }}
                  className={`block w-[2.5px] rounded-full ${
                    index < 5 ? "bg-white" : "bg-white/45"
                  }`}
                />
              )
            )}
          </span>

          <span className="text-[10px] text-white/80">0:14</span>
        </div>

        <p className="max-w-[70%] self-start rounded-[16px] rounded-bl-md bg-sd-bubble-in/95 px-3 py-2 text-[11px] text-sd-text shadow-[0_2px_10px_rgba(8,5,14,0.25)]">
          Love the vibe ✨
        </p>
      </div>
    </div>
  );
}
