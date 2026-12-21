"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { profileService } from "@/features/profile/profile.service";

import { SearchInput } from "@/components/ui/search";
import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { Modal } from "@/components/ui/modal";
import { ToastProvider, useToast } from "@/components/ui/toast";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

const TABS = [
  { id: "account", label: "Account", connected: true },
  { id: "notifications", label: "Notifications", connected: false },
  { id: "appearance", label: "Appearance", connected: false },
  { id: "chat", label: "Chat settings", connected: false },
  { id: "storage", label: "Storage and data", connected: false },
  { id: "privacy", label: "Privacy", connected: false },
];

export default function SettingsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast, setProviderRef } = useToast();

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("account");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [about, setAbout] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  useEffect(() => {
    let active = true;

    profileService
      .getMyProfile()
      .then((result) => {
        if (!active) return;
        const u = result.user;
        setProfile(u);
        setName(u.name || "");
        setUsername(u.username || "");
        setAbout(u.about || "");
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e.response?.data?.message || "Unable to load profile");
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
    setSaveError("");
    try {
      setIsSaving(true);
      await profileService.updateProfile({
        name: name.trim(),
        username: username.trim(),
        about: about.trim(),
      });
      setProfile((p) => (p ? { ...p, name: name.trim(), username: username.trim(), about: about.trim() } : p));
      toast({ title: "Saved", description: "Profile updated." });
    } catch (err) {
      setSaveError(err.response?.data?.message || "Unable to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const tab = TABS.find((t) => t.id === activeTab);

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
            onClick={() => router.push("/profile")}
            title="Profile"
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-sd-raised text-lg font-semibold hover:border-sd-violet"
          >
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
          </button>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#30274a] px-5 bg-sd-rail">
            <h1 className="text-xl font-semibold font-display">Settings</h1>
            <Btn asChild variant="secondary" size="sm" onClick={() => router.push("/chat")}>
              <button>Back to chats</button>
            </Btn>
          </header>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            <div className="flex gap-1 mb-6 border-b border-[#30274a] pb-2">
              {TABS.map((t) => (
                <Btn
                  key={t.id}
                  variant={activeTab === t.id ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab(t.id)}
                  disabled={!t.connected && activeTab !== t.id}
                >
                  {t.label}
                  {!t.connected && (
                    <span className="ml-1 text-[10px] opacity-60">unavailable</span>
                  )}
                </Btn>
              ))}
            </div>

            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sd-muted">Loading…</div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <p className="text-sd-danger">{error}</p>
                <Btn variant="outline" size="sm" onClick={load}>Retry</Btn>
              </div>
            ) : (
              <div className="space-y-6">
                {tab.id === "account" ? (
                  <div className="space-y-4">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-sd-muted">Personal information</h2>
                    <form onSubmit={handleSave} className="space-y-3 max-w-md">
                      <div>
                        <label className="block text-xs text-sd-muted mb-1">Name</label>
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-sd-muted mb-1">Username</label>
                        <input
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-sd-muted mb-1">About</label>
                        <textarea
                          value={about}
                          onChange={(e) => setAbout(e.target.value)}
                          rows={3}
                          className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
                        />
                      </div>
                      {saveError && <p className="text-xs text-sd-danger">{saveError}</p>}
                      <Btn type="submit" variant="primary" size="sm" disabled={isSaving}>
                        {isSaving ? "Saving…" : "Save changes"}
                      </Btn>
                    </form>
                    <p className="text-xs text-sd-muted">
                      Changes are sent to <code>PATCH /users/me</code> on the existing backend.
                    </p>
                  </div>
                ) : (
                  <div className="max-w-md">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-sd-muted">{tab.label}</h2>
                    <div className="mt-2 rounded-lg border border-[#2c2440] bg-[#221b31] p-4">
                      <p className="text-sm text-sd-text">This settings section has no backend endpoint in the current API.</p>
                      <p className="mt-1 text-xs text-sd-muted">
                        It is intentionally left non-functional rather than faked with mock data.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
