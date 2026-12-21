"use client";

import { useEffect, useRef, useState } from "react";

import { chatService } from "@/features/chat/chat.service";
import { Icon } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/avatar";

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
  onClose,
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

        setError(searchError.response?.data?.message || "Search failed");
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
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="sd-grad-panel shrink-0 border-b border-sd-border p-4">
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[13px] border border-sd-border bg-sd-input px-3.5 py-2.5 transition-colors focus-within:border-sd-primary">
            <Icon name="search" size={16} className="shrink-0 text-sd-muted" />
            <input
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Search messages"
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-sm text-sd-text outline-none placeholder:text-sd-faint"
            />
            {(query || results.length > 0) && (
              <button
                type="button"
                onClick={handleClear}
                title="Clear search"
                aria-label="Clear search"
                className="shrink-0 text-sd-muted transition-colors hover:text-sd-text"
              >
                <Icon name="close" size={15} />
              </button>
            )}
          </label>

          <button
            type="button"
            onClick={onClose}
            title="Close search"
            aria-label="Close search"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text"
          >
            <Icon name="arrowLeft" size={17} />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleScopeChange("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
              scope === "all"
                ? "sd-grad-primary text-white shadow-[0_4px_14px_rgba(189,74,126,0.3)]"
                : "bg-sd-icon text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
            }`}
          >
            All chats
          </button>

          <button
            type="button"
            disabled={!currentConversationId}
            onClick={() => handleScopeChange("current")}
            className={`max-w-[220px] truncate rounded-full px-3 py-1.5 text-xs font-medium transition-all disabled:opacity-40 ${
              scope === "current"
                ? "sd-grad-primary text-white shadow-[0_4px_14px_rgba(189,74,126,0.3)]"
                : "bg-sd-icon text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
            }`}
          >
            {currentConversationTitle
              ? `This chat: ${currentConversationTitle}`
              : "This chat"}
          </button>
        </div>
      </div>

      <div className="flex-1 p-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-sd-muted">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-sd-border border-t-sd-primary" />
            <p className="text-sm">Searching…</p>
          </div>
        ) : error ? (
          <p className="rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-sm text-[#f7a3b7]">
            {error}
          </p>
        ) : !hasSearched ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-sd-muted">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
              <Icon name="search" size={22} />
            </span>
            <p className="max-w-[220px] text-sm">
              Type to search messages across your conversations.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sd-muted">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sd-icon text-sd-muted">
              <Icon name="search" size={20} />
            </span>
            <p className="text-sm">No messages found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {results.map((message) => (
              <button
                key={getId(message)}
                type="button"
                onClick={() => onSelectResult(message)}
                className="sd-grad-card w-full rounded-[16px] border border-sd-border p-3 text-left transition-colors hover:border-sd-violet"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar
                    src={message.sender?.avatar?.url}
                    name={message.sender?.name || "U"}
                    size={28}
                  />
                  <p className="min-w-0 flex-1 truncate text-xs font-semibold text-sd-pink">
                    {message.sender?.name || "Unknown"}
                  </p>
                  <span className="shrink-0 text-[10px] text-sd-faint">
                    {new Date(message.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 truncate text-sm text-sd-text">
                  {getPreview(message)}
                </p>

                <p className="mt-1 truncate text-[11px] text-sd-muted">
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
