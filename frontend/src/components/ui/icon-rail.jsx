"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Icon } from "./icons";
import { GlassSurface } from "./glass-surface";
import NotificationPanel from "@/components/notifications/notification-panel";

const NAV_ITEMS = [
  { key: "chats", label: "Chats", href: "/chat", icon: "chats" },
  { key: "calls", label: "Calls", href: "/calls", icon: "calls" },
  { key: "status", label: "Status", href: "/status", icon: "status" },
  { key: "groups", label: "Groups", href: "/groups", icon: "groups" },
  { key: "contacts", label: "Contacts", href: "/contacts", icon: "contacts" },
  { key: "archived", label: "Archived Chats", href: "/chat?archived=1", icon: "archive" },
  { key: "settings", label: "Settings", href: "/settings", icon: "settings" },
];

// Items that fit in the bottom mobile tab bar (5 max). The rest go under "More".
const MOBILE_PRIMARY = ["chats", "status", "groups", "contacts", "settings"];

export const IconRail = ({
  active,
  user,
  onItem,
  onProfile,
  socket,
  onOpenConversation,
  className = "",
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const railRef = useRef(null);
  const capsuleRef = useRef(null);

  const activeKey =
    active ||
    (pathname === "/chat"
      ? "chats"
      : pathname?.replace("/", "").split("/")[0] || "chats");

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Animate the sun capsule to the active icon.
  useEffect(() => {
    if (isMobile || !railRef.current || !capsuleRef.current) return;
    const buttons = railRef.current.querySelectorAll("button");
    const activeIndex = Array.from(buttons).findIndex((b) =>
      b.getAttribute("aria-current") === "page"
    );
    if (activeIndex < 0) return;
    const target = buttons[activeIndex];
    const capsule = capsuleRef.current;
    const rect = target.getBoundingClientRect();
    const railRect = railRef.current.getBoundingClientRect();
    capsule.style.transform = `translateY(${rect.top - railRect.top}px)`;
    capsule.style.width = `${rect.width}px`;
    capsule.style.height = `${rect.height}px`;
  }, [activeKey, isMobile]);

  const handleClick = (item) => () => {
    if (onItem?.(item.key) === false) return;
    setMoreOpen(false);
    if (item.key === "chats") router.push("/chat");
    else if (item.key === "archived") router.push("/chat?archived=1");
    else router.push(item.href);
  };

  const handleOpenNotificationConversation = (conversationId) => {
    if (onOpenConversation) {
      onOpenConversation(conversationId);
      return;
    }
    router.push(`/chat?conversation=${encodeURIComponent(conversationId)}`);
  };

  if (isMobile) {
    // Bottom glass tab bar
    const primaryItems = NAV_ITEMS.filter((i) => MOBILE_PRIMARY.includes(i.key));
    const moreItems = NAV_ITEMS.filter((i) => !MOBILE_PRIMARY.includes(i.key));

    return (
      <nav
        aria-label="Primary navigation"
        className={cn(
          "fixed bottom-4 left-4 right-4 z-40",
          className
        )}
      >
        <GlassSurface variant="regular" className="flex items-center justify-between px-3 py-2.5 rounded-[26px]">
          <div className="flex items-center gap-1">
            {primaryItems.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  onClick={handleClick(item)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-[10px] p-1.5 transition-colors",
                    isActive
                      ? "sd-sun-capsule text-sd-accent shadow-[0_0_0_1px_rgba(255,138,122,0.35)]"
                      : "text-sd-muted hover:bg-sd-raised-hover hover:text-sd-text"
                  )}
                >
                  <Icon name={item.icon} size={20} />
                  <span className="text-[10px] leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {moreItems.length > 0 && (
              <button
                type="button"
                title="More"
                aria-label="More"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((c) => !c)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-sd-muted transition-colors hover:bg-sd-raised-hover hover:text-sd-text"
              >
                <Icon name="more" size={18} />
              </button>
            )}

            <NotificationPanel
              socket={socket}
              onOpenConversation={handleOpenNotificationConversation}
              variant="mobile"
            />
          </div>

          <button
            type="button"
            title="Profile"
            aria-label="Profile"
            onClick={() => {
              if (onProfile) onProfile();
              else router.push("/settings");
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sd-border/60 bg-sd-raised text-lg font-semibold hover:border-sd-violet"
          >
            {user?.avatar?.url ? (
              <Avatar src={user.avatar.url} name={user?.name} size={36} />
            ) : (
              <Avatar name={user?.name || "U"} size={36} />
            )}
          </button>
        </GlassSurface>

        {moreOpen && (
          <div className="fixed bottom-20 left-4 right-4 z-50 flex justify-center">
            <GlassSurface variant="regular" className="flex flex-col gap-1 rounded-[20px] p-1.5 w-[220px] mx-auto">
              {moreItems.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={handleClick(item)}
                    className={cn(
                      "flex items-center gap-2 rounded-[12px] px-3 py-2 text-left text-sm transition-colors",
                      isActive
                        ? "sd-grad-active text-sd-accent"
                        : "text-sd-muted hover:bg-sd-raised-hover hover:text-sd-text"
                    )}
                  >
                    <Icon name={item.icon} size={16} className="shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                  </button>
                );
              })}
              <div className="border-t border-sd-border/50 my-1" />
                <button
                  type="button"
                  title="Profile"
                  onClick={() => {
                    setMoreOpen(false);
                    if (onProfile) onProfile();
                    else router.push("/settings");
                  }}
                  className="flex items-center gap-2 rounded-[12px] px-3 py-2 text-left text-sm text-sd-muted hover:bg-sd-raised-hover hover:text-sd-text"
                >
                  <Icon name="settings" size={16} className="shrink-0" />
                  <span className="flex-1 truncate">Profile</span>
                </button>
            </GlassSurface>
          </div>
        )}
      </nav>
    );
  }

  return (
    <nav
      ref={railRef}
      aria-label="Primary navigation"
      className={cn(
        "hidden md:flex flex-none shrink-0 flex-col items-center justify-between border-r border-sd-border/60 p-3 gap-2 rounded-[26px]",
        className
      )}
      style={{ width: 72 }}
    >
      <GlassSurface variant="regular" className="flex flex-col items-center justify-between gap-2 h-full w-full py-2">
        <div className="flex flex-col items-center gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                onClick={handleClick(item)}
                className={cn(
                  "relative flex h-11 w-11 items-center justify-center rounded-[16px] transition-all duration-200",
                  isActive
                    ? "text-sd-accent shadow-[0_0_0_1px_rgba(255,138,122,0.35)]"
                    : "text-[#b0a8c2] hover:bg-sd-raised-hover hover:text-sd-text"
                )}
              >
                {isActive && (
                  <div
                    ref={capsuleRef}
                    className="absolute inset-0 rounded-[16px] sd-sun-capsule -z-10 transition-all duration-200 ease-out"
                  />
                )}
                <Icon name={item.icon} size={20} />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2">
          <NotificationPanel
            socket={socket}
            onOpenConversation={handleOpenNotificationConversation}
            variant="rail"
          />

          <button
            type="button"
            title="Profile"
            aria-label="Profile"
            onClick={() => {
              if (onProfile) onProfile();
              else router.push("/settings");
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-sd-border/60 bg-sd-raised text-lg font-semibold hover:border-sd-violet"
          >
            {user?.avatar?.url ? (
              <Avatar src={user.avatar.url} name={user?.name} size={40} />
            ) : (
              <Avatar name={user?.name || "U"} size={40} />
            )}
          </button>
        </div>
      </GlassSurface>
    </nav>
  );
};

export default IconRail;
