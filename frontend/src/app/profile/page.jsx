"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { useProfileStore } from "@/stores/profile.store";

import { AppShell, PageHeader } from "@/components/layout/shell";
import { Btn } from "@/components/ui/btn";
import { Modal } from "@/components/ui/modal";
import { ToastProvider, useToast } from "@/components/ui/toast";
import ProfileCard from "@/features/profile/profile-card";
import EditProfileForm from "@/components/profile/edit-profile-form";

export default function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();

  const {
    profile,
    isLoading,
    isUpdating,
    error,
    loadProfile,
    updateProfile,
    uploadAvatar,
    deleteAvatar,
  } = useProfileStore();

  const [isEditing, setIsEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    loadProfile().catch(() => {});
  }, [loadProfile]);

  const handleSave = async (data) => {
    await updateProfile(data);
    setIsEditing(false);
    toast({ title: "Saved", description: "Profile updated." });
  };

  const handleDeleteAvatar = async () => {
    try {
      await deleteAvatar();
      setDeleteOpen(false);
      toast({ title: "Removed", description: "Profile picture deleted." });
    } catch {
      toast({ title: "Unable to delete photo", variant: "error" });
    }
  };

  return (
    <ToastProvider>
      <AppShell active="profile" user={user}>
        <div className="flex min-w-0 flex-1 flex-col">
          <PageHeader
            title="Profile"
            subtitle="Your public presence on Exchango"
            actions={
              <Btn
                asChild
                variant="secondary"
                size="sm"
                onClick={() => router.push("/chat")}
              >
                <button>Back to chats</button>
              </Btn>
            }
          />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl px-5 py-6">
              {isLoading && !profile ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-[22px] border border-sd-border bg-sd-panel/60 px-6 py-16 text-sd-muted">
                  <div className="sd-grad-avatar h-10 w-10 animate-pulse rounded-full" />
                  <p className="text-sm">Loading profile…</p>
                </div>
              ) : error && !profile ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-[22px] border border-sd-danger/30 bg-sd-danger/5 px-6 py-16 text-center">
                  <p className="text-sm text-sd-danger">{error}</p>
                  <Btn
                    variant="outline"
                    size="sm"
                    onClick={() => loadProfile().catch(() => {})}
                  >
                    Try again
                  </Btn>
                </div>
              ) : profile ? (
                isEditing ? (
                  <EditProfileForm
                    profile={profile}
                    onSave={handleSave}
                    onCancel={() => setIsEditing(false)}
                    isUpdating={isUpdating}
                  />
                ) : (
                  <ProfileCard
                    profile={profile}
                    user={user}
                    onEdit={() => setIsEditing(true)}
                    onDeleteAvatar={() => setDeleteOpen(true)}
                    onUpload={uploadAvatar}
                    isUpdating={isUpdating}
                  />
                )
              ) : null}
            </div>
          </div>

          <Modal
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            title="Remove profile picture"
            className="max-w-sm"
          >
            <p className="mb-5 text-sm text-sd-muted">
              This will remove your current profile picture. This cannot be
              undone.
            </p>
            <div className="flex justify-end gap-2">
              <Btn
                variant="ghost"
                size="sm"
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </Btn>
              <Btn
                variant="danger"
                size="sm"
                onClick={handleDeleteAvatar}
                disabled={isUpdating}
              >
                {isUpdating ? "Removing…" : "Remove photo"}
              </Btn>
            </div>
          </Modal>
        </div>
      </AppShell>
    </ToastProvider>
  );
}
