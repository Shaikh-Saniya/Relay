"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";

import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { ToastProvider, useToast } from "@/components/ui/toast";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function SharedMediaPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast, setProviderRef } = useToast();

  const conversationId = searchParams.get("conversation") || pathname.split("/").pop() || "";

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("media");
  const [downloadingId, setDownloadingId] = useState(null);

  const TABS = [
    { id: "media", label: "Media", icon: "🖼" },
    { id: "documents", label: "Documents", icon: "📄" },
    { id: "links", label: "Links", icon: "🔗" }
  ];

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  useEffect(() => {
    let active = true;

    if (!conversationId) {
      setTimeout(() => {
        setError("Missing conversation");
        setIsLoading(false);
      }, 0);
      return;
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

  const filteredMessages = messages.filter((m) => m.attachment && !m.deletedForEveryone);

  const tabItems = {
    media: filteredMessages.filter((m) => m.messageType === "image" || m.messageType === "video" || m.messageType === "audio"),
    documents: filteredMessages.filter((m) => m.messageType === "document"),
    links: filteredMessages.filter((m) => m.messageType === "text" && m.text && /^https?:\/\//.test(m.text.trim()))
  };

  const handleDownload = async (message) => {
    if (!message.attachment?.url) return;
    setDownloadingId(getId(message._id));
    try {
      await chatService.downloadChatAttachment(conversationId, getId(message._id));
      toast({ title: "Downloaded", description: message.attachment.fileName || "File saved." });
    } catch {
      toast({ title: "Download failed", variant: "error" });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenMedia = (message) => {
    router.push(`/media-viewer?conversation=${conversationId}&message=${getId(message._id)}`);
  };

  const handleOpenConversation = () => {
    router.push(`/chat?conversation=${conversationId}`);
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-sd-bg text-sd-text">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-sd-raised animate-pulse" />
          <p className="text-sm text-sd-muted">Loading shared media…</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-sd-bg text-sd-text">
        <p className="text-sd-danger">{error}</p>
        <Btn variant="outline" size="sm" onClick={handleOpenConversation}>Back to conversation</Btn>
      </main>
    );
  }

  const items = tabItems[activeTab] || [];
  const otherParticipant = (conversation?.participants || []).find(
    (p) => getId(p) !== currentUserId
  ) || {};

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
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={handleOpenConversation}
                className="text-xl text-sd-muted hover:text-sd-text"
              >
                ←
              </button>
              <Avatar src={otherParticipant.avatar?.url} name={otherParticipant.name} size={36} />
              <div className="min-w-0 flex-1">
                <h1 className="text-sm font-semibold text-sd-text truncate">
                  {conversation?.isGroup ? conversation?.groupName || "Group" : otherParticipant.name || "Unknown User"}
                </h1>
                <p className="text-[11px] text-sd-muted">Shared media and files</p>
              </div>
            </div>

            <div className="flex gap-1">
              {TABS.map((tab) => (
                <Btn
                  key={tab.id}
                  variant={activeTab === tab.id ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.icon} {tab.label}
                </Btn>
              ))}
            </div>
          </header>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {items.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-sd-muted">
                <span className="text-2xl">{activeTab === "media" ? "🖼" : activeTab === "documents" ? "📄" : "🔗"}</span>
                <p>No {activeTab} shared yet.</p>
                {activeTab === "media" && (
                  <Btn variant="outline" size="sm" onClick={handleOpenConversation}>
                    Start a conversation
                  </Btn>
                )}
              </div>
            )}

            {items.length > 0 && (
              <div className="space-y-3">
                {items.map((message) => {
                  const attachment = message.attachment;
                  const sender = message.sender || {};
                  const isMine = getId(sender) === currentUserId;
                  const sizeLabel = attachment.size ? `${(attachment.size / (1024 * 1024)).toFixed(2)} MB` : "";
                  return (
                    <div
                      key={getId(message._id)}
                      className="rounded-lg border border-[#2c2440] bg-sd-card p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar src={sender.avatar?.url} name={sender.name} size={32} />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-sd-text truncate">{sender.name || "Unknown User"}</p>
                            <p className="text-[10px] text-sd-muted truncate">
                              {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                            </p>
                          </div>
                          {!isMine && (
                            <span className="text-[10px] text-sd-violet">{isMine ? "You" : ""}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Btn
                            asChild
                            variant="outline"
                            size="sm"
                            title="Open"
                            onClick={() => handleOpenMedia(message)}
                          >
                            <button>Open</button>
                          </Btn>
                          <Btn
                            asChild
                            variant="outline"
                            size="sm"
                            title="Download"
                            onClick={() => handleDownload(message)}
                            disabled={downloadingId === getId(message._id)}
                          >
                            <button>{downloadingId === getId(message._id) ? "↓…" : "↓"}</button>
                          </Btn>
                        </div>
                      </div>

                      <div className="mt-2 min-w-0">
                        <p className="text-sm text-sd-text truncate">{attachment.fileName || "Untitled"}</p>
                        <p className="text-[11px] text-sd-muted">
                          {attachment.mimeType || ""} {sizeLabel ? "· " : ""}{sizeLabel}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
