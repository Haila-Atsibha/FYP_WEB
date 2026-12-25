"use client";

import React, { useState, useEffect, useContext, useMemo, useRef } from "react";
import Link from "next/link";
import {
  User,
  MessageCircle,
  ArrowLeft,
  Search,
  X,
  Image as ImageIcon,
  Film,
  MapPin,
  Maximize2,
  ShieldCheck,
  Check,
  CheckCheck,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { useToast } from "../context/ToastContext";
import api from "../services/api";
import Badge from "./Badge";
import PageHeader from "./PageHeader";
import ChatThreadView, {
  normalizeChatMessage,
  formatBookingStatus,
  formatRelativeTime,
} from "./ChatThreadView";

function getInitials(name) {
  if (!name) return null;
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getConversationPreview(conv, fallbackText) {
  const last = conv?.last_message;
  if (!last) return { kind: "empty", text: fallbackText };
  if (typeof last === "string") {
    const trimmed = last.trim();
    if (trimmed === "[Photo]") return { kind: "image", text: "Photo" };
    if (trimmed === "[Video]") return { kind: "video", text: "Video" };
    if (trimmed === "[Location]") return { kind: "location", text: "Location" };
    if (trimmed.startsWith("__QS_PAYLOAD__")) {
      try {
        const parsed = JSON.parse(trimmed.replace("__QS_PAYLOAD__", ""));
        if (parsed.media?.kind === "image") return { kind: "image", text: "Photo" };
        if (parsed.media?.kind === "video") return { kind: "video", text: "Video" };
        if (parsed.location) return { kind: "location", text: "Location" };
        return { kind: "text", text: parsed.text || fallbackText };
      } catch {
        return { kind: "text", text: trimmed };
      }
    }
    if (trimmed.startsWith("LOCATION:")) {
      return { kind: "location", text: "Location" };
    }
    return { kind: "text", text: trimmed };
  }
  return { kind: "empty", text: fallbackText };
}

export default function ChatWorkspace({ role = "customer" }) {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const { showToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [searchConv, setSearchConv] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [location, setLocation] = useState(null);
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [isSendingLocation, setIsSendingLocation] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);

  const lastTypingPingRef = useRef(0);
  const typingStopTimerRef = useRef(null);

  const isProvider = role === "provider";

  const selectedConversation = useMemo(
    () => conversations.find((c) => c.booking_id === selectedBookingId) || null,
    [conversations, selectedBookingId]
  );

  const selectedStatus = String(
    selectedConversation?.booking_status || ""
  ).toLowerCase();
  const isSelectedPending = selectedStatus === "pending";
  const isSelectedLocked =
    selectedStatus === "pending" ||
    selectedStatus === "rejected" ||
    selectedStatus === "cancelled";

  const lockedMessage = isSelectedPending
    ? "Messaging unlocks once this booking is accepted."
    : selectedStatus === "rejected"
      ? "This booking was declined, so messaging is closed."
      : selectedStatus === "cancelled"
        ? "This booking was cancelled, so messaging is closed."
        : "Messaging is unavailable for this booking.";

  const fetchConversations = async () => {
    try {
      const response = await api.get("/api/messages/conversations", { silent: true });
      setConversations(response.data || []);
    } catch (err) {
      console.error("Error fetching conversations:", err);
    } finally {
      setLoadingConv(false);
    }
  };

  const sendTypingSignal = (bookingId, isTyping) => {
    if (!bookingId) return;
    api
      .post(`/api/messages/booking/${bookingId}/typing`, { isTyping }, { silent: true })
      .catch(() => {});
  };

  const handleTypingChange = (hasContent) => {
    if (!selectedBookingId || isSelectedLocked) return;
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    if (!hasContent) {
      lastTypingPingRef.current = 0;
      sendTypingSignal(selectedBookingId, false);
      return;
    }
    const now = Date.now();
    if (now - lastTypingPingRef.current > 2500) {
      lastTypingPingRef.current = now;
      sendTypingSignal(selectedBookingId, true);
    }
    typingStopTimerRef.current = setTimeout(() => {
      lastTypingPingRef.current = 0;
      sendTypingSignal(selectedBookingId, false);
    }, 3500);
  };

  const fetchMessages = async (bookingId, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const response = await api.get(`/api/messages/booking/${bookingId}`, {
        silent: true,
      });
      const normalized = (response.data || []).map((m) =>
        normalizeChatMessage(m, t("shared_location"))
      );
      setMessages(normalized);
      if (
        user?.id &&
        typeof document !== "undefined" &&
        !document.hidden &&
        normalized.some((m) => m.sender_id !== user.id && m.is_read === false)
      ) {
        api
          .put(`/api/messages/booking/${bookingId}/read`, {}, { silent: true })
          .catch(() => {});
        setConversations((prev) =>
          prev.map((c) =>
            c.booking_id === bookingId ? { ...c, unread_count: 0 } : c
          )
        );
      }
    } catch (err) {
      if (!silent) setMessages([]);
      console.error("Error fetching messages:", err);
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      setLoadingConv(true);
      fetchConversations();
      api
        .put("/api/notifications/mark-type", { type: "message" }, { silent: true })
        .catch(() => {});
    }
  }, [user, authLoading]);

  // Clear pending composer draft and typing state when switching threads
  useEffect(() => {
    setNewMessage("");
    setSelectedMedia(null);
    setLocation(null);
    setPartnerTyping(false);
    lastTypingPingRef.current = 0;
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
  }, [selectedBookingId]);

  // Visibility-aware message + typing polling (skips pending bookings that return 403)
  useEffect(() => {
    if (!selectedBookingId) return;
    if (isSelectedPending) {
      setMessages([]);
      setPartnerTyping(false);
      setLoadingMsgs(false);
      return;
    }

    fetchMessages(selectedBookingId, false);

    const fetchTyping = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await api.get(
          `/api/messages/booking/${selectedBookingId}/typing`,
          { silent: true }
        );
        setPartnerTyping(Boolean(res.data?.isTyping));
      } catch {
        setPartnerTyping(false);
      }
    };

    fetchTyping();

    const msgInterval = setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchMessages(selectedBookingId, true);
      }
    }, 4500);

    const typingInterval = setInterval(fetchTyping, 2500);

    const handleVisibility = () => {
      if (!document.hidden) {
        fetchMessages(selectedBookingId, true);
        fetchTyping();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(msgInterval);
      clearInterval(typingInterval);
      document.removeEventListener("visibilitychange", handleVisibility);
      sendTypingSignal(selectedBookingId, false);
    };
  }, [selectedBookingId, isSelectedPending]);

  const handleSelectConversation = (conv) => {
    setSelectedBookingId(conv.booking_id);
    if (Number(conv.unread_count) > 0) {
      api
        .put(`/api/messages/booking/${conv.booking_id}/read`, {}, { silent: true })
        .catch(() => {});
      setConversations((prev) =>
        prev.map((c) =>
          c.booking_id === conv.booking_id ? { ...c, unread_count: 0 } : c
        )
      );
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault?.();
    if (!selectedBookingId || sending || isSelectedLocked) return;
    const hasText = Boolean(newMessage.trim());
    const hasMedia = Boolean(selectedMedia);
    const hasLocation = Boolean(location);
    if (!hasText && !hasMedia && !hasLocation) return;

    setSending(true);
    try {
      let response;
      if (hasMedia || hasLocation) {
        const formData = new FormData();
        formData.append("booking_id", String(selectedBookingId));
        if (hasMedia) formData.append("media", selectedMedia);
        if (hasLocation) {
          formData.append("location_lat", String(location.lat));
          formData.append("location_lng", String(location.lng));
          formData.append("location_label", t("shared_location"));
        }
        if (hasText) formData.append("content", newMessage.trim());
        else if (hasLocation) formData.append("content", "");
        response = await api.post("/api/messages", formData);
      } else {
        response = await api.post("/api/messages", {
          booking_id: selectedBookingId,
          content: newMessage.trim(),
        });
      }

      const newMsg = normalizeChatMessage(
        { ...response.data.messageObj, sender_name: user?.name, is_read: false },
        t("shared_location")
      );
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      lastTypingPingRef.current = 0;
      setMessages((prev) => [...prev, newMsg]);
      setNewMessage("");
      setSelectedMedia(null);
      setLocation(null);
      fetchConversations();
    } catch (err) {
      showToast(
        err?.response?.data?.message || "Failed to send message.",
        "error"
      );
    } finally {
      setSending(false);
    }
  };

  const handleRequestCurrentLocation = (onDone) => {
    if (!selectedBookingId || !navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.", "warning");
      return;
    }
    setIsSendingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setIsSendingLocation(false);
        onDone?.();
      },
      () => {
        setIsSendingLocation(false);
        showToast("Unable to access your current location.", "warning");
      }
    );
  };

  const unreadTotal = useMemo(
    () =>
      conversations.reduce(
        (sum, c) => sum + (Number(c.unread_count) > 0 ? 1 : 0),
        0
      ),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const q = searchConv.trim().toLowerCase();
    return conversations.filter((c) => {
      if (filterMode === "unread" && !(Number(c.unread_count) > 0)) {
        return false;
      }
      if (!q) return true;
      return (
        c.partner_name?.toLowerCase().includes(q) ||
        c.service_title?.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchConv, filterMode]);

  const statusMeta = formatBookingStatus(selectedConversation?.booking_status);

  return (
    <div className="flex flex-col h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-7.5rem)] min-h-[480px] gap-4">
      <div className={selectedBookingId ? "hidden md:block" : "block"}>
        <PageHeader
          breadcrumbs={[
            { label: "Dashboard", href: isProvider ? "/provider" : "/customer" },
            { label: "Messages" },
          ]}
          title={t("messages_title")}
          description={
            isProvider ? t("messages_subtitle_provider") : t("messages_subtitle")
          }
        />
      </div>

      <div className="flex-1 bg-surface border border-border rounded-2xl shadow-[var(--card-shadow)] overflow-hidden flex min-h-0">
        {/* Conversation List Pane */}
        <aside
          className={`w-full md:w-80 lg:w-96 border-r border-border flex flex-col shrink-0 bg-surface ${
            selectedBookingId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="p-3.5 border-b border-border space-y-2.5 shrink-0">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
              <input
                type="text"
                value={searchConv}
                onChange={(e) => setSearchConv(e.target.value)}
                placeholder={t("search_chats_placeholder")}
                className="w-full bg-background text-foreground placeholder:text-text-muted border border-border rounded-xl py-2 pl-9 pr-8 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none transition-colors"
              />
              {searchConv && (
                <button
                  type="button"
                  onClick={() => setSearchConv("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-text-muted hover:text-foreground cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterMode === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-subtle text-text-secondary hover:text-foreground"
                }`}
              >
                All ({conversations.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("unread")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterMode === "unread"
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-subtle text-text-secondary hover:text-foreground"
                }`}
              >
                <span>Unread</span>
                {unreadTotal > 0 && (
                  <span
                    className={`min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      filterMode === "unread"
                        ? "bg-white/25 text-white"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    {unreadTotal}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/60 custom-scrollbar">
            {loadingConv ? (
              [...Array(5)].map((_, i) => (
                <div key={i} className="p-4 animate-pulse flex gap-3 items-center">
                  <div className="w-11 h-11 bg-surface-subtle rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between gap-2">
                      <div className="h-3.5 bg-surface-subtle rounded w-1/2" />
                      <div className="h-2.5 bg-surface-subtle rounded w-10" />
                    </div>
                    <div className="h-3 bg-surface-subtle rounded w-1/3" />
                    <div className="h-3 bg-surface-subtle rounded w-4/5" />
                  </div>
                </div>
              ))
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 bg-surface-subtle rounded-2xl flex items-center justify-center text-text-muted mx-auto mb-3">
                  <MessageCircle size={22} />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {filterMode === "unread"
                    ? "All caught up!"
                    : searchConv
                      ? "No matching chats"
                      : t("no_conversations")}
                </p>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">
                  {filterMode === "unread"
                    ? "You have no unread messages right now."
                    : searchConv
                      ? "Try searching a different name or service."
                      : isProvider
                        ? t("no_conversations_provider_desc")
                        : t("no_conversations_desc")}
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const active = selectedBookingId === conv.booking_id;
                const hasUnread = Number(conv.unread_count) > 0;
                const preview = getConversationPreview(conv, t("no_messages_yet"));
                const convStatus = formatBookingStatus(conv.booking_status);
                const initials = getInitials(conv.partner_name);

                return (
                  <button
                    type="button"
                    key={conv.booking_id}
                    onClick={() => handleSelectConversation(conv)}
                    className={`relative w-full px-4 py-3.5 text-left flex gap-3 items-start transition-colors cursor-pointer ${
                      active
                        ? "bg-primary-soft/80"
                        : "hover:bg-surface-hover"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-secondary" />
                    )}

                    <div className="relative w-11 h-11 rounded-full bg-primary-soft border border-border flex items-center justify-center text-primary shrink-0 font-bold text-xs">
                      {initials || <User size={18} />}
                      {hasUnread && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-secondary text-secondary-foreground text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-surface">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline gap-2">
                        <h3
                          className={`text-sm truncate ${
                            hasUnread
                              ? "font-bold text-foreground"
                              : "font-semibold text-foreground"
                          }`}
                        >
                          {conv.partner_name}
                        </h3>
                        <span
                          className={`text-[10px] shrink-0 tabular-nums ${
                            hasUnread
                              ? "font-semibold text-secondary"
                              : "text-text-muted"
                          }`}
                        >
                          {formatRelativeTime(conv.last_message_time)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className="text-[11px] font-medium text-secondary truncate">
                          {conv.service_title}
                        </p>
                        {String(conv.booking_status || "").toLowerCase() !==
                          "accepted" && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded shrink-0 ${
                              convStatus.variant === "warning"
                                ? "bg-warning-soft text-warning"
                                : convStatus.variant === "info"
                                  ? "bg-info-soft text-info"
                                  : "bg-surface-subtle text-text-muted"
                            }`}
                          >
                            {convStatus.label}
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xs truncate mt-1 flex items-center gap-1.5 ${
                          hasUnread
                            ? "font-semibold text-foreground"
                            : "text-text-muted"
                        }`}
                      >
                        {user?.id && conv.last_message_sender_id === user.id && (
                          conv.last_message_is_read ? (
                            <CheckCheck
                              size={13}
                              className="shrink-0 text-secondary"
                              aria-label="Seen"
                            />
                          ) : (
                            <Check
                              size={12}
                              className="shrink-0 text-text-muted"
                              aria-label="Sent"
                            />
                          )
                        )}
                        {preview.kind === "image" && (
                          <ImageIcon size={12} className="shrink-0 text-secondary" />
                        )}
                        {preview.kind === "video" && (
                          <Film size={12} className="shrink-0 text-secondary" />
                        )}
                        {preview.kind === "location" && (
                          <MapPin size={12} className="shrink-0 text-secondary" />
                        )}
                        <span className="truncate">{preview.text}</span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Conversation Pane */}
        <section
          className={`flex-1 flex flex-col min-w-0 min-h-0 ${
            !selectedBookingId ? "hidden md:flex items-center justify-center bg-background" : "flex"
          }`}
        >
          {!selectedBookingId ? (
            <div className="text-center p-8 max-w-sm">
              <div className="w-16 h-16 bg-surface border border-border rounded-2xl flex items-center justify-center text-secondary mx-auto mb-4 shadow-xs">
                <MessageCircle size={28} />
              </div>
              <h2 className="text-lg font-bold font-heading text-foreground">
                {t("your_messages")}
              </h2>
              <p className="text-sm text-text-muted mt-1.5 leading-relaxed">
                {isProvider
                  ? t("select_conversation_provider_desc")
                  : t("select_conversation_desc")}
              </p>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs text-text-muted bg-surface border border-border px-3 py-1.5 rounded-full">
                <ShieldCheck size={13} className="text-secondary" />
                <span>Private booking-linked messaging</span>
              </div>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 sm:px-5 py-3 border-b border-border flex items-center justify-between gap-3 bg-surface shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedBookingId(null)}
                    className="md:hidden w-9 h-9 -ml-1 rounded-xl hover:bg-surface-hover text-foreground flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div className="w-10 h-10 rounded-full bg-primary-soft border border-border text-primary flex items-center justify-center font-bold text-xs shrink-0">
                    {getInitials(selectedConversation?.partner_name) || "U"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-foreground truncate">
                        {selectedConversation?.partner_name}
                      </h3>
                      <Badge
                        variant={statusMeta.variant}
                        dot={statusMeta.variant === "success"}
                        className="text-[10px] py-0 shrink-0"
                      >
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs truncate mt-0.5">
                      {partnerTyping ? (
                        <span className="text-secondary font-semibold animate-pulse">
                          typing…
                        </span>
                      ) : (
                        <span className="text-text-muted">
                          {selectedConversation?.service_title}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/chat/${selectedBookingId}`}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border bg-background hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-foreground transition-colors shrink-0"
                  title="Open full screen chat"
                >
                  <Maximize2 size={13} />
                  <span className="hidden lg:inline">Full view</span>
                </Link>
              </div>

              <ChatThreadView
                messages={messages}
                currentUserId={user?.id}
                partnerName={selectedConversation?.partner_name}
                threadKey={selectedBookingId}
                loading={loadingMsgs}
                loadingLabel={t("loading_chat")}
                emptyTitle={t("no_history_yet")}
                emptyDescription={
                  isProvider
                    ? t("be_first_to_say_hello_provider")
                    : t("be_first_to_say_hello")
                }
                placeholder={t("type_message_placeholder")}
                chatLocked={isSelectedLocked}
                lockedMessage={lockedMessage}
                newMessage={newMessage}
                setNewMessage={setNewMessage}
                selectedMedia={selectedMedia}
                setSelectedMedia={setSelectedMedia}
                location={location}
                setLocation={setLocation}
                sending={sending}
                isSendingLocation={isSendingLocation}
                onSendMessage={handleSendMessage}
                onRequestCurrentLocation={handleRequestCurrentLocation}
                onTyping={handleTypingChange}
                partnerTyping={partnerTyping}
                sharedLocationLabel={t("shared_location")}
                contextBanner={
                  <>
                    Booking chat for{" "}
                    <strong className="text-foreground">
                      {selectedConversation?.service_title}
                    </strong>
                    . Keep agreements, photos, and location pins inside QuickServe for your protection.
                  </>
                }
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
