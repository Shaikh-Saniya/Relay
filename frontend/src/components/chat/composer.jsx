"use client";

import { useState, useCallback } from "react";
import { Icon } from "@/components/ui/icons";
import VoiceRecorder from "@/components/chat/voice-recorder";
import MessagePicker from "@/components/chat/message-picker";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export const Composer = ({
  currentUserId,
  messageText,
  setMessageText,
  editingMessageId,
  isUploadingMedia,
  isSending,
  isSavingEdit,
  handleTextChange,
  handleSendMessage,
  handleFileSelection,
  handleCancelReply,
  handleCancelEdit,
  isEmojiOpen,
  setIsEmojiOpen,
  showVoiceRecorder,
  setShowVoiceRecorder,
  showScheduleDialog,
  setShowScheduleDialog,
  replyTarget,
  fileInputRef,
  messageInputRef,
  handleInsertEmoji,
  handleSendPickerMedia,
  onToggleVoiceRecorder,
  onSendVoiceFile,
}) => {
  const handleEmojiToggle = useCallback(() => {
    setIsEmojiOpen((prev) => !prev);
  }, [setIsEmojiOpen]);

  const handleVoiceSend = useCallback(
    (file) => {
      onSendVoiceFile?.(file);
      setShowVoiceRecorder(false);
    },
    [onSendVoiceFile, setShowVoiceRecorder]
  );

  return (
    <>
      {/* REPLY PREVIEW BAR */}
      {replyTarget && !editingMessageId && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-sd-border/60 bg-sd-panel px-4 py-2 backdrop-blur-sm">
          <div className="min-w-0 flex-1 border-l-2 border-sd-primary pl-3">
            <p className="truncate text-xs font-semibold text-sd-pink">
              Replying to{" "}
              {getId(replyTarget.sender) === currentUserId
                ? "yourself"
                : replyTarget.sender?.name || "message"}
            </p>
            <p className="truncate text-xs text-sd-muted">
              {replyTarget.deletedForEveryone
                ? "This message was deleted."
                : replyTarget.text?.trim()
                  ? replyTarget.text
                  : replyTarget.messageType === "image"
                    ? "📷 Photo"
                    : replyTarget.messageType === "video"
                      ? "🎥 Video"
                      : replyTarget.messageType === "audio"
                        ? "🎙 Voice message"
                        : replyTarget.messageType === "gif"
                          ? "🎞 GIF"
                          : replyTarget.messageType === "sticker"
                            ? "⭐ Sticker"
                            : "📎 Document"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancelReply}
            title="Cancel reply"
            className="shrink-0 text-sd-muted hover:text-sd-text min-h-[44px] min-w-[44px]"
          >
            ✕
          </button>
        </div>
      )}

      {/* EDITING BAR */}
      {editingMessageId && (
        <div className="flex shrink-0 items-center justify-between border-t border-sd-border/60 bg-sd-panel px-4 py-2 text-xs text-sd-muted backdrop-blur-sm">
          <span>Editing message</span>
          <button
            type="button"
            onClick={handleCancelEdit}
            className="text-sd-muted hover:text-sd-text min-h-[44px] min-w-[44px]"
          >
            Cancel
          </button>
        </div>
      )}

      {/* EMOJI / GIF / STICKER PICKER */}
      {isEmojiOpen && !editingMessageId && (
        <MessagePicker
          onInsertEmoji={handleInsertEmoji}
          onSendGif={(gif) => handleSendPickerMedia({ gif })}
          onSendSticker={(sticker) =>
            handleSendPickerMedia({ sticker })
          }
          onClose={() => setIsEmojiOpen(false)}
        />
      )}

      {/* VOICE RECORDER */}
      {showVoiceRecorder ? (
        <div className="shrink-0 border-t border-sd-border/60 bg-sd-rail p-4 backdrop-blur-sm">
          <VoiceRecorder
            isUploading={isUploadingMedia}
            onSend={handleVoiceSend}
            onCancel={() => setShowVoiceRecorder(false)}
          />
        </div>
      ) : (
        /* MESSAGE INPUT */
        <form
          onSubmit={handleSendMessage}
          className="sd-grad-panel flex shrink-0 items-center gap-2.5 border-t border-sd-border/60 p-3.5 sm:p-4 backdrop-blur-md"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={handleFileSelection}
          />

          {!editingMessageId && (
            <>
              <button
                type="button"
                title="Emoji, GIFs and stickers"
                onClick={handleEmojiToggle}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text min-h-[44px] min-w-[44px]"
              >
                <Icon name="emoji" size={19} />
              </button>

              <button
                type="button"
                title="Attach file"
                disabled={isUploadingMedia}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text disabled:opacity-50 min-h-[44px] min-w-[44px]"
              >
                <Icon name="attach" size={18} />
              </button>

              <button
                type="button"
                title="Record voice message"
                disabled={isUploadingMedia}
                onClick={onToggleVoiceRecorder}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text disabled:opacity-50 min-h-[44px] min-w-[44px]"
              >
                <Icon name="mic" size={18} />
              </button>
            </>
          )}

          <input
            ref={messageInputRef}
            value={messageText}
            onChange={handleTextChange}
            placeholder={
              editingMessageId ? "Edit message" : "Type a message"
            }
            maxLength={5000}
            className="min-w-0 flex-1 rounded-[14px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary"
          />

          {!editingMessageId && (
            <button
              type="button"
              title="Schedule this message"
              disabled={
                !messageText.trim() ||
                isSending ||
                isUploadingMedia
              }
              onClick={() => {
                setShowScheduleDialog(true);
              }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text disabled:opacity-50 min-h-[44px] min-w-[44px]"
            >
              <Icon name="calendar" size={18} />
            </button>
          )}

          <button
            type="submit"
            disabled={
              !messageText.trim() ||
              isSending ||
              isSavingEdit ||
              isUploadingMedia
            }
            className="sd-grad-primary flex h-11 shrink-0 items-center gap-2 rounded-[13px] px-5 text-sm font-semibold text-[var(--on-accent)] shadow-[0_8px_20px_rgba(255,138,122,0.28)] hover:brightness-110 disabled:opacity-50 min-h-[44px] min-w-[44px]"
          >
            {editingMessageId
              ? isSavingEdit
                ? "Saving..."
                : "Save"
              : isSending
                ? "Sending..."
                : "Send"}
          </button>
        </form>
      )}

      {isUploadingMedia && (
        <p className="border-t border-sd-border/60 bg-sd-rail px-4 py-2 text-xs text-sd-muted backdrop-blur-sm">
          Uploading media…
        </p>
      )}
    </>
  );
};
