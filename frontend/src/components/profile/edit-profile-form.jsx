"use client";

import { useState } from "react";

import { Btn } from "@/components/ui/btn";

const inputClass =
  "w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary";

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
      setError(err.response?.data?.message || "Unable to update profile");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="sd-grad-card space-y-5 rounded-[22px] border border-sd-border p-6"
    >
      <div className="flex items-center gap-3">
        <span className="sd-grad-primary flex h-10 w-10 items-center justify-center rounded-[13px] text-white shadow-[0_8px_20px_rgba(189,74,126,0.3)]">
          ✎
        </span>
        <div>
          <h2 className="font-display text-xl tracking-[0.03em] text-sd-text">
            Edit profile
          </h2>
          <p className="text-xs text-sd-muted">
            Update how you appear to your contacts.
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor="profile-name"
          className="mb-2 block text-xs font-semibold text-sd-muted"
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
          className="mb-2 block text-xs font-semibold text-sd-muted"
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
          className="mb-2 block text-xs font-semibold text-sd-muted"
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

      {error && (
        <p
          role="alert"
          className="rounded-[12px] border border-sd-danger/35 bg-sd-danger/10 px-3.5 py-2.5 text-sm text-[#f7a3b7]"
        >
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Btn type="button" variant="ghost" size="md" onClick={onCancel}>
          Cancel
        </Btn>
        <Btn type="submit" variant="primary" size="md" disabled={isUpdating}>
          {isUpdating ? "Saving…" : "Save changes"}
        </Btn>
      </div>
    </form>
  );
}
