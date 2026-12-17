
"use client";

import { useRef, useState } from "react";

export default function AvatarUpload({
  onUpload,
  isUpdating
}) {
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

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Select a JPG, PNG or WebP image");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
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
      setError(
        err.response?.data?.message || "Image upload failed"
      );
    }
  };

  return (
    <section className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-4 text-lg font-semibold">
        Profile Picture
      </h2>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="block w-full text-sm"
      />

      {preview && (
        <img
          src={preview}
          alt="Selected profile preview"
          className="mt-4 h-24 w-24 rounded-full object-cover"
        />
      )}

      {error && (
        <p className="mt-3 text-sm text-red-500">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleUpload}
        disabled={!selectedFile || isUpdating}
        className="mt-4 rounded-lg bg-purple-600 px-5 py-2 text-white hover:bg-purple-700 disabled:opacity-50"
      >
        {isUpdating ? "Uploading..." : "Upload Photo"}
      </button>
    </section>
  );
}
