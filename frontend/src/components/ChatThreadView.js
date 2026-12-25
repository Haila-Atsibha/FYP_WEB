"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Send,
  ImagePlus,
  MapPin,
  X,
  ArrowDown,
  Clock,
  ExternalLink,
  Lock,
  Film,
  Loader2,
  Maximize2,
  Info,
  Check,
  CheckCheck,
} from "lucide-react";
import Button from "./Button";
import Modal from "./Modal";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
});

export const BOOKING_STATUS_META = {
  accepted: { label: "Active", variant: "success" },
  completed: { label: "Completed", variant: "info" },
  pending: { label: "Pending", variant: "warning" },
  rejected: { label: "Declined", variant: "danger" },
  cancelled: { label: "Cancelled", variant: "default" },
};

export function formatBookingStatus(status) {
  if (!status) return { label: "Active", variant: "info" };
  const key = String(status).toLowerCase();
  if (BOOKING_STATUS_META[key]) return BOOKING_STATUS_META[key];
  return {
    label: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    variant: "default",
  };
}

export function normalizeChatMessage(msg, fallbackLocationLabel = "Shared location") {
  const raw = msg?.content ?? msg?.message;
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
      return {
        ...msg,
        content: raw,
        message_type: msg?.message_type || "text",
        media_url: msg?.media_url || null,
        location: msg?.location || null,
      };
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
        location: { lat, lng, label: fallbackLocationLabel },
      };
    }
  }
  return {
    ...msg,
    content: typeof raw === "string" ? raw : "",
    message_type: msg?.message_type || "text",
    media_url: msg?.media_url || null,
    location: msg?.location || null,
  };
}

export function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatRelativeTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function formatDateDivider(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

function getInitials(name) {
  if (!name) return "U";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const URL_REGEX = /(https?:\/\/[^\s<]+)/g;

function renderLinkedText(text, isMe) {
  if (!text) return null;
  const parts = String(text).split(URL_REGEX);
  return parts.map((part, idx) => {
    if (part.match(/^https?:\/\/[^\s<]+$/)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-2 break-all ${
            isMe ? "text-teal-200 hover:text-white" : "text-secondary hover:opacity-80"
          }`}
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function ChatThreadView({
  messages = [],
  currentUserId,
  partnerName = "",
  threadKey,
  contextBanner = null,
  loading = false,
  loadingLabel = "Loading conversation...",
  emptyTitle = "No messages yet",
  emptyDescription = "Start the conversation by sending a message below.",
  placeholder = "Write a message...",
  chatLocked = false,
  lockedMessage = "Messaging is available once this booking is accepted.",
  newMessage,
  setNewMessage,
  selectedMedia,
  setSelectedMedia,
  location,
  setLocation,
  sending = false,
  isSendingLocation = false,
  onSendMessage,
  onRequestCurrentLocation,
  onTyping,
  partnerTyping = false,
  sharedLocationLabel = "Shared location",
}) {
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const lastThreadKeyRef = useRef(null);
  const lastMsgCountRef = useRef(0);
  const isNearBottomRef = useRef(true);

  const [showScrollDown, setShowScrollDown] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState(null);
  const [isLocationChoiceOpen, setIsLocationChoiceOpen] = useState(false);
  const [isLocationMapOpen, setIsLocationMapOpen] = useState(false);
  const [tempLocation, setTempLocation] = useState(null);

  // Create/revoke object URL for pending media attachment preview
  useEffect(() => {
    if (!selectedMedia) {
      setMediaPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedMedia);
    setMediaPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedMedia]);

  // Close lightbox with Escape
  useEffect(() => {
    if (!previewImageUrl) return;
    const onKey = (e) => {
      if (e.key === "Escape") setPreviewImageUrl(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [previewImageUrl]);

  // Auto-resize textarea cleanly (1 to 4 rows)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [newMessage]);

  const scrollToBottom = (behavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isNearBottomRef.current = true;
    setShowScrollDown(false);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distanceFromBottom < 120;
    isNearBottomRef.current = near;
    setShowScrollDown(!near);
  };

  // Smart scroll: jump on thread open, scroll on new own message or when near bottom
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || loading) return;

    const threadChanged = lastThreadKeyRef.current !== threadKey;
    const countIncreased = messages.length > lastMsgCountRef.current;
    const lastMsg = messages[messages.length - 1];
    const lastFromMe = lastMsg && currentUserId && lastMsg.sender_id === currentUserId;

    if (threadChanged) {
      el.scrollTop = el.scrollHeight;
      isNearBottomRef.current = true;
      setShowScrollDown(false);
    } else if ((countIncreased && (isNearBottomRef.current || lastFromMe)) || (partnerTyping && isNearBottomRef.current)) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }

    lastThreadKeyRef.current = threadKey;
    lastMsgCountRef.current = messages.length;
  }, [messages, loading, threadKey, currentUserId, partnerTyping]);

  const lastMyMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (currentUserId && messages[i]?.sender_id === currentUserId) {
        return messages[i].id;
      }
    }
    return null;
  }, [messages, currentUserId]);

  const groupedItems = useMemo(() => {
    const items = [];
    let lastDateKey = null;

    messages.forEach((msg, idx) => {
      const dateObj = msg.created_at ? new Date(msg.created_at) : null;
      const dateKey =
        dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj.toDateString() : "";

      if (dateKey && dateKey !== lastDateKey) {
        items.push({
          type: "date",
          key: `date-${dateKey}-${idx}`,
          label: formatDateDivider(msg.created_at),
        });
        lastDateKey = dateKey;
      }

      const prev = messages[idx - 1];
      const next = messages[idx + 1];
      const sameDayPrev =
        prev?.created_at && dateObj
          ? new Date(prev.created_at).toDateString() === dateKey
          : false;
      const sameDayNext =
        next?.created_at && dateObj
          ? new Date(next.created_at).toDateString() === dateKey
          : false;

      const prevWithin5m =
        sameDayPrev &&
        Math.abs(dateObj - new Date(prev.created_at)) < 5 * 60 * 1000;
      const nextWithin5m =
        sameDayNext &&
        Math.abs(new Date(next.created_at) - dateObj) < 5 * 60 * 1000;

      const isFirstInGroup = !(
        prev &&
        prev.sender_id === msg.sender_id &&
        prevWithin5m
      );
      const isLastInGroup = !(
        next &&
        next.sender_id === msg.sender_id &&
        nextWithin5m
      );

      items.push({
        type: "message",
        key: msg.id || `msg-${idx}`,
        msg,
        isFirstInGroup,
        isLastInGroup,
      });
    });

    return items;
  }, [messages]);

  const canSend =
    !chatLocked &&
    !sending &&
    (Boolean(newMessage?.trim()) || Boolean(selectedMedia) || Boolean(location));

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      if (canSend) {
        onSendMessage?.(e);
      }
    }
  };

  const isVideoFile = selectedMedia?.type?.startsWith("video/");

  return (
    <>
      <div className="relative flex-1 flex flex-col min-h-0 bg-background">
        {/* Messages scroll area */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 custom-scrollbar"
        >
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-sm text-text-muted">
              <Loader2 size={22} className="animate-spin text-secondary" />
              <span>{loadingLabel}</span>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto flex flex-col">
              {contextBanner && (
                <div className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-surface border border-border text-xs text-text-muted max-w-lg mx-auto shadow-xs">
                  <Info size={14} className="text-secondary shrink-0 mt-0.5" />
                  <div className="leading-relaxed">{contextBanner}</div>
                </div>
              )}

              {messages.length === 0 ? (
                <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-center px-4">
                  <div className="w-12 h-12 rounded-2xl bg-surface border border-border flex items-center justify-center text-text-muted mb-3 shadow-xs">
                    <Clock size={22} />
                  </div>
                  <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
                  <p className="text-xs text-text-muted mt-1 max-w-xs leading-relaxed">
                    {chatLocked ? lockedMessage : emptyDescription}
                  </p>
                </div>
              ) : (
                groupedItems.map((item) => {
                  if (item.type === "date") {
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-center my-4"
                      >
                        <span className="px-3 py-1 rounded-full bg-surface border border-border text-[11px] font-semibold text-text-muted shadow-xs">
                          {item.label}
                        </span>
                      </div>
                    );
                  }

                  const { msg, isFirstInGroup, isLastInGroup } = item;
                  const isMe = currentUserId ? msg.sender_id === currentUserId : false;
                  const hasMedia =
                    (msg.message_type === "image" || msg.message_type === "video") &&
                    Boolean(msg.media_url);
                  const hasLocation =
                    msg.message_type === "location" && Boolean(msg.location);
                  const hasText = Boolean(msg.content && String(msg.content).trim());
                  const timeStr = msg.created_at
                    ? new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "";

                  const bubbleRadius = isMe
                    ? `rounded-2xl ${isFirstInGroup ? "rounded-tr-2xl" : "rounded-tr-md"} ${
                        isLastInGroup ? "rounded-br-sm" : "rounded-br-md"
                      }`
                    : `rounded-2xl ${isFirstInGroup ? "rounded-tl-2xl" : "rounded-tl-md"} ${
                        isLastInGroup ? "rounded-bl-sm" : "rounded-bl-md"
                      }`;

                  return (
                    <div
                      key={item.key}
                      className={`flex ${isMe ? "justify-end" : "justify-start"} ${
                        isFirstInGroup ? "mt-3.5" : "mt-1"
                      }`}
                    >
                      <div
                        className={`flex items-end gap-2 max-w-[85%] sm:max-w-[72%] ${
                          isMe ? "flex-row-reverse" : "flex-row"
                        }`}
                      >
                        {/* Partner avatar (aligned to bottom of group) */}
                        {!isMe && (
                          <div className="w-7 h-7 shrink-0">
                            {isLastInGroup && (
                              <div className="w-7 h-7 rounded-full bg-primary-soft border border-border text-primary flex items-center justify-center text-[10px] font-bold">
                                {getInitials(msg.sender_name || partnerName)}
                              </div>
                            )}
                          </div>
                        )}

                        <div className={`min-w-0 flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                          {!isMe && isFirstInGroup && (msg.sender_name || partnerName) && (
                            <span className="text-[11px] font-medium text-text-muted mb-1 ml-1">
                              {msg.sender_name || partnerName}
                            </span>
                          )}

                          <div
                            className={`${bubbleRadius} text-sm leading-relaxed overflow-hidden ${
                              isMe
                                ? "bg-primary text-primary-foreground shadow-xs"
                                : "bg-surface border border-border text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                            } ${hasMedia && !hasText && !hasLocation ? "p-1.5" : "px-3.5 py-2.5"}`}
                          >
                            {msg.message_type === "image" && msg.media_url && (
                              <button
                                type="button"
                                onClick={() => setPreviewImageUrl(msg.media_url)}
                                className={`group relative block overflow-hidden rounded-xl cursor-zoom-in ${
                                  hasText || hasLocation ? "mb-2" : ""
                                }`}
                                aria-label="Open image preview"
                              >
                                <img
                                  src={msg.media_url}
                                  alt="Shared attachment"
                                  className="max-h-64 sm:max-h-72 w-auto max-w-full rounded-xl object-cover block"
                                />
                                <span className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-slate-950/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <Maximize2 size={13} />
                                </span>
                              </button>
                            )}

                            {msg.message_type === "video" && msg.media_url && (
                              <video
                                controls
                                preload="metadata"
                                className={`max-h-64 w-auto max-w-full rounded-xl bg-slate-950 ${
                                  hasText || hasLocation ? "mb-2" : ""
                                }`}
                              >
                                <source src={msg.media_url} />
                              </video>
                            )}

                            {hasLocation && (
                              <a
                                href={`https://maps.google.com/?q=${msg.location.lat},${msg.location.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors ${
                                  hasText ? "mb-2" : ""
                                } ${
                                  isMe
                                    ? "bg-white/10 hover:bg-white/15 border-white/15 text-white"
                                    : "bg-surface-subtle hover:bg-surface-hover border-border text-foreground"
                                }`}
                              >
                                <div
                                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                    isMe
                                      ? "bg-white/15 text-teal-200"
                                      : "bg-secondary-soft text-secondary"
                                  }`}
                                >
                                  <MapPin size={17} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold truncate">
                                    {msg.location.label || sharedLocationLabel}
                                  </p>
                                  <p
                                    className={`text-[11px] truncate tabular-nums ${
                                      isMe ? "text-white/75" : "text-text-muted"
                                    }`}
                                  >
                                    {Number(msg.location.lat).toFixed(4)},{" "}
                                    {Number(msg.location.lng).toFixed(4)}
                                  </p>
                                </div>
                                <ExternalLink
                                  size={14}
                                  className={`shrink-0 ${
                                    isMe ? "text-white/70" : "text-text-muted"
                                  }`}
                                />
                              </a>
                            )}

                            {hasText && (
                              <div className="whitespace-pre-wrap break-words">
                                {renderLinkedText(msg.content, isMe)}
                              </div>
                            )}
                          </div>

                          {isLastInGroup && (timeStr || isMe) && (
                            <div
                              className={`flex items-center gap-1 mt-1 px-1 text-[10px] text-text-muted tabular-nums ${
                                isMe ? "justify-end" : "justify-start"
                              }`}
                            >
                              {timeStr && <span>{timeStr}</span>}
                              {isMe && (
                                <>
                                  {msg._sending ? (
                                    <Clock size={11} className="text-text-muted" aria-label="Sending" />
                                  ) : msg.is_read ? (
                                    <CheckCheck
                                      size={13}
                                      className="text-secondary"
                                      aria-label="Seen"
                                    />
                                  ) : (
                                    <Check
                                      size={12}
                                      className="text-text-muted"
                                      aria-label="Sent"
                                    />
                                  )}
                                  {msg.id === lastMyMessageId && !msg._sending && (
                                    <span className={msg.is_read ? "text-secondary font-medium" : ""}>
                                      {msg.is_read ? "Seen" : "Sent"}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Live Typing Indicator */}
              {partnerTyping && !loading && (
                <div className="flex justify-start mt-3">
                  <div className="flex items-end gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary-soft border border-border text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                      {getInitials(partnerName)}
                    </div>
                    <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-surface border border-border shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-secondary animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                      <span className="sr-only">{partnerName || "Partner"} is typing</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Scroll to bottom button */}
        {showScrollDown && (
          <button
            type="button"
            onClick={() => scrollToBottom("smooth")}
            className="absolute bottom-24 right-4 sm:right-6 z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface border border-border shadow-[var(--popover-shadow)] text-xs font-semibold text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
            aria-label="Scroll to latest message"
          >
            <ArrowDown size={14} className="text-secondary" />
            <span className="hidden sm:inline">Latest</span>
          </button>
        )}

        {/* Composer */}
        <div className="p-3 sm:p-4 border-t border-border bg-surface shrink-0">
          {chatLocked ? (
            <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-surface-subtle border border-border text-xs font-medium text-text-muted text-center">
              <Lock size={14} className="shrink-0 text-text-muted" />
              <span>{lockedMessage}</span>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-2.5">
              {/* Rich pending attachment / location previews */}
              {(selectedMedia || location) && (
                <div className="flex flex-wrap gap-2">
                  {selectedMedia && (
                    <div className="inline-flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-xl bg-surface-subtle border border-border max-w-full">
                      {isVideoFile ? (
                        <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                          <Film size={16} />
                        </div>
                      ) : (
                        mediaPreviewUrl && (
                          <img
                            src={mediaPreviewUrl}
                            alt="Selected attachment"
                            className="w-10 h-10 rounded-lg object-cover shrink-0 border border-border"
                          />
                        )
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate max-w-[160px] sm:max-w-[220px]">
                          {selectedMedia.name}
                        </p>
                        <p className="text-[10px] text-text-muted">
                          {formatFileSize(selectedMedia.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMedia(null)}
                        className="p-1 rounded-lg text-text-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer shrink-0"
                        aria-label="Remove attachment"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  {location && (
                    <div className="inline-flex items-center gap-2 pl-2.5 pr-2 py-1.5 rounded-xl bg-secondary-soft border border-secondary/20 text-secondary">
                      <MapPin size={15} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold leading-tight">
                          Location attached
                        </p>
                        <p className="text-[10px] opacity-80 tabular-nums">
                          {Number(location.lat).toFixed(4)}, {Number(location.lng).toFixed(4)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLocation(null)}
                        className="p-1 rounded-lg hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer shrink-0"
                        aria-label="Remove location"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={onSendMessage} className="flex items-end gap-2">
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
                <div className="flex items-center gap-1 shrink-0 pb-0.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-10 h-10 rounded-xl border border-border bg-background hover:bg-surface-hover text-text-secondary hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer"
                    title="Attach photo or video"
                    aria-label="Attach photo or video"
                  >
                    <ImagePlus size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsLocationChoiceOpen(true)}
                    disabled={isSendingLocation}
                    className="w-10 h-10 rounded-xl border border-border bg-background hover:bg-surface-hover text-text-secondary hover:text-foreground disabled:opacity-50 inline-flex items-center justify-center transition-colors cursor-pointer"
                    title="Share location"
                    aria-label="Share location"
                  >
                    {isSendingLocation ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <MapPin size={18} />
                    )}
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={newMessage}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewMessage(val);
                    onTyping?.(val.trim().length > 0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder}
                  className="flex-1 min-h-[42px] max-h-[120px] resize-none bg-background text-foreground placeholder:text-text-muted border border-border rounded-xl px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-colors custom-scrollbar"
                />

                <Button
                  type="submit"
                  size="icon"
                  loading={sending}
                  disabled={!canSend}
                  className="w-10 h-10 shrink-0 rounded-xl"
                  aria-label="Send message"
                >
                  {!sending && <Send size={17} />}
                </Button>
              </form>

              <p className="hidden sm:block text-[10px] text-text-muted text-right">
                Press <kbd className="px-1 py-0.5 rounded bg-surface-subtle border border-border font-semibold">Enter</kbd> to send ·{" "}
                <kbd className="px-1 py-0.5 rounded bg-surface-subtle border border-border font-semibold">Shift + Enter</kbd> for a new line
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Image Lightbox */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImageUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <button
            type="button"
            onClick={() => setPreviewImageUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close preview"
          >
            <X size={20} />
          </button>
          <img
            src={previewImageUrl}
            alt="Full preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}

      {/* Location choice modal */}
      <Modal
        isOpen={isLocationChoiceOpen}
        onClose={() => setIsLocationChoiceOpen(false)}
        title="Share Location"
        description="Send your current GPS coordinates or drop a pin on the map."
        size="sm"
      >
        <div className="flex flex-col gap-2.5">
          <Button
            onClick={() => {
              onRequestCurrentLocation?.(() => setIsLocationChoiceOpen(false));
            }}
            loading={isSendingLocation}
          >
            <MapPin size={15} /> Send Current GPS Location
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setTempLocation(null);
              setIsLocationChoiceOpen(false);
              setIsLocationMapOpen(true);
            }}
          >
            Pick on Map
          </Button>
        </div>
      </Modal>

      {/* Map picker modal */}
      <Modal
        isOpen={isLocationMapOpen}
        onClose={() => setIsLocationMapOpen(false)}
        title="Select Location"
        description="Click anywhere on the map to place a pin."
      >
        <div className="space-y-4">
          <LocationPickerMap onLocationSelect={setTempLocation} />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={() => setIsLocationMapOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!tempLocation}
              onClick={() => {
                setLocation(tempLocation);
                setIsLocationMapOpen(false);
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
