"use client";

import { useRef, useState } from "react";

import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import { saveWallpaperImage } from "@/lib/wallpaper-db";
import {
  validateWallpaperImageFile,
  wallpaperDisplayName
} from "@/lib/wallpaper-presets";

export default function WallpaperUpload({ selectedUpload, onUploaded }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleFile = async (file) => {
    setError("");

    const validationError = validateWallpaperImageFile(file);
    if (validationError) {
      setError(validationError);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    try {
      setIsSaving(true);
      const record = await saveWallpaperImage(file);
      onUploaded({
        type: "upload",
        imageId: record.id,
        name: record.name
      });
    } catch {
      setError("Unable to save this image on this device. Please try again.");
    } finally {
      setIsSaving(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-[16px] border border-dashed border-sd-border bg-sd-input/50 p-5 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] sd-grad-violet text-white">
          <Icon name="image" size={20} />
        </span>

        <p className="mt-3 text-sm font-medium text-sd-text">
          {selectedUpload ? "Custom image selected" : "Upload your own wallpaper"}
        </p>

        <p className="mt-1 text-xs leading-relaxed text-sd-muted">
          {selectedUpload
            ? selectedUpload.name
            : "JPG, JPEG, PNG or WebP, up to 8 MB. Stored locally on this device."}
        </p>

        <div className="mt-3 flex justify-center">
          <Btn
            variant="violet"
            size="sm"
            disabled={isSaving}
            onClick={() => inputRef.current?.click()}
          >
            <Icon name="upload" size={14} />
            {isSaving
              ? "Saving…"
              : selectedUpload
                ? "Replace image"
                : "Choose image"}
          </Btn>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        <p className="mt-3 text-[11px] text-sd-faint">
          Images are kept in IndexedDB, never sent to the server.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-xs text-sd-danger">
          {error}
        </p>
      )}

      {selectedUpload && (
        <p className="truncate text-[11px] text-sd-muted">
          Selected:{" "}
          <span className="text-sd-text">
            {wallpaperDisplayName(selectedUpload)}
          </span>
        </p>
      )}
    </div>
  );
}
