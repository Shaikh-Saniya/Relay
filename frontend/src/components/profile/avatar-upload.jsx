"use client";

import { useRef, useState } from "react";

import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function AvatarUpload({ onUpload, isUpdating }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setError("");
    setPreview("");
    setSelectedFile(null);

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Select a JPG, PNG or WebP image");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image size must not exceed 5 MB");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select an image first");
      return;
    }

    const formData = new FormData();
    formData.append("avatar", selectedFile);

    try {
      await onUpload(formData);
      setPreview("");
      setSelectedFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      setError(err.response?.data?.message || "Image upload failed");
    }
  };

  return (
    <GlassSurface variant="regular" className="w-full max-w-xl rounded-[20px] border border-sd-border/60 p-6 backdrop-blur-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="sd-grad-primary flex h-10 w-10 items-center justify-center rounded-[13px] text-[var(--on-accent)]">
          <Icon name="image" size={18} />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-sd-text">
            Profile Picture
          </h2>
          <p className="text-xs text-sd-muted">JPG, PNG or WebP up to 5 MB</p>
        </div>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[16px] border border-dashed border-sd-border bg-sd-input/60 px-4 py-6 text-center transition-colors hover:border-sd-primary">
        {preview ? (
          <img
            src={preview}
            alt="Selected profile preview"
            className="h-24 w-24 rounded-full border-2 border-sd-primary object-cover"
          />
        ) : (
          <span className="sd-grad-avatar flex h-16 w-16 items-center justify-center rounded-full text-white">
            <Icon name="plus" size={24} />
          </span>
        )}
        <span className="text-sm text-sd-muted">
          {selectedFile ? selectedFile.name : "Choose an image to upload"}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
        />
      </label>

      {error && (
        <p className="mt-3 text-sm text-sd-danger">{error}</p>
      )}

      <div className="mt-4 flex justify-end">
        <Btn
          type="button"
          variant="primary"
          size="sm"
          onClick={handleUpload}
          disabled={!selectedFile || isUpdating}
        >
          {isUpdating ? "Uploading…" : "Upload photo"}
        </Btn>
      </div>
    </GlassSurface>
  );
}
