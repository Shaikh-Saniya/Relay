"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { notificationService } from "@/features/notifications/notification.service";
import NotificationBadge from "./notification-badge";
import NotificationItem from "./notification-item";
import { Icon } from "@/components/ui/icons";

const PANEL_WIDTH = 360;
const VIEWPORT_MARGIN = 8;
const PANEL_MIN_HEIGHT = 180;
const PANEL_MAX_HEIGHT = 520;

export default function NotificationPanel({
  socket,
  onOpenConversation,
  variant = "header"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [panelPosition, setPanelPosition] = useState(null);
  const [mounted, setMounted] = useState(false);

  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const knownNotificationIdsRef = useRef(new Set());

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadNotifications = useCallback(() => {
    Promise.all([
      notificationService.getNotifications(),
      notificationService.getUnreadCount()
    ])
      .then(([items, count]) => {
        knownNotificationIdsRef.current = new Set(
          items.map((item) => item._id)
        );
        setNotifications(items);
        setUnreadCount(count);
        setError("");
      })
      .catch((loadError) => {
        setError(
          loadError.response?.data?.message ||
            "Unable to load notifications"
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const updatePanelPosition = useCallback(() => {
    if (typeof window === "undefined") return;

    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const width = Math.min(PANEL_WIDTH, viewportWidth - VIEWPORT_MARGIN * 2);

    // The rail sits on the left edge: open to the right of the trigger.
    // Anywhere else, open below/above and right-aligned with the trigger.
    let left;
    if (rect.left + rect.width / 2 < viewportWidth / 2) {
      left = rect.right + VIEWPORT_MARGIN;
    } else {
      left = rect.right - width;
    }
    left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(left, viewportWidth - width - VIEWPORT_MARGIN)
    );

    const spaceBelow = viewportHeight - rect.bottom - VIEWPORT_MARGIN * 2;
    const spaceAbove = rect.top - VIEWPORT_MARGIN * 2;
    const openBelow = spaceBelow >= PANEL_MIN_HEIGHT || spaceBelow >= spaceAbove;
    const available = openBelow ? spaceBelow : spaceAbove;
    const maxHeight = Math.max(
      PANEL_MIN_HEIGHT,
      Math.min(PANEL_MAX_HEIGHT, available)
    );

    const top = openBelow
      ? rect.bottom + VIEWPORT_MARGIN
      : Math.max(VIEWPORT_MARGIN, rect.top - VIEWPORT_MARGIN - maxHeight);

    setPanelPosition({
      left,
      top,
      width,
      maxHeight,
      minHeight: Math.min(PANEL_MIN_HEIGHT, maxHeight)
    });
  }, []);

  const loadAndPosition = useCallback(() => {
    updatePanelPosition();
    setIsLoading(true);
    loadNotifications();
  }, [updatePanelPosition, loadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      if (!notification?._id) return;

      if (knownNotificationIdsRef.current.has(notification._id)) {
        return;
      }

      knownNotificationIdsRef.current.add(notification._id);
      setNotifications((current) => [notification, ...current]);
      setUnreadCount((current) => current + 1);
    };

    socket.on("new-notification", handleNewNotification);

    return () => {
      socket.off("new-notification", handleNewNotification);
    };
  }, [socket]);

  useEffect(() => {
    if (!isOpen) return;

    updatePanelPosition();
    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, true);

    return () => {
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition, true);
    };
  }, [isOpen, updatePanelPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (triggerRef.current?.contains(event.target)) return;
      if (panelRef.current?.contains(event.target)) return;
      setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextIsOpen = !isOpen;

    if (nextIsOpen) {
      loadAndPosition();
    }

    setIsOpen(nextIsOpen);
  };

  const handleOpenNotification = async (notification) => {
    if (!notification.isRead) {
      try {
        await notificationService.markAsRead(notification._id);

        setNotifications((current) =>
          current.map((item) =>
            item._id === notification._id
              ? { ...item, isRead: true }
              : item
          )
        );
        setUnreadCount((current) => Math.max(current - 1, 0));
      } catch {
        // Keep the notification visible even if marking fails.
      }
    }

    setIsOpen(false);

    const conversationId =
      notification.conversation?._id || notification.conversation;

    if (conversationId && onOpenConversation) {
      onOpenConversation(conversationId.toString());
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch {
      setError("Unable to mark notifications as read");
    }
  };

  const panelStyle = panelPosition
    ? {
        position: "fixed",
        left: `${panelPosition.left}px`,
        top: `${panelPosition.top}px`,
        width: `${panelPosition.width}px`,
        minHeight: `${panelPosition.minHeight}px`,
        maxHeight: `${panelPosition.maxHeight}px`
      }
    : undefined;

  const triggerClassName =
    variant === "rail"
      ? "relative flex h-11 w-11 items-center justify-center overflow-visible rounded-[16px] text-[#b0a8c2] transition-all hover:bg-sd-raised-hover hover:text-sd-text"
      : variant === "mobile"
        ? "relative flex h-9 w-9 items-center justify-center overflow-visible rounded-[10px] text-sd-muted transition-colors hover:bg-sd-raised-hover hover:text-sd-text"
        : "relative flex h-10 w-10 items-center justify-center overflow-visible rounded-full text-sd-muted transition-colors hover:bg-sd-icon hover:text-sd-text min-h-[44px] min-w-[44px]";

  const panel =
    isOpen && mounted
      ? createPortal(
          <>
            <div
              onMouseDown={(event) => {
                if (panelRef.current?.contains(event.target)) return;
                setIsOpen(false);
              }}
              className="fixed inset-0 z-[9998] bg-black/30 backdrop-blur-sm"
              aria-hidden="true"
            />
            <div
              ref={panelRef}
              role="dialog"
              aria-label="Notifications"
              style={panelStyle}
              className="fixed z-[9999] flex w-[360px] max-w-[calc(100vw-16px)] flex-col overflow-hidden rounded-[16px] border border-sd-border bg-sd-panel shadow-[0_24px_60px_rgba(8,5,14,0.6)]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-sd-border/60 px-4 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-sd-text">
                  <Icon name="bell" size={15} className="text-sd-pink" />
                  Notifications
                </h2>

                <div className="flex items-center gap-3">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="rounded-full bg-sd-chip-active px-2.5 py-1 text-[10px] font-semibold text-sd-pink transition-colors hover:brightness-110 min-h-[44px]"
                    >
                      Mark all read
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close notifications"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-sd-muted transition-colors hover:bg-sd-icon hover:text-sd-text min-h-[44px] min-w-[44px]"
                  >
                    <Icon name="close" size={15} />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {isLoading ? (
                  <p className="p-4 text-sm text-sd-muted">Loading…</p>
                ) : error ? (
                  <p className="p-4 text-sm text-sd-danger">{error}</p>
                ) : notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Icon name="bell" size={32} className="text-sd-faint mb-2" />
                    <p className="text-sm text-sd-muted">No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <NotificationItem
                      key={notification._id}
                      notification={notification}
                      onOpen={handleOpenNotification}
                    />
                  ))
                )}
              </div>
            </div>
          </>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={triggerClassName}
      >
        <Icon name="bell" size={variant === "mobile" ? 18 : 20} />
        <NotificationBadge count={unreadCount} />
      </button>
      {panel}
    </>
  );
}
