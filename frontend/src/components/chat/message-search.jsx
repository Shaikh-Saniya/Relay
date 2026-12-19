"use client";

import { useEffect, useRef, useState } from "react";

import { chatService } from "@/features/chat/chat.service";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

const getConversationTitle = (conversation) => {
  if (!conversation) return "Unknown conversation";

  if (conversation.isGroup) {
    return conversation.groupName || "Unnamed Group";
  }

  return "Conversation";
};

const getPreview = (message) => {
  if (message.text?.trim()) return message.text.trim();

  switch (message.messageType) {
    case "image":
      return "📷 Photo";
    case "video":
      return "🎥 Video";
    case "audio":
      return "🎙 Voice message";
    case "gif":
      return "🎞 GIF";
    case "sticker":
      return "⭐ Sticker";
    default:
      return "📎 Document";
  }
};

export default function MessageSearch({
  currentConversationId,
  currentConversationTitle,
  onSelectResult,
  onClose
}) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const debounceRef = useRef(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const runSearch = (searchQuery, searchScope) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setIsLoading(true);
    setError("");

    chatService
      .searchMessages(
        searchQuery,
        searchScope === "current" ? currentConversationId : undefined
      )
      .then((messages) => {
        if (requestIdRef.current !== requestId) return;

        setResults(messages);
        setHasSearched(true);
      })
      .catch((searchError) => {
        if (requestIdRef.current !== requestId) return;

        setError(
          searchError.response?.data?.message || "Search failed"
        );
        setResults([]);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) {
          setIsLoading(false);
        }
      });
  };

  const handleQueryChange = (value) => {
    setQuery(value);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    const trimmed = value.trim();

    if (!trimmed) {
      requestIdRef.current += 1;
      setResults([]);
      setHasSearched(false);
      setError("");
      setIsLoading(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      runSearch(trimmed, scope);
    }, 400);
  };

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);

    const trimmed = query.trim();

    if (trimmed) {
      runSearch(trimmed, nextScope);
    }
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setHasSearched(false);
    setError("");

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-[#252525] p-4">
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Search messages"
            className="min-w-0 flex-1 rounded-lg border border-[#333333] bg-[#1c1c1c] px-4 py-2 text-sm outline-none focus:border-green-500"
          />

          {(query || results.length > 0) && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear search"
              className="rounded-lg bg-[#252525] px-3 text-sm text-gray-300 hover:bg-[#333333]"
            >
              ✕
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            title="Close search"
            className="rounded-lg bg-[#252525] px-3 text-sm text-gray-300 hover:bg-[#333333]"
          >
            ←
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => handleScopeChange("all")}
            className={`rounded-full px-3 py-1 text-xs ${
              scope === "all"
                ? "bg-green-600 text-white"
                : "bg-[#252525] text-gray-300 hover:bg-[#333333]"
            }`}
          >
            All chats
          </button>

          <button
            type="button"
            disabled={!currentConversationId}
            onClick={() => handleScopeChange("current")}
            className={`max-w-[200px] truncate rounded-full px-3 py-1 text-xs disabled:opacity-50 ${
              scope === "current"
                ? "bg-green-600 text-white"
                : "bg-[#252525] text-gray-300 hover:bg-[#333333]"
            }`}
          >
            {currentConversationTitle
              ? `This chat: ${currentConversationTitle}`
              : "This chat"}
          </button>
        </div>
      </div>

      <div className="p-4">
        {isLoading ? (
          <p className="text-sm text-gray-500">Searching...</p>
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : !hasSearched ? (
          <p className="text-sm text-gray-500">
            Type to search messages across your conversations.
          </p>
        ) : results.length === 0 ? (
          <p className="text-sm text-gray-500">No messages found</p>
        ) : (
          <div className="space-y-2">
            {results.map((message) => (
              <button
                key={getId(message)}
                type="button"
                onClick={() => onSelectResult(message)}
                className="w-full rounded-lg border border-[#2a2a2a] bg-[#191919] p-3 text-left hover:bg-[#202020]"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-xs font-semibold text-green-400">
                    {message.sender?.name || "Unknown"}
                  </p>
                  <span className="shrink-0 text-[10px] text-gray-500">
                    {new Date(message.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <p className="mt-1 truncate text-sm text-gray-200">
                  {getPreview(message)}
                </p>

                <p className="mt-1 truncate text-[11px] text-gray-500">
                  {getConversationTitle(message.conversation)}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
