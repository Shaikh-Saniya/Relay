
"use client";

import { useState } from "react";

export default function EditProfileForm({
  profile,
  onSave,
  onCancel,
  isUpdating
}) {
  const [name, setName] = useState(profile?.name || "");
  const [username, setUsername] = useState(profile?.username || "");
  const [about, setAbout] = useState(profile?.about || "");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters");
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username.trim())) {
      setError("Enter a valid username (3-30 characters)");
      return;
    }

    if (about.length > 150) {
      setError("About cannot exceed 150 characters");
      return;
    }

    try {
      await onSave({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        about: about.trim()
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update profile"
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-xl space-y-5 rounded-2xl border border-gray-800 bg-[#202c33] p-6"
    >
      <h2 className="text-xl font-semibold text-white">
        Edit Profile
      </h2>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-200">
          Name
        </label>

        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          required
          className="w-full rounded-lg border border-gray-600 bg-[#111b21] px-4 py-3 text-white outline-none focus:border-[#00a884]"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-200">
          Username
        </label>

        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          maxLength={30}
          required
          className="w-full rounded-lg border border-gray-600 bg-[#111b21] px-4 py-3 text-white outline-none focus:border-[#00a884]"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-200">
          About
        </label>

        <textarea
          value={about}
          onChange={(event) => setAbout(event.target.value)}
          maxLength={150}
          rows={3}
          className="w-full resize-none rounded-lg border border-gray-600 bg-[#111b21] px-4 py-3 text-white outline-none focus:border-[#00a884]"
        />

        <p className="mt-1 text-right text-xs text-gray-400">
          {about.length}/150
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isUpdating}
          className="rounded-lg bg-[#00a884] px-5 py-2 font-medium text-white hover:bg-[#008f72] disabled:opacity-50"
        >
          {isUpdating ? "Saving..." : "Save Changes"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-gray-600 px-5 py-2 text-gray-200 hover:bg-[#374248]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
