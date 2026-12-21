
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import MessageAttachment from "@/components/chat/message-attachment";
import VoiceRecorder from "@/components/chat/voice-recorder";
import ReactionPicker from "@/components/chat/reaction-picker";
import MessagePicker, {
  pushRecentSticker
} from "@/components/chat/message-picker";
import MessageSearch from "@/components/chat/message-search";
import ScheduleMessageDialog from "@/components/chat/schedule-message-dialog";
import ScheduledMessagesModal from "@/components/chat/scheduled-messages-modal";
import BroadcastModal from "@/components/chat/broadcast-modal";
import NotificationPanel from "@/components/notifications/notification-panel";
import StatusList from "@/components/status/status-list";
import StatusViewer from "@/components/status/status-viewer";
import StatusCreator from "@/components/status/status-creator";
import { useAuthStore } from "@/stores/auth.store";
import { chatService } from "@/features/chat/chat.service";
import { searchUserByEmail } from "@/features/users/user.service";
import { statusService } from "@/features/status/status.service";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

const getOtherParticipant = (conversation, currentUserId) =>
  conversation?.participants?.find(
    (participant) => getId(participant) !== getId(currentUserId)
  );

const getMessageText = (message) =>
  typeof message === "string" ? message : message?.text;

const getSenderId = (message) => getId(message?.sender);

const getMessageStatus = (message) => message?.status || "sent";

const isNearBottom = (container) =>
  container.scrollHeight - container.scrollTop - container.clientHeight <= 100;

const isGroupConversation = (conversation) =>
  Boolean(conversation?.isGroup);

const formatMessageDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const CONVERSATION_FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "favourites", label: "Favourites" },
  { id: "groups", label: "Groups" }
];

const GROUP_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_GROUP_IMAGE_SIZE = 5 * 1024 * 1024;

const isUnreadForCurrentUser = (message, currentUserId) => {
  if (!message || getSenderId(message) === currentUserId) return false;
  if (message.deletedForEveryone) return false;

  const readBy = Array.isArray(message.readBy) ? message.readBy : [];

  if (readBy.some((userId) => getId(userId) === currentUserId)) {
    return false;
  }

  // Older messages marked read before per-user read tracking existed.
  if (getMessageStatus(message) === "read" && readBy.length === 0) {
    return false;
  }

  return true;
};

export default function ChatPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadCurrentUser = useAuthStore((state) => state.loadCurrentUser);
  const logout = useAuthStore((state) => state.logout);

  const currentUserId = getId(user);

  const [showNewContact, setShowNewContact] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showGroupDetails, setShowGroupDetails] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");

  const [searchEmail, setSearchEmail] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [conversationError, setConversationError] = useState("");
  const [messageError, setMessageError] = useState("");

  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [typingState, setTypingState] = useState({
    conversationId: null,
    isTyping: false,
    userId: null
  });

  const [hasNewMessages, setHasNewMessages] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());

  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [downloadingMessageId, setDownloadingMessageId] = useState(null);

  // Group creation state
  const [groupName, setGroupName] = useState("");
  const [groupSearchEmail, setGroupSearchEmail] = useState("");
  const [groupSearchResult, setGroupSearchResult] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupError, setGroupError] = useState("");
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  // Group details state
  const [groupDetails, setGroupDetails] = useState(null);
  const [groupDetailsError, setGroupDetailsError] = useState("");
  const [isLoadingGroupDetails, setIsLoadingGroupDetails] = useState(false);
  const [groupActionLoading, setGroupActionLoading] = useState(false);
  const [groupMemberEmail, setGroupMemberEmail] = useState("");
  const [groupMemberSearchResult, setGroupMemberSearchResult] = useState(null);
  const [groupMemberError, setGroupMemberError] = useState("");
  const [groupImageFile, setGroupImageFile] = useState(null);
  const [groupImagePreview, setGroupImagePreview] = useState("");
  const [isUploadingGroupImage, setIsUploadingGroupImage] = useState(false);

  // Conversation list filters and search
  const [activeConversationFilter, setActiveConversationFilter] = useState("all");
  const [conversationSearchQuery, setConversationSearchQuery] = useState("");

  // Reactions, replies, search state
  const [reactPickerMessageId, setReactPickerMessageId] = useState(null);
  const [replyTarget, setReplyTarget] = useState(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState(null);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  // Pinned messages state
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [showPinnedMessages, setShowPinnedMessages] = useState(false);
  const [isLoadingPinnedMessages, setIsLoadingPinnedMessages] =
    useState(false);
  const [pinnedMessagesError, setPinnedMessagesError] = useState("");
  const [pinningMessageId, setPinningMessageId] = useState(null);
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);
  const [copiedMessageId, setCopiedMessageId] = useState(null);

  // Connection state
  const [connectionState, setConnectionState] = useState("connected");
  const [socketInstance, setSocketInstance] = useState(null);

  // Archive / mute state
  const [showArchived, setShowArchived] = useState(false);
  const [openConversationMenuId, setOpenConversationMenuId] = useState(null);
  const [preferenceLoadingId, setPreferenceLoadingId] = useState(null);

  // Scheduled messages / broadcast state
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showScheduledMessages, setShowScheduledMessages] =
    useState(false);
  const [showBroadcastModal, setShowBroadcastModal] =
    useState(false);

  // Status state
  const [showStatuses, setShowStatuses] = useState(false);
  const [statusGroups, setStatusGroups] = useState([]);
  const [isLoadingStatuses, setIsLoadingStatuses] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statusViewerGroup, setStatusViewerGroup] = useState(null);
  const [showStatusCreator, setShowStatusCreator] = useState(false);

  const fileInputRef = useRef(null);
  const groupImageInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const pendingCaretRef = useRef(null);
  const socketRef = useRef(null);
  const selectedConversationRef = useRef(null);
  const processedMessageIdsRef = useRef(new Set());
  const typingTimeoutRef = useRef(null);
  const typingStartedRef = useRef(false);
  const typingConversationIdRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const isAtBottomRef = useRef(true);
  const previousMessageIdsRef = useRef(new Set());
  const shouldScrollToBottomRef = useRef(false);
  const acknowledgedMessageIdsRef = useRef(new Set());
  const pendingHighlightRef = useRef(null);
  const highlightTimeoutRef = useRef(null);
  const hasConnectedOnceRef = useRef(false);
  const pinnedRequestIdRef = useRef(0);
  const copyTimeoutRef = useRef(null);

  const selectedConversationId = getId(selectedConversation);

  const activeParticipant = selectedConversation
    ? getOtherParticipant(selectedConversation, currentUserId)
    : null;

  const isGroup = isGroupConversation(selectedConversation);

  const isTyping =
    typingState.isTyping &&
    typingState.conversationId === selectedConversationId;

  const replyTargetPreview = replyTarget
    ? replyTarget.deletedForEveryone
      ? "This message was deleted."
      : replyTarget.text?.trim()
        ? replyTarget.text
        : replyTarget.messageType === "image"
          ? "📷 Photo"
          : replyTarget.messageType === "video"
            ? "🎥 Video"
            : replyTarget.messageType === "audio"
              ? "🎙 Voice message"
              : replyTarget.messageType === "gif"
                ? "🎞 GIF"
                : replyTarget.messageType === "sticker"
                  ? "⭐ Sticker"
                  : "📎 Document"
    : "";

  const currentGroupAdmins =
    groupDetails?.admins || selectedConversation?.admins || [];

  const isGroupAdmin =
    isGroup &&
    currentGroupAdmins.some((admin) => getId(admin) === currentUserId);

  const updateMessageInList = (message) => {
    setMessages((current) =>
      current.map((item) =>
        item._id === message._id ? { ...item, ...message } : item
      )
    );
  };

  const updatePinnedMessageInList = (message) => {
    if (!message?._id) return;

    const messageId = getId(message);

    setPinnedMessages((current) => {
      if (!current.some((item) => getId(item) === messageId)) {
        return current;
      }

      return current.map((item) =>
        getId(item) === messageId ? { ...item, ...message } : item
      );
    });
  };

  // Apply a pin/unpin update to both the message list and the pinned
  // section. Safe to call repeatedly for the same message/event.
  const applyPinnedMessageState = (message) => {
    if (!message?._id) return;

    const messageId = getId(message);
    const conversationId = getId(message.conversation);
    const isPinned = Boolean(message.isPinned);

    setMessages((current) =>
      current.map((item) =>
        getId(item) === messageId
          ? {
              ...item,
              isPinned,
              pinnedBy: message.pinnedBy ?? null,
              pinnedAt: message.pinnedAt ?? null
            }
          : item
      )
    );

    if (
      !selectedConversationRef.current ||
      getId(selectedConversationRef.current) !== conversationId
    ) {
      return;
    }

    if (isPinned && !message.deletedForEveryone) {
      setPinnedMessages((current) => {
        const existingIndex = current.findIndex(
          (item) => getId(item) === messageId
        );

        const next =
          existingIndex === -1
            ? [message, ...current]
            : current.map((item, index) =>
                index === existingIndex
                  ? { ...item, ...message }
                  : item
              );

        return next.sort(
          (first, second) =>
            new Date(second.pinnedAt || second.createdAt || 0) -
            new Date(first.pinnedAt || first.createdAt || 0)
        );
      });
    } else {
      setPinnedMessages((current) =>
        current.filter((item) => getId(item) !== messageId)
      );
    }
  };

  const loadPinnedMessages = useCallback(async (conversationId) => {
    const requestId = ++pinnedRequestIdRef.current;

    if (!conversationId) {
      setPinnedMessages([]);
      setPinnedMessagesError("");
      setIsLoadingPinnedMessages(false);
      return;
    }

    setIsLoadingPinnedMessages(true);
    setPinnedMessagesError("");

    try {
      const items = await chatService.getPinnedMessages(conversationId);

      if (pinnedRequestIdRef.current !== requestId) return;

      setPinnedMessages(Array.isArray(items) ? items : []);
    } catch (error) {
      if (pinnedRequestIdRef.current !== requestId) return;

      setPinnedMessagesError(
        error.response?.data?.message ||
          "Unable to load pinned messages"
      );
    } finally {
      if (pinnedRequestIdRef.current === requestId) {
        setIsLoadingPinnedMessages(false);
      }
    }
  }, []);

  const updateConversationMessage = (message) => {
    setConversations((current) =>
      current.map((conversation) =>
        getId(conversation.lastMessage) === getId(message)
          ? { ...conversation, lastMessage: message }
          : conversation
      )
    );

    setSelectedConversation((current) =>
      current && getId(current.lastMessage) === getId(message)
        ? { ...current, lastMessage: message }
        : current
    );
  };

  const updateConversationInState = (updatedConversation) => {
    if (!updatedConversation?._id) return;

    setConversations((current) =>
      current.map((conversation) =>
        getId(conversation) === getId(updatedConversation)
          ? { ...conversation, ...updatedConversation }
          : conversation
      )
    );

    setSelectedConversation((current) =>
      current && getId(current) === getId(updatedConversation)
        ? { ...current, ...updatedConversation }
        : current
    );
  };

  const patchConversationState = (conversationId, updates) => {
    if (!conversationId) return;

    setConversations((current) =>
      current.map((conversation) =>
        getId(conversation) === conversationId
          ? { ...conversation, ...updates }
          : conversation
      )
    );

    setSelectedConversation((current) =>
      current && getId(current) === conversationId
        ? { ...current, ...updates }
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
      container.scrollTo({
        top: container.scrollHeight,
        behavior
      });
    }

    isAtBottomRef.current = true;
    setHasNewMessages(false);
  };

  const handleMessagesScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const atBottom = isNearBottom(container);
    isAtBottomRef.current = atBottom;

    if (atBottom) setHasNewMessages(false);

    if (openMessageMenuId !== null) {
      setOpenMessageMenuId(null);
    }
  };

  const scrollToMessage = (messageId) => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const element = container.querySelector(
      `[data-message-id="${messageId}"]`
    );

    if (!element) return;

    element.scrollIntoView({ behavior: "smooth", block: "center" });

    setHighlightedMessageId(messageId);

    if (highlightTimeoutRef.current) {
      clearTimeout(highlightTimeoutRef.current);
    }

    highlightTimeoutRef.current = setTimeout(() => {
      setHighlightedMessageId(null);
      highlightTimeoutRef.current = null;
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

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
    return () => {
      if (groupImagePreview) {
        URL.revokeObjectURL(groupImagePreview);
      }
    };
  }, [groupImagePreview]);

  // Load conversations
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

  // Socket connection and events
  useEffect(() => {
    if (!user) return;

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

    // Reconnect handling: restore rooms and resynchronize state.
    socket.on("connect", () => {
      setConnectionState("connected");
      setSocketInstance(socket);

      const selected = selectedConversationRef.current;

      if (selected) {
        socket.emit("conversation:join", getId(selected));
      }

      if (!hasConnectedOnceRef.current) {
        hasConnectedOnceRef.current = true;
        return;
      }

      // Refresh the conversation list to restore previews and
      // unread-related state after a disconnection.
      chatService
        .getConversations()
        .then(setConversations)
        .catch(() => {});

      // Merge any messages missed during the disconnection.
      if (selected) {
        const conversationId = getId(selected);

        chatService
          .getMessages(conversationId)
          .then((items) => {
            setMessages((current) => {
              const merged = new Map(
                current.map((item) => [getId(item), item])
              );

              items.forEach((item) => {
                merged.set(getId(item), item);
              });

              return [...merged.values()].sort(
                (first, second) =>
                  new Date(first.createdAt) - new Date(second.createdAt)
              );
            });
          })
          .catch(() => {});

        loadPinnedMessages(conversationId);
      }
    });

    socket.on("disconnect", () => {
      setConnectionState("disconnected");
    });

    socket.on("reconnect_attempt", () => {
      setConnectionState("reconnecting");
    });

    socket.on("reconnect_failed", () => {
      setConnectionState("disconnected");
    });

    socket.on("connect_error", () => {
      setConnectionState("disconnected");
    });

    socket.on("typing:update", ({ conversationId, userId, isTyping }) => {
      const selected = selectedConversationRef.current;

      if (
        selected &&
        conversationId === getId(selected) &&
        userId !== currentUserId
      ) {
        setTypingState({
          conversationId,
          isTyping,
          userId
        });
      }
    });

    socket.on("message:new", (message) => {
      const messageId = getId(message);

      if (!messageId || processedMessageIdsRef.current.has(messageId)) {
        return;
      }

      processedMessageIdsRef.current.add(messageId);

      const selected = selectedConversationRef.current;
      const conversationId = getId(message.conversation);
      const senderId = getSenderId(message);
      const isMine = senderId === currentUserId;
      const isSelected = Boolean(
        selected && conversationId === getId(selected)
      );

      if (isSelected) {
        setMessages((current) =>
          current.some((item) => getId(item) === messageId)
            ? current
            : [...current, message]
        );

        setSelectedConversation((current) =>
          current && getId(current) === conversationId
            ? {
                ...current,
                lastMessage: message,
                updatedAt: message.createdAt
              }
            : current
        );

        if (!isMine && isAtBottomRef.current) {
          chatService
            .markMessagesAsRead(conversationId)
            .then((updated) => {
              if (Array.isArray(updated) && updated.length > 0) {
                setMessages((current) =>
                  current.map((item) => {
                    const match = updated.find(
                      (entry) => getId(entry) === getId(item)
                    );

                    return match ? { ...item, ...match } : item;
                  })
                );
              }

              patchConversationState(conversationId, { unreadCount: 0 });
            })
            .catch(() => {});
        }
      }

      setConversations((current) =>
        current.map((conversation) => {
          if (getId(conversation) !== conversationId) {
            return conversation;
          }

          return {
            ...conversation,
            lastMessage: message,
            updatedAt: message.createdAt,
            unreadCount: isMine
              ? conversation.unreadCount || 0
              : (conversation.unreadCount || 0) + 1
          };
        })
      );

      if (!isMine && !acknowledgedMessageIdsRef.current.has(messageId)) {
        acknowledgedMessageIdsRef.current.add(messageId);

        chatService
          .acknowledgeDelivery(conversationId, messageId)
          .catch(() => {
            acknowledgedMessageIdsRef.current.delete(messageId);
          });
      }
    });

    socket.on("message:status", (payload) => {
      if (!payload?.messageId) return;

      setMessages((current) =>
        current.map((item) =>
          getId(item) === payload.messageId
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
      updatePinnedMessageInList(message);
    });

    socket.on("message:deleted", (message) => {
      updateMessageInList(message);
      updateConversationMessage(message);
      applyPinnedMessageState(message);
      setOpenMessageMenuId((current) =>
        current === getId(message) ? null : current
      );
    });

    socket.on("message:pinned", (message) => {
      if (!message?._id) return;

      applyPinnedMessageState(message);
    });

    socket.on("message:unpinned", (message) => {
      if (!message?._id) return;

      applyPinnedMessageState(message);
    });

    socket.on("message-reaction-updated", (payload) => {
      if (!payload?.messageId) return;

      setMessages((current) =>
        current.map((item) =>
          getId(item) === payload.messageId
            ? { ...item, reactions: payload.reactions || [] }
            : item
        )
      );
    });

    // Group updated by backend
    socket.on("group:updated", (payload) => {
      const updatedGroup = payload?.conversation || payload?.group || payload;

      if (!updatedGroup?._id) return;

      updateConversationInState(updatedGroup);

      if (
        getId(selectedConversationRef.current) === getId(updatedGroup)
      ) {
        setGroupDetails((current) =>
          current ? updatedGroup : current
        );
      }
    });

    // Current user removed from a group
    socket.on("group:removed", ({ conversationId } = {}) => {
      if (!conversationId) return;

      setConversations((current) =>
        current.filter(
          (conversation) => getId(conversation) !== conversationId
        )
      );

      if (
        getId(selectedConversationRef.current) === conversationId
      ) {
        setSelectedConversation(null);
        selectedConversationRef.current = null;
        setMessages([]);
        pinnedRequestIdRef.current += 1;
        setPinnedMessages([]);
        setPinnedMessagesError("");
        setIsLoadingPinnedMessages(false);
        setShowPinnedMessages(false);
        setOpenMessageMenuId(null);
        setShowGroupDetails(false);
        setGroupDetails(null);
      }
    });

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      socket.disconnect();
      socketRef.current = null;
      setSocketInstance(null);
    };
  }, [user?.id, user?._id, loadPinnedMessages]);

  // Load messages when conversation changes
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
      pinnedRequestIdRef.current += 1;
      setPinnedMessages([]);
      setPinnedMessagesError("");
      setIsLoadingPinnedMessages(false);
      setShowPinnedMessages(false);
      setOpenMessageMenuId(null);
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
    setShowPinnedMessages(false);
    setPinnedMessagesError("");
    setOpenMessageMenuId(null);
    setPinnedMessages([]);
    loadPinnedMessages(selectedConversationId);

    socketRef.current?.emit("conversation:join", selectedConversationId);

    chatService
      .getMessages(selectedConversationId)
      .then((items) => {
        if (!active) return;

        setIsLoadingMessages(false);
        shouldScrollToBottomRef.current = items.length > 0;

        setMessages((current) => {
          const merged = new Map(
            items.map((item) => [getId(item), item])
          );

          current.forEach((item) => {
            if (!merged.has(getId(item))) {
              merged.set(getId(item), item);
            }
          });

          return [...merged.values()].sort(
            (first, second) =>
              new Date(first.createdAt) - new Date(second.createdAt)
          );
        });

        const hasUnreadIncoming = items.some((item) =>
          isUnreadForCurrentUser(item, currentUserId)
        );
        const hasUnreadCount =
          (selectedConversationRef.current?.unreadCount || 0) > 0;

        if (hasUnreadIncoming || hasUnreadCount) {
          chatService
            .markMessagesAsRead(selectedConversationId)
            .then((updated) => {
              if (!active) return;

              if (Array.isArray(updated) && updated.length > 0) {
                setMessages((current) =>
                  current.map((item) => {
                    const match = updated.find(
                      (entry) => getId(entry) === getId(item)
                    );

                    return match ? { ...item, ...match } : item;
                  })
                );
              }

              patchConversationState(selectedConversationId, {
                unreadCount: 0
              });
            })
            .catch(() => {});
        }

        // Navigate to a specific message requested from search or
        // notifications, loading older pages if necessary.
        const pendingId = pendingHighlightRef.current;

        if (pendingId) {
          const mergePage = (pageItems) =>
            setMessages((current) => {
              const merged = new Map(
                current.map((item) => [getId(item), item])
              );

              pageItems.forEach((item) => {
                merged.set(getId(item), item);
              });

              return [...merged.values()].sort(
                (first, second) =>
                  new Date(first.createdAt) - new Date(second.createdAt)
              );
            });

          (async () => {
            const knownIds = new Set(items.map(getId));
            let found = knownIds.has(pendingId);

            for (let page = 2; page <= 5 && !found; page += 1) {
              try {
                const older = await chatService.getMessages(
                  selectedConversationId,
                  page
                );

                if (!older.length) break;

                mergePage(older);

                found = older.some((item) => getId(item) === pendingId);
              } catch {
                break;
              }
            }

            if (!active) return;

            pendingHighlightRef.current = null;

            if (found) {
              setTimeout(() => {
                if (active) scrollToMessage(pendingId);
              }, 150);
            } else {
              setMessageError(
                "That message is older than the loaded history"
              );
            }
          })();
        }
      })
      .catch((error) => {
        if (active) {
          setMessageError(
            error.response?.data?.message || "Unable to load messages"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [selectedConversationId, loadPinnedMessages]);

  // Scroll behavior
  useEffect(() => {
    const currentIds = new Set(messages.map((item) => getId(item)));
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

  // --------------------------------
  // GENERAL CHAT HANDLERS
  // --------------------------------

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
    setShowCreateGroup(false);
  };

  const handleBackToChats = () => {
    setShowNewContact(false);
    setSearchEmail("");
    setSearchResult(null);
    setSearchError("");
  };

  const handleSelectConversation = (conversation) => {
    const current = selectedConversationRef.current;
    const currentId = getId(current);
    const nextId = getId(conversation);

    if (currentId !== nextId) {
      stopTyping(currentId);
      setTypingState({
        conversationId: null,
        isTyping: false,
        userId: null
      });
      setEditingMessageId(null);
      setReplyTarget(null);
      setReactPickerMessageId(null);
      setHighlightedMessageId(null);
      pendingHighlightRef.current = null;
      pinnedRequestIdRef.current += 1;
      setPinnedMessages([]);
      setPinnedMessagesError("");
      setIsLoadingPinnedMessages(false);
      setShowPinnedMessages(false);
      setOpenMessageMenuId(null);
      setPinningMessageId(null);
      setCopiedMessageId(null);
      setShowPicker(false);
      setShowScheduleDialog(false);
      setMessageText("");
      setMessageError("");
      setHasNewMessages(false);
      setMessages([]);
      setShowGroupDetails(false);
      setGroupDetails(null);
      setGroupImageFile(null);
      setGroupImagePreview("");
      if (groupImageInputRef.current) {
        groupImageInputRef.current.value = "";
      }
      setOpenConversationMenuId(null);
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

      if (getId(foundUser) === currentUserId) {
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

    const existingConversation = conversations.find(
      (conversation) =>
        !isGroupConversation(conversation) &&
        conversation.participants?.some(
          (participant) => getId(participant) === getId(searchResult)
        )
    );

    if (existingConversation) {
      handleSelectConversation(existingConversation);
      handleBackToChats();
      return;
    }

    try {
      setIsCreating(true);

      const conversation = await chatService.createConversation(
        getId(searchResult)
      );

      setConversations((current) => [
        conversation,
        ...current.filter(
          (item) => getId(item) !== getId(conversation)
        )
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

  // --------------------------------
  // GROUP CREATION
  // --------------------------------

  const openCreateGroup = () => {
    setShowCreateGroup(true);
    setShowNewContact(false);
    setShowGroupDetails(false);
    setGroupName("");
    setGroupSearchEmail("");
    setGroupSearchResult(null);
    setGroupMembers([]);
    setGroupError("");
  };

  const closeCreateGroup = () => {
    setShowCreateGroup(false);
    setGroupError("");
  };

  const handleGroupMemberSearch = async (event) => {
    event.preventDefault();

    setGroupSearchResult(null);
    setGroupError("");

    const email = groupSearchEmail.trim();

    if (!email) {
      setGroupError("Enter a member email address");
      return;
    }

    try {
      setIsSearching(true);

      const foundUser = await searchUserByEmail(email);

      if (getId(foundUser) === currentUserId) {
        setGroupError("You are already the group creator");
        return;
      }

      if (groupMembers.some((member) => getId(member) === getId(foundUser))) {
        setGroupError("This member is already selected");
        return;
      }

      setGroupSearchResult(foundUser);
    } catch (error) {
      setGroupError(
        error.response?.data?.message || "Unable to find this user"
      );
    } finally {
      setIsSearching(false);
    }
  };

  const addSelectedGroupMember = () => {
    if (!groupSearchResult) return;

    setGroupMembers((current) => [
      ...current,
      groupSearchResult
    ]);

    setGroupSearchResult(null);
    setGroupSearchEmail("");
    setGroupError("");
  };

  const removeSelectedGroupMember = (memberId) => {
    setGroupMembers((current) =>
      current.filter((member) => getId(member) !== memberId)
    );
  };

  const handleCreateGroup = async (event) => {
    event.preventDefault();

    if (!groupName.trim()) {
      setGroupError("Enter a group name");
      return;
    }

    if (groupMembers.length < 1) {
      setGroupError("Add at least one other member");
      return;
    }

    try {
      setIsCreatingGroup(true);
      setGroupError("");

      const conversation = await chatService.createGroupConversation(
        groupName.trim(),
        groupMembers.map((member) => getId(member))
      );

      setConversations((current) => [
        conversation,
        ...current.filter(
          (item) => getId(item) !== getId(conversation)
        )
      ]);

      closeCreateGroup();
      handleSelectConversation(conversation);
    } catch (error) {
      setGroupError(
        error.response?.data?.message || "Unable to create group"
      );
    } finally {
      setIsCreatingGroup(false);
    }
  };

  // --------------------------------
  // GROUP DETAILS AND MANAGEMENT
  // --------------------------------

  const openGroupDetails = async () => {
    if (!selectedConversation || !isGroup) return;

    setShowGroupDetails(true);
    setGroupDetailsError("");
    setGroupMemberError("");
    setIsLoadingGroupDetails(true);

    try {
      const details = await chatService.getGroupDetails(
        getId(selectedConversation)
      );

      setGroupDetails(details);
    } catch (error) {
      setGroupDetailsError(
        error.response?.data?.message ||
          "Unable to load group details"
      );
    } finally {
      setIsLoadingGroupDetails(false);
    }
  };

  const refreshGroupDetails = async () => {
    if (!selectedConversation) return;

    const details = await chatService.getGroupDetails(
      getId(selectedConversation)
    );

    setGroupDetails(details);
    updateConversationInState(details);
  };

  const handleUpdateGroupName = async () => {
    if (!groupDetails || !isGroupAdmin) return;

    const nextName = window.prompt(
      "Enter the new group name",
      groupDetails.groupName || selectedConversation.groupName || ""
    );

    if (nextName === null || !nextName.trim()) return;

    try {
      setGroupActionLoading(true);

      const updated = await chatService.updateGroupDetails(
        getId(selectedConversation),
        { groupName: nextName.trim() }
      );

      setGroupDetails(updated);
      updateConversationInState(updated);
    } catch (error) {
      setGroupDetailsError(
        error.response?.data?.message || "Unable to update group name"
      );
    } finally {
      setGroupActionLoading(false);
    }
  };

  const clearGroupImageSelection = () => {
    setGroupImageFile(null);
    setGroupImagePreview("");

    if (groupImageInputRef.current) {
      groupImageInputRef.current.value = "";
    }
  };

  const handleGroupImageChange = (event) => {
    const file = event.target.files?.[0];

    setGroupDetailsError("");

    if (!file) {
      clearGroupImageSelection();
      return;
    }

    if (!GROUP_IMAGE_TYPES.includes(file.type)) {
      setGroupDetailsError(
        "Select a JPG, PNG or WebP image for the group icon"
      );
      event.target.value = "";
      return;
    }

    if (file.size > MAX_GROUP_IMAGE_SIZE) {
      setGroupDetailsError("Group image size must not exceed 5 MB");
      event.target.value = "";
      return;
    }

    setGroupImageFile(file);
    setGroupImagePreview(URL.createObjectURL(file));
  };

  const handleSaveGroupImage = async () => {
    if (!isGroupAdmin || !groupImageFile || !selectedConversation) return;

    try {
      setIsUploadingGroupImage(true);
      setGroupDetailsError("");

      const updated = await chatService.updateGroupImage(
        getId(selectedConversation),
        groupImageFile
      );

      setGroupDetails(updated);
      updateConversationInState(updated);
      clearGroupImageSelection();
    } catch (error) {
      setGroupDetailsError(
        error.response?.data?.message || "Unable to update group icon"
      );
    } finally {
      setIsUploadingGroupImage(false);
    }
  };

  const closeGroupDetails = () => {
    setShowGroupDetails(false);
    clearGroupImageSelection();
  };

  const handleGroupMemberSearchForAdd = async (event) => {
    event.preventDefault();

    setGroupMemberError("");
    setGroupMemberSearchResult(null);

    const email = groupMemberEmail.trim();

    if (!email) {
      setGroupMemberError("Enter an email address");
      return;
    }

    try {
      setIsSearching(true);

      const foundUser = await searchUserByEmail(email);

      const existingMembers =
        groupDetails?.participants || selectedConversation?.participants || [];

      if (
        existingMembers.some(
          (participant) => getId(participant) === getId(foundUser)
        )
      ) {
        setGroupMemberError("This user is already in the group");
        return;
      }

      setGroupMemberSearchResult(foundUser);
    } catch (error) {
      setGroupMemberError(
        error.response?.data?.message || "Unable to find this user"
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddGroupMember = async () => {
    if (!groupMemberSearchResult || !isGroupAdmin) return;

    try {
      setGroupActionLoading(true);
      setGroupMemberError("");

      await chatService.addGroupMembers(
        getId(selectedConversation),
        [getId(groupMemberSearchResult)]
      );

      setGroupMemberSearchResult(null);
      setGroupMemberEmail("");

      await refreshGroupDetails();
    } catch (error) {
      setGroupMemberError(
        error.response?.data?.message || "Unable to add member"
      );
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleRemoveGroupMember = async (member) => {
    if (!isGroupAdmin || !member) return;

    if (
      !window.confirm(
        `Remove ${member.name || "this member"} from the group?`
      )
    ) {
      return;
    }

    try {
      setGroupActionLoading(true);
      setGroupDetailsError("");

      await chatService.removeGroupMember(
        getId(selectedConversation),
        getId(member)
      );

      await refreshGroupDetails();
    } catch (error) {
      setGroupDetailsError(
        error.response?.data?.message || "Unable to remove member"
      );
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleToggleAdmin = async (member) => {
    if (!isGroupAdmin || !member) return;

    const currentlyAdmin = currentGroupAdmins.some(
      (admin) => getId(admin) === getId(member)
    );

    try {
      setGroupActionLoading(true);
      setGroupDetailsError("");

      await chatService.updateGroupAdmin(
        getId(selectedConversation),
        getId(member),
        !currentlyAdmin
      );

      await refreshGroupDetails();
    } catch (error) {
      setGroupDetailsError(
        error.response?.data?.message ||
          "Unable to update group administrator"
      );
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!selectedConversation || !isGroup) return;

    if (!window.confirm("Are you sure you want to leave this group?")) {
      return;
    }

    try {
      setGroupActionLoading(true);
      setGroupDetailsError("");

      await chatService.leaveGroup(getId(selectedConversation));

      setConversations((current) =>
        current.filter(
          (conversation) =>
            getId(conversation) !== getId(selectedConversation)
        )
      );

      setSelectedConversation(null);
      selectedConversationRef.current = null;
      setMessages([]);
      pinnedRequestIdRef.current += 1;
      setPinnedMessages([]);
      setPinnedMessagesError("");
      setIsLoadingPinnedMessages(false);
      setShowPinnedMessages(false);
      setOpenMessageMenuId(null);
      setPinningMessageId(null);
      setGroupDetails(null);
      setShowGroupDetails(false);
    } catch (error) {
      setGroupDetailsError(
        error.response?.data?.message || "Unable to leave group"
      );
    } finally {
      setGroupActionLoading(false);
    }
  };

  // --------------------------------
  // MESSAGE HANDLERS
  // --------------------------------

  const handleTextChange = (event) => {
    const value = event.target.value;

    setMessageText(value);

    const socket = socketRef.current;
    const conversation = selectedConversationRef.current;

    if (!socket || !conversation) return;

    if (!value.trim()) {
      stopTyping(getId(conversation));
      return;
    }

    if (!typingStartedRef.current) {
      socket.emit("typing:start", getId(conversation));
      typingStartedRef.current = true;
      typingConversationIdRef.current = getId(conversation);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      const target = typingConversationIdRef.current;

      if (target) socket.emit("typing:stop", target);

      typingStartedRef.current = false;
      typingConversationIdRef.current = null;
      typingTimeoutRef.current = null;
    }, 2000);
  };

  const handleStartEdit = (message) => {
    if (message.deletedForEveryone) return;

    setEditingMessageId(getId(message));
    setReplyTarget(null);
    setReactPickerMessageId(null);
    setMessageText(message.text || "");
    setMessageError("");
  };

  // --------------------------------
  // REACTIONS AND REPLIES
  // --------------------------------

  const handleToggleReactionPicker = (message) => {
    const messageId = getId(message);

    setReactPickerMessageId((current) =>
      current === messageId ? null : messageId
    );
  };

  const handleSelectReaction = async (message, emoji) => {
    const conversation = selectedConversationRef.current;
    if (!conversation) return;

    setReactPickerMessageId(null);

    try {
      const reactions = await chatService.reactToMessage(
        getId(conversation),
        getId(message),
        emoji
      );

      setMessages((current) =>
        current.map((item) =>
          getId(item) === getId(message)
            ? { ...item, reactions }
            : item
        )
      );
    } catch (error) {
      setMessageError(
        error.response?.data?.message || "Unable to react to message"
      );
    }
  };

  const handleStartReply = (message) => {
    setReplyTarget(message);
    setReactPickerMessageId(null);
  };

  const handleCancelReply = () => {
    setReplyTarget(null);
  };

  // --------------------------------
  // MESSAGE PINNING AND ACTIONS
  // --------------------------------

  const handleTogglePin = async (message) => {
    const conversation = selectedConversationRef.current;
    const messageId = getId(message);

    if (!conversation || !messageId || pinningMessageId === messageId) {
      return;
    }

    const wasPinned = Boolean(message.isPinned);

    setOpenMessageMenuId(null);
    setPinningMessageId(messageId);
    setMessageError("");

    try {
      const updated = wasPinned
        ? await chatService.unpinMessage(
            getId(conversation),
            messageId
          )
        : await chatService.pinMessage(
            getId(conversation),
            messageId
          );

      applyPinnedMessageState(updated);
    } catch (error) {
      setMessageError(
        error.response?.data?.message ||
          (wasPinned
            ? "Unable to unpin message"
            : "Unable to pin message")
      );
    } finally {
      setPinningMessageId(null);
    }
  };

  const handleCopyMessage = async (message) => {
    const messageId = getId(message);
    const content =
      typeof message?.text === "string" && message.text.trim()
        ? message.text
        : message?.attachment?.url || "";

    setOpenMessageMenuId(null);

    if (!content) {
      setMessageError("This message has no text to copy");
      return;
    }

    try {
      let copied = false;

      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(content);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        const textarea = document.createElement("textarea");
        textarea.value = content;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
        textarea.remove();
      }

      if (!copied) {
        throw new Error("Copy failed");
      }

      setMessageError("");
      setCopiedMessageId(messageId);

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }

      copyTimeoutRef.current = setTimeout(() => {
        setCopiedMessageId(null);
        copyTimeoutRef.current = null;
      }, 1500);
    } catch {
      setMessageError("Unable to copy this message");
    }
  };

  const mergeMessagesPage = (pageItems) => {
    setMessages((current) => {
      const merged = new Map(
        current.map((item) => [getId(item), item])
      );

      pageItems.forEach((item) => {
        merged.set(getId(item), item);
      });

      return [...merged.values()].sort(
        (first, second) =>
          new Date(first.createdAt) - new Date(second.createdAt)
      );
    });
  };

  const jumpToPinnedMessage = async (message) => {
    const conversation = selectedConversationRef.current;
    const messageId = getId(message);

    if (!conversation || !messageId) return;

    setShowPinnedMessages(false);
    setMessageError("");

    if (
      messages.some((item) => getId(item) === messageId) ||
      messagesContainerRef.current?.querySelector(
        `[data-message-id="${messageId}"]`
      )
    ) {
      setTimeout(() => scrollToMessage(messageId), 50);
      return;
    }

    const conversationId = getId(conversation);

    try {
      let found = false;

      for (let page = 2; page <= 5 && !found; page += 1) {
        const older = await chatService.getMessages(
          conversationId,
          page
        );

        if (!older.length) break;

        mergeMessagesPage(older);
        found = older.some((item) => getId(item) === messageId);
      }

      if (getId(selectedConversationRef.current) !== conversationId) {
        return;
      }

      if (found) {
        setTimeout(() => scrollToMessage(messageId), 150);
      } else {
        setMessageError(
          "That pinned message is older than the loaded history"
        );
      }
    } catch (error) {
      if (getId(selectedConversationRef.current) !== conversationId) {
        return;
      }

      setMessageError(
        error.response?.data?.message ||
          "Unable to load that message"
      );
    }
  };

  // --------------------------------
  // EMOJI / GIF / STICKER PICKER
  // --------------------------------

  const handleInsertEmoji = (emoji) => {
    const input = messageInputRef.current;
    const current = messageText;

    const start = input?.selectionStart ?? current.length;
    const end = input?.selectionEnd ?? current.length;

    setMessageText(current.slice(0, start) + emoji + current.slice(end));
    pendingCaretRef.current = start + emoji.length;

    if (input) {
      input.focus();
    }
  };

  // Restore the caret position after an emoji insertion re-render.
  useEffect(() => {
    const input = messageInputRef.current;

    if (input && pendingCaretRef.current !== null) {
      const position = pendingCaretRef.current;
      pendingCaretRef.current = null;

      input.focus();
      input.setSelectionRange(position, position);
    }
  });

  const handleSendPickerMedia = async (payload) => {
    const conversation = selectedConversationRef.current;

    if (!conversation || isSending) return;

    stopTyping(getId(conversation));

    try {
      setIsSending(true);
      setMessageError("");

      const message = await chatService.sendMessage(
        getId(conversation),
        undefined,
        replyTarget ? getId(replyTarget) : undefined,
        payload
      );

      // Record sticker history only after the backend confirms the send.
      if (payload?.sticker) {
        pushRecentSticker(payload.sticker);
      }

      setMessages((current) =>
        current.some((item) => getId(item) === getId(message))
          ? current
          : [...current, message]
      );

      setReplyTarget(null);
      setShowPicker(false);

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
          getId(item) === getId(conversation)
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

  // --------------------------------
  // ARCHIVE AND MUTE
  // --------------------------------

  const applyPreferenceUpdate = (preference) => {
    if (!preference?.conversationId) return;

    const preferenceUpdates = {
      isArchived: preference.isArchived,
      isMuted: preference.isMuted,
      mutedUntil: preference.mutedUntil
    };

    if (preference.isFavourite !== undefined) {
      preferenceUpdates.isFavourite = preference.isFavourite;
    }

    patchConversationState(
      preference.conversationId,
      preferenceUpdates
    );
  };

  const handleToggleFavourite = async (conversation) => {
    const conversationId = getId(conversation);
    if (!conversationId || preferenceLoadingId === conversationId) return;

    const nextFavourite = !conversation.isFavourite;

    setPreferenceLoadingId(conversationId);
    setConversationError("");

    try {
      const preference = await chatService.setFavourite(
        conversationId,
        nextFavourite
      );

      patchConversationState(conversationId, {
        isFavourite: Boolean(preference.isFavourite)
      });
    } catch (error) {
      setConversationError(
        error.response?.data?.message ||
          "Unable to update favourite status"
      );
    } finally {
      setPreferenceLoadingId(null);
    }
  };

  const handleArchiveConversation = async (conversation, isArchived) => {
    setOpenConversationMenuId(null);
    setPreferenceLoadingId(getId(conversation));

    try {
      const preference = await chatService.archiveConversation(
        getId(conversation),
        isArchived
      );

      applyPreferenceUpdate(preference);
    } catch (error) {
      setConversationError(
        error.response?.data?.message || "Unable to update archive"
      );
    } finally {
      setPreferenceLoadingId(null);
    }
  };

  const handleMuteConversation = async (conversation, durationMinutes) => {
    setOpenConversationMenuId(null);
    setPreferenceLoadingId(getId(conversation));

    try {
      const preference = await chatService.muteConversation(
        getId(conversation),
        durationMinutes
      );

      applyPreferenceUpdate(preference);
    } catch (error) {
      setConversationError(
        error.response?.data?.message || "Unable to mute conversation"
      );
    } finally {
      setPreferenceLoadingId(null);
    }
  };

  const handleUnmuteConversation = async (conversation) => {
    setOpenConversationMenuId(null);
    setPreferenceLoadingId(getId(conversation));

    try {
      const preference = await chatService.unmuteConversation(
        getId(conversation)
      );

      applyPreferenceUpdate(preference);
    } catch (error) {
      setConversationError(
        error.response?.data?.message || "Unable to unmute conversation"
      );
    } finally {
      setPreferenceLoadingId(null);
    }
  };

  // --------------------------------
  // SEARCH AND NOTIFICATION NAVIGATION
  // --------------------------------

  const openConversationById = async (conversationId, highlightMessageId) => {
    let conversation = conversations.find(
      (item) => getId(item) === conversationId
    );

    if (!conversation) {
      try {
        const items = await chatService.getConversations();
        setConversations(items);

        conversation = items.find(
          (item) => getId(item) === conversationId
        );
      } catch {
        setConversationError("Unable to open this conversation");
        return;
      }
    }

    if (!conversation) return;

    if (highlightMessageId) {
      pendingHighlightRef.current = highlightMessageId;
    }

    setShowMessageSearch(false);
    handleSelectConversation(conversation);
  };

  const handleSearchResultSelect = (result) => {
    const conversationId = getId(result.conversation);
    openConversationById(conversationId, getId(result));
  };

  const handleOpenConversationFromNotification = (conversationId) => {
    openConversationById(conversationId);
  };

  // --------------------------------
  // STATUS UPDATES
  // --------------------------------

  const loadStatuses = useCallback(async () => {
    setIsLoadingStatuses(true);
    setStatusError("");

    try {
      const groups = await statusService.getStatuses();
      setStatusGroups(groups);
      return groups;
    } catch (error) {
      setStatusError(
        error.response?.data?.message || "Unable to load statuses"
      );
      return null;
    } finally {
      setIsLoadingStatuses(false);
    }
  }, []);

  const openStatuses = () => {
    setShowStatuses(true);
    setStatusViewerGroup(null);
    setShowStatusCreator(false);
    loadStatuses();
  };

  const closeStatuses = () => {
    setShowStatuses(false);
    setStatusViewerGroup(null);
    setShowStatusCreator(false);
  };

  const handleStatusCreated = async () => {
    setShowStatusCreator(false);

    const groups = await loadStatuses();

    // Keep an open viewer in sync with the refreshed statuses.
    if (groups && statusViewerGroup) {
      const viewerOwnerId = getId(statusViewerGroup.user);

      const updatedGroup = groups.find(
        (group) => getId(group.user) === viewerOwnerId
      );

      if (updatedGroup) {
        setStatusViewerGroup(updatedGroup);
      }
    }
  };

  const handleStatusDeleted = (deletedStatusId) => {
    loadStatuses();

    if (!statusViewerGroup) return;

    const remaining = statusViewerGroup.statuses.filter(
      (item) => item._id !== deletedStatusId
    );

    if (remaining.length === 0) {
      setStatusViewerGroup(null);
    } else {
      setStatusViewerGroup({
        ...statusViewerGroup,
        statuses: remaining
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setMessageText("");
  };

  const handleDeleteForMe = async (message) => {
    const conversation = selectedConversationRef.current;
    if (!conversation) return;

    setOpenMessageMenuId(null);

    try {
      await chatService.deleteMessageForMe(
        getId(conversation),
        getId(message)
      );

      setMessages((current) =>
        current.filter((item) => getId(item) !== getId(message))
      );
      setPinnedMessages((current) =>
        current.filter((item) => getId(item) !== getId(message))
      );

      if (editingMessageId === getId(message)) {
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

    setOpenMessageMenuId(null);

    try {
      const updated = await chatService.deleteMessageForEveryone(
        getId(conversation),
        getId(message)
      );

      updateMessageInList(updated);
      updateConversationMessage(updated);
      applyPinnedMessageState(updated);

      if (editingMessageId === getId(message)) {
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

      stopTyping(getId(conversation));

      try {
        setIsSavingEdit(true);
        setMessageError("");

        const updated = await chatService.editMessage(
          getId(conversation),
          editingMessageId,
          text
        );

        updateMessageInList(updated);
        updateConversationMessage(updated);
        updatePinnedMessageInList(updated);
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

    stopTyping(getId(conversation));

    try {
      setIsSending(true);
      setMessageError("");

      const message = await chatService.sendMessage(
        getId(conversation),
        text,
        replyTarget ? getId(replyTarget) : undefined
      );

      setMessages((current) =>
        current.some((item) => getId(item) === getId(message))
          ? current
          : [...current, message]
      );

      setMessageText("");
      setReplyTarget(null);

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
          getId(item) === getId(conversation)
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

  const handleMessageScheduled = () => {
    const conversation = selectedConversationRef.current;

    if (conversation) {
      stopTyping(getId(conversation));
    }

    setShowScheduleDialog(false);
    setShowPicker(false);
    setMessageText("");
    setReplyTarget(null);
    setMessageError("");
  };

  const handleBroadcastSent = async () => {
    try {
      const items = await chatService.getConversations();
      setConversations(items);
    } catch {
      // The broadcast result is still shown; refresh is best-effort.
    }
  };

  // --------------------------------
  // MEDIA HANDLERS
  // --------------------------------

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
        getId(conversation),
        file,
        replyTarget ? getId(replyTarget) : undefined
      );

      setMessages((current) =>
        current.some((item) => getId(item) === getId(uploadedMessage))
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
          getId(item) === getId(conversation)
            ? {
                ...item,
                lastMessage: uploadedMessage,
                updatedAt: uploadedMessage.createdAt
              }
            : item
        )
      );

      setShowAttachmentPicker(false);
      setShowVoiceRecorder(false);

      return uploadedMessage;
    } catch (error) {
      setMessageError(
        error.response?.data?.message || "Unable to upload this file"
      );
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
      // Upload error is displayed in the chat error area.
    }
  };

  const handleDownloadMedia = async (message) => {
    const conversation = selectedConversationRef.current;

    if (!conversation || !message?._id) return;

    try {
      setDownloadingMessageId(getId(message));
      setMessageError("");

      await chatService.downloadMedia(
        getId(conversation),
        getId(message),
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

  const getConversationDisplayTitle = (conversation) => {
    if (isGroupConversation(conversation)) {
      return conversation.groupName || "Unnamed Group";
    }

    return (
      getOtherParticipant(conversation, currentUserId)?.name ||
      "Unknown User"
    );
  };

  const conversationMatchesFilter = (conversation) => {
    switch (activeConversationFilter) {
      case "unread":
        return (conversation.unreadCount || 0) > 0;
      case "favourites":
        return Boolean(conversation.isFavourite);
      case "groups":
        return isGroupConversation(conversation);
      default:
        return true;
    }
  };

  const conversationMatchesSearch = (conversation) => {
    const query = conversationSearchQuery.trim().toLowerCase();
    if (!query) return true;

    const searchableText = [
      getConversationDisplayTitle(conversation),
      ...(conversation.participants || []).map((participant) =>
        [participant?.name, participant?.email].filter(Boolean).join(" ")
      ),
      conversation.lastMessage?.text || ""
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(query);
  };

  const sortConversationsByActivity = (first, second) => {
    const firstTime = new Date(
      first.updatedAt || first.createdAt || 0
    ).getTime();
    const secondTime = new Date(
      second.updatedAt || second.createdAt || 0
    ).getTime();

    return secondTime - firstTime;
  };

  const activeConversations = conversations
    .filter((conversation) => !conversation.isArchived)
    .filter(conversationMatchesFilter)
    .filter(conversationMatchesSearch)
    .sort(sortConversationsByActivity);

  const archivedConversations = conversations
    .filter((conversation) => conversation.isArchived)
    .filter(conversationMatchesFilter)
    .filter(conversationMatchesSearch)
    .sort(sortConversationsByActivity);

  const renderConversationItem = (conversation) => {
    const conversationId = getId(conversation);
    const group = isGroupConversation(conversation);
    const participant = getOtherParticipant(
      conversation,
      currentUserId
    );

    const title = group
      ? conversation.groupName || "Unnamed Group"
      : participant?.name || "Unknown User";

    const avatar = group
      ? conversation.groupImage
      : participant?.avatar?.url;

    const preview =
      getMessageText(conversation.lastMessage) ||
      (conversation.lastMessage?.messageType === "image"
        ? "📷 Photo"
        : conversation.lastMessage?.messageType === "video"
          ? "🎥 Video"
          : conversation.lastMessage?.messageType === "audio"
            ? "🎙 Voice message"
            : conversation.lastMessage?.messageType === "gif"
              ? "🎞 GIF"
              : conversation.lastMessage?.messageType === "sticker"
                ? "⭐ Sticker"
                : conversation.lastMessage?.messageType === "document"
                  ? "📎 Document"
                  : "Start a conversation");

    const isMenuOpen = openConversationMenuId === conversationId;
    const isPreferenceLoading = preferenceLoadingId === conversationId;

    return (
      <div
        key={conversationId}
        role="button"
        tabIndex={0}
        onClick={() => handleSelectConversation(conversation)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            handleSelectConversation(conversation);
          }
        }}
        className={`relative flex w-full cursor-pointer items-center gap-3 border-b border-[#2c2440] px-5 py-4 text-left transition-colors hover:bg-[#221b31] ${
          getId(selectedConversation) === conversationId
            ? "bg-sd-card"
            : ""
        }`}
      >
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sd-icon text-lg font-semibold">
          {avatar ? (
            <img
              src={avatar}
              alt={title}
              className="h-full w-full object-cover"
            />
          ) : (
            group ? "👥" : title.charAt(0).toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex min-w-0 items-center gap-1 truncate text-sm font-semibold text-sd-text">
              <span className="truncate">{title}</span>
              {conversation.isMuted && (
                <span title="Muted" className="shrink-0 text-xs text-sd-muted">
                  🔕
                </span>
              )}
            </h2>

            {conversation.updatedAt && (
              <span className="shrink-0 text-xs text-sd-muted">
                {new Date(
                  conversation.updatedAt
                ).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="min-w-0 flex-1 truncate text-xs text-sd-muted">
              {group ? "👥 " : ""}
              {preview}
            </p>

            {(conversation.unreadCount || 0) > 0 && (
              <span
                title={`${conversation.unreadCount} unread message${
                  conversation.unreadCount === 1 ? "" : "s"
                }`}
                className="shrink-0 rounded-full bg-sd-primary px-1.5 py-0.5 text-[10px] font-bold text-white leading-none"
              >
                {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          title={
            conversation.isFavourite
              ? "Remove from favourites"
              : "Add to favourites"
          }
          aria-label={
            conversation.isFavourite
              ? "Remove from favourites"
              : "Add to favourites"
          }
          aria-pressed={Boolean(conversation.isFavourite)}
          disabled={isPreferenceLoading}
          onClick={(event) => {
            event.stopPropagation();
            handleToggleFavourite(conversation);
          }}
          className={`shrink-0 rounded-full px-1.5 py-1 text-base disabled:opacity-50 ${
            conversation.isFavourite
              ? "text-sd-pink hover:text-sd-pink"
              : "text-[#3a2e52] hover:text-sd-pink"
          }`}
        >
          {conversation.isFavourite ? "★" : "☆"}
        </button>

        <button
          type="button"
          title="Conversation options"
          onClick={(event) => {
            event.stopPropagation();
            setOpenConversationMenuId((current) =>
              current === conversationId ? null : conversationId
            );
          }}
          className="shrink-0 rounded-full px-2 py-1 text-sd-muted hover:bg-[#221b31] hover:text-sd-text"
        >
          ⋮
        </button>

        {isMenuOpen && (
          <div
            onClick={(event) => event.stopPropagation()}
            className="absolute right-4 top-14 z-30 w-44 rounded-lg border border-[#30274a] bg-sd-panel py-1 shadow-2xl"
          >
            {conversation.isArchived ? (
              <button
                type="button"
                disabled={isPreferenceLoading}
                onClick={() =>
                  handleArchiveConversation(conversation, false)
                }
                className="block w-full px-4 py-2 text-left text-xs text-sd-text hover:bg-[#221b31] disabled:opacity-50"
              >
                Unarchive
              </button>
            ) : (
              <button
                type="button"
                disabled={isPreferenceLoading}
                onClick={() =>
                  handleArchiveConversation(conversation, true)
                }
                className="block w-full px-4 py-2 text-left text-xs text-sd-text hover:bg-[#221b31] disabled:opacity-50"
              >
                Archive
              </button>
            )}

            {conversation.isMuted ? (
              <button
                type="button"
                disabled={isPreferenceLoading}
                onClick={() => handleUnmuteConversation(conversation)}
                className="block w-full px-4 py-2 text-left text-xs text-sd-text hover:bg-[#221b31] disabled:opacity-50"
              >
                Unmute
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isPreferenceLoading}
                  onClick={() =>
                    handleMuteConversation(conversation, 60)
                  }
                  className="block w-full px-4 py-2 text-left text-xs text-sd-text hover:bg-[#221b31] disabled:opacity-50"
                >
                  Mute for 1 hour
                </button>

                <button
                  type="button"
                  disabled={isPreferenceLoading}
                  onClick={() =>
                    handleMuteConversation(conversation, 480)
                  }
                  className="block w-full px-4 py-2 text-left text-xs text-sd-text hover:bg-[#221b31] disabled:opacity-50"
                >
                  Mute for 8 hours
                </button>

                <button
                  type="button"
                  disabled={isPreferenceLoading}
                  onClick={() =>
                    handleMuteConversation(conversation)
                  }
                  className="block w-full px-4 py-2 text-left text-xs text-sd-text hover:bg-[#221b31] disabled:opacity-50"
                >
                  Mute indefinitely
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0b0b] text-white">
        Checking your session...
      </main>
    );
  }

  // --------------------------------
  // MAIN UI
  // --------------------------------

  return (
    <main className="relative flex h-screen overflow-hidden bg-sd-bg text-sd-text">
      {/* LEFT NAVIGATION - SUNDOWN icon rail (64px) */}
      <aside className="hidden shrink-0 flex-col items-center justify-between border-r border-sd-border bg-sd-rail py-5 gap-2 md:flex">
        <div className="flex flex-col items-center gap-4">
          <button
            title="Chats"
            onClick={() => setActiveConversationFilter("all")}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-sd-raised text-sd-pink"
          >
            ☰
          </button>
          <button
            title="Calls"
            className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text"
          >
            ☎
          </button>
          <button
            title="Status"
            onClick={openStatuses}
            className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text"
          >
            ◉
          </button>
          <button
            title="Groups"
            className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text"
          >
            👥
          </button>
          <button
            title="Contacts"
            className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text"
          >
            📇
          </button>
        </div>

        <button
          onClick={() => router.push("/profile")}
          title="Profile"
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-sd-raised text-lg font-semibold hover:border-sd-violet"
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
      </aside>

      <section className="flex min-w-0 flex-1">
        {/* CONVERSATION SIDEBAR */}
        <aside
          className={`${
            selectedConversation ? "hidden md:flex" : "flex"
          } w-full min-w-0 shrink-0 flex-col border-r border-sd-border bg-sd-rail md:w-[360px] md:min-w-[280px] md:max-w-[420px]`}
        >
          <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#30274a] px-5 bg-sd-rail">
            {showNewContact ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBackToChats}
                  className="text-2xl text-sd-muted hover:text-white"
                >
                  ←
                </button>
                <h1 className="text-xl font-semibold">New Contact</h1>
              </div>
            ) : showCreateGroup ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={closeCreateGroup}
                  className="text-2xl text-sd-muted hover:text-white"
                >
                  ←
                </button>
                <h1 className="text-xl font-semibold">Create Group</h1>
              </div>
            ) : showMessageSearch ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowMessageSearch(false)}
                  title="Back to chats"
                  className="text-2xl text-sd-muted hover:text-white"
                >
                  ←
                </button>
                <h1 className="text-xl font-semibold">Search</h1>
              </div>
            ) : (
              <>
                <h1 className="text-xl font-semibold">Chats</h1>

                <div className="flex items-center gap-1">
                  <NotificationPanel
                    socket={socketInstance}
                    onOpenConversation={
                      handleOpenConversationFromNotification
                    }
                  />

                  <button
                    onClick={() => setShowMessageSearch(true)}
                    title="Search messages"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-sd-muted hover:bg-[#252525] hover:text-white"
                  >
                    🔍
                  </button>

                  <button
                    onClick={openCreateGroup}
                    title="Create Group"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-sd-muted hover:bg-[#252525] hover:text-white"
                  >
                    👥
                  </button>

                  <button
                    onClick={handleNewContact}
                    title="New Chat"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-sd-muted hover:bg-[#252525] hover:text-white"
                  >
                    ✎
                  </button>

                  <button
                    onClick={handleLogout}
                    title="Logout"
                    className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-sd-muted hover:bg-red-600 hover:text-white"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </header>

          {!showNewContact && !showCreateGroup && !showMessageSearch && (
            <div className="shrink-0 border-b border-[#252525] p-3">
              <div className="mb-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduledMessages(true)}
                  title="View scheduled messages"
                  className="flex-1 rounded-lg bg-[#252525] px-2 py-2 text-[11px] font-medium text-sd-muted hover:bg-[#333333]"
                >
                  ⏰ Scheduled
                </button>

                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(true)}
                  title="Send a broadcast message"
                  className="flex-1 rounded-lg bg-[#252525] px-2 py-2 text-[11px] font-medium text-sd-muted hover:bg-[#333333]"
                >
                  📣 Broadcast
                </button>
              </div>

              <input
                type="search"
                value={conversationSearchQuery}
                onChange={(event) =>
                  setConversationSearchQuery(event.target.value)
                }
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="mb-2 w-full rounded-lg border border-[#30274a] bg-[#1c1c1c] px-3 py-2 text-xs text-white outline-none focus:border-green-500"
              />

              <div className="flex flex-wrap gap-1.5">
                {CONVERSATION_FILTERS.map((filter) => {
                  const isActive = activeConversationFilter === filter.id;

                  return (
                    <button
                      key={filter.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveConversationFilter(filter.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                        isActive
                          ? "bg-green-600 text-white"
                          : "bg-[#252525] text-sd-muted hover:bg-[#333333]"
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* NEW CONTACT */}
          {showNewContact && (
            <div className="flex-1 overflow-y-auto p-5">
              <form onSubmit={handleSearchUser}>
                <label
                  htmlFor="contact-email"
                  className="mb-2 block text-sm text-sd-muted"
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
                  className="w-full rounded-lg border border-[#30274a] bg-[#1c1c1c] px-4 py-3 text-sm outline-none focus:border-green-500"
                />

                <button
                  type="submit"
                  disabled={isSearching}
                  className="mt-4 w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                >
                  {isSearching ? "Searching..." : "Search"}
                </button>
              </form>

              {searchError && (
                <p className="mt-4 text-sm text-red-400">{searchError}</p>
              )}

              {searchResult && (
                <div className="mt-6 rounded-xl border border-[#303030] bg-sd-card p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-sd-icon text-lg font-semibold">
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
                      <p className="truncate text-xs text-sd-muted">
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
          )}

          {/* CREATE GROUP */}
          {showCreateGroup && (
            <div className="flex-1 overflow-y-auto p-5">
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm text-sd-muted">
                    Group name
                  </label>

                  <input
                    value={groupName}
                    onChange={(event) => setGroupName(event.target.value)}
                    placeholder="Enter group name"
                    maxLength={100}
                    required
                    className="w-full rounded-lg border border-[#30274a] bg-[#1c1c1c] px-4 py-3 text-sm outline-none focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-sd-muted">
                    Add members by email
                  </label>

                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={groupSearchEmail}
                      onChange={(event) => {
                        setGroupSearchEmail(event.target.value);
                        setGroupSearchResult(null);
                        setGroupError("");
                      }}
                      placeholder="Member email"
                      className="min-w-0 flex-1 rounded-lg border border-[#30274a] bg-[#1c1c1c] px-3 py-3 text-sm outline-none focus:border-green-500"
                    />

                    <button
                      type="button"
                      onClick={(event) =>
                        handleGroupMemberSearch({
                          preventDefault: () => {}
                        })
                      }
                      disabled={isSearching}
                      className="rounded-lg bg-sd-icon px-4 text-sm hover:bg-[#404040] disabled:opacity-50"
                    >
                      Search
                    </button>
                  </div>
                </div>

                {groupSearchResult && (
                  <div className="flex items-center justify-between rounded-lg border border-[#30274a] bg-[#1b1b1b] p-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {groupSearchResult.name}
                      </p>
                      <p className="text-xs text-sd-muted">
                        {groupSearchResult.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addSelectedGroupMember}
                      className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold hover:bg-green-700"
                    >
                      Add
                    </button>
                  </div>
                )}

                {groupError && (
                  <p className="text-sm text-red-400">{groupError}</p>
                )}

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-sd-muted">
                    Selected members ({groupMembers.length})
                  </h3>

                  {groupMembers.length === 0 ? (
                    <p className="text-xs text-sd-muted">
                      Add at least one other member to create a group.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {groupMembers.map((member) => (
                        <div
                          key={getId(member)}
                          className="flex items-center justify-between rounded-lg bg-[#1c1c1c] p-3"
                        >
                          <div>
                            <p className="text-sm">{member.name}</p>
                            <p className="text-xs text-sd-muted">
                              {member.email}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              removeSelectedGroupMember(getId(member))
                            }
                            className="text-sm text-red-400 hover:text-red-300"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isCreatingGroup || groupMembers.length === 0}
                  className="w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                >
                  {isCreatingGroup ? "Creating group..." : "Create Group"}
                </button>
              </form>
            </div>
          )}

          {/* MESSAGE SEARCH */}
          {showMessageSearch ? (
            <MessageSearch
              currentConversationId={selectedConversationId}
              currentConversationTitle={
                isGroup
                  ? selectedConversation?.groupName || "Unnamed Group"
                  : activeParticipant?.name || "Current chat"
              }
              onSelectResult={handleSearchResultSelect}
              onClose={() => setShowMessageSearch(false)}
            />
          ) : (
          /* CONVERSATION LIST */
          !showNewContact && !showCreateGroup && (
            <div className="flex-1 overflow-y-auto">
              {isLoadingConversations ? (
                <p className="p-5 text-sm text-sd-muted">
                  Loading conversations...
                </p>
              ) : conversationError ? (
                <p className="p-5 text-sm text-red-400">
                  {conversationError}
                </p>
              ) : conversations.length === 0 ? (
                <div className="p-5 text-center text-sm text-sd-muted">
                  No conversations yet
                </div>
              ) : activeConversations.length === 0 &&
                archivedConversations.length === 0 ? (
                <div className="p-5 text-center text-sm text-sd-muted">
                  {conversationSearchQuery.trim()
                    ? "No conversations match your search"
                    : "No conversations match this filter"}
                </div>
              ) : (
                <>
                  {activeConversations.map((conversation) =>
                    renderConversationItem(conversation)
                  )}

                  {archivedConversations.length > 0 && (
                    <div className="border-b border-[#252525]">
                      <button
                        type="button"
                        onClick={() =>
                          setShowArchived((current) => !current)
                        }
                        className="flex w-full items-center justify-between px-5 py-3 text-xs font-semibold uppercase tracking-wide text-sd-muted hover:bg-[#1c1c1c]"
                      >
                        <span>
                          Archived ({archivedConversations.length})
                        </span>
                        <span>{showArchived ? "▴" : "▾"}</span>
                      </button>

                      {showArchived &&
                        archivedConversations.map((conversation) =>
                          renderConversationItem(conversation)
                        )}
                    </div>
                  )}
                </>
              )}
            </div>
          )
          )}
        </aside>

        {/* CHAT AREA */}
        <section
          className={`${
            selectedConversation ? "flex" : "hidden md:flex"
          } min-w-0 flex-1 flex-col bg-[#0b0b0b]`}
        >
          {selectedConversation ? (
            <>
              {/* CHAT HEADER */}
              <header className="flex h-[70px] shrink-0 items-center gap-3 border-b border-[#252525] bg-[#111111] px-5">
                <button
                  onClick={() => handleSelectConversation(null)}
                  className="text-2xl text-sd-muted md:hidden"
                >
                  ←
                </button>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sd-icon">
                  {isGroup ? (
                    selectedConversation.groupImage ? (
                      <img
                        src={selectedConversation.groupImage}
                        alt="Group"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>👥</span>
                    )
                  ) : activeParticipant?.avatar?.url ? (
                    <img
                      src={activeParticipant.avatar.url}
                      alt={activeParticipant.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    activeParticipant?.name?.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold">
                    {isGroup
                      ? selectedConversation.groupName || "Unnamed Group"
                      : activeParticipant?.name || "Unknown User"}
                  </h2>

                  <p className="truncate text-xs text-sd-muted">
                    {isGroup
                      ? `${selectedConversation.participants?.length || 0} members`
                      : isTyping
                        ? `${activeParticipant?.name || "User"} is typing...`
                        : onlineUserIds.has(getId(activeParticipant))
                          ? "Online"
                          : "Offline"}
                  </p>
                </div>

                {connectionState !== "connected" && (
                  <span
                    title="Connection status"
                    className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                      connectionState === "reconnecting"
                        ? "bg-yellow-900/60 text-yellow-300"
                        : "bg-red-900/60 text-red-300"
                    }`}
                  >
                    {connectionState === "reconnecting"
                      ? "Reconnecting..."
                      : "Disconnected"}
                  </span>
                )}

                <button
                  type="button"
                  title="Pinned messages"
                  aria-expanded={showPinnedMessages}
                  onClick={() =>
                    setShowPinnedMessages((current) => !current)
                  }
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${
                    showPinnedMessages
                      ? "bg-green-600 text-white hover:bg-green-700"
                      : "bg-[#252525] text-sd-muted hover:bg-[#333333]"
                  }`}
                >
                  <span>📌</span>
                  <span className="hidden sm:inline">Pinned</span>
                  {pinnedMessages.length > 0 && (
                    <span
                      title={`${pinnedMessages.length} pinned message${
                        pinnedMessages.length === 1 ? "" : "s"
                      }`}
                      className={`min-w-[18px] rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        showPinnedMessages
                          ? "bg-white/20 text-white"
                          : "bg-green-600 text-white"
                      }`}
                    >
                      {pinnedMessages.length > 99
                        ? "99+"
                        : pinnedMessages.length}
                    </span>
                  )}
                </button>

                {isGroup && (
                  <button
                    onClick={openGroupDetails}
                    className="rounded-lg bg-[#252525] px-3 py-2 text-xs text-sd-muted hover:bg-[#333333]"
                  >
                    Group Info
                  </button>
                )}
              </header>

              {/* PINNED MESSAGES PANEL */}
              {showPinnedMessages && (
                <div className="max-h-72 shrink-0 overflow-y-auto border-b border-[#252525] bg-[#141414] px-5 py-3">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-sd-muted">
                      Pinned messages
                    </h3>

                    <button
                      type="button"
                      title="Close pinned messages"
                      onClick={() => setShowPinnedMessages(false)}
                      className="text-sm text-sd-muted hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  {isLoadingPinnedMessages ? (
                    <p className="text-xs text-sd-muted">
                      Loading pinned messages...
                    </p>
                  ) : pinnedMessagesError ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-900/60 bg-red-950/20 px-3 py-2">
                      <p className="text-xs text-red-400">
                        {pinnedMessagesError}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          loadPinnedMessages(selectedConversationId)
                        }
                        className="rounded-md bg-[#2a2a2a] px-2.5 py-1 text-[11px] text-gray-200 hover:bg-[#363636]"
                      >
                        Retry
                      </button>
                    </div>
                  ) : pinnedMessages.length === 0 ? (
                    <p className="text-xs text-sd-muted">
                      No pinned messages in this conversation yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {pinnedMessages.map((pinnedMessage) => {
                        const pinnedId = getId(pinnedMessage);
                        const pinnedSenderName =
                          getId(pinnedMessage.sender) === currentUserId
                            ? "You"
                            : pinnedMessage.sender?.name ||
                              "Unknown sender";
                        const pinnedDate = formatMessageDate(
                          pinnedMessage.createdAt
                        );
                        const pinnedText = pinnedMessage.text?.trim();
                        const pinnedAttachment =
                          pinnedMessage.attachment;
                        const hasVisualAttachment =
                          Boolean(pinnedAttachment?.url) &&
                          ["image", "gif", "sticker"].includes(
                            pinnedMessage.messageType
                          );
                        const pinnedMediaLabel =
                          pinnedMessage.messageType === "image"
                            ? "Photo"
                            : pinnedMessage.messageType === "gif"
                              ? "GIF"
                              : pinnedMessage.messageType === "sticker"
                                ? "Sticker"
                                : pinnedMessage.messageType === "video"
                                  ? "Video"
                                  : pinnedMessage.messageType === "audio"
                                    ? "Voice message"
                                    : pinnedMessage.messageType ===
                                        "document"
                                      ? pinnedAttachment?.fileName ||
                                        "Document"
                                      : "";

                        return (
                          <button
                            key={pinnedId}
                            type="button"
                            title="Jump to message"
                            onClick={() =>
                              jumpToPinnedMessage(pinnedMessage)
                            }
                            className="flex w-full items-start gap-3 rounded-lg border border-[#2a2a2a] bg-[#1b1b1b] p-3 text-left transition-colors hover:border-green-700 hover:bg-[#202020]"
                          >
                            {hasVisualAttachment && (
                              <span
                                role="img"
                                aria-label={pinnedMediaLabel}
                                className="h-10 w-10 shrink-0 rounded-md border border-white/10 bg-[#2a2a2a] bg-cover bg-center"
                                style={{
                                  backgroundImage: `url("${pinnedAttachment.url.replace(/"/g, "%22")}")`
                                }}
                              />
                            )}

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs text-gray-100">
                                {pinnedText ||
                                  (pinnedMediaLabel
                                    ? `${
                                        pinnedMessage.messageType ===
                                        "audio"
                                          ? "🎙"
                                          : pinnedMessage.messageType ===
                                              "video"
                                            ? "🎥"
                                            : pinnedMessage.messageType ===
                                                "document"
                                              ? "📎"
                                              : "🖼"
                                      } ${pinnedMediaLabel}`
                                    : "Pinned message")}
                              </span>

                              <span className="mt-1 block truncate text-[11px] text-sd-muted">
                                {pinnedSenderName}
                                {pinnedDate ? ` · ${pinnedDate}` : ""}
                              </span>
                            </span>

                            <span className="shrink-0 text-xs text-green-400">
                              Jump →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* GROUP DETAILS PANEL */}
              {showGroupDetails && isGroup && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
                  <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#30274a] bg-[#151515] p-5 shadow-2xl">
                    <div className="mb-5 flex items-center justify-between">
                      <h2 className="text-lg font-semibold">
                        Group Information
                      </h2>

                      <button
                        onClick={closeGroupDetails}
                        className="text-xl text-sd-muted hover:text-white"
                      >
                        ✕
                      </button>
                    </div>

                    {isLoadingGroupDetails ? (
                      <p className="text-sm text-sd-muted">
                        Loading group details...
                      </p>
                    ) : (
                      <>
                        <div className="mb-5 text-center">
                          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-sd-icon text-3xl">
                            {groupImagePreview || groupDetails?.groupImage ? (
                              <img
                                src={
                                  groupImagePreview ||
                                  groupDetails?.groupImage
                                }
                                alt="Group"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              "👥"
                            )}
                          </div>

                          <h3 className="text-lg font-semibold">
                            {groupDetails?.groupName ||
                              selectedConversation.groupName}
                          </h3>

                          <p className="mt-1 text-xs text-sd-muted">
                            {groupDetails?.participants?.length ||
                              selectedConversation.participants?.length ||
                              0}{" "}
                            members
                          </p>

                          {isGroupAdmin && (
                            <div className="mt-3 flex flex-col items-center gap-2">
                              <div className="flex flex-wrap justify-center gap-2">
                                <button
                                  onClick={handleUpdateGroupName}
                                  disabled={
                                    groupActionLoading ||
                                    isUploadingGroupImage
                                  }
                                  className="rounded-lg bg-[#292929] px-4 py-2 text-xs hover:bg-[#393939] disabled:opacity-50"
                                >
                                  Edit Group Name
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    groupImageInputRef.current?.click()
                                  }
                                  disabled={
                                    groupActionLoading ||
                                    isUploadingGroupImage
                                  }
                                  className="rounded-lg bg-[#292929] px-4 py-2 text-xs hover:bg-[#393939] disabled:opacity-50"
                                >
                                  Change Group Icon
                                </button>
                              </div>

                              <input
                                ref={groupImageInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleGroupImageChange}
                                className="hidden"
                              />

                              {groupImagePreview && (
                                <>
                                  <p className="text-[11px] text-sd-muted">
                                    Preview — save to update the group icon
                                  </p>

                                  <div className="flex flex-wrap justify-center gap-2">
                                    <button
                                      type="button"
                                      onClick={handleSaveGroupImage}
                                      disabled={
                                        isUploadingGroupImage ||
                                        groupActionLoading
                                      }
                                      className="rounded-lg bg-green-600 px-4 py-2 text-xs font-semibold hover:bg-green-700 disabled:opacity-50"
                                    >
                                      {isUploadingGroupImage
                                        ? "Uploading..."
                                        : "Save Group Icon"}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={clearGroupImageSelection}
                                      disabled={isUploadingGroupImage}
                                      className="rounded-lg bg-[#292929] px-4 py-2 text-xs hover:bg-[#393939] disabled:opacity-50"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {groupDetailsError && (
                          <p className="mb-3 text-sm text-red-400">
                            {groupDetailsError}
                          </p>
                        )}

                        {/* ADD MEMBERS */}
                        {isGroupAdmin && (
                          <div className="mb-5 border-t border-[#303030] pt-4">
                            <h3 className="mb-3 text-sm font-semibold">
                              Add Members
                            </h3>

                            <form
                              onSubmit={handleGroupMemberSearchForAdd}
                              className="flex gap-2"
                            >
                              <input
                                type="email"
                                value={groupMemberEmail}
                                onChange={(event) => {
                                  setGroupMemberEmail(event.target.value);
                                  setGroupMemberSearchResult(null);
                                  setGroupMemberError("");
                                }}
                                placeholder="Member email"
                                className="min-w-0 flex-1 rounded-lg border border-[#30274a] bg-[#202020] px-3 py-2 text-sm outline-none focus:border-green-500"
                              />

                              <button
                                type="submit"
                                disabled={isSearching}
                                className="rounded-lg bg-sd-icon px-3 text-xs hover:bg-[#404040]"
                              >
                                Search
                              </button>
                            </form>

                            {groupMemberSearchResult && (
                              <div className="mt-3 flex items-center justify-between rounded-lg bg-[#202020] p-3">
                                <div>
                                  <p className="text-sm">
                                    {groupMemberSearchResult.name}
                                  </p>
                                  <p className="text-xs text-sd-muted">
                                    {groupMemberSearchResult.email}
                                  </p>
                                </div>

                                <button
                                  onClick={handleAddGroupMember}
                                  disabled={groupActionLoading}
                                  className="rounded-lg bg-green-600 px-3 py-2 text-xs hover:bg-green-700 disabled:opacity-50"
                                >
                                  Add
                                </button>
                              </div>
                            )}

                            {groupMemberError && (
                              <p className="mt-2 text-xs text-red-400">
                                {groupMemberError}
                              </p>
                            )}
                          </div>
                        )}

                        {/* MEMBERS */}
                        <div className="border-t border-[#303030] pt-4">
                          <h3 className="mb-3 text-sm font-semibold">
                            Participants
                          </h3>

                          <div className="space-y-3">
                            {(groupDetails?.participants ||
                              selectedConversation.participants ||
                              []).map((member) => {
                              const memberId = getId(member);
                              const isCurrentUser =
                                memberId === currentUserId;

                              const memberIsAdmin =
                                currentGroupAdmins.some(
                                  (admin) => getId(admin) === memberId
                                );

                              return (
                                <div
                                  key={memberId}
                                  className="flex items-center gap-3"
                                >
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sd-icon">
                                    {member.avatar?.url ? (
                                      <img
                                        src={member.avatar.url}
                                        alt={member.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      member.name?.charAt(0).toUpperCase()
                                    )}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm">
                                      {member.name}
                                      {isCurrentUser ? " (You)" : ""}
                                    </p>
                                    <p className="text-xs text-sd-muted">
                                      {memberIsAdmin ? "Group Admin" : "Member"}
                                    </p>
                                  </div>

                                  {isGroupAdmin && !isCurrentUser && (
                                    <div className="flex flex-wrap justify-end gap-2">
                                      <button
                                        onClick={() =>
                                          handleToggleAdmin(member)
                                        }
                                        disabled={groupActionLoading}
                                        className="text-[11px] text-blue-400 hover:text-blue-300 disabled:opacity-50"
                                      >
                                        {memberIsAdmin
                                          ? "Remove Admin"
                                          : "Make Admin"}
                                      </button>

                                      <button
                                        onClick={() =>
                                          handleRemoveGroupMember(member)
                                        }
                                        disabled={groupActionLoading}
                                        className="text-[11px] text-red-400 hover:text-red-300 disabled:opacity-50"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <button
                          onClick={handleLeaveGroup}
                          disabled={groupActionLoading}
                          className="mt-6 w-full rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-sm font-semibold text-red-400 hover:bg-red-900/40 disabled:opacity-50"
                        >
                          {groupActionLoading ? "Please wait..." : "Leave Group"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* MESSAGES */}
              <div className="relative min-h-0 flex-1">
                <div
                  ref={messagesContainerRef}
                  onScroll={handleMessagesScroll}
                  className="h-full overflow-y-auto px-5 py-6"
                >
                  {isLoadingMessages ? (
                    <p className="text-sm text-sd-muted">
                      Loading messages...
                    </p>
                  ) : (
                    <>
                      {messageError && (
                        <p className="mb-4 text-sm text-red-400">
                          {messageError}
                        </p>
                      )}

                      {messages.length === 0 ? (
                        !messageError && (
                          <p className="text-sm text-sd-muted">
                            Start the conversation
                          </p>
                        )
                      ) : (
                        messages.map((message) => {
                          const senderId = getSenderId(message);
                          const isMine = senderId === currentUserId;
                          const isDeleted = Boolean(
                            message.deletedForEveryone
                          );
                          const status = getMessageStatus(message);

                          const sender = message.sender;
                          const messageId = getId(message);
                          const isHighlighted =
                            highlightedMessageId === messageId;

                          const reactions = Array.isArray(
                            message.reactions
                          )
                            ? message.reactions
                            : [];

                          const myReaction = reactions.find(
                            (reaction) =>
                              getId(reaction.user) === currentUserId
                          );

                          const reactionGroups = Object.values(
                            reactions.reduce((groups, reaction) => {
                              const existing = groups[reaction.emoji];

                              if (existing) {
                                existing.count += 1;

                                if (
                                  getId(reaction.user) === currentUserId
                                ) {
                                  existing.mine = true;
                                }

                                return groups;
                              }

                              groups[reaction.emoji] = {
                                emoji: reaction.emoji,
                                count: 1,
                                mine:
                                  getId(reaction.user) === currentUserId
                              };

                              return groups;
                            }, {})
                          );

                          const replyTo = message.replyTo;

                          const replyPreviewText = replyTo
                            ? replyTo.deletedForEveryone
                              ? "This message was deleted."
                              : replyTo.text?.trim()
                                ? replyTo.text
                                : replyTo.messageType === "image"
                                  ? "📷 Photo"
                                  : replyTo.messageType === "video"
                                    ? "🎥 Video"
                                    : replyTo.messageType === "audio"
                                      ? "🎙 Voice message"
                                      : replyTo.messageType === "gif"
                                        ? "🎞 GIF"
                                        : replyTo.messageType === "sticker"
                                          ? "⭐ Sticker"
                                          : "📎 Document"
                            : "";

                          const isStickerMessage =
                            message.messageType === "sticker" && !isDeleted;

                          return (
                            <div
                              key={messageId}
                              data-message-id={messageId}
                              className={`group mb-3 flex flex-col rounded-lg ${
                                isMine ? "items-end" : "items-start"
                              } ${
                                isHighlighted
                                  ? "bg-green-500/10 ring-1 ring-green-500/60"
                                  : ""
                              }`}
                            >
                              <div
                                className={`max-w-[75%] rounded-lg text-sm ${
                                  isStickerMessage
                                    ? "bg-transparent"
                                    : `px-4 py-2 ${
                                        isMine
                                          ? "bg-green-700 text-white"
                                          : "bg-[#242424] text-gray-100"
                                      }`
                                } ${
                                  isHighlighted
                                    ? "ring-2 ring-green-400"
                                    : ""
                                }`}
                              >
                                {isGroup && !isMine && !isDeleted && (
                                  <p className="mb-1 text-xs font-semibold text-green-400">
                                    {sender?.name || "Group Member"}
                                  </p>
                                )}

                                {!isDeleted && message.isPinned && (
                                  <p
                                    className={`mb-1 flex items-center gap-1 text-[10px] font-semibold ${
                                      isMine
                                        ? "text-green-200"
                                        : "text-green-400"
                                    }`}
                                  >
                                    📌 Pinned
                                  </p>
                                )}

                                {replyTo && !isDeleted && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      scrollToMessage(getId(replyTo))
                                    }
                                    className="mb-1 block w-full rounded border-l-2 border-green-400 bg-black/20 px-2 py-1 text-left"
                                  >
                                    <p className="truncate text-[11px] font-semibold text-green-300">
                                      {getId(replyTo.sender) ===
                                      currentUserId
                                        ? "You"
                                        : replyTo.sender?.name ||
                                          "Member"}
                                    </p>
                                    <p className="truncate text-[11px] text-sd-muted">
                                      {replyPreviewText}
                                    </p>
                                  </button>
                                )}

                                {isDeleted ? (
                                  <p className="italic text-sd-muted">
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
                                            downloadingMessageId === messageId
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

                                <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-sd-muted">
                                  {message.editedAt && !isDeleted && (
                                    <span className="italic text-sd-muted">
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
                                          : "text-sd-muted"
                                      }
                                    >
                                      {status === "sent" ? "✓" : "✓✓"}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {reactionGroups.length > 0 && (
                                <div
                                  className={`mt-1 flex max-w-[75%] flex-wrap gap-1 ${
                                    isMine
                                      ? "justify-end"
                                      : "justify-start"
                                  }`}
                                >
                                  {reactionGroups.map((group) => (
                                    <button
                                      key={group.emoji}
                                      type="button"
                                      title={
                                        group.mine
                                          ? "Remove your reaction"
                                          : "React with this emoji"
                                      }
                                      onClick={() =>
                                        handleSelectReaction(
                                          message,
                                          group.emoji
                                        )
                                      }
                                      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                                        group.mine
                                          ? "bg-green-600/40 text-white ring-1 ring-green-500"
                                          : "bg-[#2a2a2a] text-gray-200 hover:bg-[#333333]"
                                      }`}
                                    >
                                      <span>{group.emoji}</span>
                                      {group.count > 1 && (
                                        <span>{group.count}</span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {!isDeleted && (
                                <div
                                  className={`mt-1 flex gap-3 text-[11px] text-sd-muted ${
                                    isMine ? "justify-end" : "justify-start"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStartReply(message)
                                    }
                                    className="hover:text-gray-200"
                                  >
                                    Reply
                                  </button>

                                  <div className="relative">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleReactionPicker(message)
                                      }
                                      className="hover:text-gray-200"
                                    >
                                      {myReaction?.emoji || "😊 React"}
                                    </button>

                                    {reactPickerMessageId === messageId && (
                                      <ReactionPicker
                                        currentEmoji={myReaction?.emoji}
                                        onSelect={(emoji) =>
                                          handleSelectReaction(
                                            message,
                                            emoji
                                          )
                                        }
                                        onClose={() =>
                                          setReactPickerMessageId(null)
                                        }
                                      />
                                    )}
                                  </div>

                                  {isMine && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStartEdit(message)
                                      }
                                      className="hover:text-gray-200"
                                    >
                                      Edit
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteForMe(message)
                                    }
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

                                  <div className="relative">
                                    <button
                                      type="button"
                                      title="Message actions"
                                      aria-label="Message actions"
                                      aria-haspopup="menu"
                                      aria-expanded={
                                        openMessageMenuId === messageId
                                      }
                                      onClick={() =>
                                        setOpenMessageMenuId((current) =>
                                          current === messageId
                                            ? null
                                            : messageId
                                        )
                                      }
                                      className="rounded px-1 leading-none hover:text-gray-200"
                                    >
                                      ⋮
                                    </button>

                                    {openMessageMenuId === messageId && (
                                      <>
                                        <div
                                          className="fixed inset-0 z-20"
                                          onClick={() =>
                                            setOpenMessageMenuId(null)
                                          }
                                        />

                                        <div
                                          role="menu"
                                          className={`absolute bottom-full z-30 mb-1 w-44 rounded-lg border border-[#30274a] bg-[#1c1c1c] py-1 text-left text-xs text-sd-muted shadow-2xl ${
                                            isMine ? "right-0" : "left-0"
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              setOpenMessageMenuId(null);
                                              handleStartReply(message);
                                            }}
                                            className="block w-full px-4 py-2 text-left hover:bg-[#2a2a2a]"
                                          >
                                            Reply
                                          </button>

                                          <button
                                            type="button"
                                            role="menuitem"
                                            disabled={
                                              pinningMessageId === messageId
                                            }
                                            onClick={() =>
                                              handleTogglePin(message)
                                            }
                                            className="block w-full px-4 py-2 text-left hover:bg-[#2a2a2a] disabled:opacity-50"
                                          >
                                            {pinningMessageId === messageId
                                              ? message.isPinned
                                                ? "Unpinning..."
                                                : "Pinning..."
                                              : message.isPinned
                                                ? "Unpin Message"
                                                : "Pin Message"}
                                          </button>

                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() =>
                                              handleCopyMessage(message)
                                            }
                                            className="block w-full px-4 py-2 text-left hover:bg-[#2a2a2a]"
                                          >
                                            {copiedMessageId === messageId
                                              ? "Copied ✓"
                                              : "Copy"}
                                          </button>

                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              setOpenMessageMenuId(null);
                                              handleDeleteForMe(message);
                                            }}
                                            className="block w-full px-4 py-2 text-left hover:bg-[#2a2a2a]"
                                          >
                                            Delete for me
                                          </button>

                                          {isMine && (
                                            <button
                                              type="button"
                                              role="menuitem"
                                              onClick={() => {
                                                setOpenMessageMenuId(null);
                                                handleDeleteForEveryone(
                                                  message
                                                );
                                              }}
                                              className="block w-full px-4 py-2 text-left text-red-400 hover:bg-[#2a2a2a]"
                                            >
                                              Delete for everyone
                                            </button>
                                          )}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </>
                  )}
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

              {/* REPLY PREVIEW BAR */}
              {replyTarget && !editingMessageId && (
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#252525] bg-[#161616] px-4 py-2">
                  <div className="min-w-0 flex-1 border-l-2 border-green-500 pl-3">
                    <p className="truncate text-xs font-semibold text-green-400">
                      Replying to{" "}
                      {getId(replyTarget.sender) === currentUserId
                        ? "yourself"
                        : replyTarget.sender?.name || "message"}
                    </p>
                    <p className="truncate text-xs text-sd-muted">
                      {replyTargetPreview}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCancelReply}
                    title="Cancel reply"
                    className="shrink-0 text-sd-muted hover:text-white"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* EDITING BAR */}
              {editingMessageId && (
                <div className="flex shrink-0 items-center justify-between border-t border-[#252525] bg-[#161616] px-4 py-2 text-xs text-sd-muted">
                  <span>Editing message</span>

                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="text-sd-muted hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* EMOJI / GIF / STICKER PICKER */}
              {showPicker && !editingMessageId && (
                <MessagePicker
                  onInsertEmoji={handleInsertEmoji}
                  onSendGif={(gif) => handleSendPickerMedia({ gif })}
                  onSendSticker={(sticker) =>
                    handleSendPickerMedia({ sticker })
                  }
                  onClose={() => setShowPicker(false)}
                />
              )}

              {/* VOICE RECORDER */}
              {showVoiceRecorder ? (
                <div className="shrink-0 border-t border-[#252525] bg-[#111111] p-4">
                  <VoiceRecorder
                    isUploading={isUploadingMedia}
                    onSend={handleUploadMedia}
                    onCancel={() => setShowVoiceRecorder(false)}
                  />
                </div>
              ) : (
                /* MESSAGE INPUT */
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
                        title="Emoji, GIFs and stickers"
                        onClick={() => setShowPicker((current) => !current)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#252525] text-xl text-sd-muted hover:bg-[#333333]"
                      >
                        😊
                      </button>

                      <button
                        type="button"
                        title="Attach file"
                        disabled={isUploadingMedia}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#252525] text-xl text-sd-muted hover:bg-[#333333] disabled:opacity-50"
                      >
                        📎
                      </button>

                      <button
                        type="button"
                        title="Record voice message"
                        disabled={isUploadingMedia}
                        onClick={() => setShowVoiceRecorder(true)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#252525] text-xl text-sd-muted hover:bg-[#333333] disabled:opacity-50"
                      >
                        🎙
                      </button>
                    </>
                  )}

                  <input
                    ref={messageInputRef}
                    value={messageText}
                    onChange={handleTextChange}
                    placeholder={
                      editingMessageId ? "Edit message" : "Type a message"
                    }
                    maxLength={5000}
                    className="min-w-0 flex-1 rounded-lg border border-[#30274a] bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none focus:border-green-500"
                  />

                  {!editingMessageId && (
                    <button
                      type="button"
                      title="Schedule this message"
                      disabled={
                        !messageText.trim() ||
                        isSending ||
                        isUploadingMedia
                      }
                      onClick={() => {
                        setMessageError("");
                        setShowPicker(false);
                        setShowScheduleDialog(true);
                      }}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#252525] text-xl text-sd-muted hover:bg-[#333333] disabled:opacity-50"
                    >
                      ⏰
                    </button>
                  )}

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
                <p className="border-t border-[#252525] bg-[#111111] px-4 py-2 text-xs text-sd-muted">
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

              <p className="mt-3 text-sm text-sd-muted">
                Select a chat to start messaging.
              </p>
            </div>
          )}
        </section>
      </section>

      {/* STATUS UPDATES */}
      {showStatuses && (
        <StatusList
          groups={statusGroups}
          currentUserId={currentUserId}
          isLoading={isLoadingStatuses}
          error={statusError}
          onOpenGroup={(group) => setStatusViewerGroup(group)}
          onOpenCreator={() => setShowStatusCreator(true)}
          onClose={closeStatuses}
        />
      )}

      {statusViewerGroup && (
        <StatusViewer
          group={statusViewerGroup}
          currentUserId={currentUserId}
          onClose={() => setStatusViewerGroup(null)}
          onStatusDeleted={handleStatusDeleted}
          onAddStatus={() => setShowStatusCreator(true)}
        />
      )}

      {/* Rendered after the viewer so it stacks on top when
          opened from within it. */}
      {showStatuses && showStatusCreator && (
        <StatusCreator
          onCreated={handleStatusCreated}
          onClose={() => setShowStatusCreator(false)}
        />
      )}

      {showScheduledMessages && (
        <ScheduledMessagesModal
          currentUserId={currentUserId}
          socket={socketInstance}
          onClose={() => setShowScheduledMessages(false)}
        />
      )}

      {showScheduleDialog && selectedConversation && (
        <ScheduleMessageDialog
          conversationId={selectedConversationId}
          conversationTitle={
            isGroup
              ? selectedConversation.groupName || "Unnamed Group"
              : activeParticipant?.name || "Conversation"
          }
          initialText={messageText}
          replyToId={replyTarget ? getId(replyTarget) : undefined}
          onClose={() => setShowScheduleDialog(false)}
          onScheduled={handleMessageScheduled}
        />
      )}

      {showBroadcastModal && (
        <BroadcastModal
          currentUserId={currentUserId}
          onClose={() => setShowBroadcastModal(false)}
          onSent={handleBroadcastSent}
        />
      )}
    </main>
  );
}
