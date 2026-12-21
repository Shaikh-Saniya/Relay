"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";
import { ToastProvider, useToast } from "@/components/ui/toast";

import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

function MediaViewerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const { toast, setProviderRef } = useToast();

  const conversationId = searchParams.get("conversation") || "";
  const messageId = searchParams.get("message") || "";

  const [media, setMedia] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [index, setIndex] = useState(1);
  const [total, setTotal] = useState(1);

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  useEffect(() => {
    let active = true;

    if (!messageId || !conversationId) {
      setTimeout(() => {
        setError("Missing media reference");
        setIsLoading(false);
      }, 0);
      return;
    }

    chatService
      .getMessages(conversationId, 1)
      .then((result) => {
        if (!active) return;
        const messages = Array.isArray(result.messages) ? result.messages : [];
        const msg = messages.find((m) => getId(m._id) === messageId);
        if (!msg) {
          setError("Message not found");
          setIsLoading(false);
          return;
        }

        setMedia(msg);

        const mediaMessages = messages.filter(
          (m) => m.attachment && m.messageType !== "gif" && m.messageType !== "sticker"
        );
        setTotal(mediaMessages.length);
        const foundIndex = mediaMessages.findIndex((m) => getId(m._id) === messageId);
        setIndex(foundIndex >= 0 ? foundIndex + 1 : 1);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.response?.data?.message || "Unable to load media");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId, messageId]);

  const handleDownload = async () => {
    if (!media?.attachment?.url) return;
    try {
      setDownloading(true);
      await chatService.downloadChatAttachment(
        conversationId,
        getId(media._id)
      );
      toast({ title: "Downloaded", description: media.attachment.fileName || "Media saved." });
    } catch {
      toast({ title: "Download failed", variant: "error" });
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenInConversation = () => {
    router.push(`/chat?conversation=${conversationId}`);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-sd-muted">
        <div className="h-8 w-8 rounded-full bg-sd-raised animate-pulse" />
        <p className="text-sm">Loading media…</p>
      </div>
    );
  }

  if (error || !media) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 text-sd-text">
        <p className="text-sd-danger">{error || "Media not found"}</p>
        <div className="flex gap-2">
          <Btn variant="outline" size="sm" onClick={() => router.push(`/chat?conversation=${conversationId}`)}>
            Back to conversation
          </Btn>
          <Btn variant="primary" size="sm" onClick={() => router.push("/chat")}>
            Chats
          </Btn>
        </div>
      </div>
    );
  }

  const attachment = media.attachment;
  const isImage = media.messageType === "image";
  const isVideo = media.messageType === "video";
  const sender = media.sender || {};
  const senderName = sender.name || "Unknown User";

  return (
    <div className="relative w-full max-w-[960px] max-h-[90vh] flex flex-col overflow-hidden rounded-xl border border-[#30274a] bg-sd-panel shadow-2xl">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#2c2440] px-5 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar src={sender.avatar?.url} name={senderName} size={32} />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-sd-text truncate">{senderName}</h2>
            <p className="text-[11px] text-sd-muted truncate">
              {media.createdAt ? new Date(media.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[11px] text-sd-muted">{index} of {total}</span>
          <Btn asChild variant="ghost" size="sm" title="Close" onClick={() => router.push(`/chat?conversation=${conversationId}`)}>
            <button>✕</button>
          </Btn>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center bg-sd-rail overflow-hidden">
        {isImage && (
          <img
            src={attachment.url}
            alt={attachment.fileName || "Image"}
            className="max-w-full max-h-full object-contain"
          />
        )}
        {isVideo && (
          <video
            src={attachment.url}
            controls
            className="max-w-full max-h-full object-contain"
            aria-label="Video"
          />
        )}
        {!isImage && !isVideo && attachment && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-[#30274a] bg-sd-card p-6">
            <span className="text-4xl">📄</span>
            <h3 className="text-sm font-semibold text-sd-text">{attachment.fileName || "File"}</h3>
            <p className="text-xs text-sd-muted">{attachment.mimeType}</p>
            <Btn variant="outline" size="sm" onClick={handleDownload} disabled={downloading}>
              {downloading ? "Downloading…" : "Download"}
            </Btn>
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between border-t border-[#2c2440] px-5 py-3">
        <div className="text-xs text-sd-muted">
          {attachment.fileName || "Media"} ·
          {attachment.size ? `${(attachment.size / (1024 * 1024)).toFixed(2)} MB` : ""}
        </div>

        <div className="flex items-center gap-2">
          <Btn asChild variant="outline" size="sm" title="Download" onClick={handleDownload}>
            <button disabled={downloading}>{downloading ? "↓…" : "↓ Download"}</button>
          </Btn>
          <Btn asChild variant="outline" size="sm" title="Share" onClick={() => {
            if (navigator.share) {
              navigator.share({ title: attachment.fileName || "Media", url: attachment.url }).catch(() => {});
            }
          }}>
            <button>↗ Share</button>
          </Btn>
          <Btn asChild variant="primary" size="sm" onClick={handleOpenInConversation}>
            <button>Open in conversation</button>
          </Btn>
        </div>
      </div>
    </div>
  );
}

export default function MediaViewerPage() {
  return (
    <ToastProvider>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
        <Suspense fallback={<div className="w-full max-w-[960px] flex items-center justify-center bg-sd-panel p-10 text-sd-muted">Loading media…</div>}>
          <MediaViewerContent />
        </Suspense>
      </div>
    </ToastProvider>
  );
}
