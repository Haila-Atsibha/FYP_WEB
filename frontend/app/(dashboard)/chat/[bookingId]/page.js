"use client";

import { useState, useEffect, useContext, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Shield, MessageSquare } from "lucide-react";
import api from "../../../../src/services/api";
import { AuthContext } from "../../../../src/context/AuthContext";
import { useToast } from "../../../../src/context/ToastContext";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import Button from "../../../../src/components/Button";
import Badge from "../../../../src/components/Badge";
import EmptyState from "../../../../src/components/EmptyState";
import ChatThreadView, {
  normalizeChatMessage,
  formatBookingStatus,
} from "../../../../src/components/ChatThreadView";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

function getInitials(name) {
  if (!name) return "U";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ChatPage() {
  const { bookingId } = useParams();
  const { user } = useContext(AuthContext);
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isSendingLocation, setIsSendingLocation] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [error, setError] = useState("");

  const lastTypingPingRef = useRef(0);
  const typingStopTimerRef = useRef(null);

  const sendTypingSignal = (isTyping) => {
    if (!bookingId) return;
    api
      .post(`/api/messages/booking/${bookingId}/typing`, { isTyping }, { silent: true })
      .catch(() => {});
  };

  const handleTypingChange = (hasContent) => {
    if (!bookingId || chatLocked) return;
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    if (!hasContent) {
      lastTypingPingRef.current = 0;
      sendTypingSignal(false);
      return;
    }
    const now = Date.now();
    if (now - lastTypingPingRef.current > 2500) {
      lastTypingPingRef.current = now;
      sendTypingSignal(true);
    }
    typingStopTimerRef.current = setTimeout(() => {
      lastTypingPingRef.current = 0;
      sendTypingSignal(false);
    }, 3500);
  };

  useEffect(() => {
    if (!user || !bookingId) return;

    let active = true;

    const fetchBookingAndMessages = async () => {
      try {
        const [bookingRes, messagesRes] = await Promise.all([
          api.get(`/api/bookings/${bookingId}`),
          api.get(`/api/messages/booking/${bookingId}`),
        ]);
        if (!active) return;
        setBooking(bookingRes.data);
        setMessages(
          (messagesRes.data || []).map((m) => normalizeChatMessage(m))
        );
      } catch (e) {
        if (!active) return;
        setError(e.response?.data?.message || "Failed to load chat.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchBookingAndMessages();
    api
      .put(`/api/messages/booking/${bookingId}/read`, {}, { silent: true })
      .catch(() => {});
    api
      .put("/api/notifications/mark-type", { type: "message" }, { silent: true })
      .catch(() => {});

    const fetchTyping = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await api.get(`/api/messages/booking/${bookingId}/typing`, {
          silent: true,
        });
        if (active) setPartnerTyping(Boolean(res.data?.isTyping));
      } catch {
        if (active) setPartnerTyping(false);
      }
    };

    const interval = setInterval(async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await api.get(`/api/messages/booking/${bookingId}`, {
          silent: true,
        });
        if (active) {
          const normalized = (res.data || []).map((m) => normalizeChatMessage(m));
          setMessages(normalized);
          if (
            user?.id &&
            normalized.some((m) => m.sender_id !== user.id && m.is_read === false)
          ) {
            api
              .put(`/api/messages/booking/${bookingId}/read`, {}, { silent: true })
              .catch(() => {});
          }
        }
      } catch (e) {
        console.error("Polling error:", e);
      }
    }, 4000);

    const typingInterval = setInterval(fetchTyping, 2500);
    fetchTyping();

    const handleVisibility = async () => {
      if (document.hidden) return;
      fetchTyping();
      try {
        const res = await api.get(`/api/messages/booking/${bookingId}`, {
          silent: true,
        });
        if (active) {
          const normalized = (res.data || []).map((m) => normalizeChatMessage(m));
          setMessages(normalized);
          if (
            user?.id &&
            normalized.some((m) => m.sender_id !== user.id && m.is_read === false)
          ) {
            api
              .put(`/api/messages/booking/${bookingId}/read`, {}, { silent: true })
              .catch(() => {});
          }
        }
      } catch {
        // Ignore silent refresh error
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      clearInterval(interval);
      clearInterval(typingInterval);
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      sendTypingSignal(false);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [bookingId, user]);

  const bookingStatus = String(booking?.status || "").toLowerCase();
  const chatLocked =
    bookingStatus === "pending" ||
    bookingStatus === "rejected" ||
    bookingStatus === "cancelled";

  const lockedMessage =
    bookingStatus === "pending"
      ? "Messaging unlocks once this booking is accepted."
      : bookingStatus === "rejected"
        ? "This booking was declined, so messaging is closed."
        : "This booking was cancelled, so messaging is closed.";

  const handleSendMessage = async (e) => {
    e?.preventDefault?.();
    if ((!newMessage.trim() && !selectedMedia && !location) || sending || chatLocked) {
      return;
    }

    setSending(true);
    try {
      let res;
      if (selectedMedia || location) {
        const formData = new FormData();
        formData.append("booking_id", String(bookingId));
        if (newMessage.trim()) formData.append("content", newMessage.trim());
        if (selectedMedia) formData.append("media", selectedMedia);
        if (location) {
          formData.append("location_lat", String(location.lat));
          formData.append("location_lng", String(location.lng));
          formData.append("location_label", "Shared Location");
        }
        res = await api.post("/api/messages", formData);
      } else {
        res = await api.post("/api/messages", {
          booking_id: bookingId,
          content: newMessage.trim(),
        });
      }

      const normalized = normalizeChatMessage({
        ...res.data.messageObj,
        sender_name: user?.name,
        is_read: false,
      });
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      lastTypingPingRef.current = 0;
      setMessages((prev) => [...prev, normalized]);
      setNewMessage("");
      setSelectedMedia(null);
      setLocation(null);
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
    if (!navigator.geolocation) {
      showToast("Geolocation is not supported by your browser.", "warning");
      return;
    }
    setIsSendingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIsSendingLocation(false);
        onDone?.();
      },
      () => {
        setIsSendingLocation(false);
        showToast("Unable to access your current location.", "warning");
      }
    );
  };

  const backHref =
    user?.role === "provider"
      ? "/provider/bookings"
      : user?.role === "admin"
        ? "/admin/bookings"
        : "/customer/bookings";
  const inboxHref =
    user?.role === "provider" ? "/provider/messages" : "/customer/messages";
  const otherMemberName =
    user?.role === "customer" ? booking?.provider_name : booking?.customer_name;
  const statusMeta = formatBookingStatus(booking?.status);

  return (
    <ProtectedRoute roles={["customer", "provider", "admin"]}>
      <DashboardLayout>
        {loading ? (
          <div className="flex flex-col justify-center items-center h-[60vh] gap-3 text-sm text-text-muted">
            <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
            <span>Loading conversation…</span>
          </div>
        ) : error && !booking ? (
          <EmptyState
            icon={Shield}
            title="Access Restricted"
            description={error}
            action={
              <Link href={backHref}>
                <Button>Back to Bookings</Button>
              </Link>
            }
          />
        ) : (
          <div className="max-w-5xl mx-auto flex flex-col h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-7.5rem)] min-h-[480px] bg-surface border border-border rounded-2xl shadow-[var(--card-shadow)] overflow-hidden">
            {/* Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 bg-surface shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  href={backHref}
                  className="w-9 h-9 rounded-xl bg-surface-subtle border border-border flex items-center justify-center text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors shrink-0"
                  aria-label="Back to bookings"
                >
                  <ArrowLeft size={17} />
                </Link>
                <div className="w-10 h-10 rounded-full bg-primary-soft border border-border text-primary flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(otherMemberName)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-sm sm:text-base font-bold font-heading text-foreground truncate">
                      {otherMemberName || "Conversation"}
                    </h1>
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
                        {booking?.title || "Service Request"}
                        {booking?.total_price
                          ? ` · ${formatCurrency(booking.total_price)}`
                          : ""}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {user?.role !== "admin" && (
                <Link
                  href={inboxHref}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border bg-background hover:bg-surface-hover text-xs font-semibold text-text-secondary hover:text-foreground transition-colors shrink-0"
                >
                  <MessageSquare size={14} />
                  <span className="hidden sm:inline">All Messages</span>
                </Link>
              )}
            </div>

            <ChatThreadView
              messages={messages}
              currentUserId={user?.id}
              partnerName={otherMemberName}
              threadKey={String(bookingId)}
              loading={false}
              emptyTitle="Start the conversation"
              emptyDescription="Share job details, reference photos, or your location pin to coordinate smoothly."
              placeholder="Write a message..."
              chatLocked={chatLocked}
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
              sharedLocationLabel="Shared Location"
              contextBanner={
                <>
                  Conversation regarding{" "}
                  <strong className="text-foreground">
                    {booking?.title || "this booking"}
                  </strong>
                  . Share project details, photos, or location pins safely here.
                </>
              }
            />
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
