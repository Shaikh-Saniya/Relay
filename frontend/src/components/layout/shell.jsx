"use client";

import { IconRail } from "@/components/ui/icon-rail";
import { useAuthStore } from "@/stores/auth.store";

export const AppShell = ({
  active,
  children,
  user: userProp,
  onProfile,
  className = "",
}) => {
  const storeUser = useAuthStore((state) => state.user);
  const user = userProp || storeUser;

  return (
    <div
      className={`sd-page-bg flex h-screen overflow-hidden text-sd-text ${className}`}
    >
      <IconRail active={active} user={user} onProfile={onProfile} />
      <main className="flex min-w-0 flex-1 overflow-hidden">{children}</main>
    </div>
  );
};

export const ChatShell = ({ children, active = "chats", user, onProfile }) => (
  <AppShell active={active} user={user} onProfile={onProfile}>
    {children}
  </AppShell>
);

export const PageHeader = ({ title, subtitle, actions, className = "" }) => (
  <header
    className={`flex min-h-[70px] shrink-0 items-center justify-between gap-3 border-b border-sd-border/60 px-5 py-3 ${className}`}
  >
    <div className="min-w-0">
      <h1 className="truncate text-2xl font-display leading-tight tracking-[0.04em] text-sd-text">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-0.5 truncate text-xs text-sd-muted">{subtitle}</p>
      )}
    </div>
    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
  </header>
);

export default AppShell;
