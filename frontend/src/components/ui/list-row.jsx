"use client";

import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";

export const ListRow = ({
  active = false,
  avatar,
  name,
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
    "flex w-full cursor-pointer items-center gap-3 border-b px-5 py-4 text-left transition-colors hover:bg-sd-raised",
    active && "bg-sd-card",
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
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sd-icon text-lg font-semibold"
      >
        {avatar ? (
          <img src={avatar} alt={name} className="h-full w-full object-cover" />
        ) : (
          (name.charAt(0) || "U").toUpperCase()
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-1 truncate text-sm font-semibold">
            <span className="truncate">{name}</span>
            {muted && (
              <span title="Muted" className="shrink-0 text-xs text-sd-muted">
                🔕
              </span>
            )}
          </h2>
          {time && (
            <span className="shrink-0 text-xs text-sd-muted">
              {time}
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="min-w-0 flex-1 truncate text-xs text-sd-muted">
            {preview}
          </p>
          {unread > 0 && (
            <span
              title={`${unread} unread message${unread === 1 ? "" : "s"}`}
              className="shrink-0 rounded-full bg-sd-primary px-1.5 py-0.5 text-[10px] font-bold text-white leading-none"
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
          className="shrink-0 rounded-full px-1.5 py-1 text-base"
          style={{ color: favorite ? "#f0a6c6" : "#3a2e52" }}
        >
          {favorite ? "★" : "☆"}
        </button>
      )}

      {onMenu && (
        <button
          type="button"
          title="Conversation options"
          aria-label="Conversation options"
          className="shrink-0 rounded-full px-2 py-1 text-sd-muted hover:bg-sd-raised-hover hover:text-white"
          onClick={(e) => {
            e.stopPropagation();
            onMenu();
          }}
        >
          ⋮
        </button>
      )}
    </div>
  );
};

export default ListRow;
