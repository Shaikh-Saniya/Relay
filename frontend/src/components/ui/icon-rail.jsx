"use client";

import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Icon } from "./icons";

const NAV_ITEMS = [
  { key: "chats", label: "Chats", href: "/chat", icon: "chats" },
  { key: "calls", label: "Calls", href: "/calls", icon: "calls" },
  { key: "status", label: "Status", href: "/status", icon: "status" },
  { key: "groups", label: "Groups", href: "/groups", icon: "groups" },
  { key: "contacts", label: "Contacts", href: "/contacts", icon: "contacts" },
  { key: "archived", label: "Archived Chats", href: "/chat?archived=1", icon: "archive" },
  { key: "settings", label: "Settings", href: "/settings", icon: "settings" },
];

export const IconRail = ({
  active,
  user,
  onItem,
  onProfile,
  className = "",
}) => {
  const router = useRouter();
  const pathname = usePathname();

  const activeKey =
    active ||
    (pathname === "/chat"
      ? "chats"
      : pathname?.replace("/", "").split("/")[0] || "chats");

  return (
    <nav
      aria-label="Primary navigation"
      className={cn(
        "hidden md:flex flex-none shrink-0 flex-col items-center justify-between border-r border-sd-border sd-grad-header py-4 gap-2",
        className
      )}
      style={{ width: 64 }}
    >
      <div className="flex flex-col items-center gap-2">
        {NAV_ITEMS.map((item) => {
          const isActive = activeKey === item.key;
          const handleClick = () => {
            if (onItem?.(item.key) === false) return;
            if (item.key === "chats") router.push("/chat");
            else if (item.key === "archived") router.push("/chat?archived=1");
            else router.push(item.href);
          };

          return (
            <button
              key={item.key}
              type="button"
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              onClick={handleClick}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-[14px] transition-all duration-150",
                isActive
                  ? "sd-grad-nav-active shadow-[inset_0_0_0_1px_rgba(240,166,198,0.14)]"
                  : "text-[#b0a8c2] hover:bg-sd-icon hover:text-sd-text"
              )}
            >
              <Icon name={item.icon} size={20} />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        title="Profile"
        aria-label="Profile"
        onClick={() => {
          if (onProfile) onProfile();
          else router.push("/profile");
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-sd-border bg-sd-raised text-lg font-semibold hover:border-sd-violet"
      >
        {user?.avatar?.url ? (
          <Avatar src={user.avatar.url} name={user?.name} size={40} />
        ) : (
          <Avatar name={user?.name || "U"} size={40} />
        )}
      </button>
    </nav>
  );
};

export default IconRail;
