"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { notificationService } from "@/features/notifications/notification.service";
import { useAuthStore } from "@/stores/auth.store";

import { SearchInput } from "@/components/ui/search";
import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { ToastProvider, useToast } from "@/components/ui/toast";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function NotificationsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast, setProviderRef } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  useEffect(() => {
    let active = true;

    Promise.all([
      notificationService.getNotifications(),
      notificationService.getUnreadCount(),
    ])
      .then(([items, count]) => {
        if (!active) return;
        setNotifications(Array.isArray(items) ? items : []);
        setUnreadCount(count);
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e.response?.data?.message || "Unable to load notifications");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = notifications.filter((n) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [n.sender?.name, n.text, n.conversation?.name || ""]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const handleMarkRead = async (n) => {
    if (!n.isRead) {
      try {
        await notificationService.markAsRead(getId(n._id));
        setNotifications((cur) =>
          cur.map((i) => (getId(i._id) === getId(n._id) ? { ...i, isRead: true } : i))
        );
        setUnreadCount((c) => Math.max(c - 1, 0));
        toast({ title: "Marked read" });
      } catch {
        toast({ title: "Unable to mark read", variant: "error" });
      }
    }
    const conversationId = n.conversation?._id || n.conversation;
    if (conversationId) {
      router.push(`/chat?conversation=${getId(conversationId)}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((cur) => cur.map((i) => ({ ...i, isRead: true })));
      setUnreadCount(0);
      toast({ title: "All marked read" });
    } catch {
      toast({ title: "Unable to mark all read", variant: "error" });
    }
  };

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-sd-bg text-sd-text">
        <aside className="hidden shrink-0 flex-col items-center justify-between border-r border-[#30274a] bg-sd-rail py-5 gap-2 md:flex" style={{ width: 64 }}>
          <div className="flex flex-col items-center gap-4">
            <button title="Chats" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☰</button>
            <button title="Calls" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☎</button>
            <button title="Status" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">◉</button>
            <button title="Groups" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">👥</button>
            <button title="Contacts" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">📇</button>
          </div>
          <button
            onClick={() => router.push("/profile")}
            title="Profile"
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-sd-raised text-lg font-semibold hover:border-sd-violet"
          >
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
          </button>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#30274a] px-5 bg-sd-rail">
            <h1 className="text-xl font-semibold font-display">Notifications</h1>
            {unreadCount > 0 && (
              <Btn variant="secondary" size="sm" onClick={handleMarkAllRead}>
                Mark all read ({unreadCount})
              </Btn>
            )}
          </header>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sd-muted">Loading notifications…</div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <p className="text-sd-danger">{error}</p>
                <Btn variant="outline" size="sm" onClick={load}>Retry</Btn>
              </div>
            ) : (
              <>
                <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notifications" />
                {filtered.length === 0 && (
                  <div className="mt-6 flex h-full flex-col items-center justify-center gap-2 text-sd-muted">
                    <p>No notifications yet.</p>
                  </div>
                )}
                {filtered.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {filtered.map((n) => {
                      const sender = n.sender || {};
                      const isRead = n.isRead;
                      return (
                        <ListRow
                          key={getId(n._id)}
                          avatar={sender.avatar?.url}
                          name={sender.name || "Unknown User"}
                          preview={n.text || ""}
                          time={n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                          unread={isRead ? 0 : 1}
                          active={false}
                          onSelect={() => handleMarkRead(n)}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
