"use client";

import React, { useState, useEffect, useContext, useRef } from "react";
import dynamic from "next/dynamic";
import {
  Send,
  User,
  MessageCircle,
  ArrowLeft,
  Clock,
  ImagePlus,
  MapPin,
  X,
  Search,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { useToast } from "../context/ToastContext";
import api from "../services/api";
import Button from "./Button";
import Badge from "./Badge";
import Modal from "./Modal";
import PageHeader from "./PageHeader";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
});

export default function ChatWorkspace({ role = "customer" }) {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const { showToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [searchConv, setSearchConv] = useState("");
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [location, setLocation] = useState(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [isSendingLocation, setIsSendingLocation] = useState(false);
  const [isLocationChoiceModalOpen, setIsLocationChoiceModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [tempLocation, setTempLocation] = useState(null);

  const scrollContainerRef = useRef(null);
  const fileInputRef = useRef(null);

  const isProvider = role === "provider";

  const normalizeMessage = (msg) => {
    const raw = msg?.content;
    if (typeof raw === "string" && raw.startsWith("__QS_PAYLOAD__")) {
      try {
        const parsed = JSON.parse(raw.replace("__QS_PAYLOAD__", ""));
        return {
          ...msg,
          content: parsed.text || "",
          message_type:
            parsed.media?.kind || (parsed.location ? "location" : "text"),
          media_url: parsed.media?.url || null,
          location: parsed.location || null,
        };
      } catch {
        return msg;
      }
    }
    if (typeof raw === "string" && raw.startsWith("LOCATION:")) {
      const [lat, lng] = raw.replace("LOCATION:", "").split(",").map(Number);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        return {
          ...msg,
          content: "",
          message_type: "location",
          media_url: null,
          location: { lat, lng, label: t("shared_location") },
        };
      }
    }
    return {
      ...msg,
      message_type: msg.message_type || "text",
      media_url: msg.media_url || null,
      location: msg.location || null,
    };
  };

  const normalizeConversation = (conv) => {
    const last = conv?.last_message;
    if (typeof last === "string" && last.startsWith("__QS_PAYLOAD__")) {
      try {
        const parsed = JSON.parse(last.replace("__QS_PAYLOAD__", ""));
        const preview =
          parsed.media?.kind === "image"
            ? "[Photo]"
            : parsed.media?.kind === "video"
              ? "[Video]"
              : parsed.location
                ? "[Location]"
                : parsed.text || t("no_messages_yet");
        return { ...conv, last_message: preview };
      } catch {
        return conv;
      }
    }
    if (typeof last === "string" && last.startsWith("LOCATION:")) {
      return { ...conv, last_message: "[Location]" };
    }
    return conv;
  };

  const fetchConversations = async () => {
    try {
      const response = await api.get("/api/messages/conversations", { silent: true });
      setConversations((response.data || []).map(normalizeConversation));
    } catch (err) {
      console.error("Error fetching conversations:", err);
    } finally {
      setLoadingConv(false);
    }
  };

  const fetchMessages = async (bookingId, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const response = await api.get(`/api/messages/booking/${bookingId}`, {
        silent: true,
      });
      setMessages((response.data || []).map(normalizeMessage));
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      setLoadingConv(true);
      fetchConversations();
      api.put("/api/notifications/mark-type", { type: "message" }, { silent: true }).catch(() => {});
    }
  }, [user, authLoading]);

  // Visibility-aware message polling (pauses when tab is hidden)
  useEffect(() => {
    if (!selectedBookingId) return;
    fetchMessages(selectedBookingId, false);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchMessages(selectedBookingId, true);
      }
    }, 5000);

    const handleVisibility = () => {
      if (!document.hidden) fetchMessages(selectedBookingId, true);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [selectedBookingId]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedBookingId || sending) return;
    const hasText = !!newMessage.trim();
    const hasMedia = !!selectedMedia;
    const hasLocation = !!location;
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
        else if (hasLocation) formData.append("content", "[location]");
        response = await api.post("/api/messages", formData);
      } else {
        response = await api.post("/api/messages", {
          booking_id: selectedBookingId,
          content: newMessage.trim(),
        });
      }
      setMessages((prev) => [
        ...prev,
        normalizeMessage({ ...response.data.messageObj, sender_name: user.name }),
      ]);
      setNewMessage("");
      setSelectedMedia(null);
      setLocation(null);
      fetchConversations();
    } catch {
      showToast("Failed to send message.", "error");
    } finally {
      setSending(false);
    }
  };

  const handleSendCurrentLocation = () => {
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
        setIsLocationChoiceModalOpen(false);
      },
      () => {
        setIsSendingLocation(false);
        showToast("Unable to access your current location.", "warning");
      }
    );
  };

  const filteredConversations = conversations.filter((c) => {
    const q = searchConv.trim().toLowerCase();
    if (!q) return true;
    return (
      c.partner_name?.toLowerCase().includes(q) ||
      c.service_title?.toLowerCase().includes(q)
    );
  });

  const selectedConversation = conversations.find(
    (c) => c.booking_id === selectedBookingId
  );

  return (
    <>
      <div className="flex flex-col h-[calc(100vh-11.5rem)] md:h-[calc(100vh-8.5rem)] min-h-[480px] gap-4">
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

        <div className="flex-1 bg-surface border border-border rounded-2xl shadow-[var(--card-shadow)] overflow-hidden flex min-h-0">
          {/* Conversation List */}
          <div
            className={`w-full md:w-80 lg:w-96 border-r border-border flex flex-col shrink-0 ${
              selectedBookingId ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="p-3.5 border-b border-border">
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
                  className="w-full bg-background text-foreground placeholder:text-text-muted border border-border rounded-xl py-2 pl-9 pr-3 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-border/60 custom-scrollbar">
              {loadingConv ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="p-4 animate-pulse flex gap-3 items-center">
                    <div className="w-10 h-10 bg-surface-subtle rounded-xl shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 bg-surface-subtle rounded w-2/3" />
                      <div className="h-3 bg-surface-subtle rounded w-full" />
                    </div>
                  </div>
                ))
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-11 h-11 bg-surface-subtle rounded-xl flex items-center justify-center text-text-muted mx-auto mb-3">
                    <MessageCircle size={20} />
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {t("no_conversations")}
                  </p>
                  <p className="text-xs text-text-muted mt-1">
                    {isProvider
                      ? t("no_conversations_provider_desc")
                      : t("no_conversations_desc")}
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const active = selectedBookingId === conv.booking_id;
                  return (
                    <button
                      type="button"
                      key={conv.booking_id}
                      onClick={() => {
                        setSelectedBookingId(conv.booking_id);
                        if (Number(conv.unread_count) > 0) {
                          api
                            .put(
                              `/api/messages/booking/${conv.booking_id}/read`,
                              {},
                              { silent: true }
                            )
                            .catch(() => {});
                          setConversations((prev) =>
                            prev.map((c) =>
                              c.booking_id === conv.booking_id
                                ? { ...c, unread_count: 0 }
                                : c
                            )
                          );
                        }
                      }}
                      className={`w-full p-4 text-left flex gap-3 items-center transition-colors cursor-pointer ${
                        active ? "bg-primary-soft" : "hover:bg-surface-hover"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-surface-subtle border border-border flex items-center justify-center text-primary relative shrink-0 font-bold text-sm">
                        {conv.partner_name?.[0]?.toUpperCase() || <User size={18} />}
                        {Number(conv.unread_count) > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline gap-2">
                          <h3 className="font-semibold text-sm text-foreground truncate">
                            {conv.partner_name}
                          </h3>
                          <span className="text-[10px] text-text-muted shrink-0">
                            {conv.last_message_time
                              ? new Date(conv.last_message_time).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : ""}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-secondary truncate">
                          {conv.service_title}
                        </p>
                        <p className="text-xs text-text-muted truncate mt-0.5">
                          {conv.last_message || t("no_messages_yet")}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Thread */}
          <div
            className={`flex-1 flex flex-col bg-background min-w-0 ${
              !selectedBookingId ? "hidden md:flex items-center justify-center" : "flex"
            }`}
          >
            {!selectedBookingId ? (
              <div className="text-center p-8 max-w-sm">
                <div className="w-14 h-14 bg-surface border border-border rounded-2xl flex items-center justify-center text-text-muted mx-auto mb-4">
                  <MessageCircle size={26} />
                </div>
                <h2 className="text-lg font-bold font-heading text-foreground">
                  {t("your_messages")}
                </h2>
                <p className="text-sm text-text-muted mt-1.5">
                  {isProvider
                    ? t("select_conversation_provider_desc")
                    : t("select_conversation_desc")}
                </p>
              </div>
            ) : (
              <>
                <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center gap-3 bg-surface shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedBookingId(null)}
                    className="md:hidden p-1.5 hover:bg-surface-hover rounded-lg text-foreground cursor-pointer"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center font-bold text-sm shrink-0">
                    {selectedConversation?.partner_name?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm text-foreground truncate">
                      {selectedConversation?.partner_name}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-secondary font-medium truncate">
                        {selectedConversation?.service_title}
                      </span>
                      <Badge
                        variant={
                          selectedConversation?.booking_status === "completed"
                            ? "success"
                            : "info"
                        }
                        className="text-[10px] py-0"
                      >
                        {selectedConversation?.booking_status}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div
                  ref={scrollContainerRef}
                  className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 custom-scrollbar"
                >
                  {loadingMsgs ? (
                    <div className="h-full flex items-center justify-center text-sm text-text-muted">
                      {t("loading_chat")}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6">
                      <Clock size={26} className="text-text-muted mb-2" />
                      <p className="text-sm font-semibold text-foreground">
                        {t("no_history_yet")}
                      </p>
                      <p className="text-xs text-text-muted mt-1">
                        {isProvider
                          ? t("be_first_to_say_hello_provider")
                          : t("be_first_to_say_hello")}
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = user?.id ? msg.sender_id === user.id : false;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                        >
                          <div className="max-w-[80%] sm:max-w-[70%] space-y-1">
                            {!isMe && (
                              <span className="text-[11px] font-medium text-text-muted ml-1">
                                {msg.sender_name}
                              </span>
                            )}
                            <div
                              className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                isMe
                                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                                  : "bg-surface border border-border text-foreground rounded-tl-sm"
                              }`}
                            >
                              {msg.message_type === "image" && msg.media_url && (
                                <img
                                  src={msg.media_url}
                                  alt="Shared media"
                                  onClick={() => setPreviewImageUrl(msg.media_url)}
                                  className="mb-2 max-h-60 rounded-xl object-cover cursor-zoom-in"
                                />
                              )}
                              {msg.message_type === "video" && msg.media_url && (
                                <video controls className="mb-2 max-h-64 rounded-xl">
                                  <source src={msg.media_url} />
                                </video>
                              )}
                              {msg.message_type === "location" && msg.location && (
                                <a
                                  href={`https://maps.google.com/?q=${msg.location.lat},${msg.location.lng}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`mb-1.5 inline-flex items-center gap-1.5 font-semibold underline ${
                                    isMe ? "text-teal-200" : "text-secondary"
                                  }`}
                                >
                                  <MapPin size={14} />
                                  {msg.location.label || t("shared_location")}
                                </a>
                              )}
                              {msg.content && <div>{msg.content}</div>}
                              <p
                                className={`text-[10px] mt-1 text-right ${
                                  isMe ? "opacity-75" : "text-text-muted"
                                }`}
                              >
                                {new Date(msg.created_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="p-3.5 sm:p-4 border-t border-border bg-surface shrink-0 space-y-2">
                  {(selectedMedia || location) && (
                    <div className="flex flex-wrap gap-2">
                      {selectedMedia && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary-soft text-secondary text-xs font-semibold">
                          <ImagePlus size={13} /> {selectedMedia.name.slice(0, 16)}
                          <button
                            type="button"
                            onClick={() => setSelectedMedia(null)}
                            className="cursor-pointer hover:text-danger"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      )}
                      {location && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary-soft text-secondary text-xs font-semibold">
                          <MapPin size={13} /> Location attached
                          <button
                            type="button"
                            onClick={() => setLocation(null)}
                            className="cursor-pointer hover:text-danger"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleSendMessage} className="flex gap-2 items-center">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setSelectedMedia(file);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2.5 rounded-xl border border-border hover:bg-surface-hover text-text-secondary cursor-pointer"
                      title="Attach photo or video"
                      aria-label="Attach photo or video"
                    >
                      <ImagePlus size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsLocationChoiceModalOpen(true)}
                      disabled={isSendingLocation}
                      className="p-2.5 rounded-xl border border-border hover:bg-surface-hover text-text-secondary disabled:opacity-50 cursor-pointer"
                      title="Share location"
                      aria-label="Share location"
                    >
                      <MapPin size={17} />
                    </button>
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={t("type_message_placeholder")}
                      className="flex-1 bg-background text-foreground placeholder:text-text-muted border border-border rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      loading={sending}
                      disabled={sending}
                      aria-label="Send message"
                    >
                      {!sending && <Send size={17} />}
                    </Button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {previewImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setPreviewImageUrl(null)}
        >
          <img
            src={previewImageUrl}
            alt="Preview"
            className="max-h-[90vh] max-w-[90vw] rounded-2xl shadow-2xl"
          />
        </div>
      )}

      <Modal
        isOpen={isLocationChoiceModalOpen}
        onClose={() => setIsLocationChoiceModalOpen(false)}
        title="Share Location"
        description="How would you like to share your location?"
        size="sm"
      >
        <div className="flex flex-col gap-2.5">
          <Button onClick={handleSendCurrentLocation} loading={isSendingLocation}>
            Send Current GPS Location
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setTempLocation(null);
              setIsLocationChoiceModalOpen(false);
              setIsLocationModalOpen(true);
            }}
          >
            Select on Map
          </Button>
        </div>
      </Modal>

      <Modal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        title="Select Location"
        description="Click anywhere on the map to drop a pin."
      >
        <div className="space-y-4">
          <LocationPickerMap onLocationSelect={setTempLocation} />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setIsLocationModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!tempLocation}
              onClick={() => {
                setLocation(tempLocation);
                setIsLocationModalOpen(false);
              }}
            >
              Confirm Location
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
