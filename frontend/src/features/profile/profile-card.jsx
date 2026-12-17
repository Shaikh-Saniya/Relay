
"use client";

import { useRef, useState } from "react";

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

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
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
      setError(
        err.response?.data?.message || "Unable to upload photo."
      );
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

  return (
    <section className="w-full max-w-xl rounded-2xl border border-gray-800 bg-[#202c33] p-6">

      <div className="flex items-center gap-5">

        {/* Clickable Profile Picture */}
        <div className="text-center">
          <button
            type="button"
            title="Change profile picture"
            onClick={() => inputRef.current?.click()}
            disabled={isUpdating}
            className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#075e54] text-4xl font-semibold text-white ring-2 ring-transparent transition hover:ring-[#25D366] disabled:opacity-50"
          >
            {preview || profile.avatar?.url ? (
              <img
                src={preview || profile.avatar.url}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              profile.name?.charAt(0)?.toUpperCase()
            )}
          </button>

          <p className="mt-2 text-xs text-[#25D366]">
            Change photo
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Profile Information */}
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-white">
            {profile.name}
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            @{profile.username}
          </p>

          <p className="mt-3 text-sm text-gray-200">
            {profile.about || "Available"}
          </p>
        </div>
      </div>

      {/* Image Upload Controls - Same Card */}
      {selectedFile && (
        <div className="mt-5 border-t border-gray-700 pt-4">
          <p className="mb-3 text-sm text-gray-300">
            Selected: {selectedFile.name}
          </p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleUpload}
              disabled={isUpdating}
              className="rounded-lg bg-[#00a884] px-5 py-2 text-sm font-semibold text-white hover:bg-[#008f72] disabled:opacity-50"
            >
              {isUpdating ? "Uploading..." : "Upload Photo"}
            </button>

            <button
              type="button"
              onClick={cancelSelection}
              disabled={isUpdating}
              className="rounded-lg border border-gray-600 px-5 py-2 text-sm text-white hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Profile Actions */}
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg bg-[#00a884] px-5 py-2 text-sm font-semibold text-white hover:bg-[#008f72]"
        >
          Edit Profile
        </button>

        {profile.avatar?.url && (
          <button
            type="button"
            onClick={onDeleteAvatar}
            disabled={isUpdating}
            className="rounded-lg border border-red-500 px-5 py-2 text-sm text-red-400 hover:bg-red-950 disabled:opacity-50"
          >
            Remove Photo
          </button>
        )}
      </div>

    </section>
  );
}
