"use client";

import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";

export const ListRow = ({
  active = false,
  avatar,
  name = "Unknown User",
  preview,
  time,
  unread = 0,
  muted = false,
  pinned = false,
  favorite = false,
  onSelect,
  onMenu,
  children,
  className = "",
  ...props
}) => {
  const cls = cn(
    "flex w-full cursor-pointer items-center gap-3 rounded-[16px] border border-transparent px-3.5 py-3 text-left transition-all duration-150 hover:bg-sd-thread-hover",
    active && "sd-grad-thread border-sd-border",
    className
  );

  return (
    <div
      {...props}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter") onSelect?.();
      }}
      className={cls}
    >
      <Avatar src={avatar} name={name} size={44} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-1 truncate text-sm font-semibold text-sd-text">
            <span className="truncate">{name}</span>
            {pinned && (
              <span title="Pinned" className="shrink-0 text-xs text-sd-pink">
                📌
              </span>
            )}
            {muted && (
              <span title="Muted" className="shrink-0 text-xs text-sd-muted">
                🔕
              </span>
            )}
          </h2>
          {time && (
            <span className="shrink-0 text-[11px] text-sd-faint">{time}</span>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="min-w-0 flex-1 truncate text-xs text-sd-muted">
            {preview}
          </p>
          {unread > 0 && (
            <span
              title={`${unread} unread message${unread === 1 ? "" : "s"}`}
              className="flex min-w-[20px] shrink-0 items-center justify-center rounded-full sd-grad-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-[var(--on-accent)] shadow-[0_4px_10px_rgba(255,138,122,0.35)]"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </div>
      </div>

      {favorite && (
        <button
          aria-label={favorite ? "Remove from favourites" : "Add to favourites"}
          aria-pressed={favorite}
          className={cn(
            "shrink-0 rounded-full px-1.5 py-1 text-base",
            favorite ? "text-sd-pink" : "text-sd-raised"
          )}
        >
          {favorite ? "★" : "☆"}
        </button>
      )}

      {onMenu && (
        <button
          type="button"
          title="Conversation options"
          aria-label="Conversation options"
          className="shrink-0 rounded-full px-2 py-1 text-sd-muted hover:bg-sd-raised-hover hover:text-sd-text"
          onClick={(e) => {
            e.stopPropagation();
            onMenu();
          }}
        >
          ⋮
        </button>
      )}

      {children}
    </div>
  );
};

export default ListRow;
