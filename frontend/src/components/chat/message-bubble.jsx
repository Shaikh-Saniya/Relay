"use client";

import { useCallback } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icons";
import { ReactionPicker } from "@/components/chat/reaction-picker";
import MessageAttachment from "@/components/chat/message-attachment";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export const MessageBubble = ({
  message,
  currentUserId,
  isMine,
  isDeleted,
  isGroup,
  sender,
  highlightedMessageId,
  replyTo,
  reactions,
  myReaction,
  status,
  isPinned,
  editingMessageId,
  isSavingEdit,
  replyTarget,
  openMessageMenuId,
  setReactPickerMessageId,
  setOpenMessageMenuId,
  handleSelectReaction,
  handleStartReply,
  handleStartEdit,
  handleTogglePin,
  handleCopyMessage,
  handleDeleteForMe,
  handleDeleteForEveryone,
  handleDownloadMedia,
  downloadingMessageId,
  pinningMessageId,
  copiedMessageId,
  scrollToMessage,
  onMessageMouseEnter,
  onMessageMouseLeave,
}) => {
  const messageId = getId(message);
  const isHighlighted = highlightedMessageId === messageId;

  const reactionGroups = Object.values(
    reactions.reduce((groups, reaction) => {
      const existing = groups[reaction.emoji];
      if (existing) {
        existing.count += 1;
        if (getId(reaction.user) === currentUserId) {
          existing.mine = true;
        }
        return groups;
      }
      groups[reaction.emoji] = {
        emoji: reaction.emoji,
        count: 1,
        mine: getId(reaction.user) === currentUserId,
      };
      return groups;
    }, {})
  );

  const isStickerMessage =
    message.messageType === "sticker" && !isDeleted;
  const isMediaMessage =
    !isDeleted &&
    Boolean(message.messageType) &&
    message.messageType !== "text";
  const isPurpleBubble = isStickerMessage || isMediaMessage;
  const bubbleShape = isMine ? "rounded-br-md" : "rounded-bl-md";

  const replyPreviewText = replyTo
    ? replyTo.deletedForEveryone
      ? "This message was deleted."
      : replyTo.text?.trim()
        ? replyTo.text
        : replyTo.messageType === "image"
          ? "📷 Photo"
          : replyTo.messageType === "video"
            ? "🎥 Video"
            : replyTo.messageType === "audio"
              ? "🎙 Voice message"
              : replyTo.messageType === "gif"
                ? "🎞 GIF"
                : replyTo.messageType === "sticker"
                  ? "⭐ Sticker"
                  : "📎 Document"
    : "";

  const handleMenuToggle = () => {
    setReactPickerMessageId(null);
    setOpenMessageMenuId((current) =>
      current === messageId ? null : messageId
    );
  };

  return (
    <div
      key={messageId}
      data-message-id={messageId}
      className={`group mb-3 flex flex-col rounded-lg ${
        isMine ? "items-end" : "items-start"
      } ${
        isHighlighted ? "bg-sd-primary/10 ring-1 ring-sd-primary/60" : ""
      }`}
      onMouseEnter={onMessageMouseEnter}
      onMouseLeave={onMessageMouseLeave}
    >
      <div
        className={`max-w-[78%] text-sm ${
          isPurpleBubble
            ? `rounded-[18px] ${
                isStickerMessage ? "p-2.5" : "px-4 py-2.5"
              } shadow-[0_2px_12px_rgba(8,5,14,0.2)] sd-grad-bubble-media text-white ${bubbleShape}`
            : `rounded-[18px] px-4 py-2.5 shadow-[0_2px_12px_rgba(8,5,14,0.2)] ${bubbleShape} ${
                isMine
                  ? "sd-grad-bubble-out text-white"
                  : "sd-grad-bubble-in text-sd-text"
              }`
        } ${
          isHighlighted ? "ring-2 ring-sd-pink" : ""
        }`}
      >
        {isGroup && !isMine && !isDeleted && (
          <p className="mb-1 text-xs font-semibold text-white/90">
            {sender?.name || "Group Member"}
          </p>
        )}

        {!isDeleted && message.isPinned && (
          <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-white/85">
            📌 Pinned
          </p>
        )}

        {replyTo && !isDeleted && (
          <button
            type="button"
            onClick={() => scrollToMessage(getId(replyTo))}
            className={`mb-1.5 block w-full rounded-[8px] border-l-2 px-2.5 py-1.5 text-left ${
              isPurpleBubble
                ? "border-white/60 bg-black/20"
                : "border-sd-pink bg-[#15111f]/35"
            }`}
          >
            <p className={`truncate text-[11px] font-semibold ${
              isPurpleBubble ? "text-white" : "text-sd-pink"
            }`}>
              {getId(replyTo.sender) === currentUserId
                ? "You"
                : replyTo.sender?.name || "Member"}
            </p>
            <p className={`truncate text-[11px] ${
              isPurpleBubble ? "text-white/75" : "text-sd-muted"
            }`}>
              {replyPreviewText}
            </p>
          </button>
        )}

        {isDeleted ? (
          <p className="italic text-sd-muted">This message was deleted.</p>
        ) : (
          <>
            {message.messageType &&
              message.messageType !== "text" &&
              message.attachment && (
                <MessageAttachment
                  message={message}
                  onDownload={handleDownloadMedia}
                  downloading={downloadingMessageId === messageId}
                  isMine={isMine}
                />
              )}

            {message.text && (
              <p className="whitespace-pre-wrap break-words">
                {message.text}
              </p>
            )}
          </>
        )}

        <div
          className={`mt-1 flex items-center justify-end gap-2 text-[10px] ${
            isPurpleBubble ? "text-white/70" : "text-sd-muted"
          }`}
        >
          {message.editedAt && !isDeleted && (
            <span className={`italic ${
              isPurpleBubble ? "text-white/70" : "text-sd-muted"
            }`}>Edited</span>
          )}

          <span>{formatTime(message.createdAt)}</span>

          {isMine && !isDeleted && (
            <span
              title={
                status === "read"
                  ? "Seen"
                  : status === "delivered"
                    ? "Delivered"
                    : "Sent"
              }
              className={
                status === "read"
                  ? isPurpleBubble
                    ? "text-white"
                    : "text-sd-pink"
                  : isPurpleBubble
                    ? "text-white/70"
                    : "text-sd-muted"
              }
            >
              {status === "sent" ? "✓" : "✓✓"}
            </span>
          )}
        </div>
      </div>

      {reactionGroups.length > 0 && (
        <div
          className={`mt-1 flex max-w-[75%] flex-wrap gap-1 ${
            isMine ? "justify-end" : "justify-start"
          }`}
        >
          {reactionGroups.map((group) => (
            <button
              key={group.emoji}
              type="button"
              title={
                group.mine ? "Remove your reaction" : "React with this emoji"
              }
              onClick={() => handleSelectReaction(message, group.emoji)}
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                group.mine
                  ? "sd-grad-chip ring-1 ring-sd-pink/40"
                  : "bg-sd-bubble-in text-sd-text hover:bg-sd-icon-hover"
              }`}
            >
              <span>{group.emoji}</span>
              {group.count > 1 && <span>{group.count}</span>}
            </button>
          ))}
        </div>
      )}

      {!isDeleted && (
        <div
          className={`relative mt-1 flex items-center gap-2 text-[11px] text-sd-muted ${
            isMine ? "justify-end" : "justify-start"
          }`}
        >
          <div className="relative">
            <button
              type="button"
              title="Message actions"
              aria-label="Message actions"
              aria-haspopup="menu"
              aria-expanded={openMessageMenuId === messageId}
              onClick={handleMenuToggle}
              className="rounded-full px-1.5 py-0.5 leading-none text-sd-faint opacity-70 transition-all hover:bg-sd-icon hover:text-sd-text hover:opacity-100 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
            >
              ⋮
            </button>

            {openMessageMenuId === messageId && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setOpenMessageMenuId(null)}
                />

                <div
                  role="menu"
                  className={`absolute bottom-full z-30 mb-1 w-44 rounded-lg border border-sd-border bg-sd-input py-1 text-left text-xs text-sd-muted shadow-2xl ${
                    isMine ? "right-0" : "left-0"
                  }`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMessageMenuId(null);
                      handleStartReply(message);
                    }}
                    className="block w-full px-4 py-2 text-left hover:bg-sd-bubble-in-hover"
                  >
                    Reply
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMessageMenuId(null);
                      setReactPickerMessageId(messageId);
                    }}
                    className="block w-full px-4 py-2 text-left hover:bg-sd-bubble-in-hover"
                  >
                    React
                  </button>

                  {isMine && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMessageMenuId(null);
                        handleStartEdit(message);
                      }}
                      className="block w-full px-4 py-2 text-left hover:bg-sd-bubble-in-hover"
                    >
                      Edit
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    disabled={pinningMessageId === messageId}
                    onClick={() => handleTogglePin(message)}
                    className="block w-full px-4 py-2 text-left hover:bg-sd-bubble-in-hover disabled:opacity-50"
                  >
                    {pinningMessageId === messageId
                      ? message.isPinned
                        ? "Unpinning..."
                        : "Pinning..."
                      : message.isPinned
                        ? "Unpin Message"
                        : "Pin Message"}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleCopyMessage(message)}
                    className="block w-full px-4 py-2 text-left hover:bg-sd-bubble-in-hover"
                  >
                    {copiedMessageId === messageId ? "Copied ✓" : "Copy"}
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenMessageMenuId(null);
                      handleDeleteForMe(message);
                    }}
                    className="block w-full px-4 py-2 text-left hover:bg-sd-bubble-in-hover"
                  >
                    Delete for me
                  </button>

                  {isMine && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMessageMenuId(null);
                        handleDeleteForEveryone(message);
                      }}
                      className="block w-full px-4 py-2 text-left text-sd-danger hover:bg-sd-bubble-in-hover"
                    >
                      Delete for everyone
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
