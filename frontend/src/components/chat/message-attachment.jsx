
"use client";

import { useState } from "react";

function StickerImage({ url }) {
  const [failedUrl, setFailedUrl] = useState(null);

  if (!url || failedUrl === url) {
    return (
      <div
        role="img"
        aria-label="Sticker unavailable"
        className="flex h-32 w-32 items-center justify-center rounded-lg border border-white/10 bg-black/20 p-2 text-center text-xs text-gray-400 sm:h-36 sm:w-36"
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
      className="h-32 w-32 object-contain sm:h-36 sm:w-36"
    />
  );
}

export default function MessageAttachment({
  message,
  onDownload,
  downloading = false
}) {
  const attachment = message.attachment;

  if (!attachment || message.deletedForEveryone) return null;

  const { url, fileName, mimeType, size } = attachment;

  // GIFs and stickers are provider/app-hosted media: render them
  // directly without the file footer and download button.
  if (message.messageType === "gif") {
    return (
      <div className="mb-2 max-w-[280px] overflow-hidden rounded-lg">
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

  const sizeLabel = `${(size / (1024 * 1024)).toFixed(2)} MB`;

  return (
    <div className="mb-2 max-w-[300px] overflow-hidden rounded-lg border border-white/10">
      {message.messageType === "image" && (
        <a href={url} target="_blank" rel="noreferrer">
          <img
            src={url}
            alt={fileName}
            className="max-h-64 w-full object-cover"
          />
        </a>
      )}

      {message.messageType === "video" && (
        <video
          src={url}
          controls
          className="max-h-64 w-full"
        />
      )}

      {message.messageType === "audio" && (
        <div className="p-3">
          <audio src={url} controls className="w-full" />
        </div>
      )}

      {message.messageType === "document" && (
        <div className="flex items-center gap-3 p-3">
          <div className="text-2xl">📄</div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{fileName}</p>
            <p className="text-xs text-gray-400">{mimeType}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 bg-black/20 px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-xs">{fileName}</p>
          <p className="text-[10px] text-gray-400">{sizeLabel}</p>
        </div>

        <button
          type="button"
          disabled={downloading}
          onClick={() => onDownload(message)}
          className="shrink-0 rounded-md bg-white/10 px-3 py-2 text-xs hover:bg-white/20 disabled:opacity-50"
        >
          {downloading ? "Downloading..." : "↓ Download"}
        </button>
      </div>
    </div>
  );
}
