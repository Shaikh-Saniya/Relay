"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { useProfileStore } from "@/stores/profile.store";

import { Btn } from "@/components/ui/btn";
import { Modal } from "@/components/ui/modal";
import { ToastProvider, useToast } from "@/components/ui/toast";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast, setProviderRef } = useToast();

  const {
    profile,
    isLoading,
    isUpdating,
    error,
    loadProfile,
    updateProfile,
    uploadAvatar,
    deleteAvatar
  } = useProfileStore();

  const [isEditing, setIsEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [about, setAbout] = useState("");

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  useEffect(() => {
    let active = true;

    setIsLoading(true);

    loadProfile()
      .then((result) => {
        if (!active) return;
        const p = result.user;
        setName(p.name || "");
        setUsername(p.username || "");
        setAbout(p.about || "");
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({
        name: name.trim(),
        username: username.trim(),
        about: about.trim()
      });
      setIsEditing(false);
      toast({ title: "Saved", description: "Profile updated." });
    } catch {
      toast({ title: "Unable to update profile", variant: "error" });
    }
  };

  const handleDeleteAvatar = async () => {
    if (!window.confirm("Remove your profile picture?")) return;
    try {
      await deleteAvatar();
      setDeleteOpen(false);
      toast({ title: "Removed", description: "Profile picture deleted." });
    } catch {
      toast({ title: "Unable to delete photo", variant: "error" });
    }
  };

  if (isLoading && !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-sd-bg text-sd-text">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-sd-raised animate-pulse" />
          <p className="text-sm text-sd-muted">Loading profile…</p>
        </div>
      </main>
    );
  }

  if (error && !profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-sd-bg text-sd-text">
        <p className="text-sd-danger">{error}</p>
        <Btn variant="outline" size="sm" onClick={() => loadProfile().catch(() => {})}>
          Try Again
        </Btn>
      </main>
    );
  }

  if (!profile) return null;

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-sd-bg text-sd-text">
        <aside className="hidden shrink-0 flex-col items-center justify-between border-r border-[#30274a] bg-sd-rail py-5 gap-2 md:flex" style={{ width: 64 }}>
          <div className="flex flex-col items-center gap-4">
            <button title="Chats" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☰</button>
            <button title="Calls" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☎</button>
            <button title="Status" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">◉</button>
            <button title="Groups" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">👥</button>
            <button title="Contacts" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">📇</button>
          </div>
          <button
            onClick={() => router.push("/chat")}
            title="Back"
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-sd-raised text-lg font-semibold hover:border-sd-violet"
          >
            ←
          </button>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#30274a] px-5 bg-sd-rail">
            <h1 className="text-xl font-semibold font-display">Profile</h1>
            <Btn asChild variant="secondary" size="sm" onClick={() => router.push("/chat")}>
              <button>Back to chats</button>
            </Btn>
          </header>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {isEditing ? (
              <EditProfileFormSundown
                profile={profile}
                name={name}
                username={username}
                about={about}
                setName={setName}
                setUsername={setUsername}
                setAbout={setAbout}
                onSave={handleSave}
                onCancel={() => setIsEditing(false)}
                isUpdating={isUpdating}
              />
            ) : (
              <ProfileCardSundown
                profile={profile}
                user={user}
                onEdit={() => setIsEditing(true)}
                onDeleteAvatar={() => setDeleteOpen(true)}
                onUpload={uploadAvatar}
                isUpdating={isUpdating}
              />
            )}
          </div>

          <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Remove profile picture">
            <p className="text-sm text-sd-muted mb-4">This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" size="sm" onClick={() => setDeleteOpen(false)}>Cancel</Btn>
              <Btn variant="danger" size="sm" onClick={handleDeleteAvatar}>Remove Photo</Btn>
            </div>
          </Modal>
        </main>
      </div>
    </ToastProvider>
  );
}

function ProfileCardSundown({ profile, user, onEdit, onDeleteAvatar, onUpload, isUpdating }) {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="rounded-xl border border-[#30274a] bg-sd-panel p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sd-icon text-4xl font-semibold">
            {profile.avatar?.url ? (
              <img src={profile.avatar.url} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              profile.name?.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold text-sd-text">{profile.name}</h2>
            <p className="mt-1 text-xs text-sd-muted">@{profile.username}</p>
            <p className="mt-2 text-sm text-sd-text">{profile.about || "Available"}</p>
          </div>

          <div className="flex gap-2">
            <Btn variant="secondary" size="sm" onClick={onEdit}>
              Edit profile
            </Btn>
            <Btn variant="outline" size="sm" onClick={onDeleteAvatar}>
              Change photo
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditProfileFormSundown({ profile, name, username, about, setName, setUsername, setAbout, onSave, onCancel, isUpdating }) {
  return (
    <form onSubmit={onSave} className="max-w-md space-y-4">
      <div className="rounded-xl border border-[#30274a] bg-sd-panel p-6">
        <h2 className="text-lg font-semibold font-display text-sd-text mb-4">Edit Profile</h2>

        <div>
          <label className="mb-1.5 block text-xs text-sd-muted">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            required
            className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
          />
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs text-sd-muted">Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={30}
            required
            pattern="[a-zA-Z0-9_]+"
            className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
          />
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs text-sd-muted">About</label>
          <textarea
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            maxLength={150}
            rows={3}
            className="w-full resize-none rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
          />
          <p className="mt-1 text-right text-xs text-sd-muted">{about.length}/150</p>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Btn variant="ghost" size="sm" type="button" onClick={onCancel}>
            Cancel
          </Btn>
          <Btn type="submit" variant="primary" size="sm" disabled={isUpdating}>
            {isUpdating ? "Saving…" : "Save changes"}
          </Btn>
        </div>
      </div>
    </form>
  );
}
