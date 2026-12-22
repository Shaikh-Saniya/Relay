"use client";

import { useState } from "react";
import { chatService } from "@/features/chat/chat.service";
import { GlassSurface } from "@/components/ui/glass-surface";

const pad = (value) => String(value).padStart(2, "0");

const getLocalParts = (dateValue) => {
  const date = new Date(dateValue);

  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
      date.getDate()
    )}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`
  };
};

const formatScheduledDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString([], {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default function ScheduleMessageDialog({
  conversationId,
  conversationTitle,
  initialText,
  replyToId,
  onClose,
  onScheduled
}) {
  const [text, setText] = useState(initialText || "");
  const [dateValue, setDateValue] = useState(
    () => getLocalParts(new Date(Date.now() + 60 * 60 * 1000)).date
  );
  const [timeValue, setTimeValue] = useState(
    () => getLocalParts(new Date(Date.now() + 60 * 60 * 1000)).time
  );
  const [step, setStep] = useState("form");
  const [confirmedAt, setConfirmedAt] = useState(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const getSelectedDate = () => {
    if (!dateValue || !timeValue) return null;

    const [year, month, day] = dateValue.split("-").map(Number);
    const [hour, minute] = timeValue.split(":").map(Number);

    if (
      [year, month, day, hour, minute].some(
        (value) => !Number.isFinite(value)
      )
    ) {
      return null;
    }

    const date = new Date(year, month - 1, day, hour, minute, 0, 0);

    return Number.isNaN(date.getTime()) ? null : date;
  };

  const handleReview = (event) => {
    event.preventDefault();

    const trimmed = text.trim();

    if (!trimmed) {
      setError("Message cannot be empty");
      return;
    }

    if (trimmed.length > 5000) {
      setError("Message cannot exceed 5000 characters");
      return;
    }

    const selectedDate = getSelectedDate();

    if (!selectedDate) {
      setError("Choose a valid date and time");
      return;
    }

    if (selectedDate.getTime() <= Date.now()) {
      setError("Scheduled date and time must be in the future");
      return;
    }

    setError("");
    setConfirmedAt(selectedDate);
    setStep("confirm");
  };

  const handleConfirm = async () => {
    if (isSaving || !confirmedAt) return;

    if (confirmedAt.getTime() <= Date.now()) {
      setError("That time has passed. Choose a future date and time.");
      setStep("form");
      return;
    }

    let created = null;

    try {
      setIsSaving(true);
      setError("");

      created = await chatService.createScheduledMessage(
        conversationId,
        {
          text: text.trim(),
          scheduledAt: confirmedAt.toISOString(),
          ...(replyToId ? { replyTo: replyToId } : {})
        }
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to schedule message"
      );
      setStep("form");
    } finally {
      setIsSaving(false);
    }

    if (created) {
      onScheduled?.(created);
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
        aria-label="Schedule message"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-[20px] border border-sd-raised p-5 text-sd-text shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl tracking-[0.03em] text-sd-text">Schedule Message</h2>
            <p className="mt-0.5 text-xs text-sd-muted">
              {conversationTitle || "Conversation"}
            </p>
          </div>

          <button
            type="button"
            title="Close"
            onClick={onClose}
            disabled={isSaving}
            className="text-xl text-sd-muted hover:text-sd-text disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        {step === "confirm" && confirmedAt ? (
          <div className="space-y-4">
            <div className="sd-grad-card rounded-[14px] border border-sd-border p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-sd-muted">
                Message
              </p>
              <p className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm text-sd-text">
                {text.trim()}
              </p>
            </div>

            <div className="sd-grad-card rounded-[14px] border border-sd-border p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-sd-muted">
                Scheduled for
              </p>
              <p className="mt-1 text-sm font-medium text-sd-pink">
                {formatScheduledDate(confirmedAt)}
              </p>
              <p className="mt-1 text-[11px] text-sd-muted">
                Your device time. Delivered by the server at this time.
              </p>
            </div>

            {error && (
              <p className="text-sm text-sd-danger">{error}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setError("");
                  setStep("form");
                }}
                className="rounded-[11px] bg-sd-raised px-4 py-2 text-sm text-sd-text hover:bg-sd-raised-hover disabled:opacity-50"
              >
                Back
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirm}
                className="sd-grad-primary rounded-[11px] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(189,74,126,0.28)] hover:brightness-110 disabled:opacity-50"
              >
                {isSaving
                  ? "Scheduling..."
                  : "Confirm Schedule"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleReview} className="space-y-4">
            <div>
              <label
                htmlFor="schedule-message-text"
                className="mb-1.5 block text-xs text-sd-muted"
              >
                Message
              </label>
              <textarea
                id="schedule-message-text"
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setError("");
                }}
                rows={3}
                maxLength={5000}
                placeholder="Type a message to schedule"
                className="w-full resize-none rounded-lg border border-sd-border bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="schedule-date"
                  className="mb-1.5 block text-xs text-sd-muted"
                >
                  Date
                </label>
                <input
                  id="schedule-date"
                  type="date"
                  value={dateValue}
                  onChange={(event) => {
                    setDateValue(event.target.value);
                    setError("");
                  }}
                  className="w-full rounded-lg border border-sd-border bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="schedule-time"
                  className="mb-1.5 block text-xs text-sd-muted"
                >
                  Time
                </label>
                <input
                  id="schedule-time"
                  type="time"
                  value={timeValue}
                  onChange={(event) => {
                    setTimeValue(event.target.value);
                    setError("");
                  }}
                  className="w-full rounded-lg border border-sd-border bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
                />
              </div>
            </div>

            {error && <p className="text-sm text-sd-danger">{error}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[11px] bg-sd-raised px-4 py-2 text-sm text-sd-text hover:bg-sd-raised-hover"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="sd-grad-primary rounded-[11px] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(189,74,126,0.28)] hover:brightness-110"
              >
                Review &amp; Schedule
              </button>
            </div>
          </form>
        )}
      </div>
    </GlassSurface>
  );
}
