"use client";

import { useCallback, useEffect, useState } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { profileService } from "@/features/profile/profile.service";

import { AppShell, PageHeader } from "@/components/layout/shell";
import { Btn } from "@/components/ui/btn";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { Icon } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/avatar";
import WallpaperSettings from "@/components/settings/wallpaper-settings";

const TABS = [
  { id: "account", label: "Account", connected: true, icon: "contacts" },
  { id: "notifications", label: "Notifications", connected: false, icon: "bell" },
  { id: "appearance", label: "Appearance", connected: true, icon: "sun" },
  { id: "chat", label: "Chat settings", connected: false, icon: "chats" },
  { id: "storage", label: "Storage and data", connected: false, icon: "archive" },
  { id: "privacy", label: "Privacy", connected: false, icon: "lock" },
];

const inputClass =
  "w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary";

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("account");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [about, setAbout] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await profileService.getMyProfile();
      const u = result.user;
      setProfile(u);
      setName(u.name || "");
      setUsername(u.username || "");
      setAbout(u.about || "");
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load profile");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError("");
    try {
      setIsSaving(true);
      const result = await profileService.updateProfile({
        name: name.trim(),
        username: username.trim(),
        about: about.trim(),
      });
      setProfile((p) =>
        result?.user
          ? result.user
          : p
            ? {
                ...p,
                name: name.trim(),
                username: username.trim(),
                about: about.trim(),
              }
            : p
      );
      toast({ title: "Saved", description: "Profile updated." });
    } catch (err) {
      setSaveError(err.response?.data?.message || "Unable to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const tab = TABS.find((t) => t.id === activeTab) || TABS[0];
  const avatarSource = profile || user;

  return (
    <ToastProvider>
      <AppShell active="settings" user={user}>
        <div className="flex min-w-0 flex-1 flex-col">
          <PageHeader
            title="Settings"
            subtitle="Manage your account and preferences"
          />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-5xl px-5 py-6">
              <div className="grid gap-5 md:grid-cols-[240px_1fr]">
                {/* Section navigation */}
                <nav
                  aria-label="Settings sections"
                  className="h-fit space-y-1 rounded-[20px] border border-sd-border p-2.5 sd-grad-card"
                >
                  {TABS.map((t) => {
                    const isActive = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex w-full items-center gap-3 rounded-[13px] px-3 py-2.5 text-left text-sm transition-all ${
                          isActive
                            ? "sd-grad-active text-sd-pink shadow-[inset_0_0_0_1px_rgba(240,166,198,0.12)]"
                            : "text-sd-muted hover:bg-sd-card hover:text-sd-text"
                        }`}
                      >
                        <Icon name={t.icon} size={17} className="shrink-0" />
                        <span className="flex-1 truncate font-medium">
                          {t.label}
                        </span>
                        {!t.connected && (
                          <span className="shrink-0 rounded-full bg-sd-icon px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sd-faint">
                            soon
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Active section */}
                <section className="min-w-0">
                  {tab.id === "appearance" ? (
                    <WallpaperSettings />
                  ) : isLoading ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-border bg-sd-panel/60 px-6 py-16 text-sd-muted">
                      <div className="h-8 w-8 animate-pulse rounded-full sd-grad-primary" />
                      <p className="text-sm">Loading…</p>
                    </div>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-danger/30 bg-sd-danger/5 px-6 py-16 text-center">
                      <p className="text-sm text-sd-danger">{error}</p>
                      <Btn variant="outline" size="sm" onClick={load}>
                        Retry
                      </Btn>
                    </div>
                  ) : tab.id === "account" ? (
                    <div className="space-y-5">
                      <div className="relative overflow-hidden rounded-[20px] border border-sd-border p-5 sd-grad-card">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-[#bd4a7e]/25 blur-3xl"
                        />
                        <div className="relative flex items-center gap-4">
                          <div className="sd-grad-ring rounded-full p-[2.5px]">
                            <Avatar
                              src={avatarSource?.avatar?.url}
                              name={avatarSource?.name || "U"}
                              size={58}
                              className="border-2 border-sd-panel"
                            />
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate text-lg font-semibold text-sd-text">
                              {profile?.name || "Your profile"}
                            </h2>
                            <p className="truncate text-xs text-sd-muted">
                              @{profile?.username || "username"}
                            </p>
                            <p className="mt-1 truncate text-xs text-sd-faint">
                              {profile?.email || user?.email || ""}
                            </p>
                          </div>
                        </div>
                      </div>

                      <form
                        onSubmit={handleSave}
                        className="rounded-[20px] border border-sd-border bg-sd-panel p-5 sm:p-6"
                      >
                        <div className="mb-5">
                          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                            Personal information
                          </h2>
                          <p className="mt-1 text-xs text-sd-faint">
                            This is how you appear to other people on Exchango.
                          </p>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label
                              htmlFor="settings-name"
                              className="mb-2 block text-xs font-semibold text-sd-muted"
                            >
                              Name
                            </label>
                            <input
                              id="settings-name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="settings-username"
                              className="mb-2 block text-xs font-semibold text-sd-muted"
                            >
                              Username
                            </label>
                            <input
                              id="settings-username"
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="settings-about"
                              className="mb-2 block text-xs font-semibold text-sd-muted"
                            >
                              About
                            </label>
                            <textarea
                              id="settings-about"
                              value={about}
                              onChange={(e) => setAbout(e.target.value)}
                              rows={3}
                              className={`${inputClass} resize-none`}
                            />
                          </div>
                          {saveError && (
                            <p className="text-xs text-sd-danger">{saveError}</p>
                          )}
                          <div className="flex justify-end pt-1">
                            <Btn
                              type="submit"
                              variant="primary"
                              size="md"
                              disabled={isSaving}
                            >
                              {isSaving ? "Saving…" : "Save changes"}
                            </Btn>
                          </div>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="relative overflow-hidden rounded-[20px] border border-sd-border p-6 sd-grad-card sm:p-8">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#6b51a8]/25 blur-3xl"
                      />
                      <div className="relative flex flex-col items-start gap-4">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl sd-grad-violet text-white shadow-[0_10px_26px_rgba(107,81,168,0.35)]">
                          <Icon name={tab.icon} size={22} />
                        </span>
                        <div>
                          <span className="sd-grad-chip inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f8d8e7]">
                            Coming soon
                          </span>
                          <h2 className="mt-3 font-display text-2xl tracking-[0.03em] text-sd-text">
                            {tab.label}
                          </h2>
                          <p className="mt-2 max-w-md text-sm leading-relaxed text-sd-muted">
                            This settings section has no backend endpoint in the
                            current API. It is intentionally left non-functional
                            rather than faked with mock data.
                          </p>
                        </div>
                        <Btn variant="outline" size="sm" onClick={() => setActiveTab("account")}>
                          Back to account
                        </Btn>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    </ToastProvider>
  );
}
