"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { contactService } from "@/features/contacts/contact.service";
import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";

import { SearchInput } from "@/components/ui/search";
import { Btn } from "@/components/ui/btn";
import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { Modal } from "@/components/ui/modal";
import { ToastProvider, useToast } from "@/components/ui/toast";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function ContactsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast, setProviderRef } = useToast();

  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [addError, setAddError] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    setProviderRef({ add: (o) => toast(o) });
  }, [toast]);

  useEffect(() => {
    let active = true;

    contactService
      .getContacts()
      .then((items) => {
        if (!active) return;
        setContacts(items);
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e.response?.data?.message || "Unable to load contacts");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [c.name, c.username, c.email]
      .filter(Boolean)
      .some((v) => v.toLowerCase().includes(q));
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    setAddError("");
    try {
      setIsAdding(true);
      await contactService.addContact(email);
      setEmail("");
      setAddOpen(false);
      await load();
      toast({ title: "Contact added", description: "Saved to your contacts." });
    } catch (err) {
      setAddError(
        err.response?.data?.message || "Unable to add this contact"
      );
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemove = async (contactUserId) => {
    if (!window.confirm("Remove this contact?")) return;
    try {
      await contactService.removeContact(contactUserId);
      await load();
      toast({ title: "Removed", description: "Contact deleted." });
    } catch {
      toast({
        title: "Error",
        description: "Unable to remove contact",
        variant: "error",
      });
    }
  };

  const handleMessage = (contact) => {
    const id = getId(contact);
    const existing = (user?.conversations || []).find(
      (c) =>
        !c.isGroup &&
        c.participants.some((p) => getId(p) === id)
    );
    if (existing) {
      router.push(`/chat?conversation=${getId(existing)}`);
    } else {
      router.push(`/chat?newContact=${id}`);
    }
  };

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-sd-bg text-sd-text">
        <aside className="hidden shrink-0 flex-col items-center justify-between border-r border-[#30274a] bg-sd-rail py-5 gap-2 md:flex" style={{ width: 64 }}>
          <div className="flex flex-col items-center gap-4">
            <button title="Chats" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☰</button>
            <button title="Calls" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☎</button>
            <button title="Status" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">◉</button>
            <button title="Groups" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">👥</button>
            <button title="Contacts" className="flex h-11 w-11 items-center justify-center rounded-full bg-sd-raised text-sd-pink">📇</button>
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
            <h1 className="text-xl font-semibold font-display">Contacts</h1>
            <Btn asChild variant="primary" size="sm" onClick={() => setAddOpen(true)}>
              <button>Add contact</button>
            </Btn>
          </header>

          <div className="flex-1 min-w-0 overflow-y-auto p-6">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sd-muted">Loading contacts…</div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center gap-2">
                <p className="text-sd-danger">{error}</p>
                <Btn variant="outline" size="sm" onClick={load}>Retry</Btn>
              </div>
            ) : (
              <>
                <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search contacts" />
                {filtered.length === 0 && (
                  <div className="mt-6 flex h-full flex-col items-center justify-center gap-2 text-sd-muted">
                    <p>No contacts found.</p>
                    <Btn variant="outline" size="sm" onClick={() => setAddOpen(true)}>Add your first contact</Btn>
                  </div>
                )}
                {filtered.length > 0 && (
                  <div className="mt-4 space-y-1">
                    {filtered.map((contact) => (
                      <ListRow
                        key={getId(contact)}
                        avatar={contact.avatar?.url}
                        name={contact.name || "Unknown User"}
                        preview={contact.email || contact.username || "No email"}
                        active={false}
                        onSelect={() => handleMessage(contact)}
                        onMenu={() => {}}
                      >
                        <div className="flex gap-2">
                          <Btn asChild variant="secondary" size="sm" onClick={() => handleMessage(contact)}>
                            <button>Message</button>
                          </Btn>
                          <Btn asChild variant="danger" size="sm" onClick={() => handleRemove(getId(contact))}>
                            <button>Remove</button>
                          </Btn>
                        </div>
                      </ListRow>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add contact">
            <form onSubmit={handleAdd} className="space-y-3">
              <label className="block text-xs text-sd-muted">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setAddError("");
                }}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#30274a] bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
              />
              {addError && <p className="text-xs text-sd-danger">{addError}</p>}
              <div className="flex justify-end gap-2">
                <Btn variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</Btn>
                <Btn type="submit" variant="primary" size="sm" disabled={isAdding}>
                  {isAdding ? "Adding…" : "Add"}
                </Btn>
              </div>
            </form>
          </Modal>
        </main>
      </div>
    </ToastProvider>
  );
}
