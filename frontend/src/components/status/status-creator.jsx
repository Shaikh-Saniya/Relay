"use client";

import { useState } from "react";

import { statusService } from "@/features/status/status.service";
import StatusUpload from "./status-upload";

export default function StatusCreator({ onCreated, onClose }) {
  const [mode, setMode] = useState("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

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
        file: mode === "media" ? file : undefined
      });

      onCreated(status);
    } catch (createError) {
      setError(
        createError.response?.data?.message ||
          "Unable to post your status"
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#333333] bg-[#151515] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">My status</h2>

          <button
            type="button"
            onClick={onClose}
            className="text-xl text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => setMode("text")}
            className={`flex-1 rounded-lg px-3 py-2 text-sm ${
              mode === "text"
                ? "bg-green-600 text-white"
                : "bg-[#252525] text-gray-300 hover:bg-[#333333]"
            }`}
          >
            Text
          </button>

          <button
            type="button"
            onClick={() => setMode("media")}
            className={`flex-1 rounded-lg px-3 py-2 text-sm ${
              mode === "media"
                ? "bg-green-600 text-white"
                : "bg-[#252525] text-gray-300 hover:bg-[#333333]"
            }`}
          >
            Photo / Video
          </button>
        </div>

        {mode === "text" ? (
          <div
            className="flex h-56 items-center justify-center rounded-lg p-4 text-center text-lg font-medium"
            style={{
              background:
                "linear-gradient(135deg, #0b3d2e 0%, #121212 100%)"
            }}
          >
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Type a status"
              maxLength={2000}
              className="h-full w-full resize-none bg-transparent text-center text-lg outline-none placeholder:text-gray-400"
            />
          </div>
        ) : (
          <StatusUpload file={file} onFileSelect={setFile} />
        )}

        {error && (
          <p className="mt-3 text-sm text-red-400">{error}</p>
        )}

        <button
          type="button"
          disabled={isSaving}
          onClick={handlePost}
          className="mt-4 w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
        >
          {isSaving ? "Posting..." : "Post status"}
        </button>
      </div>
    </div>
  );
}
