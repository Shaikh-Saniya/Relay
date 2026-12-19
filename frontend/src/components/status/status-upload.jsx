"use client";

import { useRef } from "react";

export default function StatusUpload({ file, onFileSelect }) {
  const inputRef = useRef(null);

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
        className="w-full rounded-lg border border-dashed border-[#444444] bg-[#1c1c1c] px-4 py-3 text-sm text-gray-300 hover:border-green-500 hover:text-white"
      >
        {file ? "Change photo or video" : "Choose photo or video"}
      </button>

      {file && (
        <div className="mt-3 overflow-hidden rounded-lg border border-[#333333]">
          {file.type.startsWith("image/") ? (
            <img
              src={URL.createObjectURL(file)}
              alt="Status preview"
              className="max-h-64 w-full object-contain bg-black"
            />
          ) : (
            <video
              src={URL.createObjectURL(file)}
              controls
              className="max-h-64 w-full bg-black"
            />
          )}

          <p className="truncate bg-[#1c1c1c] px-3 py-2 text-xs text-gray-400">
            {file.name}
          </p>
        </div>
      )}
    </div>
  );
}
