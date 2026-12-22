"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { notificationService } from "@/features/notifications/notification.service";
import { useAuthStore } from "@/stores/auth.store";

import { AppShell, PageHeader } from "@/components/layout/shell";
import { SearchInput } from "@/components/ui/search";
import { Btn } from "@/components/ui/btn";
import { ListRow } from "@/components/ui/list-row";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function NotificationsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const [items, count] = await Promise.all([
        notificationService.getNotifications(),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(Array.isArray(items) ? items : []);
      setUnreadCount(count || 0);
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load notifications");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
          cur.map((i) =>
            getId(i._id) === getId(n._id) ? { ...i, isRead: true } : i
          )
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
      <AppShell active="notifications" user={user}>
        <div className="flex min-w-0 flex-1 flex-col">
          <PageHeader
            title="Notifications"
            subtitle={
              unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                : "You're all caught up"
            }
            actions={
              unreadCount > 0 ? (
                <Btn variant="secondary" size="sm" onClick={handleMarkAllRead}>
                  Mark all read ({unreadCount})
                </Btn>
              ) : null
            }
          />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-4xl px-5 py-6">
              <GlassSurface variant="regular" className="relative overflow-hidden rounded-[22px] border border-sd-border/60 p-5 sd-grad-card">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ff8a7a]/25 blur-3xl"
                />
                <div className="relative flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl tracking-[0.03em] text-sd-text">
                      Activity
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-sd-muted">
                      Mentions, reactions and new messages from your
                      conversations.
                    </p>
                  </div>
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sd-grad-primary text-[var(--on-accent)] shadow-[0_10px_26px_rgba(255,138,122,0.32)]">
                    <Icon name="bell" size={22} />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex min-w-[20px] items-center justify-center rounded-full border-2 border-sd-panel bg-[#f0a6c6] px-1 text-[10px] font-bold leading-4 text-[#3a1630]">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </GlassSurface>

              <div className="mt-5 max-w-md">
                <SearchInput
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notifications"
                />
              </div>

              <div className="mt-5">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-border bg-sd-panel/60 px-6 py-16 text-sd-muted">
                    <div className="h-8 w-8 animate-pulse rounded-full sd-grad-primary" />
                    <p className="text-sm">Loading notifications…</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-danger/30 bg-sd-danger/5 px-6 py-16 text-center">
                    <p className="text-sm text-sd-danger">{error}</p>
                    <Btn variant="outline" size="sm" onClick={load}>
                      Retry
                    </Btn>
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-sd-border px-6 py-16 text-center text-sd-muted">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
                      <Icon name="bell" size={22} />
                    </span>
                    <p className="text-sm">
                      {query.trim()
                        ? "No notifications match your search."
                        : "No notifications yet."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {filtered.map((n) => {
                      const sender = n.sender || {};
                      return (
                        <ListRow
                          key={getId(n._id)}
                          avatar={sender.avatar?.url}
                          name={sender.name || "Unknown User"}
                          preview={n.text || ""}
                          time={
                            n.createdAt
                              ? new Date(n.createdAt).toLocaleString([], {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : ""
                          }
                          unread={n.isRead ? 0 : 1}
                          active={!n.isRead}
                          onSelect={() => handleMarkRead(n)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    </ToastProvider>
  );
}
