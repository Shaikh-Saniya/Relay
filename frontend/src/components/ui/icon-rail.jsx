"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";

const ICONS = {
  chats: (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M4 5h16v12H9l-5 4z" />
    </svg>
  ),
  calls: (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
    </svg>
  ),
  status: (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  groups: (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <circle cx="9" cy="11" r="3" />
      <path d="M3 19c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 010 6M18 14c2 .6 3 2.5 3 5" />
    </svg>
  ),
  contacts: (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
};

export const IconRail = ({
  active = "chats",
  user,
  onItem,
  onProfile,
  className = "",
}) => {
  const [expanded, setExpanded] = useState(false);

  const items = [
    { key: "chats", label: "Chats", icon: ICONS.chats },
    { key: "calls", label: "Calls", icon: ICONS.calls },
    { key: "status", label: "Status", icon: ICONS.status },
    { key: "groups", label: "Groups", icon: ICONS.groups },
    { key: "contacts", label: "Contacts", icon: ICONS.contacts },
  ];

  const activeId = user?._id || user?.id;

  return (
    <nav
      className={cn(
        "flex-none shrink-0 flex-col items-center justify-between border-r border-sd-border bg-sd-rail py-5 gap-2 box-sizing border-box md:flex",
        className
      )}
      style={{ width: 64 }}
    >
      <div className="flex flex-col items-center gap-4">
        {items.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              title={item.label}
              aria-pressed={isActive}
              onClick={() => onItem?.(item.key)}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full transition-colors",
                isActive
                  ? "bg-sd-raised text-sd-pink"
                  : "text-sd-muted hover:bg-[#221b31] hover:text-sd-text"
              )}
            >
              {item.icon}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        title="Profile"
        onClick={onProfile}
        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-sd-raised text-lg font-semibold hover:border-sd-violet"
      >
        {user?.avatar?.url ? (
          <img
            src={user.avatar.url}
            alt="Profile"
            className="h-full w-full object-cover"
          />
        ) : (
          expanded
            ? (user?.name?.charAt(0) || "U").toUpperCase()
            : (
                <span className="text-[1px]">•</span>
              )
        )}
      </button>
    </nav>
  );
};

export default IconRail;
