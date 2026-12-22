"use client";

import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";

const formatTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function NotificationItem({ notification, onOpen }) {
  const senderName = notification.sender?.name || "Someone";
  const isGroup = notification.conversation?.isGroup;

  const title = isGroup
    ? notification.conversation?.groupName || "Group"
    : senderName;

  const unread = !notification.isRead;

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={`flex w-full items-start gap-3 border-b border-sd-border/60 px-4 py-3 text-left transition-colors hover:bg-sd-thread-hover min-h-[44px] ${
        unread ? "sd-grad-thread" : "bg-transparent"
      }`}
    >
      <div className="relative shrink-0">
        <Avatar src={notification.sender?.avatar?.url} name={senderName} size={38} />
        {isGroup && (
          <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-sd-rail bg-sd-icon text-sd-pink">
            <Icon name="groups" size={10} />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-sd-text">
            {title}
          </p>
          <span className="shrink-0 text-[10px] text-sd-faint">
            {formatTime(notification.createdAt)}
          </span>
        </div>

        <p className="mt-0.5 line-clamp-2 whitespace-pre-wrap break-words text-xs leading-5 text-sd-muted">
          {isGroup ? `${senderName}: ` : ""}
          {notification.text}
        </p>
      </div>

      {unread && (
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#f0a6c6] shadow-[0_0_8px_rgba(240,166,198,0.7)]" />
      )}
    </button>
  );
}
