"use client";

import { useEffect, useState } from "react";

import { statusService } from "@/features/status/status.service";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";
import StatusUpload from "./status-upload";

export default function StatusCreator({ onCreated, onClose }) {
  const [mode, setMode] = useState("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape" && !isSaving) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSaving, onClose]);

  const handlePost = async () => {
    const trimmedText = text.trim();

    if (mode === "text" && !trimmedText) {
      setError("Enter some text for your status");
      return;
    }

    if (mode === "media" && !file) {
      setError("Choose a photo or video");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const status = await statusService.createStatus({
        text: mode === "text" ? trimmedText : undefined,
        file: mode === "media" ? file : undefined,
      });

      onCreated(status);
    } catch (createError) {
      setError(
        createError.response?.data?.message || "Unable to post your status"
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0b0810cc] p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!isSaving) onClose?.();
      }}
    >
      <GlassSurface
        variant="regular"
        className="w-full max-w-md rounded-[22px] border border-sd-raised p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Create status"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="sd-grad-primary flex h-9 w-9 items-center justify-center rounded-[12px] text-[var(--on-accent)]">
              <Icon name="status" size={18} />
            </span>
            <div>
              <h2 className="font-display text-xl tracking-[0.03em] text-sd-text">
                Add status
              </h2>
              <p className="text-[11px] text-sd-muted">
                Visible to your contacts for 24 hours
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close status creator"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text min-h-[44px] min-w-[44px]"
          >
            <Icon name="close" size={15} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-[14px] border border-sd-border bg-sd-rail/60 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("text");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-medium transition-all min-h-[44px] ${
              mode === "text"
                ? "sd-grad-primary text-[var(--on-accent)] shadow-[0_6px_16px_rgba(255,138,122,0.28)]"
                : "text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
            }`}
          >
            <Icon name="edit" size={15} />
            Text
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("media");
              setError("");
            }}
            className={`flex items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-sm font-medium transition-all min-h-[44px] ${
              mode === "media"
                ? "sd-grad-primary text-[var(--on-accent)] shadow-[0_6px_16px_rgba(255,138,122,0.28)]"
                : "text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
            }`}
          >
            <Icon name="image" size={15} />
            Photo / Video
          </button>
        </div>

        {mode === "text" ? (
          <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-[18px] border border-sd-border p-4">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(135deg,#3f2b5c_0%,#5a3160_48%,#7a3560_100%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(280px_180px_at_80%_0%,rgba(240,166,198,0.28),transparent_65%)]"
            />
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="What's on your mind?"
              maxLength={2000}
              autoFocus
              className="relative h-full min-h-[188px] w-full resize-none bg-transparent text-center text-lg font-medium leading-relaxed text-white outline-none placeholder:text-white/45"
            />
            <span className="absolute bottom-2.5 right-3 text-[10px] text-white/55">
              {text.length}/2000
            </span>
          </div>
        ) : (
          <StatusUpload file={file} onFileSelect={setFile} />
        )}

        {error && (
          <p className="mt-3 rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-xs text-[#f7a3b7]">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <Btn
            variant="ghost"
            size="md"
            className="flex-1"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Btn>
          <Btn
            variant="primary"
            size="md"
            className="flex-[1.4]"
            disabled={isSaving}
            onClick={handlePost}
          >
            {isSaving ? "Posting…" : "Post status"}
          </Btn>
        </div>
      </GlassSurface>
    </div>
  );
}
