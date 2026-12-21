"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { notificationService } from "@/features/notifications/notification.service";
import NotificationBadge from "./notification-badge";
import NotificationItem from "./notification-item";
import { Icon } from "@/components/ui/icons";

const PANEL_MAX_WIDTH = 340;
const VIEWPORT_MARGIN = 8;

export default function NotificationPanel({
  socket,
  onOpenConversation
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [panelPosition, setPanelPosition] = useState(null);

  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const knownNotificationIdsRef = useRef(new Set());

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
    const width = Math.min(
      PANEL_MAX_WIDTH,
      window.innerWidth - VIEWPORT_MARGIN * 2
    );
    const maxTop = Math.max(
      VIEWPORT_MARGIN,
      window.innerHeight - 260
    );
    const top = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.bottom + VIEWPORT_MARGIN),
      maxTop
    );
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.right - width),
      window.innerWidth - width - VIEWPORT_MARGIN
    );
    const maxHeight = Math.max(
      0,
      window.innerHeight - top - VIEWPORT_MARGIN
    );

    setPanelPosition({ left, top, width, maxHeight });
  }, []);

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

    return () => {
      window.removeEventListener("resize", updatePanelPosition);
    };
  }, [isOpen, updatePanelPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextIsOpen = !isOpen;

    if (nextIsOpen) {
      updatePanelPosition();
      setIsLoading(true);
      loadNotifications();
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
        maxHeight: `${panelPosition.maxHeight}px`
      }
    : undefined;

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        title="Notifications"
        onClick={handleToggle}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-sd-muted transition-colors hover:bg-sd-icon hover:text-sd-text"
      >
        <Icon name="bell" size={19} />
        <NotificationBadge count={unreadCount} />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications"
          style={panelStyle}
          className="fixed z-50 flex max-h-[70vh] w-[340px] max-w-[calc(100vw-16px)] flex-col overflow-hidden rounded-[18px] border border-sd-border sd-grad-panel shadow-[0_24px_60px_rgba(8,5,14,0.55)]"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-sd-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-sd-text">
              <Icon name="bell" size={15} className="text-sd-pink" />
              Notifications
            </h2>

            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="rounded-full bg-sd-chip-active px-2.5 py-1 text-[10px] font-semibold text-sd-pink transition-colors hover:brightness-110"
                >
                  Mark all read
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                className="flex h-7 w-7 items-center justify-center rounded-full text-sd-muted transition-colors hover:bg-sd-icon hover:text-sd-text"
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {isLoading ? (
              <p className="p-4 text-sm text-sd-muted">Loading...</p>
            ) : error ? (
              <p className="p-4 text-sm text-sd-danger">{error}</p>
            ) : notifications.length === 0 ? (
              <p className="p-4 text-sm text-sd-muted">
                No notifications yet
              </p>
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
      )}
    </div>
  );
}
