"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";

import { AppShell, PageHeader } from "@/components/layout/shell";
import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { GlassSurface } from "@/components/ui/glass-surface";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function SharedMediaPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast } = useToast();

  const conversationId =
    searchParams.get("conversation") || pathname.split("/").pop() || "";

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("media");
  const [downloadingId, setDownloadingId] = useState(null);

  const TABS = [
    { id: "media", label: "Media", icon: "image" },
    { id: "documents", label: "Documents", icon: "file" },
    { id: "links", label: "Links", icon: "share" },
  ];

  useEffect(() => {
    let active = true;

    if (!conversationId) {
      const timer = setTimeout(() => {
        if (!active) return;
        setError("Missing conversation");
        setIsLoading(false);
      }, 0);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }

    chatService
      .getMessages(conversationId, 1)
      .then((result) => {
        if (!active) return;
        const msgs = Array.isArray(result.messages) ? result.messages : [];
        setMessages(msgs);
        setError("");

        if (result.conversation) {
          setConversation(result.conversation);
        }
      })
      .catch((e) => {
        if (!active) return;
        setError(e.response?.data?.message || "Unable to load shared media");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId]);

  const filteredMessages = messages.filter(
    (m) => m.attachment && !m.deletedForEveryone
  );

  const tabItems = {
    media: filteredMessages.filter(
      (m) =>
        m.messageType === "image" ||
        m.messageType === "video" ||
        m.messageType === "audio"
    ),
    documents: filteredMessages.filter((m) => m.messageType === "document"),
    links: filteredMessages.filter(
      (m) => m.messageType === "text" && m.text && /^https?:\/\//.test(m.text.trim())
    ),
  };

  const handleDownload = async (message) => {
    if (!message.attachment?.url) return;
    setDownloadingId(getId(message._id));
    try {
      await chatService.downloadChatAttachment(
        conversationId,
        getId(message._id)
      );
      toast({
        title: "Downloaded",
        description: message.attachment.fileName || "File saved.",
      });
    } catch {
      toast({ title: "Download failed", variant: "error" });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenMedia = (message) => {
    router.push(
      `/media-viewer?conversation=${conversationId}&message=${getId(message._id)}`
    );
  };

  const handleOpenConversation = () => {
    router.push(`/chat?conversation=${conversationId}`);
  };

  if (isLoading) {
    return (
      <main className="sd-page-bg flex min-h-screen items-center justify-center text-sd-text">
        <div className="flex flex-col items-center gap-3">
          <div className="sd-grad-avatar h-10 w-10 animate-pulse rounded-full" />
          <p className="text-sm text-sd-muted">Loading shared media…</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="sd-page-bg flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-sd-text">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
          <Icon name="archive" size={22} />
        </span>
        <p className="text-sm text-sd-danger">{error}</p>
        <Btn variant="outline" size="sm" onClick={() => router.push("/chat")}>
          Back to chats
        </Btn>
      </main>
    );
  }

  const items = tabItems[activeTab] || [];
  const otherParticipant =
    (conversation?.participants || []).find(
      (p) => getId(p) !== currentUserId
    ) || {};
  const title = conversation?.isGroup
    ? conversation?.groupName || "Group"
    : otherParticipant.name || "Unknown User";

  return (
    <ToastProvider>
      <AppShell active="chats" user={user}>
        <div className="flex min-w-0 flex-1 flex-col">
          <PageHeader
            title="Shared media"
            subtitle={`${title} · ${messages.length} message${messages.length === 1 ? "" : "s"} loaded`}
            actions={
              <Btn variant="secondary" size="sm" onClick={handleOpenConversation}>
                <Icon name="arrowLeft" size={15} />
                Back to chat
              </Btn>
            }
          />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-4xl px-5 py-6">
              <GlassSurface variant="regular" className="relative overflow-hidden rounded-[22px] border border-sd-border/60 p-5 sd-grad-card">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#6b51a8]/30 blur-3xl"
                />
                <div className="relative flex flex-wrap items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="sd-grad-ring rounded-full p-[2.5px]">
                      <Avatar
                        src={
                          conversation?.isGroup
                            ? conversation?.groupImage
                            : otherParticipant.avatar?.url
                        }
                        name={title}
                        size={56}
                        className="border-2 border-sd-panel"
                      />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sd-pink">
                      Shared with
                    </p>
                    <h2 className="truncate font-display text-2xl tracking-[0.03em] text-sd-text">
                      {title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-sd-muted">
                      Photos, videos, documents and links from this chat.
                    </p>
                  </div>
                </div>
              </GlassSurface>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const count = (tabItems[tab.id] || []).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-pressed={isActive}
                      className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-all min-h-[44px] ${
                        isActive
                          ? "sd-grad-primary text-[var(--on-accent)] shadow-[0_6px_16px_rgba(255,138,122,0.28)]"
                          : "bg-sd-icon text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
                      }`}
                    >
                      <Icon name={tab.icon} size={14} />
                      {tab.label}
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                          isActive
                            ? "bg-white/20 text-[var(--on-accent)]"
                            : "bg-sd-card text-sd-faint"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-sd-border px-6 py-16 text-center text-sd-muted">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
                      <Icon name={TABS.find((t) => t.id === activeTab)?.icon} size={22} />
                    </span>
                    <p className="text-sm">No {activeTab} shared yet.</p>
                    {activeTab === "media" && (
                      <Btn variant="outline" size="sm" onClick={handleOpenConversation}>
                        Start a conversation
                      </Btn>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((message) => {
                      const attachment = message.attachment;
                      const sender = message.sender || {};
                      const isMine = getId(sender) === currentUserId;
                      const isDownloading = downloadingId === getId(message._id);
                      const sizeLabel = attachment?.size
                        ? `${(attachment.size / (1024 * 1024)).toFixed(2)} MB`
                        : "";

                      return (
                        <div
                          key={getId(message._id)}
                          className="sd-grad-card rounded-[18px] border border-sd-border p-4 transition-colors hover:border-sd-violet/70 min-h-[44px]"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Avatar
                                src={sender.avatar?.url}
                                name={sender.name || "U"}
                                size={34}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="flex items-center gap-2 truncate text-xs font-semibold text-sd-text">
                                  {sender.name || "Unknown User"}
                                  {isMine && (
                                    <span className="shrink-0 rounded-full bg-sd-chip-active px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sd-pink">
                                      You
                                    </span>
                                  )}
                                </p>
                                <p className="truncate text-[10px] text-sd-faint">
                                  {message.createdAt
                                    ? new Date(message.createdAt).toLocaleString(
                                        [],
                                        {
                                          month: "short",
                                          day: "numeric",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        }
                                      )
                                    : ""}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {attachment?.url && (
                                <>
                                  <Btn
                                    variant="outline"
                                    size="sm"
                                    title="Open"
                                    onClick={() => handleOpenMedia(message)}
                                  >
                                    Open
                                  </Btn>
                                  <Btn
                                    variant="secondary"
                                    size="sm"
                                    title="Download"
                                    onClick={() => handleDownload(message)}
                                    disabled={isDownloading}
                                  >
                                    <Icon name="download" size={14} />
                                    <span className="hidden sm:inline">
                                      {isDownloading ? "Saving…" : "Save"}
                                    </span>
                                  </Btn>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 min-w-0 rounded-[13px] border border-sd-border bg-sd-input/60 px-3.5 py-2.5">
                            {activeTab === "links" ? (
                              <a
                                href={message.text.trim()}
                                target="_blank"
                                rel="noreferrer"
                                className="block truncate text-sm text-sd-pink underline-offset-2 hover:underline"
                              >
                                {message.text.trim()}
                              </a>
                            ) : (
                              <>
                                <p className="truncate text-sm font-medium text-sd-text">
                                  {attachment?.fileName || "Untitled"}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-sd-muted">
                                  {[attachment?.mimeType, sizeLabel]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              </>
                            )}
                          </div>
                        </div>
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
