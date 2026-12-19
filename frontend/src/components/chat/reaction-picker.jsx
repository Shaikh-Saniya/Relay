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
  onClose
}) {
  const [showAll, setShowAll] = useState(false);

  return (
    <div className="absolute bottom-full z-20 mb-1 rounded-xl border border-[#333333] bg-[#1c1c1c] p-2 shadow-2xl">
      <div className="flex items-center gap-1">
        {QUICK_REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-xl transition-transform hover:scale-125 hover:bg-[#2a2a2a] ${
              currentEmoji === emoji ? "bg-[#2a2a2a] ring-1 ring-green-500" : ""
            }`}
          >
            {emoji}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setShowAll((current) => !current)}
          title="More reactions"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2a2a2a] text-sm text-gray-300 hover:bg-[#333333]"
        >
          +
        </button>
      </div>

      {showAll && (
        <div className="mt-2 grid max-w-[240px] grid-cols-8 gap-1 border-t border-[#333333] pt-2">
          {ALL_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelect(emoji)}
              className={`flex h-7 w-7 items-center justify-center rounded text-lg hover:bg-[#2a2a2a] ${
                currentEmoji === emoji ? "bg-[#2a2a2a] ring-1 ring-green-500" : ""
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
