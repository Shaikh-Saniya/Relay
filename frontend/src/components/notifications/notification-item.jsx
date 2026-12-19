"use client";

const formatTime = (value) => {
  const date = new Date(value);

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
};

export default function NotificationItem({ notification, onOpen }) {
  const senderName = notification.sender?.name || "Someone";
  const isGroup = notification.conversation?.isGroup;

  const title = isGroup
    ? notification.conversation?.groupName || "Group"
    : senderName;

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={`flex w-full items-start gap-3 border-b border-[#252525] px-4 py-3 text-left hover:bg-[#1c1c1c] ${
        notification.isRead ? "" : "bg-[#161616]"
      }`}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#303030] text-sm font-semibold">
        {notification.sender?.avatar?.url ? (
          <img
            src={notification.sender.avatar.url}
            alt={senderName}
            className="h-full w-full object-cover"
          />
        ) : (
          senderName.charAt(0).toUpperCase()
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm font-semibold">
            {isGroup ? `👥 ${title}` : title}
          </p>
          <span className="shrink-0 text-[10px] text-gray-500">
            {formatTime(notification.createdAt)}
          </span>
        </div>

        <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-5 text-gray-400">
          {isGroup ? `${senderName}: ` : ""}
          {notification.text}
        </p>
      </div>

      {!notification.isRead && (
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-green-500" />
      )}
    </button>
  );
}
