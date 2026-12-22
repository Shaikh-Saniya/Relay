"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";
import { ToastProvider, useToast } from "@/components/ui/toast";

import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

function MediaViewerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const conversationId = searchParams.get("conversation") || "";
  const messageId = searchParams.get("message") || "";

  const [media, setMedia] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [index, setIndex] = useState(1);
  const [total, setTotal] = useState(1);

  useEffect(() => {
    let active = true;

    if (!messageId || !conversationId) {
      const timer = setTimeout(() => {
        if (!active) return;
        setError("Missing media reference");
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
        const messages = Array.isArray(result.messages) ? result.messages : [];
        const msg = messages.find((m) => getId(m._id) === messageId);
        if (!msg) {
          setError("Message not found");
          setIsLoading(false);
          return;
        }

        setMedia(msg);

        const mediaMessages = messages.filter(
          (m) =>
            m.attachment &&
            m.messageType !== "gif" &&
            m.messageType !== "sticker"
        );
        setTotal(mediaMessages.length);
        const foundIndex = mediaMessages.findIndex(
          (m) => getId(m._id) === messageId
        );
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
      toast({
        title: "Downloaded",
        description: media.attachment.fileName || "Media saved.",
      });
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
      <div className="flex flex-col items-center justify-center gap-3 text-sd-muted">
        <div className="sd-grad-avatar h-10 w-10 animate-pulse rounded-full" />
        <p className="text-sm">Loading media…</p>
      </div>
    );
  }

  if (error || !media) {
    return (
      <GlassSurface variant="regular" className="flex flex-col items-center justify-center gap-4 rounded-[22px] border border-sd-border px-8 py-12 text-center text-sd-text">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
          <Icon name="image" size={22} />
        </span>
        <p className="text-sm text-sd-danger">{error || "Media not found"}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Btn
            variant="outline"
            size="sm"
            onClick={() =>
              router.push(`/chat?conversation=${conversationId}`)
            }
          >
            Back to conversation
          </Btn>
          <Btn variant="primary" size="sm" onClick={() => router.push("/chat")}>
            Chats
          </Btn>
        </div>
      </GlassSurface>
    );
  }

  const attachment = media.attachment;
  const isImage = media.messageType === "image";
  const isVideo = media.messageType === "video";
  const sender = media.sender || {};
  const senderName = sender.name || "Unknown User";

  return (
    <GlassSurface
      variant={isImage || isVideo ? "clear" : "regular"}
      className="relative flex max-h-[90vh] w-full max-w-[960px] flex-col overflow-hidden rounded-[22px] border border-sd-border/60 shadow-[0_30px_90px_rgba(0,0,0,0.65)]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-sd-border/60 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar src={sender.avatar?.url} name={senderName} size={34} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-sd-text">
              {senderName}
            </h2>
            <p className="truncate text-[11px] text-sd-muted">
              {media.createdAt
                ? new Date(media.createdAt).toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sd-icon px-2.5 py-1 text-[11px] text-sd-muted">
            {index} of {total}
          </span>
          <button
            type="button"
            title="Close"
            aria-label="Close media viewer"
            onClick={handleOpenInConversation}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text min-h-[44px] min-w-[44px]"
          >
            <Icon name="close" size={17} />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0e0a16]">
        {isImage && (
          <img
            src={attachment.url}
            alt={attachment.fileName || "Image"}
            className="max-h-full max-w-full object-contain"
          />
        )}
        {isVideo && (
          <video
            src={attachment.url}
            controls
            className="max-h-full max-w-full object-contain"
            aria-label="Video"
          />
        )}
        {!isImage && !isVideo && attachment && (
          <div className="sd-grad-card m-5 flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-border p-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl sd-grad-violet text-white">
              <Icon name="file" size={26} />
            </span>
            <h3 className="max-w-xs truncate text-sm font-semibold text-sd-text">
              {attachment.fileName || "File"}
            </h3>
            <p className="text-xs text-sd-muted">{attachment.mimeType}</p>
            <Btn
              variant="primary"
              size="sm"
              onClick={handleDownload}
              disabled={downloading}
            >
              <Icon name="download" size={14} />
              {downloading ? "Downloading…" : "Download"}
            </Btn>
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-sd-border/60 px-5 py-3">
        <div className="min-w-0 truncate text-xs text-sd-muted">
          {attachment.fileName || "Media"}
          {attachment.size
            ? ` · ${(attachment.size / (1024 * 1024)).toFixed(2)} MB`
            : ""}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Btn
            variant="outline"
            size="sm"
            title="Download"
            onClick={handleDownload}
            disabled={downloading}
          >
            <Icon name="download" size={14} />
            {downloading ? "Saving…" : "Download"}
          </Btn>
          <Btn
            variant="outline"
            size="sm"
            title="Share"
            onClick={() => {
              if (navigator.share) {
                navigator
                  .share({
                    title: attachment.fileName || "Media",
                    url: attachment.url,
                  })
                  .catch(() => {});
              }
            }}
          >
            <Icon name="share" size={14} />
            Share
          </Btn>
          <Btn variant="primary" size="sm" onClick={handleOpenInConversation}>
            Open in conversation
          </Btn>
        </div>
      </div>
    </GlassSurface>
  );
}

export default function MediaViewerPage() {
  return (
    <ToastProvider>
      <div className="sd-page-bg fixed inset-0 z-50 flex items-center justify-center p-4">
        <Suspense
          fallback={
            <GlassSurface variant="regular" className="flex w-full max-w-[960px] items-center justify-center rounded-[22px] border border-sd-border p-10 text-sd-muted">
              Loading media…
            </GlassSurface>
          }
        >
          <MediaViewerContent />
        </Suspense>
      </div>
    </ToastProvider>
  );
}
