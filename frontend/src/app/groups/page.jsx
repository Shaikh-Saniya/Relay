"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { chatService } from "@/features/chat/chat.service";
import { searchUserByEmail } from "@/features/users/user.service";
import { useAuthStore } from "@/stores/auth.store";

import { AppShell, PageHeader } from "@/components/layout/shell";
import { SearchInput } from "@/components/ui/search";
import { Btn } from "@/components/ui/btn";
import { ListRow } from "@/components/ui/list-row";
import { Modal } from "@/components/ui/modal";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function GroupsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();

  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [memberEmails, setMemberEmails] = useState("");
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const conversations = await chatService.getConversations();
      setGroups(conversations.filter((c) => Boolean(c.isGroup)));
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load groups");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = groups.filter((g) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [g.groupName, ...(g.participants || []).map((p) => p.name || p.email || "")]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError("");
    const emails = memberEmails
      .split(/[,;\s]+/)
      .map((value) => value.trim())
      .filter(Boolean);

    if (!groupName.trim()) {
      setCreateError("Group name is required");
      return;
    }
    if (emails.length === 0) {
      setCreateError("Add at least one member");
      return;
    }

    try {
      setIsCreating(true);
      const memberIds = [];
      for (const memberEmail of emails) {
        try {
          const res = await searchUserByEmail(memberEmail);
          if (res.user && getId(res.user) !== getId(user)) {
            memberIds.push(getId(res.user));
          }
        } catch {
          // skip unresolved emails
        }
      }

      const uniqueIds = [...new Set(memberIds)];
      if (uniqueIds.length === 0) {
        setCreateError("None of those emails matched an Exchango user");
        return;
      }

      const group = await chatService.createGroupConversation(
        groupName,
        uniqueIds
      );
      setGroupName("");
      setMemberEmails("");
      setCreateOpen(false);
      await load();
      toast({
        title: "Group created",
        description: group.groupName || group.name || groupName,
      });
      router.push(`/chat?conversation=${getId(group)}`);
    } catch (err) {
      setCreateError(err.response?.data?.message || "Unable to create group");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <ToastProvider>
      <AppShell active="groups" user={user}>
        <div className="flex min-w-0 flex-1 flex-col">
          <PageHeader
            title="My Groups"
            subtitle={`${groups.length} group${groups.length === 1 ? "" : "s"}`}
            actions={
              <Btn variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                <Icon name="plus" size={15} />
                Create group
              </Btn>
            }
          />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-4xl px-5 py-6">
              <GlassSurface variant="regular" className="relative overflow-hidden rounded-[22px] border border-sd-border/60 p-5 sd-grad-card">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#6b51a8]/30 blur-3xl"
                />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-2xl tracking-[0.03em] text-sd-text">
                      Better together
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-sd-muted">
                      Gather your people into a group and keep every plan in
                      one thread.
                    </p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sd-grad-violet text-white shadow-[0_10px_26px_rgba(107,81,168,0.35)]">
                    <Icon name="groups" size={22} />
                  </div>
                </div>
              </GlassSurface>

              <div className="mt-5 max-w-md">
                <SearchInput
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search groups"
                />
              </div>

              <div className="mt-5">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-border bg-sd-panel/60 px-6 py-16 text-sd-muted">
                    <div className="h-8 w-8 animate-pulse rounded-full sd-grad-violet" />
                    <p className="text-sm">Loading groups…</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-danger/30 bg-sd-danger/5 px-6 py-16 text-center">
                    <p className="text-sm text-sd-danger">{error}</p>
                    <Btn variant="outline" size="sm" onClick={load}>
                      Retry
                    </Btn>
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-sd-border px-6 py-16 text-center text-sd-muted">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sd-icon text-sd-pink">
                      <Icon name="groups" size={22} />
                    </span>
                    <p className="text-sm">
                      {query.trim()
                        ? "No groups match your search."
                        : "No groups yet."}
                    </p>
                    {!query.trim() && (
                      <Btn
                        variant="outline"
                        size="sm"
                        onClick={() => setCreateOpen(true)}
                      >
                        Create your first group
                      </Btn>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {filtered.map((group) => (
                      <ListRow
                        key={getId(group)}
                        avatar={group.groupImage}
                        name={group.groupName || "Unnamed Group"}
                        preview={
                          group.lastMessage
                            ? group.lastMessage.text ||
                              "Shared an attachment"
                            : `${(group.participants || []).length} members`
                        }
                        time={
                          group.updatedAt
                            ? new Date(group.updatedAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""
                        }
                        unread={group.unreadCount || 0}
                        onSelect={() =>
                          router.push(`/chat?conversation=${getId(group)}`)
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <Modal
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            title="New Group"
            className="max-w-md"
          >
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-sd-muted">
                  Group name
                </label>
                <input
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Rooftop Crew"
                  maxLength={100}
                  className="w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold text-sd-muted">
                  Member emails
                </label>
                <input
                  value={memberEmails}
                  onChange={(e) => setMemberEmails(e.target.value)}
                  placeholder="lucia@example.com, raul@example.com"
                  className="w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary"
                />
                <p className="mt-1.5 text-[11px] text-sd-faint">
                  Separate multiple emails with commas or spaces.
                </p>
              </div>
              {createError && <p className="text-xs text-sd-danger">{createError}</p>}
              <div className="flex justify-end gap-2">
                <Btn variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Btn>
                <Btn type="submit" variant="primary" size="sm" disabled={isCreating}>
                  {isCreating ? "Creating…" : "Create group"}
                </Btn>
              </div>
            </form>
          </Modal>
        </div>
      </AppShell>
    </ToastProvider>
  );
}
