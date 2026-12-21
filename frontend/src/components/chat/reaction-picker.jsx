"use client";

import { useState } from "react";

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export const ALL_REACTIONS = [
  "👍", "❤️", "😂", "😮", "😢", "🙏",
  "🔥", "🎉", "😍", "🤣", "😘", "😎",
  "😭", "👏", "🙌", "💪", "✨", "💯",
  "🤔", "😅", "😊", "🥳", "😡", "👌"
];

export default function ReactionPicker({
  currentEmoji,
  onSelect,
  onClose,
  className = ""
}) {
  const [showAll, setShowAll] = useState(false);

  return (
    <div
      className={`absolute bottom-full z-20 mb-1.5 rounded-[16px] border border-sd-border bg-sd-input/95 p-2 shadow-[0_18px_40px_rgba(8,5,14,0.55)] backdrop-blur ${className}`}
    >
      <div className="flex items-center gap-1">
        {QUICK_REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-xl transition-all hover:scale-125 hover:bg-sd-bubble-in-hover ${
              currentEmoji === emoji
                ? "bg-sd-bubble-in ring-1 ring-sd-primary"
                : ""
            }`}
          >
            {emoji}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          title="More reactions"
          aria-expanded={showAll}
          className={`flex h-9 w-9 items-center justify-center rounded-full text-base transition-colors ${
            showAll
              ? "sd-grad-primary text-white"
              : "bg-sd-bubble-in text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
          }`}
        >
          +
        </button>
      </div>

      {showAll && (
        <div className="mt-2 grid max-w-[264px] grid-cols-6 gap-1 border-t border-sd-border pt-2">
          {ALL_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelect(emoji)}
              className={`flex h-8 w-8 items-center justify-center rounded-[10px] text-lg transition-colors hover:bg-sd-bubble-in-hover ${
                currentEmoji === emoji
                  ? "bg-sd-bubble-in ring-1 ring-sd-primary"
                  : ""
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
