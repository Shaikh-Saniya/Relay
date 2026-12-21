"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { chatService } from "@/features/chat/chat.service";
import { searchUserByEmail } from "@/features/users/user.service";
import { useAuthStore } from "@/stores/auth.store";

import { SearchInput } from "@/components/ui/search";
import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { Modal } from "@/components/ui/modal";
import { ToastProvider, useToast } from "@/components/ui/toast";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function GroupsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast, setProviderRef } = useToast();

  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [memberEmails, setMemberEmails] = useState("");
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  const refresh = async () => {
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
  };

  useEffect(() => {
    let active = true;

    chatService
      .getConversations()
      .then((conversations) => {
        if (!active) return;
        setGroups(conversations.filter((c) => Boolean(c.isGroup)));
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e.response?.data?.message || "Unable to load groups");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
      .map((e) => e.trim())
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
      // Resolve emails to user IDs via search
      const memberIds = [];
      for (const email of emails) {
        try {
          const res = await searchUserByEmail(email);
          if (res.user) memberIds.push(getId(res.user));
        } catch {
          // skip unresolved emails
        }
      }

      const group = await chatService.createGroupConversation(groupName, memberIds);
      setGroupName("");
      setMemberEmails("");
      setCreateOpen(false);
      await refresh();
      toast({ title: "Group created", description: group.groupName || group.name });
      router.push(`/chat?conversation=${getId(group)}`);
    } catch (err) {
      setCreateError(err.response?.data?.message || "Unable to create group");
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpen = (group) => {
    router.push(`/chat?conversation=${getId(group)}`);
  };

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-sd-bg text-sd-text">
        <aside className="hidden shrink-0 flex-col items-center justify-between border-r border-[#30274a] bg-sd-rail py-5 gap-2 md:flex" style={{ width: 64 }}>
          <div className="flex flex-col items-center gap-4">
            <button title="Chats" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☰</button>
            <button title="Calls" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☎</button>
            <button title="Status" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">◉</button>
            <button title="Groups" className="flex h-11 w-11 items-center justify-center rounded-full bg-sd-raised text-sd-pink">👥</button>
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
            <h1 className="text-xl font-semibold font-display">My Groups</h1>
            <Btn asChild variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <button>Create group</button>
            </Btn>
          </header>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sd-muted">Loading groups…</div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <p className="text-sd-danger">{error}</p>
                <Btn variant="outline" size="sm" onClick={load}>Retry</Btn>
              </div>
            ) : (
              <>
                <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search groups" />
                {filtered.length === 0 && (
                  <div className="mt-6 flex h-full flex-col items-center justify-center gap-2 text-sd-muted">
                    <p>No groups found.</p>
                    <Btn variant="outline" size="sm" onClick={() => setCreateOpen(true)}>Create your first group</Btn>
                  </div>
                )}
                {filtered.length > 0 && (
                  <div className="mt-4 space-y-1">
                    {filtered.map((group) => (
                      <ListRow
                        key={getId(group)}
                        avatar={group.groupImage}
                        name={group.groupName || "Unnamed Group"}
                        preview={group.lastMessage?.text || `${(group.participants || []).length} members`}
                        time={group.updatedAt ? new Date(group.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                        unread={group.unreadCount || 0}
                        active={false}
                        onSelect={() => handleOpen(group)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Group">
            <form onSubmit={handleCreate} className="space-y-3">
              <label className="block text-xs text-sd-muted">Group name</label>
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Rooftop Crew"
                maxLength={100}
                className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
              />
              <label className="block text-xs text-sd-muted mt-2">Member emails (comma separated)</label>
              <input
                value={memberEmails}
                onChange={(e) => setMemberEmails(e.target.value)}
                placeholder="lucia@example.com, raul@example.com"
                className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
              />
              {createError && <p className="text-xs text-sd-danger">{createError}</p>}
              <div className="flex justify-end gap-2">
                <Btn variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Btn>
                <Btn type="submit" variant="primary" size="sm" disabled={isCreating}>
                  {isCreating ? "Creating…" : "Create group"}
                </Btn>
              </div>
            </form>
          </Modal>
        </main>
      </div>
    </ToastProvider>
  );
}
