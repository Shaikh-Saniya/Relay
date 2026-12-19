"use client";

import { useEffect, useRef, useState } from "react";

import { chatService } from "@/features/chat/chat.service";
import { EMOJI_CATEGORIES, searchEmojis } from "./emoji-data";
import { STICKER_PACKS } from "./sticker-pack";

const TABS = [
  { id: "emoji", label: "😄 Emoji" },
  { id: "gif", label: "🎞 GIF" },
  { id: "sticker", label: "⭐ Stickers" }
];

const RECENT_EMOJIS_KEY = "exchango_recent_emojis";
const RECENT_STICKERS_KEY = "exchango_recent_stickers";
const MAX_RECENT = 24;

const readRecents = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeRecents = (key, values) => {
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Storage may be unavailable; recents are non-critical.
  }
};

const pushRecentEmoji = (emoji) => {
  const next = [
    emoji,
    ...readRecents(RECENT_EMOJIS_KEY).filter((item) => item !== emoji)
  ].slice(0, MAX_RECENT);

  writeRecents(RECENT_EMOJIS_KEY, next);
  return next;
};

const pushRecentSticker = (sticker) => {
  const next = [
    sticker,
    ...readRecents(RECENT_STICKERS_KEY).filter(
      (item) => item.id !== sticker.id
    )
  ].slice(0, MAX_RECENT);

  writeRecents(RECENT_STICKERS_KEY, next);
  return next;
};

function EmojiTab({ onInsertEmoji }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [recentEmojis, setRecentEmojis] = useState(() =>
    readRecents(RECENT_EMOJIS_KEY)
  );

  const trimmedQuery = query.trim();
  const searchResults = trimmedQuery ? searchEmojis(trimmedQuery) : null;

  const handleSelect = (emoji) => {
    setRecentEmojis(pushRecentEmoji(emoji));
    onInsertEmoji(emoji);
  };

  const renderGrid = (emojis) => (
    <div className="grid grid-cols-8 gap-1 sm:grid-cols-10 md:grid-cols-12">
      {emojis.map((emoji) => (
        <button
          key={`${emoji.e}-${emoji.k}`}
          type="button"
          title={emoji.k}
          onClick={() => handleSelect(emoji.e)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-xl hover:bg-[#2a2a2a]"
        >
          {emoji.e}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search emojis"
        className="mb-3 w-full rounded-lg border border-[#333333] bg-[#1c1c1c] px-3 py-2 text-sm outline-none focus:border-green-500"
      />

      {searchResults ? (
        searchResults.length > 0 ? (
          renderGrid(searchResults)
        ) : (
          <p className="py-6 text-center text-sm text-gray-500">
            No emojis found
          </p>
        )
      ) : (
        <>
          {!trimmedQuery && recentEmojis.length > 0 && (
            <div className="mb-3">
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                Recently used
              </h3>
              {renderGrid(recentEmojis.map((emoji) => ({ e: emoji, k: "recent" })))}
            </div>
          )}

          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                category === "all"
                  ? "bg-green-600 text-white"
                  : "bg-[#252525] text-gray-300 hover:bg-[#333333]"
              }`}
            >
              All
            </button>

            {EMOJI_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(item.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                  category === item.id
                    ? "bg-green-600 text-white"
                    : "bg-[#252525] text-gray-300 hover:bg-[#333333]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {category === "all"
            ? EMOJI_CATEGORIES.map((item) => (
                <div key={item.id} className="mb-3">
                  <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    {item.label}
                  </h3>
                  {renderGrid(item.emojis)}
                </div>
              ))
            : renderGrid(
                EMOJI_CATEGORIES.find((item) => item.id === category)
                  ?.emojis || []
              )}
        </>
      )}
    </div>
  );
}

function GifTab({ onSendGif }) {
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedGif, setSelectedGif] = useState(null);

  const debounceRef = useRef(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const runSearch = (searchQuery) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError("");

    chatService
      .searchGifs(searchQuery)
      .then((results) => {
        if (requestIdRef.current !== requestId) return;

        setGifs(results);
        setHasSearched(true);
      })
      .catch((searchError) => {
        if (requestIdRef.current !== requestId) return;

        setError(
          searchError.response?.data?.message || "GIF search failed"
        );
        setGifs([]);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });
  };

  const handleQueryChange = (value) => {
    setQuery(value);
    setSelectedGif(null);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    const trimmed = value.trim();

    if (!trimmed) {
      requestIdRef.current += 1;
      setGifs([]);
      setHasSearched(false);
      setError("");
      setIsLoading(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      runSearch(trimmed);
    }, 400);
  };

  return (
    <div>
      <input
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        placeholder="Search GIFs"
        className="mb-3 w-full rounded-lg border border-[#333333] bg-[#1c1c1c] px-3 py-2 text-sm outline-none focus:border-green-500"
      />

      {selectedGif && (
        <div className="mb-3 rounded-xl border border-[#333333] bg-[#191919] p-3">
          <div className="flex items-start gap-3">
            <img
              src={selectedGif.previewUrl || selectedGif.url}
              alt={selectedGif.title || "Selected GIF"}
              className="h-24 w-32 rounded-lg object-cover"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {selectedGif.title || "GIF"}
              </p>

              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => onSendGif(selectedGif)}
                  className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold hover:bg-green-700"
                >
                  Send GIF
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedGif(null)}
                  className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-gray-300 hover:bg-[#333333]"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="py-6 text-center text-sm text-gray-500">
          Searching GIFs...
        </p>
      ) : error ? (
        <p className="py-6 text-center text-sm text-red-400">{error}</p>
      ) : !hasSearched ? (
        <p className="py-6 text-center text-sm text-gray-500">
          Search for a GIF to send.
        </p>
      ) : gifs.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          No GIFs found
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {gifs.map((gif) => (
            <button
              key={gif.id || gif.url}
              type="button"
              onClick={() => setSelectedGif(gif)}
              className={`overflow-hidden rounded-lg ${
                selectedGif?.url === gif.url
                  ? "ring-2 ring-green-500"
                  : ""
              }`}
            >
              <img
                src={gif.previewUrl || gif.url}
                alt={gif.title || "GIF"}
                loading="lazy"
                className="h-24 w-full object-cover hover:opacity-90"
              />
            </button>
          ))}
        </div>
      )}

      <p className="mt-3 text-right text-[10px] text-gray-600">
        Powered by GIPHY
      </p>
    </div>
  );
}

function StickerTab({ onSendSticker }) {
  const [recentStickers, setRecentStickers] = useState(() =>
    readRecents(RECENT_STICKERS_KEY)
  );

  const handleSelect = (sticker) => {
    setRecentStickers(pushRecentSticker(sticker));
    onSendSticker(sticker);
  };

  const renderStickerGrid = (stickers) => (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {stickers.map((sticker) => (
        <button
          key={sticker.id}
          type="button"
          title={sticker.label}
          onClick={() => handleSelect(sticker)}
          className="flex items-center justify-center rounded-lg p-1 hover:bg-[#2a2a2a]"
        >
          <img
            src={sticker.url}
            alt={sticker.label}
            loading="lazy"
            className="h-16 w-16 object-contain"
          />
        </button>
      ))}
    </div>
  );

  return (
    <div>
      {recentStickers.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            Recently used
          </h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {recentStickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                title={sticker.label}
                onClick={() => handleSelect(sticker)}
                className="shrink-0 rounded-lg p-1 hover:bg-[#2a2a2a]"
              >
                <img
                  src={sticker.url}
                  alt={sticker.label}
                  className="h-14 w-14 object-contain"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {STICKER_PACKS.map((pack) => (
        <div key={pack.id} className="mb-4">
          <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {pack.label}
          </h3>
          {renderStickerGrid(pack.stickers)}
        </div>
      ))}
    </div>
  );
}

export default function MessagePicker({
  onInsertEmoji,
  onSendGif,
  onSendSticker,
  onClose
}) {
  const [activeTab, setActiveTab] = useState("emoji");

  return (
    <div className="shrink-0 border-t border-[#252525] bg-[#111111]">
      <div className="flex items-center justify-between border-b border-[#252525] px-2">
        <div className="flex">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-4 py-2 text-xs font-semibold ${
                activeTab === tab.id
                  ? "border-green-500 text-green-400"
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Close picker"
          className="px-3 py-2 text-gray-400 hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="h-[300px] overflow-y-auto p-3">
        {activeTab === "emoji" && <EmojiTab onInsertEmoji={onInsertEmoji} />}
        {activeTab === "gif" && <GifTab onSendGif={onSendGif} />}
        {activeTab === "sticker" && (
          <StickerTab onSendSticker={onSendSticker} />
        )}
      </div>
    </div>
  );
}
