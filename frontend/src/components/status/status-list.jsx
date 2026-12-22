"use client";

import { Avatar } from "@/components/ui/avatar";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
};

function StatusRing({ user, hasUnseen, size = 56 }) {
  return (
    <div
      className={`shrink-0 rounded-full p-[2.5px] ${
        hasUnseen ? "sd-grad-ring" : "bg-sd-border"
      }`}
    >
      <div className="rounded-full border-2 border-sd-rail bg-sd-rail">
        <Avatar
          src={user?.avatar?.url}
          name={user?.name || "User"}
          size={size}
        />
      </div>
    </div>
  );
}

export default function StatusList({
  groups = [],
  isLoading,
  error,
  onOpenGroup,
  onOpenCreator,
  onClose,
}) {
  const myGroup = groups.find((group) => group.isMine);
  const contactGroups = groups.filter((group) => !group.isMine);
  const myStatuses = myGroup?.statuses || [];

  const latestTime = (group) => {
    if (!group?.statuses?.length) return null;
    return group.statuses[group.statuses.length - 1].createdAt;
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="sd-grad-panel shrink-0 border-b border-sd-border/60 px-5 py-4 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl tracking-[0.04em] text-sd-text">
              Status
            </h1>
            <p className="mt-0.5 text-xs text-sd-muted">
              Share a moment — it disappears after 24 hours.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCreator && (
              <Btn variant="primary" size="sm" onClick={onOpenCreator}>
                <Icon name="plus" size={15} />
                Add status
              </Btn>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close statuses"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-sd-icon text-sd-muted transition-colors hover:bg-sd-icon-hover hover:text-sd-text min-h-[44px] min-w-[44px]"
              >
                <Icon name="close" size={17} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-5 py-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-border bg-sd-panel/60 px-6 py-16 text-sd-muted">
            <div className="sd-grad-avatar h-9 w-9 animate-pulse rounded-full" />
            <p className="text-sm">Loading statuses…</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-danger/30 bg-sd-danger/5 px-6 py-16 text-center">
            <p className="text-sm text-sd-danger">{error}</p>
            {onOpenCreator && (
              <Btn variant="outline" size="sm" onClick={onOpenCreator}>
                Post a status
              </Btn>
            )}
          </div>
        ) : (
          <>
            {/* MY STATUS */}
            <div className="relative overflow-hidden rounded-[22px] border border-sd-border p-4 sd-grad-card">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-[#ff8a7a]/25 blur-3xl"
              />
              <div className="relative flex items-center gap-4">
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      myStatuses.length ? onOpenGroup(myGroup) : onOpenCreator?.()
                    }
                    aria-label={
                      myStatuses.length ? "View my status" : "Add a status"
                    }
                    className={`block rounded-full p-[2.5px] transition-transform hover:scale-[1.03] ${
                      myStatuses.length ? "sd-grad-ring" : "bg-sd-border"
                    } min-h-[44px] min-w-[44px]`}
                  >
                    <span className="block rounded-full border-2 border-sd-panel bg-sd-panel">
                      <Avatar
                        src={myGroup?.user?.avatar?.url}
                        name={myGroup?.user?.name || "Me"}
                        size={58}
                      />
                    </span>
                  </button>

                  {onOpenCreator && (
                    <button
                      type="button"
                      title="Add a status"
                      onClick={onOpenCreator}
                      className="sd-grad-primary absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-sd-panel text-[var(--on-accent)] shadow-lg transition-transform hover:scale-105 min-h-[44px] min-w-[44px]"
                    >
                      <Icon name="plus" size={13} strokeWidth={2.4} />
                    </button>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sd-pink">
                    My status
                  </p>
                  <p className="mt-0.5 truncate text-base font-semibold text-sd-text">
                    {myStatuses.length
                      ? `${myStatuses.length} update${
                          myStatuses.length === 1 ? "" : "s"
                        }`
                      : "No status yet"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-sd-muted">
                    {myStatuses.length
                      ? `${formatTime(latestTime(myGroup))} · view status`
                      : "Share a thought, photo or clip"}
                  </p>
                </div>

                {onOpenCreator && (
                  <Btn
                    variant="secondary"
                    size="sm"
                    className="hidden shrink-0 sm:inline-flex"
                    onClick={onOpenCreator}
                  >
                    {myStatuses.length ? "Add another" : "Add status"}
                  </Btn>
                )}
              </div>
            </div>

            {/* CONTACTS */}
            <div className="mb-3 mt-6 flex items-center justify-between px-1">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sd-muted">
                Recent updates
              </h2>
              {contactGroups.length > 0 && (
                <span className="rounded-full bg-sd-icon px-2 py-0.5 text-[10px] font-semibold text-sd-muted">
                  {contactGroups.length}
                </span>
              )}
            </div>

            {contactGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-sd-border px-6 py-12 text-center text-sd-muted">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
                  <Icon name="status" size={22} />
                </span>
                <p className="max-w-xs text-sm">
                  No recent status updates from your contacts. Updates from
                  people you message will show up here.
                </p>
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {contactGroups.map((group) => {
                  const statuses = group.statuses || [];
                  const hasUnseen = statuses.some(
                    (status) => status.hasUnseen
                  );
                  const groupKey =
                    group.user?._id || group.user?.id || group.user?.name;

                  return (
                    <button
                      key={groupKey}
                      type="button"
                      onClick={() => onOpenGroup(group)}
                      className={`group flex w-full items-center gap-3 rounded-[18px] border p-3 text-left transition-all min-h-[44px] ${
                        hasUnseen
                          ? "border-sd-border sd-grad-thread hover:brightness-110"
                          : "border-sd-border bg-sd-panel hover:bg-sd-card"
                      }`}
                    >
                      <StatusRing user={group.user} hasUnseen={hasUnseen} />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-sd-text">
                          {group.user?.name || "Unknown"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-sd-muted">
                          {formatTime(latestTime(group))}
                        </p>
                        <p className="mt-0.5 text-[11px] text-sd-faint">
                          {statuses.length} update
                          {statuses.length === 1 ? "" : "s"}
                        </p>
                      </div>

                      {hasUnseen && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#f0a6c6] shadow-[0_0_10px_rgba(240,166,198,0.7)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
