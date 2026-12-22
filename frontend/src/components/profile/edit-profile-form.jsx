"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";
import { cn } from "@/lib/utils";
import { useProfileStore } from "@/stores/profile.store";

const inputClass =
  "w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary";

// Mirrors the backend multer avatar constraints (see backend/src/middleware/upload.js).
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export default function EditProfileForm({
  profile,
  onSave,
  onCancel,
  isUpdating,
  mode = "compact"
}) {
  const uploadAvatar = useProfileStore((state) => state.uploadAvatar);

  const [name, setName] = useState(profile?.name || "");
  const [username, setUsername] = useState(profile?.username || "");
  const [about, setAbout] = useState(profile?.about || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [mounted, setMounted] = useState(false);

  const fileInputRef = useRef(null);
  const photoAreaRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const previewUrlRef = useRef(null);

  // Keep the form in sync with saved profile data from the store.
  useEffect(() => {
    setName(profile?.name || "");
    setUsername(profile?.username || "");
    setAbout(profile?.about || "");
    setPhone(profile?.phone || "");
  }, [
    profile?.id,
    profile?.name,
    profile?.username,
    profile?.about,
    profile?.phone
  ]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const clearPendingPhoto = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPhotoPreview("");
    setPendingFile(null);
  }, []);

  const showPendingPhoto = useCallback((file, url) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = url;
    setPendingFile(file);
    setPhotoPreview(url);
  }, []);

  useEffect(
    () => () => {
      stopCamera();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    },
    [stopCamera]
  );

  // Attach the live camera stream once the video element is mounted.
  useEffect(() => {
    if (!cameraOpen) return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    const playPromise = video.play();
    if (playPromise?.catch) playPromise.catch(() => {});
  }, [cameraOpen]);

  // Close the photo menu on outside click.
  useEffect(() => {
    if (!photoMenuOpen) return;
    const handleOutside = (event) => {
      if (
        photoAreaRef.current &&
        !photoAreaRef.current.contains(event.target)
      ) {
        setPhotoMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [photoMenuOpen]);

  // Escape closes the active photo dialog / menu.
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key !== "Escape") return;
      if (cameraOpen) {
        stopCamera();
        setCameraOpen(false);
      } else if (pendingFile) {
        clearPendingPhoto();
      } else {
        setPhotoMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [cameraOpen, pendingFile, stopCamera, clearPendingPhoto]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSaving || isUpdating) return;

    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters");
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username.trim())) {
      setError("Enter a valid username (3-30 characters, letters, numbers or underscores)");
      return;
    }

    if (about.length > 150) {
      setError("About cannot exceed 150 characters");
      return;
    }

    if (typeof onSave !== "function") {
      setError("Unable to update profile");
      return;
    }

    try {
      setIsSaving(true);
      await onSave({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        about: about.trim(),
        phone: phone.trim()
      });
      setSuccess("Profile updated successfully");
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Unable to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setSuccess("");

    if (!AVATAR_TYPES.includes(file.type)) {
      setError("Select a JPG, PNG or WebP image");
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setError("Image size must not exceed 5 MB");
      return;
    }

    setPhotoMenuOpen(false);
    showPendingPhoto(file, URL.createObjectURL(file));
  };

  const handleUploadPhoto = () => {
    setPhotoMenuOpen(false);
    setError("");
    fileInputRef.current?.click();
  };

  const handleTakePhoto = async () => {
    setPhotoMenuOpen(false);
    setError("");
    setSuccess("");
    clearPendingPhoto();
    setCameraError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera is not available in this browser");
      setCameraOpen(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setCameraError("Camera permission was denied or the camera is unavailable");
      setCameraOpen(true);
    }
  };

  const handleCloseCamera = () => {
    stopCamera();
    setCameraOpen(false);
    setCameraError("");
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setCameraError("Camera is still starting. Please try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Unable to capture photo");
          return;
        }

        const file = new File([blob], "camera-photo.jpg", {
          type: "image/jpeg"
        });

        stopCamera();
        setCameraOpen(false);
        setCameraError("");
        showPendingPhoto(file, URL.createObjectURL(blob));
      },
      "image/jpeg",
      0.9
    );
  };

  const handleSavePhoto = async () => {
    if (!pendingFile || isUploading) return;

    setIsUploading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append(
        "avatar",
        pendingFile,
        pendingFile.name || "avatar.jpg"
      );
      await uploadAvatar(formData);
      clearPendingPhoto();
      setSuccess("Profile photo updated successfully");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to upload photo");
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancelPreview = () => {
    if (isUploading) return;
    clearPendingPhoto();
    setError("");
  };

  const handleCopyPhone = () => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone).then(
      () => {
        setSuccess("Phone number copied");
        setTimeout(() => setSuccess(""), 2000);
      },
      () => setError("Unable to copy phone number")
    );
  };

  const avatarSource = profile?.avatar?.url;
  const busy = isSaving || isUpdating;

  const feedback = (
    <>
      {error && (
        <p
          role="alert"
          className="rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-sm text-[#f7a3b7]"
        >
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-[12px] border border-sd-success/35 bg-sd-success/10 px-3.5 py-2.5 text-sm text-sd-success"
        >
          {success}
        </p>
      )}
    </>
  );

  const photoDialog =
    mounted && (cameraOpen || pendingFile)
      ? createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                if (cameraOpen) handleCloseCamera();
                else handleCancelPreview();
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={cameraOpen ? "Take photo" : "Upload photo"}
              className="w-full max-w-md rounded-[20px] border border-sd-border bg-sd-panel p-5 shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
            >
              {cameraOpen ? (
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-sd-text">
                      Take photo
                    </h3>
                    <button
                      type="button"
                      onClick={handleCloseCamera}
                      aria-label="Close camera"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>

                  {cameraError ? (
                    <p
                      role="alert"
                      className="rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-3 text-sm text-[#f7a3b7]"
                    >
                      {cameraError}
                    </p>
                  ) : (
                    <div className="overflow-hidden rounded-[14px] border border-sd-border bg-black">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="aspect-video w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="mt-4 flex justify-end gap-2">
                    <Btn
                      type="button"
                      variant="ghost"
                      size="md"
                      onClick={handleCloseCamera}
                    >
                      Cancel
                    </Btn>
                    {!cameraError && (
                      <Btn
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={handleCapturePhoto}
                      >
                        <Icon name="camera" size={16} />
                        Capture photo
                      </Btn>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-sd-text">
                      Upload photo
                    </h3>
                    <button
                      type="button"
                      onClick={handleCancelPreview}
                      disabled={isUploading}
                      aria-label="Cancel upload"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text disabled:opacity-50"
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>

                  <div className="flex flex-col items-center gap-3">
                    <img
                      src={photoPreview}
                      alt="Selected profile preview"
                      className="h-36 w-36 rounded-full border-2 border-sd-primary object-cover"
                    />
                    <p className="max-w-full truncate text-xs text-sd-muted">
                      {pendingFile?.name || "Selected image"}
                    </p>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="mt-3 rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-sm text-[#f7a3b7]"
                    >
                      {error}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <Btn
                      type="button"
                      variant="ghost"
                      size="md"
                      onClick={handleCancelPreview}
                      disabled={isUploading}
                    >
                      Cancel
                    </Btn>
                    <Btn
                      type="button"
                      variant="outline"
                      size="md"
                      onClick={handleUploadPhoto}
                      disabled={isUploading}
                    >
                      Choose another
                    </Btn>
                    <Btn
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={handleSavePhoto}
                      disabled={isUploading}
                    >
                      {isUploading ? "Uploading…" : "Save photo"}
                    </Btn>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  if (mode === "full") {
    return (
      <>
        <GlassSurface
          variant="regular"
          className="rounded-[24px] border border-sd-border/60 p-6 sm:p-8 backdrop-blur-sm"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Header with back arrow */}
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={onCancel}
                aria-label="Back to settings"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-sd-icon text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
              >
                <Icon name="arrowLeft" size={18} />
              </button>
              <h2 className="font-display text-xl tracking-[0.03em] text-sd-text">
                Edit Profile
              </h2>
              <div className="shrink-0" />
            </div>

            {/* Large centered profile photo + two-option menu */}
            <div
              ref={photoAreaRef}
              className="relative flex flex-col items-center gap-3"
            >
              <button
                type="button"
                onClick={() => setPhotoMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={photoMenuOpen}
                aria-label="Change profile photo"
                className="group relative flex h-32 w-32 shrink-0 items-center justify-center overflow-visible rounded-full text-2xl font-semibold text-white"
              >
                <span
                  className={cn(
                    "flex h-32 w-32 items-center justify-center overflow-hidden rounded-full",
                    avatarSource || photoPreview ? "bg-sd-icon" : "sd-grad-avatar"
                  )}
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : avatarSource ? (
                    <img
                      src={avatarSource}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (profile?.name || "U").charAt(0).toUpperCase()
                  )}
                </span>
                <span className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border border-sd-border bg-sd-panel text-sd-pink shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-colors group-hover:bg-sd-icon-hover">
                  <Icon name="camera" size={16} />
                </span>
              </button>

              {photoMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-1/2 top-full z-50 mt-2 w-48 -translate-x-1/2 overflow-hidden rounded-[12px] border border-sd-border bg-sd-panel py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.55)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleTakePhoto}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-sd-text transition-colors hover:bg-sd-icon-hover"
                  >
                    <Icon name="camera" size={16} className="text-sd-pink" />
                    Take photo
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleUploadPhoto}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-sd-text transition-colors hover:bg-sd-icon-hover"
                  >
                    <Icon name="upload" size={16} className="text-sd-pink" />
                    Upload photo
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {/* Profile fields */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="edit-profile-name"
                  className="mb-1.5 block text-xs font-semibold text-sd-muted"
                >
                  Name
                </label>
                <input
                  id="edit-profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="edit-profile-username"
                  className="mb-1.5 block text-xs font-semibold text-sd-muted"
                >
                  Username
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-sd-faint">
                    @
                  </span>
                  <input
                    id="edit-profile-username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    maxLength={30}
                    required
                    className={`${inputClass} pl-8`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-profile-about"
                  className="mb-1.5 block text-xs font-semibold text-sd-muted"
                >
                  About
                </label>
                <textarea
                  id="edit-profile-about"
                  value={about}
                  onChange={(event) => setAbout(event.target.value)}
                  maxLength={150}
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
                <p className="mt-1 text-right text-[11px] text-sd-faint">
                  {about.length}/150
                </p>
              </div>

              <div>
                <label
                  htmlFor="edit-profile-phone"
                  className="mb-1.5 block text-xs font-semibold text-sd-muted"
                >
                  Phone
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="edit-profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    maxLength={20}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    disabled={!phone}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sd-icon text-sd-muted hover:bg-sd-icon-hover disabled:opacity-50"
                    title="Copy phone number"
                    aria-label="Copy phone number"
                  >
                    <Icon name="copy" size={14} />
                  </button>
                </div>
              </div>
            </div>

            {feedback}

            <div className="flex justify-end gap-2 pt-2">
              <Btn type="button" variant="ghost" size="md" onClick={onCancel}>
                Cancel
              </Btn>
              <Btn
                type="submit"
                variant="primary"
                size="md"
                disabled={busy}
              >
                {busy ? "Saving…" : "Save changes"}
              </Btn>
            </div>
          </form>
        </GlassSurface>
        {photoDialog}
      </>
    );
  }

  return (
    <>
      <GlassSurface
        variant="regular"
        className="space-y-3 rounded-[20px] border border-sd-border/60 p-3 sm:p-4 backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white ${
                avatarSource ? "bg-sd-icon" : "sd-grad-avatar"
              }`}
            >
              {avatarSource ? (
                <img
                  src={avatarSource}
                  alt={profile?.name || "Profile"}
                  className="h-full w-full object-cover"
                />
              ) : (
                profile?.name?.charAt(0)?.toUpperCase() || "U"
              )}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-sd-text">
                {profile?.name || "Your profile"}
              </h3>
              <p className="truncate text-[10px] text-sd-muted">
                @{profile?.username || "username"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            title="Close"
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-sd-muted hover:bg-sd-icon-hover hover:text-sd-text"
          >
            <Icon name="close" size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="profile-name"
              className="mb-1 block text-xs font-semibold text-sd-muted"
            >
              Name
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor="profile-username"
              className="mb-1 block text-xs font-semibold text-sd-muted"
            >
              Username
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-sd-faint">
                @
              </span>
              <input
                id="profile-username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                maxLength={30}
                required
                className={`${inputClass} pl-8`}
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="profile-about"
              className="mb-1 block text-xs font-semibold text-sd-muted"
            >
              About
            </label>
            <textarea
              id="profile-about"
              value={about}
              onChange={(event) => setAbout(event.target.value)}
              maxLength={150}
              rows={3}
              className={`${inputClass} resize-none`}
            />
            <p className="mt-1 text-right text-[11px] text-sd-faint">
              {about.length}/150
            </p>
          </div>

          {feedback}

          <div className="flex justify-end gap-2 pt-1">
            <Btn type="button" variant="ghost" size="md" onClick={onCancel}>
              Cancel
            </Btn>
            <Btn
              type="submit"
              variant="primary"
              size="md"
              disabled={busy}
            >
              {busy ? "Saving…" : "Save changes"}
            </Btn>
          </div>
        </form>
      </GlassSurface>
      {photoDialog}
    </>
  );
}
