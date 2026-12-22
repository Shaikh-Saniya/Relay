"use client";

import { useEffect, useRef, useState } from "react";
import { chatService } from "@/features/chat/chat.service";
import { contactService } from "@/features/contacts/contact.service";
import { GlassSurface } from "@/components/ui/glass-surface";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

const extractContactUser = (entry) => entry?.contactUser || entry;

const normalizeContacts = (entries, currentUserId) => {
  const byId = new Map();

  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    const user = extractContactUser(entry);
    const id = getId(user);

    if (!id || id === getId(currentUserId)) return;

    if (!byId.has(id)) {
      byId.set(id, user);
    }
  });

  return [...byId.values()];
};

const generateIdempotencyKey = () => {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `broadcast-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
};

const getAvatarUrl = (user) => user?.avatar?.url || "";

export default function BroadcastModal({
  currentUserId,
  onClose,
  onSent
}) {
  const [contacts, setContacts] = useState([]);
  const [isLoadingContacts, setIsLoadingContacts] = useState(true);
  const [contactsError, setContactsError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecipients, setSelectedRecipients] = useState([]);
  const [newContactEmail, setNewContactEmail] = useState("");
  const [contactActionMessage, setContactActionMessage] = useState("");
  const [isAddingContact, setIsAddingContact] = useState(false);

  const [lists, setLists] = useState([]);
  const [isLoadingLists, setIsLoadingLists] = useState(true);
  const [listsError, setListsError] = useState("");
  const [listName, setListName] = useState("");
  const [listActionId, setListActionId] = useState(null);
  const [listActionMessage, setListActionMessage] = useState("");

  const [messageText, setMessageText] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState(null);
  const idempotencyKeyRef = useRef(null);

  useEffect(() => {
    let active = true;

    contactService
      .getContacts()
      .then((entries) => {
        if (!active) return;
        setContacts(
          normalizeContacts(entries, currentUserId)
        );
        setContactsError("");
      })
      .catch((requestError) => {
        if (!active) return;
        setContactsError(
          requestError.response?.data?.message ||
            "Unable to load contacts"
        );
      })
      .finally(() => {
        if (active) setIsLoadingContacts(false);
      });

    chatService
      .getBroadcastLists()
      .then((items) => {
        if (!active) return;
        setLists(Array.isArray(items) ? items : []);
        setListsError("");
      })
      .catch((requestError) => {
        if (!active) return;
        setListsError(
          requestError.response?.data?.message ||
            "Unable to load saved broadcast lists"
        );
      })
      .finally(() => {
        if (active) setIsLoadingLists(false);
      });

    return () => {
      active = false;
    };
  }, [currentUserId]);

  const selectedIds = new Set(
    selectedRecipients.map((recipient) => getId(recipient))
  );

  const filteredContacts = contacts.filter((contact) => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return true;

    return [contact.name, contact.username, contact.email]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });

  const toggleRecipient = (user) => {
    const id = getId(user);

    if (!id) return;

    setError("");
    idempotencyKeyRef.current = null;
    setSelectedRecipients((current) =>
      current.some((recipient) => getId(recipient) === id)
        ? current.filter((recipient) => getId(recipient) !== id)
        : [...current, user]
    );
  };

  const removeRecipient = (recipientId) => {
    idempotencyKeyRef.current = null;
    setSelectedRecipients((current) =>
      current.filter(
        (recipient) => getId(recipient) !== recipientId
      )
    );
  };

  const handleAddContact = async (event) => {
    event.preventDefault();

    const email = newContactEmail.trim();

    if (!email) {
      setContactsError("Enter an email address to add a contact");
      return;
    }

    try {
      setIsAddingContact(true);
      setContactsError("");
      setContactActionMessage("");

      const added = await contactService.addContact(email);
      const user = extractContactUser(added);
      const id = getId(user);

      if (!id || id === getId(currentUserId)) {
        setContactsError("Unable to add this contact");
        return;
      }

      setContacts((current) =>
        current.some((contact) => getId(contact) === id)
          ? current
          : [user, ...current]
      );
      idempotencyKeyRef.current = null;
      setSelectedRecipients((current) =>
        current.some((recipient) => getId(recipient) === id)
          ? current
          : [...current, user]
      );
      setNewContactEmail("");
      setContactActionMessage(
        `${user.name || "Contact"} added and selected`
      );
    } catch (requestError) {
      setContactsError(
        requestError.response?.data?.message ||
          "Unable to add this contact"
      );
    } finally {
      setIsAddingContact(false);
    }
  };

  const handleLoadList = (list) => {
    const recipients = Array.isArray(list.recipients)
      ? list.recipients.filter(
          (recipient) =>
            getId(recipient) &&
            getId(recipient) !== getId(currentUserId)
        )
      : [];

    if (recipients.length === 0) {
      setListsError("This saved list has no available recipients");
      return;
    }

    idempotencyKeyRef.current = null;
    setSelectedRecipients((current) => {
      const merged = new Map(
        current.map((recipient) => [
          getId(recipient),
          recipient
        ])
      );

      recipients.forEach((recipient) => {
        merged.set(getId(recipient), recipient);
      });

      return [...merged.values()];
    });
    setListsError("");
    setListActionMessage(`Loaded "${list.name}"`);
    setError("");
  };

  const handleSaveList = async () => {
    const name = listName.trim();

    if (!name) {
      setListsError("Enter a name for the saved list");
      return;
    }

    if (selectedRecipients.length === 0) {
      setListsError("Select at least one recipient first");
      return;
    }

    try {
      setListActionId("saving");
      setListsError("");
      setListActionMessage("");

      const createdList = await chatService.createBroadcastList(
        name,
        selectedRecipients.map((recipient) => getId(recipient))
      );

      setLists((current) => [
        createdList,
        ...current.filter(
          (list) => getId(list) !== getId(createdList)
        )
      ]);
      setListName("");
      setListActionMessage(`Saved list "${name}"`);
    } catch (requestError) {
      setListsError(
        requestError.response?.data?.message ||
          "Unable to save broadcast list"
      );
    } finally {
      setListActionId(null);
    }
  };

  const handleDeleteList = async (list) => {
    const id = getId(list);

    if (
      !window.confirm(
        `Delete saved list "${list.name}"? Your chats and messages will not be deleted.`
      )
    ) {
      return;
    }

    try {
      setListActionId(id);
      setListsError("");
      setListActionMessage("");

      await chatService.deleteBroadcastList(id);
      setLists((current) =>
        current.filter((item) => getId(item) !== id)
      );
      setListActionMessage("Saved list deleted");
    } catch (requestError) {
      setListsError(
        requestError.response?.data?.message ||
          "Unable to delete broadcast list"
      );
    } finally {
      setListActionId(null);
    }
  };

  const handleSendBroadcast = async (event) => {
    event.preventDefault();

    if (isSending) return;

    const text = messageText.trim();

    if (selectedRecipients.length === 0) {
      setError("Select at least one recipient");
      return;
    }

    if (!text) {
      setError("Message cannot be empty");
      return;
    }

    if (text.length > 5000) {
      setError("Message cannot exceed 5000 characters");
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }

    try {
      setIsSending(true);
      setError("");
      setResult(null);

      const summary = await chatService.sendBroadcast({
        recipientIds: selectedRecipients.map((recipient) =>
          getId(recipient)
        ),
        text,
        idempotencyKey: idempotencyKeyRef.current
      });

      setResult(summary);

      if (!summary?.failedCount) {
        idempotencyKeyRef.current = null;
        setMessageText("");
      }

      onSent?.();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to send broadcast. You can retry safely."
      );
    } finally {
      setIsSending(false);
    }
  };

  const resultRows = result
    ? [...(result.sent || []), ...(result.failed || [])]
    : [];

  return (
    <GlassSurface
      variant="regular"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={() => {
        if (!isSending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Broadcast message"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[20px] border border-sd-raised text-sd-text shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-sd-border px-5 py-4">
          <div>
            <h2 className="font-display text-xl tracking-[0.03em] text-sd-text">
              Broadcast Message
            </h2>
            <p className="mt-0.5 text-xs text-sd-muted">
              Sends a separate private message to each recipient.
              Recipients never see each other.
            </p>
          </div>

          <button
            type="button"
            title="Close"
            disabled={isSending}
            onClick={onClose}
            className="text-xl text-sd-muted hover:text-sd-text disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSendBroadcast}
          className="flex-1 space-y-5 overflow-y-auto p-5"
        >
          {/* RECIPIENTS */}
          <section>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-sd-muted">
                Recipients
              </h3>
              <span className="text-[11px] text-sd-muted">
                {selectedRecipients.length} selected
              </span>
            </div>

            {selectedRecipients.length > 0 && (
              <div className="mb-3 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto rounded-[12px] border border-sd-border bg-sd-input p-2">
                {selectedRecipients.map((recipient) => {
                  const id = getId(recipient);

                  return (
                    <span
                      key={id}
                      className="flex items-center gap-1.5 rounded-full bg-sd-raised py-1 pl-2.5 pr-1.5 text-[11px] text-sd-pink"
                    >
                      {recipient.name || recipient.username || "User"}
                      <button
                        type="button"
                        title={`Remove ${
                          recipient.name || "recipient"
                        }`}
                        onClick={() => removeRecipient(id)}
                        className="rounded-full px-1 text-sd-pink hover:bg-sd-raised-hover hover:text-sd-text"
                      >
                        ✕
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <input
              type="search"
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Search contacts by name, username or email"
              className="mb-2 w-full rounded-lg border border-sd-border bg-sd-input px-3 py-2 text-xs text-sd-text outline-none focus:border-sd-primary"
            />

            <div className="max-h-48 overflow-y-auto rounded-[12px] border border-sd-border bg-sd-input">
              {isLoadingContacts ? (
                <p className="p-3 text-xs text-sd-muted">
                  Loading contacts...
                </p>
              ) : filteredContacts.length === 0 ? (
                <p className="p-3 text-xs text-sd-muted">
                  {contacts.length === 0
                    ? "No contacts yet. Add a contact by email below."
                    : "No contacts match your search."}
                </p>
              ) : (
                filteredContacts.map((contact) => {
                  const id = getId(contact);
                  const selected = selectedIds.has(id);
                  const avatarUrl = getAvatarUrl(contact);

                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleRecipient(contact)}
                      className={`flex w-full items-center gap-3 border-b border-sd-border px-3 py-2 text-left last:border-b-0 ${
                        selected
                          ? "bg-sd-card"
                          : "hover:bg-sd-card"
                      }`}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sd-border bg-cover bg-center text-xs font-semibold"
                        style={
                          avatarUrl
                            ? {
                                backgroundImage: `url("${avatarUrl.replace(
                                  /"/g,
                                  "%22"
                                )}")`
                              }
                            : undefined
                        }
                      >
                        {avatarUrl
                          ? ""
                          : (contact.name || "U")
                              .charAt(0)
                              .toUpperCase()}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-sd-text">
                          {contact.name || "Unknown User"}
                        </span>
                        <span className="block truncate text-[11px] text-sd-muted">
                          {contact.email ||
                            contact.username ||
                            "No email"}
                        </span>
                      </span>

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] ${
                          selected
                            ? "border-sd-primary sd-grad-primary text-white"
                            : "border-sd-border text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {contactsError && (
              <p className="mt-2 text-xs text-sd-danger">
                {contactsError}
              </p>
            )}

            <div className="mt-2 flex gap-2">
              <input
                type="email"
                value={newContactEmail}
                onChange={(event) => {
                  setNewContactEmail(event.target.value);
                  setContactsError("");
                  setContactActionMessage("");
                }}
                placeholder="Add contact by email"
                className="min-w-0 flex-1 rounded-lg border border-sd-border bg-sd-input px-3 py-2 text-xs text-sd-text outline-none focus:border-sd-primary"
              />
              <button
                type="button"
                disabled={isAddingContact}
                onClick={handleAddContact}
                className="shrink-0 rounded-lg bg-sd-icon px-3 py-2 text-xs text-sd-text hover:bg-sd-icon-hover disabled:opacity-50"
              >
                {isAddingContact ? "Adding..." : "Add"}
              </button>
            </div>

            {contactActionMessage && (
              <p className="mt-1.5 text-[11px] text-sd-pink">
                {contactActionMessage}
              </p>
            )}
          </section>

          {/* SAVED LISTS */}
          <section className="rounded-[16px] border border-sd-border bg-sd-input/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-sd-muted">
                Saved broadcast lists
              </h3>
              {isLoadingLists && (
                <span className="text-[11px] text-sd-muted">
                  Loading...
                </span>
              )}
            </div>

            <div className="mb-3 flex gap-2">
              <input
                type="text"
                value={listName}
                onChange={(event) =>
                  setListName(event.target.value)
                }
                maxLength={100}
                placeholder="Name this recipient list"
                className="min-w-0 flex-1 rounded-lg border border-sd-border bg-sd-panel px-3 py-2 text-xs text-sd-text outline-none focus:border-sd-primary"
              />
              <button
                type="button"
                disabled={
                  listActionId === "saving" ||
                  selectedRecipients.length === 0
                }
                onClick={handleSaveList}
                className="shrink-0 rounded-lg bg-sd-icon px-3 py-2 text-xs text-sd-text hover:bg-sd-icon-hover disabled:opacity-50"
              >
                {listActionId === "saving"
                  ? "Saving..."
                  : "Save List"}
              </button>
            </div>

            {lists.length === 0 && !isLoadingLists ? (
              <p className="text-[11px] text-sd-muted">
                No saved lists yet. Select recipients and save them for
                reuse.
              </p>
            ) : (
              <div className="space-y-2">
                {lists.map((list) => {
                  const id = getId(list);

                  return (
                    <div
                      key={id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sd-border bg-sd-panel px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-sd-text">
                          {list.name}
                        </p>
                        <p className="text-[10px] text-sd-muted">
                          {list.recipients?.length || 0} recipient
                          {(list.recipients?.length || 0) === 1
                            ? ""
                            : "s"}
                        </p>
                      </div>

                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          disabled={Boolean(listActionId)}
                          onClick={() => handleLoadList(list)}
                          className="rounded-md sd-grad-primary px-2.5 py-1 text-[11px] text-white hover:brightness-110 disabled:opacity-50"
                        >
                          Use
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(listActionId)}
                          onClick={() => handleDeleteList(list)}
                          className="rounded-md bg-sd-icon px-2.5 py-1 text-[11px] text-sd-danger hover:bg-sd-danger/10 disabled:opacity-50"
                        >
                          {listActionId === id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {listsError && (
              <p className="mt-2 text-xs text-sd-danger">
                {listsError}
              </p>
            )}

            {listActionMessage && (
              <p className="mt-2 text-[11px] text-sd-pink">
                {listActionMessage}
              </p>
            )}
          </section>

          {/* MESSAGE */}
          <section>
            <label
              htmlFor="broadcast-message-text"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-sd-muted"
            >
              Message
            </label>
            <textarea
              id="broadcast-message-text"
              value={messageText}
              onChange={(event) => {
                setMessageText(event.target.value);
                idempotencyKeyRef.current = null;
                setError("");
              }}
              rows={3}
              maxLength={5000}
              placeholder="Write a message to broadcast"
              className="w-full resize-none rounded-lg border border-sd-border bg-sd-input px-3 py-2 text-sm text-sd-text outline-none focus:border-sd-primary"
            />
            <p className="mt-1 text-right text-[10px] text-sd-muted">
              {messageText.length}/5000
            </p>
          </section>

          {error && (
            <p className="rounded-lg border border-sd-danger/40 bg-sd-danger/10 px-3 py-2 text-xs text-sd-danger">
              {error}
            </p>
          )}

          {result && (
            <section className="rounded-[16px] border border-sd-border bg-sd-input/60 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-sd-muted">
                  Broadcast result
                </h3>
                <span className="text-[11px] text-sd-muted">
                  {result.sentCount} sent · {result.failedCount}{" "}
                  failed · {result.totalRecipients} total
                </span>
              </div>

              {result.alreadyProcessed && (
                <p className="mb-2 text-[11px] text-sd-warning">
                  This request was already processed. No duplicate
                  messages were sent.
                </p>
              )}

              {result.failedCount > 0 && (
                <p className="mb-2 text-[11px] text-sd-muted">
                  Press Send again to retry only the failed recipients.
                  Change the message or recipients to start a new
                  broadcast instead.
                </p>
              )}

              <div className="max-h-36 space-y-1 overflow-y-auto">
                {resultRows.map((entry) => (
                  <div
                    key={`${entry.recipientId}-${entry.status}`}
                    className="flex items-center justify-between gap-2 rounded bg-sd-panel px-2 py-1 text-[11px]"
                  >
                    <span className="truncate text-sd-muted">
                      {entry.name ||
                        entry.recipient?.name ||
                        "Recipient"}
                    </span>
                    <span
                      className={`shrink-0 ${
                        entry.status === "sent"
                          ? "text-sd-pink"
                          : "text-sd-danger"
                      }`}
                    >
                      {entry.status === "sent"
                        ? "Sent ✓"
                        : `Failed: ${
                            entry.error || "Unable to send"
                          }`}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex justify-end gap-2 border-t border-sd-border pt-4">
            <button
              type="button"
              disabled={isSending}
              onClick={onClose}
              className="rounded-[11px] bg-sd-raised px-4 py-2 text-sm font-medium text-sd-text hover:bg-sd-raised-hover disabled:opacity-50"
            >
              Close
            </button>

            <button
              type="submit"
              disabled={
                isSending ||
                selectedRecipients.length === 0 ||
                !messageText.trim()
              }
              className="sd-grad-primary rounded-[11px] px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(189,74,126,0.28)] hover:brightness-110 disabled:opacity-50"
            >
              {isSending
                ? "Sending..."
                : `Send to ${selectedRecipients.length} recipient${
                    selectedRecipients.length === 1 ? "" : "s"
                  }`}
            </button>
          </div>
        </form>
      </div>
    </GlassSurface>
  );
}
