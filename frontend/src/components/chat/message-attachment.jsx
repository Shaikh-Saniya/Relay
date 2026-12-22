"use client";

import { useState } from "react";

import { Icon } from "@/components/ui/icons";
import VoiceMessage from "@/components/chat/voice-message";

function StickerImage({ url }) {
  const [failedUrl, setFailedUrl] = useState(null);

  if (!url || failedUrl === url) {
    return (
      <div
        role="img"
        aria-label="Sticker unavailable"
        className="flex h-32 w-32 items-center justify-center rounded-[14px] border border-white/15 bg-white/10 p-2 text-center text-xs text-white/80 sm:h-36 sm:w-36"
      >
        Sticker unavailable
      </div>
    );
  }

  return (
    <img
      src={url}
      alt="Sticker"
      loading="lazy"
      onError={() => setFailedUrl(url)}
      className="h-32 w-32 select-none object-contain drop-shadow-[0_10px_24px_rgba(24,10,52,0.45)] sm:h-36 sm:w-36"
    />
  );
}

export default function MessageAttachment({
  message,
  onDownload,
  downloading = false,
  isMine = false
}) {
  const attachment = message.attachment;

  if (!attachment || message.deletedForEveryone) return null;

  const { url, fileName, mimeType, size } = attachment;

  // GIFs and stickers are provider/app-hosted media: render them
  // directly without the file footer and download button.
  if (message.messageType === "gif") {
    return (
      <div className="mb-1 max-w-[280px] overflow-hidden rounded-[12px] border border-white/15 bg-white/10">
        <img
          src={url}
          alt={fileName || "GIF"}
          loading="lazy"
          className="max-h-64 w-full object-contain"
        />
      </div>
    );
  }

  if (message.messageType === "sticker") {
    return <StickerImage url={url} />;
  }

  if (message.messageType === "audio") {
    return (
      <div className="mb-0.5">
        <VoiceMessage url={url} isMine={isMine} />
      </div>
    );
  }

  const sizeLabel =
    typeof size === "number"
      ? `${(size / (1024 * 1024)).toFixed(2)} MB`
      : "";

  return (
    <div className="mb-1 max-w-[320px] overflow-hidden rounded-[14px] border border-white/15 bg-white/10">
      {message.messageType === "image" && (
        <a href={url} target="_blank" rel="noreferrer" title="Open image">
          <img
            src={url}
            alt={fileName}
            className="max-h-64 w-full object-cover transition-transform duration-200 hover:scale-[1.01]"
          />
        </a>
      )}

      {message.messageType === "video" && (
        <video src={url} controls className="max-h-64 w-full" />
      )}

      {message.messageType === "document" && (
        <div className="flex items-center gap-3 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/15 text-white">
            <Icon name="file" size={20} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{fileName}</p>
            <p className="truncate text-xs text-white/70">{mimeType}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-white/15 bg-black/15 px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-xs text-white">{fileName}</p>
          {sizeLabel && (
            <p className="text-[10px] text-white/65">{sizeLabel}</p>
          )}
        </div>

        <button
          type="button"
          disabled={downloading}
          onClick={() => onDownload(message)}
          className="flex shrink-0 items-center gap-1.5 rounded-[9px] bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25 disabled:opacity-50 min-h-[44px]"
        >
          <Icon name="download" size={13} />
          {downloading ? "Downloading…" : "Download"}
        </button>
      </div>
    </div>
  );
}
