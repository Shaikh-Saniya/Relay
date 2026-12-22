"use client";

import { useEffect, useState } from "react";
import { chatService } from "@/features/chat/chat.service";
import { GlassSurface } from "@/components/ui/glass-surface";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

const pad = (value) => String(value).padStart(2, "0");

const getLocalParts = (dateValue) => {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return { date: "", time: "" };
  }

  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate()
    )}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`
  };
};

const formatDateTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const getMediaLabel = (messageType) => {
  switch (messageType) {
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
    case "document":
      return "📎 Document";
    default:
      return "";
  }
};

const STATUS_STYLES = {
  scheduled: "bg-sd-violet/30 text-sd-violet-text",
  processing: "bg-sd-warning/15 text-sd-warning",
  sent: "bg-sd-raised text-sd-pink",
  failed: "bg-sd-danger/15 text-sd-danger",
  cancelled: "bg-sd-bubble-in text-sd-muted"
};

const sortScheduledMessages = (items) =>
  [...items].sort(
    (first, second) =>
      new Date(first.scheduledAt || 0) -
      new Date(second.scheduledAt || 0)
  );

export default function ScheduledMessagesModal({
  currentUserId,
  socket,
  onClose
}) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionId, setActionId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const loadScheduledMessages = async () => {
    try {
      const data = await chatService.getScheduledMessages();
      setItems(Array.isArray(data) ? sortScheduledMessages(data) : []);
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to load scheduled messages"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    chatService
      .getScheduledMessages()
      .then((data) => {
        if (!active) return;
        setItems(
          Array.isArray(data) ? sortScheduledMessages(data) : []
        );
        setError("");
      })
      .catch((requestError) => {
        if (!active) return;
        setError(
          requestError.response?.data?.message ||
            "Unable to load scheduled messages"
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return undefined;

    const handleScheduledUpdate = (updated) => {
      if (!updated?._id) return;

      setItems((current) => {
        const id = getId(updated);
        const exists = current.some((item) => getId(item) === id);
        const next = exists
          ? current.map((item) =>
              getId(item) === id ? { ...item, ...updated } : item
            )
          : [...current, updated];

        return sortScheduledMessages(next);
      });
    };

    socket.on("scheduled-message:updated", handleScheduledUpdate);

    return () => {
      socket.off("scheduled-message:updated", handleScheduledUpdate);
    };
  }, [socket]);

  const applyUpdated = (updated) => {
    if (!updated?._id) return;

    setItems((current) => {
      const id = getId(updated);
      const exists = current.some((item) => getId(item) === id);
      const next = exists
        ? current.map((item) =>
            getId(item) === id ? { ...item, ...updated } : item
          )
        : [...current, updated];

      return sortScheduledMessages(next);
    });
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    setError("");
    await loadScheduledMessages();
  };

  const getConversationTitle = (item) => {
    const conversation = item.conversation;

    if (!conversation) return "Unknown conversation";

    if (conversation.isGroup) {
      return conversation.groupName || "Unnamed Group";
    }

    const otherParticipant = (conversation.participants || []).find(
      (participant) => getId(participant) !== getId(currentUserId)
    );

    return otherParticipant?.name || "Unknown User";
  };

  const getPreview = (item) => {
    const text = item.text?.trim();

    if (text) return text;

    return (
      getMediaLabel(item.messageType) ||
      (item.attachment?.fileName
        ? `📎 ${item.attachment.fileName}`
        : "Scheduled message")
    );
  };

  const handleStartEdit = (item) => {
    const parts = getLocalParts(item.scheduledAt);

    setEditingId(getId(item));
    setEditText(item.text || "");
    setEditDate(parts.date);
    setEditTime(parts.time);
    setEditError("");
    setActionError("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText("");
    setEditDate("");
    setEditTime("");
    setEditError("");
  };

  const handleSaveEdit = async (item) => {
    if (isSavingEdit) return;

    const id = getId(item);
    const trimmed = editText.trim();

    if (!trimmed) {
      setEditError("Message cannot be empty");
      return;
    }

    if (!editDate || !editTime) {
      setEditError("Choose a valid date and time");
      return;
    }

    const [year, month, day] = editDate.split("-").map(Number);
    const [hour, minute] = editTime.split(":").map(Number);
    const scheduledDate = new Date(
      year,
      month - 1,
      day,
      hour,
      minute,
      0,
      0
    );

    if (Number.isNaN(scheduledDate.getTime())) {
      setEditError("Choose a valid date and time");
      return;
    }

    if (scheduledDate.getTime() <= Date.now()) {
      setEditError("Scheduled date and time must be in the future");
      return;
    }

    try {
      setIsSavingEdit(true);
      setEditError("");
      setActionError("");

      const updated = await chatService.updateScheduledMessage(id, {
        text: trimmed,
        scheduledAt: scheduledDate.toISOString()
      });

      applyUpdated(updated);
      handleCancelEdit();
    } catch (requestError) {
      setEditError(
        requestError.response?.data?.message ||
          "Unable to update scheduled message"
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCancelScheduled = async (item) => {
    const id = getId(item);

    if (
      !window.confirm(
        "Cancel this scheduled message? It will not be sent."
      )
    ) {
      return;
    }

    try {
      setActionId(id);
      setActionError("");

      const updated = await chatService.cancelScheduledMessage(id);
      applyUpdated(updated);

      if (editingId === id) {
        handleCancelEdit();
      }
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.message ||
          "Unable to cancel scheduled message"
      );
    } finally {
      setActionId(null);
    }
  };

  const handleRetryScheduled = async (item) => {
    const id = getId(item);

    try {
      setActionId(id);
      setActionError("");

      const updated = await chatService.retryScheduledMessage(id);
      applyUpdated(updated);
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.message ||
          "Unable to retry scheduled message"
      );
    } finally {
      setActionId(null);
    }
  };

  return (
    <GlassSurface
      variant="regular"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scheduled messages"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[20px] border border-sd-raised text-sd-text shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-sd-border px-5 py-4">
          <div>
            <h2 className="font-display text-xl tracking-[0.03em] text-sd-text">
              Scheduled Messages
              {items.length > 0 && (
                <span className="ml-2 rounded-full bg-sd-icon px-2 py-0.5 text-xs text-sd-muted">
                  {items.length}
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-sd-muted">
              Messages are delivered by the server at the scheduled time.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              title="Refresh scheduled messages"
              disabled={isLoading}
              onClick={handleRefresh}
              className="rounded-[10px] bg-sd-raised px-3 py-1.5 text-xs font-medium text-sd-text hover:bg-sd-raised-hover disabled:opacity-50"
            >
              Refresh
            </button>

            <button
              type="button"
              title="Close"
              onClick={onClose}
              className="text-xl text-sd-muted hover:text-sd-text"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {actionError && (
            <p className="mb-3 rounded-lg border border-sd-danger/40 bg-sd-danger/10 px-3 py-2 text-xs text-sd-danger">
              {actionError}
            </p>
          )}

          {isLoading ? (
            <p className="text-sm text-sd-muted">
              Loading scheduled messages...
            </p>
          ) : error ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-sd-danger/40 bg-sd-danger/10 px-3 py-2">
              <p className="text-sm text-sd-danger">{error}</p>
              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-[9px] bg-sd-raised px-2.5 py-1 text-[11px] text-sd-text hover:bg-sd-raised-hover"
              >
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-sd-muted">
              No scheduled messages yet. Use the clock button in the
              message composer to schedule a message.
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const id = getId(item);
                const status = item.status || "scheduled";
                const isEditing = editingId === id;
                const isBusy = actionId === id;
                const canEdit = status === "scheduled";
                const canCancel =
                  status === "scheduled" || status === "failed";
                const canRetry = status === "failed";

                return (
                  <div
                    key={id}
                    className="sd-grad-card rounded-[16px] border border-sd-border p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm text-sd-text">
                          {getPreview(item)}
                        </p>

                        <p className="mt-1.5 text-xs text-sd-muted">
                          {getConversationTitle(item)}
                        </p>

                        <p className="mt-0.5 text-[11px] text-sd-muted">
                          {formatDateTime(item.scheduledAt)}
                          {item.status === "sent" && item.sentAt
                            ? ` · Sent ${formatDateTime(item.sentAt)}`
                            : ""}
                          {item.status === "cancelled" &&
                          item.cancelledAt
                            ? ` · Cancelled ${formatDateTime(
                                item.cancelledAt
                              )}`
                            : ""}
                        </p>

                        {item.lastError &&
                          status !== "sent" && (
                            <p className="mt-1 break-words text-[11px] text-sd-danger">
                              {item.lastError}
                            </p>
                          )}
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                          STATUS_STYLES[status] ||
                          "bg-sd-bubble-in text-sd-muted"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    {(canEdit || canCancel || canRetry) &&
                      !isEditing && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {canEdit && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStartEdit(item)}
                              className="rounded-[10px] bg-sd-raised px-3 py-1.5 text-xs font-medium text-sd-text hover:bg-sd-raised-hover disabled:opacity-50"
                            >
                              Edit / Reschedule
                            </button>
                          )}

                          {canRetry && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleRetryScheduled(item)
                              }
                              className="sd-grad-primary rounded-[10px] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                            >
                              {isBusy ? "Retrying..." : "Retry"}
                            </button>
                          )}

                          {canCancel && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleCancelScheduled(item)
                              }
                              className="rounded-[10px] border border-sd-danger/35 bg-sd-danger/10 px-3 py-1.5 text-xs text-[#f7a3b7] hover:bg-sd-danger/20 disabled:opacity-50"
                            >
                              {isBusy ? "Cancelling..." : "Cancel"}
                            </button>
                          )}
                        </div>
                      )}

                    {isEditing && (
                      <div className="mt-3 space-y-3 border-t border-sd-border pt-3">
                        <textarea
                          value={editText}
                          onChange={(event) => {
                            setEditText(event.target.value);
                            setEditError("");
                          }}
                          rows={3}
                          maxLength={5000}
                          className="w-full resize-none rounded-[12px] border border-sd-border bg-sd-input px-3.5 py-2.5 text-sm text-sd-text outline-none transition-colors focus:border-sd-primary"
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="date"
                            value={editDate}
                            onChange={(event) => {
                              setEditDate(event.target.value);
                              setEditError("");
                            }}
                            className="w-full rounded-[12px] border border-sd-border bg-sd-input px-3.5 py-2.5 text-sm text-sd-text outline-none transition-colors focus:border-sd-primary"
                          />

                          <input
                            type="time"
                            value={editTime}
                            onChange={(event) => {
                              setEditTime(event.target.value);
                              setEditError("");
                            }}
                            className="w-full rounded-[12px] border border-sd-border bg-sd-input px-3.5 py-2.5 text-sm text-sd-text outline-none transition-colors focus:border-sd-primary"
                          />
                        </div>

                        {editError && (
                          <p className="text-xs text-sd-danger">
                            {editError}
                          </p>
                        )}

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={isSavingEdit}
                            onClick={handleCancelEdit}
                            className="rounded-[10px] bg-sd-raised px-3 py-1.5 text-xs font-medium text-sd-text hover:bg-sd-raised-hover disabled:opacity-50"
                          >
                            Cancel
                          </button>

                          <button
                            type="button"
                            disabled={isSavingEdit}
                            onClick={() => handleSaveEdit(item)}
                            className="sd-grad-primary rounded-[10px] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                          >
                            {isSavingEdit
                              ? "Saving..."
                              : "Save Changes"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </GlassSurface>
  );
}
