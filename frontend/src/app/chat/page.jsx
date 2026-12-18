"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import MessageAttachment from "@/components/chat/message-attachment";
import VoiceRecorder from "@/components/chat/voice-recorder";
import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";
import { searchUserByEmail } from "@/features/users/user.service";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

const getOtherParticipant = (conversation, currentUserId) =>
  conversation.participants?.find(
    (participant) =>
      participant._id?.toString() !== currentUserId?.toString()
  );

const getMessageText = (message) =>
  typeof message === "string" ? message : message?.text;

const getSenderId = (message) =>
  message.sender?._id?.toString() || message.sender?.toString();

const getMessageStatus = (message) => message.status || "sent";

const isNearBottom = (container) =>
  container.scrollHeight - container.scrollTop - container.clientHeight <=
  100;

export default function ChatPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadCurrentUser = useAuthStore(
    (state) => state.loadCurrentUser
  );
  const logout = useAuthStore((state) => state.logout);

  const [showNewContact, setShowNewContact] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] =
    useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [searchEmail, setSearchEmail] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [conversationError, setConversationError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [isLoadingConversations, setIsLoadingConversations] =
    useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [typingState, setTypingState] = useState({
    conversationId: null,
    isTyping: false
  });
  const [hasNewMessages, setHasNewMessages] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [downloadingMessageId, setDownloadingMessageId] = useState(null);
  const fileInputRef = useRef(null);

  const socketRef = useRef(null);
  const selectedConversationRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const typingStartedRef = useRef(false);
  const typingConversationIdRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const isAtBottomRef = useRef(true);
  const previousMessageIdsRef = useRef(new Set());
  const shouldScrollToBottomRef = useRef(false);
  const acknowledgedMessageIdsRef = useRef(new Set());

  const selectedConversationId = selectedConversation?._id || null;
  const isTyping =
    typingState.isTyping &&
    typingState.conversationId === selectedConversationId;

  const updateMessageInList = (message) => {
    setMessages((current) =>
      current.map((item) =>
        item._id === message._id ? { ...item, ...message } : item
      )
    );
  };

  const updateConversationMessage = (message) => {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.lastMessage?._id === message._id
          ? { ...conversation, lastMessage: message }
          : conversation
      )
    );

    setSelectedConversation((current) =>
      current && current.lastMessage?._id === message._id
        ? { ...current, lastMessage: message }
        : current
    );
  };

  const stopTyping = (conversationId) => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    const target = typingConversationIdRef.current || conversationId;

    if (typingStartedRef.current && target) {
      socketRef.current?.emit("typing:stop", target);
    }

    typingStartedRef.current = false;
    typingConversationIdRef.current = null;
  };

  const scrollToBottom = (behavior = "auto") => {
    const container = messagesContainerRef.current;

    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior });
    }

    isAtBottomRef.current = true;
    setHasNewMessages(false);
  };

  const handleMessagesScroll = () => {
    const container = messagesContainerRef.current;

    if (!container) return;

    const atBottom = isNearBottom(container);

    isAtBottomRef.current = atBottom;

    if (atBottom) {
      setHasNewMessages(false);
    }
  };

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  useEffect(() => {
    if (!user) return;

    let active = true;

    chatService
      .getConversations()
      .then((items) => {
        if (active) {
          setConversations(items);
          setConversationError("");
        }
      })
      .catch((error) => {
        if (active) {
          setConversationError(
            error.response?.data?.message ||
              "Unable to load conversations"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingConversations(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      withCredentials: true
    });

    socketRef.current = socket;

    socket.on("presence:initial", ({ onlineUserIds: ids = [] }) => {
      setOnlineUserIds(new Set(ids));
    });

    socket.on("presence:online", ({ userId }) => {
      setOnlineUserIds((current) => {
        const next = new Set(current);
        next.add(userId);
        return next;
      });
    });

    socket.on("presence:offline", ({ userId }) => {
      setOnlineUserIds((current) => {
        const next = new Set(current);
        next.delete(userId);
        return next;
      });
    });

    socket.on("connect", () => {
      const selected = selectedConversationRef.current;

      if (selected) {
        socket.emit("conversation:join", selected._id);
      }
    });

    socket.on("typing:update", ({ conversationId, userId, isTyping }) => {
      const selected = selectedConversationRef.current;

      if (
        selected &&
        conversationId === selected._id &&
        userId !== user?.id
      ) {
        setTypingState({ conversationId, isTyping });
      }
    });

    socket.on("message:new", (message) => {
      const selected = selectedConversationRef.current;
      const conversationId = message.conversation?.toString();
      const senderId = getSenderId(message);
      const isMine = senderId === user?.id?.toString();

      if (
        selected &&
        conversationId === selected._id.toString()
      ) {
        setMessages((current) =>
          current.some((item) => item._id === message._id)
            ? current
            : [...current, message]
        );

        if (!isMine && isAtBottomRef.current) {
          const selectedId = selected._id;

          chatService
            .markMessagesAsRead(selectedId)
            .then((updated) => {
              if (!Array.isArray(updated) || updated.length === 0) {
                return;
              }

              setMessages((current) =>
                current.map((item) => {
                  const match = updated.find(
                    (entry) => entry._id === item._id
                  );

                  return match ? { ...item, ...match } : item;
                })
              );
            })
            .catch(() => {});
        }
      }

      setConversations((current) =>
        current.map((conversation) =>
          conversation._id === conversationId
            ? {
                ...conversation,
                lastMessage: message,
                updatedAt: message.createdAt
              }
            : conversation
        )
      );

      if (!isMine && !acknowledgedMessageIdsRef.current.has(message._id)) {
        acknowledgedMessageIdsRef.current.add(message._id);

        chatService
          .acknowledgeDelivery(conversationId, message._id)
          .catch(() => {
            acknowledgedMessageIdsRef.current.delete(message._id);
          });
      }
    });

    socket.on("message:status", (payload) => {
      if (!payload?.messageId) return;

      setMessages((current) =>
        current.map((item) =>
          item._id === payload.messageId
            ? {
                ...item,
                status: payload.status,
                deliveredAt: payload.deliveredAt,
                readAt: payload.readAt
              }
            : item
        )
      );
    });

    socket.on("message:updated", (message) => {
      updateMessageInList(message);
      updateConversationMessage(message);
    });

    socket.on("message:deleted", (message) => {
      updateMessageInList(message);
      updateConversationMessage(message);
    });

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id]);

  useEffect(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (
      typingConversationIdRef.current &&
      typingConversationIdRef.current !== selectedConversationId
    ) {
      socketRef.current?.emit(
        "typing:stop",
        typingConversationIdRef.current
      );
    }

    typingStartedRef.current = false;
    typingConversationIdRef.current = null;

    if (!selectedConversationId) {
      setMessages([]);
      previousMessageIdsRef.current = new Set();
      setHasNewMessages(false);
      return;
    }

    let active = true;

    setMessages([]);
    previousMessageIdsRef.current = new Set();
    setHasNewMessages(false);
    isAtBottomRef.current = true;
    shouldScrollToBottomRef.current = true;
    setIsLoadingMessages(true);
    setMessageError("");

    socketRef.current?.emit("conversation:join", selectedConversationId);

    chatService
      .getMessages(selectedConversationId)
      .then((items) => {
        if (!active) return;

        setIsLoadingMessages(false);
        shouldScrollToBottomRef.current = items.length > 0;

        setMessages((current) => {
          const merged = new Map(
            items.map((item) => [item._id, item])
          );

          current.forEach((item) => {
            if (!merged.has(item._id)) {
              merged.set(item._id, item);
            }
          });

          return [...merged.values()].sort(
            (first, second) =>
              new Date(first.createdAt) - new Date(second.createdAt)
          );
        });

        const hasUnreadIncoming = items.some((item) => {
          const senderId = getSenderId(item);

          return (
            senderId !== user?.id?.toString() &&
            getMessageStatus(item) !== "read"
          );
        });

        if (hasUnreadIncoming) {
          chatService
            .markMessagesAsRead(selectedConversationId)
            .then((updated) => {
              if (
                !active ||
                !Array.isArray(updated) ||
                updated.length === 0
              ) {
                return;
              }

              setMessages((current) =>
                current.map((item) => {
                  const match = updated.find(
                    (entry) => entry._id === item._id
                  );

                  return match ? { ...item, ...match } : item;
                })
              );
            })
            .catch(() => {});
        }
      })
      .catch((error) => {
        if (active) {
          setMessageError(
            error.response?.data?.message ||
              "Unable to load messages"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [selectedConversationId]);

  useEffect(() => {
    const currentIds = new Set(messages.map((item) => item._id));
    const previousIds = previousMessageIdsRef.current;
    let hasNewMessage = false;

    for (const id of currentIds) {
      if (!previousIds.has(id)) {
        hasNewMessage = true;
        break;
      }
    }

    previousMessageIdsRef.current = currentIds;

    if (!hasNewMessage) return;

    if (shouldScrollToBottomRef.current) {
      shouldScrollToBottomRef.current = false;
      scrollToBottom("auto");
      return;
    }

    if (isAtBottomRef.current) {
      scrollToBottom("smooth");
    } else {
      setHasNewMessages(true);
    }
  }, [messages]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to logout. Please try again."
      );
    }
  };

  const handleNewContact = () => {
    setSearchEmail("");
    setSearchResult(null);
    setSearchError("");
    setShowNewContact(true);
  };

  const handleBackToChats = () => {
    setShowNewContact(false);
    setSearchEmail("");
    setSearchResult(null);
    setSearchError("");
  };

  const handleSelectConversation = (conversation) => {
    const current = selectedConversationRef.current;
    const currentId = current?._id || null;
    const nextId = conversation?._id || null;

    if (currentId !== nextId) {
      stopTyping(current?._id);
      setTypingState({ conversationId: null, isTyping: false });
      setEditingMessageId(null);
      setMessageText("");
      setMessageError("");
      setHasNewMessages(false);
      setMessages([]);
      previousMessageIdsRef.current = new Set();
      isAtBottomRef.current = true;
      shouldScrollToBottomRef.current = false;
    }

    setSelectedConversation(conversation);
  };

  const handleSearchUser = async (event) => {
    event.preventDefault();

    setSearchResult(null);
    setSearchError("");

    const email = searchEmail.trim();

    if (!email) {
      setSearchError("Please enter an email address");
      return;
    }

    try {
      setIsSearching(true);
      const foundUser = await searchUserByEmail(email);

      if (foundUser._id === user.id) {
        setSearchError("You cannot start a conversation with yourself");
        return;
      }

      setSearchResult(foundUser);
    } catch (error) {
      setSearchError(
        error.response?.data?.message ||
          "Unable to search for this user"
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectUser = async () => {
    if (!searchResult) return;

    const existingConversation = conversations.find((conversation) =>
      conversation.participants?.some(
        (participant) =>
          participant._id?.toString() === searchResult._id.toString()
      )
    );

    if (existingConversation) {
      handleSelectConversation(existingConversation);
      handleBackToChats();
      return;
    }

    try {
      setIsCreating(true);
      const conversation =
        await chatService.createConversation(searchResult._id);

      setConversations((current) => [
        conversation,
        ...current.filter((item) => item._id !== conversation._id)
      ]);
      handleSelectConversation(conversation);
      handleBackToChats();
    } catch (error) {
      setSearchError(
        error.response?.data?.message ||
          "Unable to start this conversation"
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleTextChange = (event) => {
    const value = event.target.value;

    setMessageText(value);

    const socket = socketRef.current;
    const conversation = selectedConversationRef.current;

    if (!socket || !conversation) return;

    if (!value.trim()) {
      stopTyping(conversation._id);
      return;
    }

    if (!typingStartedRef.current) {
      socket.emit("typing:start", conversation._id);
      typingStartedRef.current = true;
      typingConversationIdRef.current = conversation._id;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      const target = typingConversationIdRef.current;

      if (target) {
        socket.emit("typing:stop", target);
      }

      typingStartedRef.current = false;
      typingConversationIdRef.current = null;
      typingTimeoutRef.current = null;
    }, 2000);
  };

  const handleStartEdit = (message) => {
    if (message.deletedForEveryone) return;

    setEditingMessageId(message._id);
    setMessageText(message.text || "");
    setMessageError("");
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setMessageText("");
  };

  const handleDeleteForMe = async (message) => {
    const conversation = selectedConversationRef.current;

    if (!conversation) return;

    try {
      await chatService.deleteMessageForMe(
        conversation._id,
        message._id
      );

      setMessages((current) =>
        current.filter((item) => item._id !== message._id)
      );

      if (editingMessageId === message._id) {
        handleCancelEdit();
      }
    } catch (error) {
      setMessageError(
        error.response?.data?.message || "Unable to delete message"
      );
    }
  };

  const handleDeleteForEveryone = async (message) => {
    const conversation = selectedConversationRef.current;

    if (!conversation) return;

    try {
      const updated = await chatService.deleteMessageForEveryone(
        conversation._id,
        message._id
      );

      updateMessageInList(updated);
      updateConversationMessage(updated);

      if (editingMessageId === message._id) {
        handleCancelEdit();
      }
    } catch (error) {
      setMessageError(
        error.response?.data?.message || "Unable to delete message"
      );
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const text = messageText.trim();
    const conversation = selectedConversationRef.current;

    if (!text || !conversation) return;

    if (editingMessageId) {
      if (isSavingEdit) return;

      stopTyping(conversation._id);

      try {
        setIsSavingEdit(true);
        setMessageError("");

        const updated = await chatService.editMessage(
          conversation._id,
          editingMessageId,
          text
        );

        updateMessageInList(updated);
        updateConversationMessage(updated);
        setEditingMessageId(null);
        setMessageText("");
      } catch (error) {
        setMessageError(
          error.response?.data?.message || "Unable to edit message"
        );
      } finally {
        setIsSavingEdit(false);
      }

      return;
    }

    if (isSending) return;

    stopTyping(conversation._id);

    try {
      setIsSending(true);
      setMessageError("");

      const message = await chatService.sendMessage(
        conversation._id,
        text
      );

      setMessages((current) =>
        current.some((item) => item._id === message._id)
          ? current
          : [...current, message]
      );
      setMessageText("");

      setSelectedConversation((current) =>
        current
          ? {
              ...current,
              lastMessage: message,
              updatedAt: message.createdAt
            }
          : current
      );
      setConversations((current) =>
        current.map((item) =>
          item._id === conversation._id
            ? {
                ...item,
                lastMessage: message,
                updatedAt: message.createdAt
              }
            : item
        )
      );
    } catch (error) {
      setMessageError(
        error.response?.data?.message || "Unable to send message"
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleUploadMedia = async (file) => {
    const conversation = selectedConversationRef.current;

    if (!conversation) {
      setMessageError("Select a conversation before uploading a file.");
      throw new Error("No conversation selected");
    }

    if (!file) return;

    try {
      setIsUploadingMedia(true);
      setMessageError("");

      const uploadedMessage = await chatService.uploadMedia(
        conversation._id,
        file
      );

      setMessages((current) =>
        current.some((item) => item._id === uploadedMessage._id)
          ? current
          : [...current, uploadedMessage]
      );

      setSelectedConversation((current) =>
        current
          ? {
              ...current,
              lastMessage: uploadedMessage,
              updatedAt: uploadedMessage.createdAt
            }
          : current
      );

      setConversations((current) =>
        current.map((item) =>
          item._id === conversation._id
            ? {
                ...item,
                lastMessage: uploadedMessage,
                updatedAt: uploadedMessage.createdAt
              }
            : item
        )
      );

      setShowAttachmentPicker(false);
      return uploadedMessage;
    } catch (error) {
      const message =
        error.response?.data?.message || "Unable to upload this file";
      setMessageError(message);
      throw error;
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleFileSelection = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      await handleUploadMedia(file);
    } catch {
      // The upload error is displayed in the chat error area.
    }
  };

  const handleDownloadMedia = async (message) => {
    const conversation = selectedConversationRef.current;

    if (!conversation || !message?._id) return;

    try {
      setDownloadingMessageId(message._id);
      setMessageError("");

      await chatService.downloadMedia(
        conversation._id,
        message._id,
        message.attachment?.fileName || "download"
      );
    } catch (error) {
      setMessageError(
        error.response?.data?.message || "Unable to download this file"
      );
    } finally {
      setDownloadingMessageId(null);
    }
  };

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0b0b] text-white">
        Checking your session...
      </main>
    );
  }

  const activeParticipant = selectedConversation
    ? getOtherParticipant(selectedConversation, user.id)
    : null;

  return (
    <main className="flex h-screen overflow-hidden bg-[#0b0b0b] text-white">
      <aside className="hidden w-[72px] shrink-0 flex-col items-center justify-between border-r border-[#252525] bg-[#111111] py-5 md:flex">
        <div className="flex flex-col items-center gap-7">
          <button title="Chats" className="text-2xl text-white">
            ☰
          </button>
          <button title="Calls" className="text-2xl text-gray-500">
            ☎
          </button>
          <button title="Status" className="text-2xl text-gray-500">
            ◉
          </button>
        </div>

        <div className="flex flex-col items-center gap-6">
          <button
            onClick={() => router.push("/profile")}
            title="Profile"
            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-[#252525] text-lg font-semibold"
          >
            {user.avatar?.url ? (
              <img
                src={user.avatar.url}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              user.name?.charAt(0).toUpperCase()
            )}
          </button>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1">
        <aside
          className={`${selectedConversation ? "hidden md:flex" : "flex"} w-full min-w-0 shrink-0 flex-col border-r border-[#252525] bg-[#111111] md:w-[34%] md:min-w-[280px] md:max-w-[420px]`}
        >
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#252525] px-5">
            {showNewContact ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBackToChats}
                  title="Back to chats"
                  className="text-2xl text-gray-400 hover:text-white"
                >
                  ←
                </button>
                <h1 className="text-xl font-semibold">New Contact</h1>
              </div>
            ) : (
              <>
                <h1 className="text-xl font-semibold">Chats</h1>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleNewContact}
                    title="New Chat"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-gray-400 hover:bg-[#252525] hover:text-white"
                  >
                    ✎
                  </button>
                  <span className="hidden max-w-[110px] truncate text-sm text-gray-400 lg:block">
                    {user.name}
                  </span>
                  <button
                    onClick={handleLogout}
                    title="Logout"
                    className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-gray-300 hover:bg-red-600 hover:text-white"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </header>

          {showNewContact ? (
            <div className="flex-1 overflow-y-auto p-5">
              <form onSubmit={handleSearchUser}>
                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={searchEmail}
                  onChange={(event) => {
                    setSearchEmail(event.target.value);
                    setSearchError("");
                    setSearchResult(null);
                  }}
                  placeholder="Enter email address"
                  required
                  className="w-full rounded-lg border border-[#333333] bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none focus:border-green-500"
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  className="mt-4 w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {isSearching ? "Searching..." : "Search"}
                </button>
              </form>

              {searchError && (
                <p className="mt-4 text-sm text-red-400">{searchError}</p>
              )}

              {searchResult && (
                <div className="mt-6 rounded-xl border border-[#303030] bg-[#191919] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#303030] text-lg font-semibold">
                      {searchResult.avatar?.url ? (
                        <img
                          src={searchResult.avatar.url}
                          alt={searchResult.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        searchResult.name?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold">
                        {searchResult.name}
                      </h2>
                      <p className="truncate text-xs text-gray-400">
                        {searchResult.email}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleSelectUser}
                    disabled={isCreating}
                    className="mt-4 w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                  >
                    {isCreating ? "Starting chat..." : "Start Chat"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {isLoadingConversations ? (
                <p className="p-5 text-sm text-gray-500">
                  Loading conversations...
                </p>
              ) : conversationError ? (
                <p className="p-5 text-sm text-red-400">
                  {conversationError}
                </p>
              ) : conversations.length === 0 ? (
                <div className="p-5 text-center text-sm text-gray-500">
                  No conversations yet
                </div>
              ) : (
                conversations.map((conversation) => {
                  const participant = getOtherParticipant(
                    conversation,
                    user.id
                  );

                  return (
                    <button
                      key={conversation._id}
                      onClick={() =>
                        handleSelectConversation(conversation)
                      }
                      className={`flex w-full items-center gap-3 border-b border-[#252525] px-5 py-4 text-left hover:bg-[#1c1c1c] ${
                        selectedConversation?._id === conversation._id
                          ? "bg-[#1c1c1c]"
                          : ""
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#303030]">
                        {participant?.avatar?.url ? (
                          <img
                            src={participant.avatar.url}
                            alt={participant.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          participant?.name?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <h2 className="truncate text-sm font-semibold">
                            {participant?.name}
                          </h2>
                          {conversation.updatedAt && (
                            <span className="text-xs text-gray-500">
                              {new Date(
                                conversation.updatedAt
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs text-gray-500">
                          {getMessageText(conversation.lastMessage) ||
                            (conversation.lastMessage?.messageType === "image"
                              ? "📷 Photo"
                              : conversation.lastMessage?.messageType === "video"
                                ? "🎥 Video"
                                : conversation.lastMessage?.messageType === "audio"
                                  ? "🎙 Voice message"
                                  : conversation.lastMessage?.messageType === "document"
                                    ? "📎 Document"
                                    : "Start a conversation")}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </aside>

        <section
          className={`${selectedConversation ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col bg-[#0b0b0b]`}
        >
          {selectedConversation && activeParticipant ? (
            <>
              <header className="flex h-[70px] shrink-0 items-center gap-3 border-b border-[#252525] bg-[#111111] px-5">
                <button
                  onClick={() => handleSelectConversation(null)}
                  title="Back to chats"
                  className="text-2xl text-gray-400 md:hidden"
                >
                  ←
                </button>
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#303030]">
                  {activeParticipant.avatar?.url ? (
                    <img
                      src={activeParticipant.avatar.url}
                      alt={activeParticipant.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    activeParticipant.name?.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 className="font-semibold">
                    {activeParticipant.name}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {isTyping
                      ? `${activeParticipant.name} is typing...`
                      : onlineUserIds.has(activeParticipant._id)
                        ? "Online"
                        : "Offline"}
                  </p>
                </div>
              </header>

              <div className="relative min-h-0 flex-1">
                <div
                  ref={messagesContainerRef}
                  onScroll={handleMessagesScroll}
                  className="h-full overflow-y-auto px-5 py-6"
                >
                  {isLoadingMessages ? (
                    <p className="text-sm text-gray-500">
                      Loading messages...
                    </p>
                  ) : (
                    <>
                      {messageError && (
                        <p className="mb-4 text-sm text-red-400">
                          {messageError}
                        </p>
                      )}
                      {messages.length === 0
                        ? !messageError && (
                            <p className="text-sm text-gray-500">
                              Start the conversation
                            </p>
                          )
                        : messages.map((message) => {
                      const senderId = getSenderId(message);
                      const isMine = senderId === user.id;
                      const isDeleted = Boolean(
                        message.deletedForEveryone
                      );
                      const status = getMessageStatus(message);

                      return (
                        <div
                          key={message._id}
                          className={`group mb-3 flex flex-col ${isMine ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[75%] rounded-lg px-4 py-2 text-sm ${
                              isMine
                                ? "bg-green-700 text-white"
                                : "bg-[#242424] text-gray-100"
                            }`}
                          >
                            {isDeleted ? (
                              <p className="italic text-gray-400">
                                This message was deleted.
                              </p>
                            ) : (
                              <>
                                {message.messageType &&
                                  message.messageType !== "text" &&
                                  message.attachment && (
                                    <MessageAttachment
                                      message={message}
                                      onDownload={handleDownloadMedia}
                                      downloading={
                                        downloadingMessageId === message._id
                                      }
                                    />
                                  )}
                                {message.text && (
                                  <p className="whitespace-pre-wrap break-words">
                                    {message.text}
                                  </p>
                                )}
                              </>
                            )}
                            <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-gray-300">
                              {message.editedAt && !isDeleted && (
                                <span className="italic text-gray-400">
                                  Edited
                                </span>
                              )}
                              <span>
                                {new Date(
                                  message.createdAt
                                ).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })}
                              </span>
                              {isMine && !isDeleted && (
                                <span
                                  title={
                                    status === "read"
                                      ? "Seen"
                                      : status === "delivered"
                                        ? "Delivered"
                                        : "Sent"
                                  }
                                  className={
                                    status === "read"
                                      ? "text-sky-400"
                                      : "text-gray-300"
                                  }
                                >
                                  {status === "sent" ? "✓" : "✓✓"}
                                </span>
                              )}
                            </div>
                          </div>

                          {!isDeleted && (
                            <div
                              className={`mt-1 flex gap-3 text-[11px] text-gray-500 ${isMine ? "justify-end" : "justify-start"}`}
                            >
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(message)}
                                  className="hover:text-gray-200"
                                >
                                  Edit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteForMe(message)}
                                className="hover:text-gray-200"
                              >
                                Delete for me
                              </button>
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteForEveryone(message)
                                  }
                                  className="hover:text-red-400"
                                >
                                  Delete for everyone
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                          })}
                    </>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {hasNewMessages && (
                  <button
                    type="button"
                    onClick={() => scrollToBottom("smooth")}
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-green-600 px-4 py-2 text-xs font-semibold text-white shadow-lg hover:bg-green-700"
                  >
                    New messages ↓
                  </button>
                )}
              </div>

              {editingMessageId && (
                <div className="flex shrink-0 items-center justify-between border-t border-[#252525] bg-[#161616] px-4 py-2 text-xs text-gray-300">
                  <span>Editing message</span>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {showVoiceRecorder ? (
                <div className="shrink-0 border-t border-[#252525] bg-[#111111] p-4">
                  <VoiceRecorder
                    isUploading={isUploadingMedia}
                    onSend={handleUploadMedia}
                    onCancel={() => setShowVoiceRecorder(false)}
                  />
                </div>
              ) : (
                <form
                  onSubmit={handleSendMessage}
                  className="flex shrink-0 items-center gap-3 border-t border-[#252525] bg-[#111111] p-4"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,.doc,.docx,.txt"
                    className="hidden"
                    onChange={handleFileSelection}
                  />

                  {!editingMessageId && (
                    <>
                      <button
                        type="button"
                        title="Attach file"
                        disabled={isUploadingMedia}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#252525] text-xl text-gray-300 hover:bg-[#333333] disabled:opacity-50"
                      >
                        📎
                      </button>
                      <button
                        type="button"
                        title="Record voice message"
                        disabled={isUploadingMedia}
                        onClick={() => setShowVoiceRecorder(true)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#252525] text-xl text-gray-300 hover:bg-[#333333] disabled:opacity-50"
                      >
                        🎙
                      </button>
                    </>
                  )}

                  <input
                    value={messageText}
                    onChange={handleTextChange}
                    placeholder={
                      editingMessageId ? "Edit message" : "Type a message"
                    }
                    maxLength={5000}
                    className="min-w-0 flex-1 rounded-lg border border-[#333333] bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none focus:border-green-500"
                  />

                  <button
                    type="submit"
                    disabled={
                      !messageText.trim() ||
                      isSending ||
                      isSavingEdit ||
                      isUploadingMedia
                    }
                    className="rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                  >
                    {editingMessageId
                      ? isSavingEdit
                        ? "Saving..."
                        : "Save"
                      : isSending
                        ? "Sending..."
                        : "Send"}
                  </button>
                </form>
              )}

              {isUploadingMedia && (
                <p className="border-t border-[#252525] bg-[#111111] px-4 py-2 text-xs text-gray-400">
                  Uploading media...
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#171717]">
                <span className="text-5xl text-gray-600">◉</span>
              </div>
              <h2 className="text-2xl font-semibold text-gray-200">
                Welcome to Exchango
              </h2>
              <p className="mt-3 text-sm text-gray-500">
                Select a chat to start messaging.
              </p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
