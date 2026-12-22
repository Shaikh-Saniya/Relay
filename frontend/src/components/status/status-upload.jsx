"use client";

import { useEffect, useMemo, useRef } from "react";

import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";

export default function StatusUpload({ file, onFileSelect }) {
  const inputRef = useRef(null);

  const previewUrl = useMemo(() => {
    if (!file) return "";
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = "";

    if (selected) {
      onFileSelect(selected);
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-sd-border bg-sd-input/60 px-4 py-6 text-sm text-sd-muted transition-colors hover:border-sd-primary hover:text-sd-text min-h-[44px]"
      >
        <span className="sd-grad-violet flex h-10 w-10 items-center justify-center rounded-full text-white">
          <Icon name="image" size={18} />
        </span>
        {file ? "Change photo or video" : "Choose photo or video"}
        <span className="text-[11px] text-sd-faint">
          JPG, PNG, WebP, GIF, MP4 or WebM
        </span>
      </button>

      {file && (
        <div className="mt-3 overflow-hidden rounded-[16px] border border-sd-border bg-sd-rail">
          {file.type.startsWith("image/") ? (
            <img
              src={previewUrl}
              alt="Status preview"
              className="max-h-64 w-full bg-black object-contain"
            />
          ) : (
            <video
              src={previewUrl}
              controls
              className="max-h-64 w-full bg-black"
            />
          )}

          <p className="truncate bg-sd-input px-3 py-2 text-xs text-sd-muted">
            {file.name}
          </p>
        </div>
      )}
    </div>
  );
}
