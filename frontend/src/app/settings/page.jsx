"use client";

import { useCallback, useEffect, useState } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { useProfileStore } from "@/stores/profile.store";

import { AppShell, PageHeader } from "@/components/layout/shell";
import { Btn } from "@/components/ui/btn";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { Icon } from "@/components/ui/icons";
import { Avatar } from "@/components/ui/avatar";
import { GlassSurface } from "@/components/ui/glass-surface";
import EditProfileForm from "@/components/profile/edit-profile-form";
import WallpaperSettings from "@/components/settings/wallpaper-settings";

const SETTINGS_CATEGORIES = [
  { id: "account", label: "Account", icon: "lock", desc: "Manage your account and security" },
  { id: "notifications", label: "Notifications", icon: "bell", desc: "Manage notifications and sounds" },
  { id: "appearance", label: "Appearance", icon: "sun", desc: "Dark mode, theme and wallpaper" },
  { id: "chats", label: "Chat settings", icon: "chats", desc: "Chat settings and preferences" },
  { id: "storage", label: "Storage and data", icon: "archive", desc: "Storage usage and media" },
  { id: "privacy", label: "Privacy", icon: "shield", desc: "Control your privacy and safety" },
];

const CategoryButton = ({ cat, isActive, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={isActive ? "page" : undefined}
    className={`flex w-full items-center gap-3 rounded-[12px] px-4 py-3 text-left transition-all ${
      isActive
        ? "sd-grad-active text-sd-pink shadow-[inset_0_0_0_1px_rgba(240,166,198,0.12)]"
        : "text-sd-muted hover:bg-sd-card hover:text-sd-text"
    }`}
  >
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-sd-icon">
      <Icon name={cat.icon} size={18} />
    </div>
    <div className="min-w-0 flex-1">
      <h3 className="text-sm font-medium text-sd-text">{cat.label}</h3>
      <p className="text-[10px] text-sd-faint">{cat.desc}</p>
    </div>
    <Icon
      name="chevronRight"
      size={14}
      className={`shrink-0 ${isActive ? "text-sd-pink" : "text-sd-faint"}`}
    />
  </button>
);

function SettingCard({ title, desc, type, value, onChange }) {
  const [isOn, setIsOn] = useState(Boolean(value));

  return (
    <div className="mb-2 rounded-[14px] border border-sd-border/60 bg-sd-panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-sd-text">{title}</h4>
          {desc && <p className="mt-0.5 text-xs text-sd-faint">{desc}</p>}
        </div>
        {type === "toggle" ? (
          <button
            type="button"
            role="switch"
            aria-checked={isOn}
            aria-label={title}
            onClick={() => setIsOn((prev) => !prev)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors focus:outline-none ${
              isOn
                ? "border-sd-primary bg-sd-primary/80"
                : "border-sd-border bg-sd-icon"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                isOn ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        ) : (
          <Btn variant="outline" size="xs" onClick={onChange}>
            Change
          </Btn>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();

  const profile = useProfileStore((state) => state.profile);
  const loadProfile = useProfileStore((state) => state.loadProfile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const isUpdating = useProfileStore((state) => state.isUpdating);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("account");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      await loadProfile();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load profile");
    } finally {
      setIsLoading(false);
    }
  }, [loadProfile]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (data) => {
    const updated = await updateProfile(data);
    toast({ title: "Saved", description: "Profile updated." });
    return updated;
  };

  const displayProfile = profile || user;
  const avatarSource = displayProfile?.avatar?.url;
  const displayName = displayProfile?.name || "Your profile";
  const displayUsername = displayProfile?.username || "username";
  const displayEmail = displayProfile?.email || user?.email || "";

  return (
    <ToastProvider>
      <AppShell active="settings" user={user}>
        <div className="flex h-full min-w-0 flex-1 flex-col">
          <PageHeader
            title="Settings"
            subtitle="Manage your account and preferences"
          />

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-[1200px]">
              <div className="flex flex-col gap-4 md:flex-row md:gap-6">
                {/* Left navigation - ~32% width */}
                <aside className="flex-shrink-0 md:w-[32%]">
                  <GlassSurface
                    variant="regular"
                    className="space-y-1.5 rounded-[20px] border border-sd-border/60 p-5 sd-grad-card backdrop-blur-sm"
                  >
                    <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                      Settings
                    </h2>
                    {SETTINGS_CATEGORIES.map((cat) => (
                      <CategoryButton
                        key={cat.id}
                        cat={cat}
                        isActive={
                          activeSection === cat.id ||
                          (cat.id === "account" && activeSection === "profile") ||
                          (cat.id === "appearance" &&
                            activeSection === "wallpaper")
                        }
                        onClick={() => setActiveSection(cat.id)}
                      />
                    ))}
                  </GlassSurface>
                </aside>

                {/* Right content - ~68% width */}
                <section className="min-w-0 flex-1">
                  {/* Profile header (always reflects the latest store data) */}
                  <div className="mb-5 flex items-center gap-4 rounded-[18px] border border-sd-border/60 p-4 sd-grad-card">
                    <Avatar
                      src={avatarSource}
                      name={displayName}
                      size={56}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-semibold text-sd-text">
                        {displayName}
                      </h2>
                      <p className="truncate text-xs text-sd-muted">
                        @{displayUsername}
                      </p>
                      {displayEmail && (
                        <p className="truncate text-xs text-sd-faint">
                          {displayEmail}
                        </p>
                      )}
                    </div>
                    <Btn
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveSection("profile")}
                    >
                      Edit profile
                    </Btn>
                  </div>

                  {activeSection === "profile" ? (
                    <EditProfileForm
                      profile={displayProfile}
                      onSave={handleSave}
                      onCancel={() => setActiveSection("account")}
                      isUpdating={isUpdating}
                      mode="full"
                    />
                  ) : activeSection === "wallpaper" ? (
                    <div className="space-y-4">
                      <button
                        type="button"
                        onClick={() => setActiveSection("appearance")}
                        className="flex items-center gap-2 text-sm text-sd-muted hover:text-sd-text"
                      >
                        <Icon name="arrowLeft" size={16} />
                        Back to Appearance
                      </button>
                      <WallpaperSettings />
                    </div>
                  ) : (
                    <GlassSurface
                      variant="regular"
                      className="min-h-0 flex-1 rounded-[20px] border border-sd-border/60 p-5 backdrop-blur-sm sd-grad-card sm:p-6"
                    >
                      {error && (
                        <div className="mb-4 flex items-center justify-between gap-3 rounded-[12px] border border-sd-danger/30 bg-sd-danger/10 px-4 py-3 text-sm text-sd-danger">
                          <span>{error}</span>
                          <Btn variant="outline" size="xs" onClick={load}>
                            Retry
                          </Btn>
                        </div>
                      )}

                      {isLoading && !profile ? (
                        <div className="flex flex-col items-center justify-center gap-3 py-16 text-sd-muted">
                          <div className="h-8 w-8 animate-pulse rounded-full sd-grad-primary" />
                          <p className="text-sm">Loading…</p>
                        </div>
                      ) : (
                        /* Two-column content area */
                        <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
                          {/* Column 1 */}
                          <div className="space-y-5">
                            {/* Account */}
                            <div>
                              <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                                Account
                              </h3>
                              <SettingCard
                                title="Personal information"
                                desc={`${displayName} · @${displayUsername}`}
                                type="action"
                                onChange={() => setActiveSection("profile")}
                              />
                              <SettingCard
                                title="Security"
                                desc="Two-step verification"
                                type="action"
                              />
                            </div>

                            {/* Appearance */}
                            <div>
                              <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                                Appearance
                              </h3>
                              <SettingCard
                                title="Dark mode"
                                desc="Use the dark Exchango theme"
                                type="toggle"
                                value={true}
                              />
                              <SettingCard
                                title="Theme"
                                desc="Accent and surface colours"
                                type="action"
                              />
                              <SettingCard
                                title="Wallpaper"
                                desc="Chat background and wallpaper presets"
                                type="action"
                                onChange={() => setActiveSection("wallpaper")}
                              />
                              <SettingCard
                                title="Chat appearance"
                                desc="Message font size and bubble style"
                                type="action"
                              />
                            </div>

                            {/* Chat settings */}
                            <div>
                              <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                                Chat settings
                              </h3>
                              <SettingCard
                                title="Enter key sends"
                                desc="Send messages with the Enter key"
                                type="toggle"
                                value={true}
                              />
                              <SettingCard
                                title="Media settings"
                                desc="Auto-download photos and media"
                                type="action"
                              />
                              <SettingCard
                                title="Message preferences"
                                desc="Message actions and notifications"
                                type="action"
                              />
                            </div>
                          </div>

                          {/* Column 2 */}
                          <div className="space-y-5">
                            {/* Privacy */}
                            <div>
                              <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                                Privacy
                              </h3>
                              <SettingCard
                                title="Last seen"
                                desc="Who can see when you were last online"
                                type="action"
                              />
                              <SettingCard
                                title="Online status"
                                desc="Who can see when you are online"
                                type="action"
                              />
                              <SettingCard
                                title="Blocked contacts"
                                desc="Manage blocked users"
                                type="action"
                              />
                              <SettingCard
                                title="Profile photo"
                                desc="Who can see your profile photo"
                                type="action"
                              />
                              <SettingCard
                                title="About"
                                desc="Who can see your about text"
                                type="action"
                              />
                              <SettingCard
                                title="Read receipts"
                                desc="Send read receipts for messages"
                                type="toggle"
                                value={true}
                              />
                            </div>

                            {/* Storage and data */}
                            <div>
                              <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                                Storage and data
                              </h3>
                              <SettingCard
                                title="Storage usage"
                                desc="Media stored in your chats"
                                type="action"
                              />
                              <SettingCard
                                title="Manage media"
                                desc="Review and remove stored media"
                                type="action"
                              />
                              <SettingCard
                                title="Data usage"
                                desc="Control media upload and download quality"
                                type="action"
                              />
                            </div>

                            {/* Notifications */}
                            <div>
                              <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-sd-muted">
                                Notifications
                              </h3>
                              <SettingCard
                                title="Message notifications"
                                desc="Notify me about new messages"
                                type="toggle"
                                value={true}
                              />
                              <SettingCard
                                title="Group notifications"
                                desc="Notify me about group messages"
                                type="toggle"
                                value={true}
                              />
                              <SettingCard
                                title="Call notifications"
                                desc="Notify me about incoming calls"
                                type="toggle"
                                value={true}
                              />
                              <SettingCard
                                title="Sound"
                                desc="Play a sound for notifications"
                                type="toggle"
                                value={true}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </GlassSurface>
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
