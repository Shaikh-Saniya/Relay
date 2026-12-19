"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { chatService } from "@/features/chat/chat.service";
import {
  getStickerErrorMessage,
  getTrendingStickers,
  searchStickers
} from "@/features/chat/giphy-sticker.service";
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

const isCloudinaryStickerUrl = (url) => {
  if (typeof url !== "string" || !url.trim()) return false;

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") return false;

    const host = parsed.hostname.toLowerCase();

    return host === "cloudinary.com" || host.endsWith(".cloudinary.com");
  } catch {
    return false;
  }
};

const readRecentStickers = () =>
  readRecents(RECENT_STICKERS_KEY).filter(
    (sticker) =>
      sticker?.id &&
      typeof sticker.url === "string" &&
      isCloudinaryStickerUrl(sticker.url)
  );

// Cloudinary sticker history is updated only after a sticker message is
// successfully sent, never on selection or preview.
export const pushRecentSticker = (sticker) => {
  const current = readRecentStickers();

  if (!sticker?.id || !isCloudinaryStickerUrl(sticker.url)) {
    return current;
  }

  const entry = {
    id: sticker.id,
    label: sticker.label || "Sticker",
    url: sticker.url
  };

  const next = [
    entry,
    ...current.filter(
      (item) => item.id !== entry.id && item.url !== entry.url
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

function GiphyStickerImage({ sticker, alt, className }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const failed = failedUrl === sticker?.previewUrl;

  if (!sticker?.previewUrl || failed) {
    return (
      <span
        className={`flex items-center justify-center overflow-hidden rounded-lg bg-[#252525] p-1 text-center text-[10px] leading-tight text-gray-500 ${
          className || ""
        }`}
      >
        Sticker unavailable
      </span>
    );
  }

  return (
    <img
      src={sticker.previewUrl}
      alt={alt || "GIPHY sticker"}
      loading="lazy"
      onError={() => setFailedUrl(sticker.previewUrl)}
      className={className}
    />
  );
}

function GiphyStickerCollection() {
  const [query, setQuery] = useState("");
  const [stickers, setStickers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [selectedSticker, setSelectedSticker] = useState(null);
  const [notice, setNotice] = useState("");

  const requestIdRef = useRef(0);
  const debounceRef = useRef(null);
  const lastRequestRef = useRef({ kind: "trending", query: "" });
  const mountedRef = useRef(true);

  const runRequest = useCallback((kind, value = "") => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    lastRequestRef.current = { kind, query: value };

    setIsLoading(true);
    setError("");
    setHasLoaded(false);

    const request =
      kind === "search"
        ? searchStickers(value)
        : getTrendingStickers();

    request
      .then((items) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        setStickers(Array.isArray(items) ? items : []);
        setHasLoaded(true);
      })
      .catch((requestError) => {
        if (!mountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        setStickers([]);
        setError(getStickerErrorMessage(requestError));
        setHasLoaded(true);
      })
      .finally(() => {
        if (mountedRef.current && requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const initialRequest = setTimeout(() => {
      if (mountedRef.current) {
        runRequest("trending");
      }
    }, 0);

    return () => {
      clearTimeout(initialRequest);
      mountedRef.current = false;
      requestIdRef.current += 1;

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [runRequest]);

  const handleQueryChange = (event) => {
    const value = event.target.value;

    setQuery(value);
    setSelectedSticker(null);
    setNotice("");

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    const trimmed = value.trim();

    if (!trimmed) {
      if (lastRequestRef.current.kind === "search") {
        runRequest("trending");
      }

      return;
    }

    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      runRequest("search", trimmed);
    }, 400);
  };

  const handleRetry = () => {
    const lastRequest = lastRequestRef.current;
    runRequest(lastRequest.kind, lastRequest.query);
  };

  const handleGiphySendAttempt = () => {
    setNotice(
      "GIPHY stickers are available for browsing and previewing, but sending isn't enabled yet."
    );
  };

  const trimmedQuery = query.trim();

  return (
    <div>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
        GIPHY Stickers
      </h3>

      <input
        value={query}
        onChange={handleQueryChange}
        placeholder="Search GIPHY stickers"
        aria-label="Search GIPHY stickers"
        className="mb-3 w-full rounded-lg border border-[#333333] bg-[#1c1c1c] px-3 py-2 text-sm outline-none focus:border-green-500"
      />

      {selectedSticker && (
        <div className="mb-3 rounded-xl border border-[#333333] bg-[#191919] p-3">
          <div className="flex items-start gap-3">
            <GiphyStickerImage
              sticker={selectedSticker}
              alt={selectedSticker.title}
              className="h-24 w-24 shrink-0 object-contain"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {selectedSticker.title || "GIPHY sticker"}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Preview only — GIPHY sticker sending isn&apos;t enabled yet.
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGiphySendAttempt}
                  className="rounded-lg bg-[#252525] px-3 py-2 text-xs font-semibold text-gray-300 hover:bg-[#333333]"
                >
                  Send sticker
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedSticker(null);
                    setNotice("");
                  }}
                  className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-gray-300 hover:bg-[#333333]"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>

          {notice && (
            <p
              role="status"
              className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
            >
              {notice}
            </p>
          )}
        </div>
      )}

      {isLoading ? (
        <p className="py-6 text-center text-sm text-gray-500">
          {trimmedQuery
            ? "Searching GIPHY stickers..."
            : "Loading GIPHY stickers..."}
        </p>
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-2 rounded-lg bg-[#252525] px-3 py-2 text-xs text-gray-300 hover:bg-[#333333]"
          >
            Try again
          </button>
        </div>
      ) : hasLoaded && stickers.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          {trimmedQuery
            ? "No GIPHY stickers found"
            : "No trending GIPHY stickers available right now"}
        </p>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {stickers.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              title={sticker.title}
              onClick={() => {
                setSelectedSticker(sticker);
                setNotice("");
              }}
              className={`flex aspect-square items-center justify-center rounded-lg p-1 hover:bg-[#2a2a2a] ${
                selectedSticker?.id === sticker.id
                  ? "ring-2 ring-green-500"
                  : ""
              }`}
            >
              <GiphyStickerImage
                sticker={sticker}
                alt={sticker.title}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-end">
        <a
          href="https://giphy.com"
          target="_blank"
          rel="noreferrer"
          aria-label="Powered by GIPHY"
          title="Powered by GIPHY"
          className="inline-flex"
        >
          <img
            src="/giphy/powered-by-giphy.png"
            alt="Powered by GIPHY"
            className="h-5 w-auto"
          />
        </a>
      </div>
    </div>
  );
}

function StickerTab({ onSendSticker }) {
  const [recentStickers] = useState(() => readRecentStickers());

  const handleSelect = (sticker) => {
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
      <section aria-label="Exchango Fun stickers" className="mb-6">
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
      </section>

      <section
        aria-label="GIPHY Stickers"
        className="border-t border-[#252525] pt-4"
      >
        <GiphyStickerCollection />
      </section>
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
