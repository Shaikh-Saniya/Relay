"use client";

import { useRef, useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ProfileCard({
  profile,
  onEdit,
  onDeleteAvatar,
  onUpload,
  isUpdating
}) {
  const inputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("avatar", selectedFile);

    try {
      await onUpload(formData);

      if (preview) {
        URL.revokeObjectURL(preview);
      }

      setPreview("");
      setSelectedFile(null);
      setError("");

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to upload photo.");
    }
  };

  const cancelSelection = () => {
    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setPreview("");
    setSelectedFile(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const avatarSource = preview || profile.avatar?.url;

  return (
    <div className="space-y-5">
      <GlassSurface variant="regular" className="relative overflow-hidden rounded-[24px] border border-sd-border/60 p-6 sd-grad-card backdrop-blur-sm">
        <div
          aria-hidden="true"
          className="h-28 w-full bg-[linear-gradient(120deg,#4d3158_0%,#7a3560_45%,#4b357a_100%)]"
        >
          <div className="h-full w-full bg-[radial-gradient(520px_180px_at_85%_-10%,rgba(240,166,198,0.45),transparent_65%)]" />
        </div>

        <div className="relative px-6 pb-6">
          <div className="-mt-14 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="relative w-fit">
                <button
                  type="button"
                  title="Change profile picture"
                  onClick={() => inputRef.current?.click()}
                  disabled={isUpdating}
                  className="sd-grad-ring group relative flex h-28 w-28 items-center justify-center rounded-full p-[3px] disabled:opacity-50 min-h-[44px] min-w-[44px]"
                >
                  <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-sd-panel bg-sd-icon">
                    {avatarSource ? (
                      <img
                        src={avatarSource}
                        alt={profile.name || "Profile"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-4xl font-semibold text-white">
                        {profile.name?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-[#15111f]/70 text-white opacity-0 transition-opacity group-hover:opacity-100">
                      <Icon name="image" size={24} />
                    </span>
                  </span>
                </button>

                <span className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-sd-panel sd-grad-primary text-[var(--on-accent)] shadow-lg">
                  <Icon name="plus" size={15} />
                </span>

                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 pb-1">
                <h2 className="truncate text-2xl font-semibold text-sd-text">
                  {profile.name}
                </h2>
                <p className="mt-0.5 text-sm text-sd-pink">
                  @{profile.username}
                </p>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-sd-muted">
                  {profile.about || "Available"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 pb-1">
              <Btn variant="primary" size="sm" onClick={onEdit}>
                <Icon name="edit" size={15} />
                Edit profile
              </Btn>
              {profile.avatar?.url && (
                <Btn
                  variant="outline"
                  size="sm"
                  onClick={onDeleteAvatar}
                  disabled={isUpdating}
                >
                  Remove photo
                </Btn>
              )}
            </div>
          </div>

          <p className="mt-4 text-[11px] text-sd-faint">
            Click your photo to pick a new one · JPG, PNG or WebP up to 5 MB
          </p>

          {selectedFile && (
            <div className="mt-4 rounded-[16px] border border-sd-border bg-sd-panel p-4">
              <p className="mb-3 text-sm text-sd-muted">
                Selected:{" "}
                <span className="text-sd-text">{selectedFile.name}</span>
              </p>

              <div className="flex flex-wrap gap-2">
                <Btn
                  variant="primary"
                  size="sm"
                  onClick={handleUpload}
                  disabled={isUpdating}
                >
                  {isUpdating ? "Uploading…" : "Upload photo"}
                </Btn>
                <Btn
                  variant="ghost"
                  size="sm"
                  onClick={cancelSelection}
                  disabled={isUpdating}
                >
                  Cancel
                </Btn>
              </div>
            </div>
          )}

          {error && (
            <p className="mt-3 rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-sm text-[#f7a3b7]">
              {error}
            </p>
          )}
        </div>
      </GlassSurface>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[18px] border border-sd-border bg-sd-panel/80 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sd-faint">
            Name
          </p>
          <p className="mt-1.5 truncate text-sm font-medium text-sd-text">
            {profile.name}
          </p>
        </div>
        <div className="rounded-[18px] border border-sd-border bg-sd-panel/80 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sd-faint">
            Username
          </p>
          <p className="mt-1.5 truncate text-sm font-medium text-sd-pink">
            @{profile.username}
          </p>
        </div>
        <div className="rounded-[18px] border border-sd-border bg-sd-panel/80 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sd-faint">
            About
          </p>
          <p className="mt-1.5 truncate text-sm font-medium text-sd-text">
            {profile.about || "Available"}
          </p>
        </div>
      </section>
    </div>
  );
}
