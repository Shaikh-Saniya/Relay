
"use client";

import { useEffect, useState } from "react";

import ProfileCard from "@/features/profile/profile-card";
import EditProfileForm from "@/components/profile/edit-profile-form";

import { useProfileStore } from "@/stores/profile.store";

export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);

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

  useEffect(() => {
    loadProfile().catch(() => {});
  }, [loadProfile]);

  const handleSave = async (profileData) => {
    await updateProfile(profileData);
    setIsEditing(false);
  };

  const handleDeleteAvatar = async () => {
    if (!window.confirm("Remove your profile picture?")) {
      return;
    }

    await deleteAvatar();
  };

  if (isLoading && !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#111b21] text-white">
        Loading profile...
      </main>
    );
  }

  if (error && !profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#111b21] text-white">
        <p className="text-red-400">{error}</p>

        <button
          onClick={() => loadProfile().catch(() => {})}
          className="rounded-lg bg-[#00a884] px-5 py-2 text-white"
        >
          Try Again
        </button>
      </main>
    );
  }

  if (!profile) return null;

  return (
    <main className="min-h-screen bg-[#111b21] px-4 py-10 text-white">

      <div className="mx-auto max-w-2xl">

        <h1 className="mb-2 text-3xl font-bold">
          Profile
        </h1>

        <p className="mb-8 text-sm text-gray-400">
          Manage your personal information and profile picture.
        </p>

        {isEditing ? (
          <EditProfileForm
            profile={profile}
            onSave={handleSave}
            onCancel={() => setIsEditing(false)}
            isUpdating={isUpdating}
          />
        ) : (
          <ProfileCard
            profile={profile}
            onEdit={() => setIsEditing(true)}
            onDeleteAvatar={handleDeleteAvatar}
            onUpload={uploadAvatar}
            isUpdating={isUpdating}
          />
        )}

      </div>
    </main>
  );
}
