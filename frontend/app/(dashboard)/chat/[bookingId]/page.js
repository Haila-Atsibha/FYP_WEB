"use client";

import { useState, useEffect, useContext, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Send,
  ArrowLeft,
  Shield,
  Info,
  Paperclip,
  MapPin,
  X,
  Image as ImageIcon,
} from "lucide-react";
import api from "../../../../src/services/api";
import { AuthContext } from "../../../../src/context/AuthContext";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import Button from "../../../../src/components/Button";
import Badge from "../../../../src/components/Badge";
import Modal from "../../../../src/components/Modal";
import EmptyState from "../../../../src/components/EmptyState";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

const LocationPickerMap = dynamic(
  () => import("../../../../src/components/LocationPickerMap"),
  { ssr: false }
);

export default function ChatPage() {
  const { bookingId } = useParams();
  const { user } = useContext(AuthContext);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const [booking, setBooking] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [location, setLocation] = useState(null);
  const [isLocationChoiceModalOpen, setIsLocationChoiceModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [tempLocation, setTempLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBookingAndMessages = async () => {
      try {
        const [bookingRes, messagesRes] = await Promise.all([
          api.get(`/api/bookings/${bookingId}`),
          api.get(`/api/messages/booking/${bookingId}`),
        ]);
        setBooking(bookingRes.data);
        setMessages(messagesRes.data || []);
      } catch (e) {
        setError(e.response?.data?.message || "Failed to load chat.");
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchBookingAndMessages();
      api.put("/api/notifications/mark-type", { type: "message" }).catch(() => {});
      const interval = setInterval(async () => {
        if (typeof document !== "undefined" && document.hidden) return;
        try {
          const res = await api.get(`/api/messages/booking/${bookingId}`, {
            silent: true,
          });
          setMessages(res.data || []);
        } catch (e) {
          console.error("Polling error:", e);
        }
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [bookingId, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile && !location) || sending) return;

    setSending(true);
    const formData = new FormData();
    formData.append("booking_id", bookingId);
    if (newMessage.trim()) formData.append("content", newMessage.trim());
    if (selectedFile) formData.append("media", selectedFile);
    if (location) {
      formData.append("location_lat", String(location.lat));
      formData.append("location_lng", String(location.lng));
      formData.append("location_label", "Shared Location");
    }

    try {
      const res = await api.post("/api/messages", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessages([...messages, res.data.messageObj]);
      setNewMessage("");
      setSelectedFile(null);
      setLocation(null);
    } catch {
      setError("Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  const handleSendCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIsLocationChoiceModalOpen(false);
      },
      () => {}
    );
  };

  const backHref =
    user?.role === "provider" ? "/provider/bookings" : "/customer/bookings";
  const otherMemberName =
    user?.role === "customer" ? booking?.provider_name : booking?.customer_name;

  return (
    <ProtectedRoute roles={["customer", "provider", "admin"]}>
      <DashboardLayout>
        {loading ? (
          <div className="flex justify-center items-center h-[60vh]">
            <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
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
          <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-8rem)] min-h-[500px] bg-surface border border-border rounded-2xl shadow-[var(--card-shadow)] overflow-hidden">
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-border flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  href={backHref}
                  className="w-9 h-9 rounded-xl bg-surface-subtle border border-border flex items-center justify-center text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors shrink-0"
                >
                  <ArrowLeft size={17} />
                </Link>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-base font-bold font-heading text-foreground truncate">
                      {otherMemberName || "Conversation"}
                    </h1>
                    <Badge variant="success" dot>
                      Active
                    </Badge>
                  </div>
                  <p className="text-xs text-text-muted truncate">
                    {booking?.title || "Service Request"}
                    {booking?.total_price ? ` · ${formatCurrency(booking.total_price)}` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto bg-background p-4 sm:p-6 space-y-4 custom-scrollbar"
            >
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-surface border border-border text-xs text-text-muted max-w-lg mx-auto">
                <Info size={15} className="text-secondary shrink-0 mt-0.5" />
                <p>
                  Conversation regarding{" "}
                  <strong className="text-foreground">{booking?.title}</strong>. Share
                  project details, photos, or location safely here.
                </p>
              </div>

              {messages.map((msg, idx) => {
                const isMe = msg.sender_id === user?.id;
                return (
                  <div
                    key={msg.id || idx}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`flex gap-2.5 max-w-[82%] sm:max-w-[70%] ${
                        isMe ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold ${
                          isMe
                            ? "bg-primary text-primary-foreground"
                            : "bg-surface border border-border text-text-secondary"
                        }`}
                      >
                        {isMe ? "Me" : otherMemberName?.[0]?.toUpperCase() || "O"}
                      </div>
                      <div className="space-y-1 min-w-0">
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
                              alt="Shared"
                              className="max-w-[240px] rounded-xl mb-2 cursor-pointer"
                              onClick={() => window.open(msg.media_url, "_blank")}
                            />
                          )}
                          {msg.message_type === "video" && msg.media_url && (
                            <video
                              src={msg.media_url}
                              controls
                              className="max-w-[240px] rounded-xl mb-2"
                            />
                          )}
                          {msg.message_type === "location" && msg.location && (
                            <a
                              href={`https://maps.google.com/?q=${msg.location.lat},${msg.location.lng}`}
                              target="_blank"
                              rel="noreferrer"
                              className={`mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold underline ${
                                isMe ? "text-teal-200" : "text-secondary"
                              }`}
                            >
                              <MapPin size={14} /> View Map Location
                            </a>
                          )}
                          {msg.message || msg.content}
                        </div>
                        <p
                          className={`text-[10px] text-text-muted ${
                            isMe ? "text-right" : "text-left"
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
              })}
            </div>

            {/* Composer */}
            <div className="p-3.5 sm:p-4 border-t border-border bg-surface shrink-0 space-y-2">
              {(selectedFile || location) && (
                <div className="flex flex-wrap gap-2">
                  {selectedFile && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary-soft text-secondary text-xs font-semibold">
                      <ImageIcon size={13} /> {selectedFile.name}
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className="cursor-pointer hover:text-danger"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  )}
                  {location && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary-soft text-secondary text-xs font-semibold">
                      <MapPin size={13} /> Location ready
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

              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <input
                  type="file"
                  className="hidden"
                  ref={fileInputRef}
                  accept="image/*,video/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setSelectedFile(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2.5 rounded-xl border border-border text-text-secondary hover:bg-surface-hover cursor-pointer"
                  aria-label="Attach file"
                >
                  <Paperclip size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsLocationChoiceModalOpen(true)}
                  className="p-2.5 rounded-xl border border-border text-text-secondary hover:bg-surface-hover cursor-pointer"
                  aria-label="Share location"
                >
                  <MapPin size={17} />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message here…"
                  className="flex-1 bg-background border border-border text-foreground rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={(!newMessage.trim() && !selectedFile && !location) || sending}
                  loading={sending}
                  aria-label="Send message"
                >
                  {!sending && <Send size={17} />}
                </Button>
              </form>
            </div>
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
            <Button onClick={handleSendCurrentLocation}>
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
      </DashboardLayout>
    </ProtectedRoute>
  );
}
