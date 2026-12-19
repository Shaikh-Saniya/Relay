"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { notificationService } from "@/features/notifications/notification.service";
import NotificationBadge from "./notification-badge";
import NotificationItem from "./notification-item";

export default function NotificationPanel({
  socket,
  onOpenConversation
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const panelRef = useRef(null);

  const loadNotifications = useCallback(() => {
    Promise.all([
      notificationService.getNotifications(),
      notificationService.getUnreadCount()
    ])
      .then(([items, count]) => {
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

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setNotifications((current) =>
        current.some((item) => item._id === notification._id)
          ? current
          : [notification, ...current]
      );
      setUnreadCount((current) => current + 1);
    };

    socket.on("new-notification", handleNewNotification);

    return () => {
      socket.off("new-notification", handleNewNotification);
    };
  }, [socket]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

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

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        title="Notifications"
        onClick={() => {
          setIsOpen((current) => !current);

          if (!isOpen) {
            setIsLoading(true);
            loadNotifications();
          }
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-xl text-gray-400 hover:bg-[#252525] hover:text-white"
      >
        🔔
        <NotificationBadge count={unreadCount} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-12 z-40 flex max-h-[70vh] w-[340px] flex-col overflow-hidden rounded-xl border border-[#333333] bg-[#151515] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#252525] px-4 py-3">
            <h2 className="text-sm font-semibold">Notifications</h2>

            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs text-green-400 hover:text-green-300"
                >
                  Mark all read
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <p className="p-4 text-sm text-gray-500">Loading...</p>
            ) : error ? (
              <p className="p-4 text-sm text-red-400">{error}</p>
            ) : notifications.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">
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
