"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { contactService } from "@/features/contacts/contact.service";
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

export default function ContactsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast } = useToast();

  const [contacts, setContacts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [addError, setAddError] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const items = await contactService.getContacts();
      setContacts(items);
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load contacts");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
      (c) => !c.isGroup && c.participants.some((p) => getId(p) === id)
    );
    if (existing) {
      router.push(`/chat?conversation=${getId(existing)}`);
    } else {
      router.push(`/chat?newContact=${id}`);
    }
  };

  return (
    <ToastProvider>
      <AppShell active="contacts" user={user}>
        <div className="flex min-w-0 flex-1 flex-col">
          <PageHeader
            title="Contacts"
            subtitle={`${contacts.length} contact${contacts.length === 1 ? "" : "s"} in your circle`}
            actions={
              <Btn variant="primary" size="sm" onClick={() => setAddOpen(true)}>
                <Icon name="plus" size={15} />
                Add contact
              </Btn>
            }
          />

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-4xl px-5 py-6">
              <GlassSurface variant="regular" className="relative overflow-hidden rounded-[22px] border border-sd-border/60 p-5 sd-grad-card">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ff8a7a]/25 blur-3xl"
                />
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-2xl tracking-[0.03em] text-sd-text">
                      Your people, one tap away
                    </h2>
                    <p className="mt-1 max-w-md text-sm text-sd-muted">
                      Search your contacts or start a new conversation with an
                      email address.
                    </p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sd-grad-primary text-[var(--on-accent)] shadow-[0_10px_26px_rgba(255,138,122,0.32)]">
                    <Icon name="contacts" size={22} />
                  </div>
                </div>
              </GlassSurface>

              <div className="mt-5 max-w-md">
                <SearchInput
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search contacts"
                />
              </div>

              <div className="mt-5">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] border border-sd-border bg-sd-panel/60 px-6 py-16 text-sd-muted">
                    <div className="h-8 w-8 animate-pulse rounded-full sd-grad-primary" />
                    <p className="text-sm">Loading contacts…</p>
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
                      <Icon name="contacts" size={22} />
                    </span>
                    <p className="text-sm">
                      {query.trim()
                        ? "No contacts match your search."
                        : "No contacts yet."}
                    </p>
                    {!query.trim() && (
                      <Btn
                        variant="outline"
                        size="sm"
                        onClick={() => setAddOpen(true)}
                      >
                        Add your first contact
                      </Btn>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {filtered.map((contact) => (
                      <ListRow
                        key={getId(contact)}
                        avatar={contact.avatar?.url}
                        name={contact.name || "Unknown User"}
                        preview={
                          contact.email || contact.username || "No email"
                        }
                        onSelect={() => handleMessage(contact)}
                      >
                        <div className="flex shrink-0 gap-2">
                          <Btn
                            variant="secondary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMessage(contact);
                            }}
                          >
                            Message
                          </Btn>
                          <Btn
                            variant="danger"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemove(getId(contact));
                            }}
                          >
                            Remove
                          </Btn>
                        </div>
                      </ListRow>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <Modal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            title="Add contact"
            className="max-w-md"
          >
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-sd-muted">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setAddError("");
                  }}
                  placeholder="you@example.com"
                  autoFocus
                  className="w-full rounded-[12px] border border-sd-border bg-sd-input px-4 py-3 text-sm text-sd-text outline-none transition-colors placeholder:text-sd-faint focus:border-sd-primary"
                />
              </div>
              {addError && <p className="text-xs text-sd-danger">{addError}</p>}
              <div className="flex justify-end gap-2">
                <Btn variant="ghost" size="sm" onClick={() => setAddOpen(false)}>
                  Cancel
                </Btn>
                <Btn type="submit" variant="primary" size="sm" disabled={isAdding}>
                  {isAdding ? "Adding…" : "Add contact"}
                </Btn>
              </div>
            </form>
          </Modal>
        </div>
      </AppShell>
    </ToastProvider>
  );
}
