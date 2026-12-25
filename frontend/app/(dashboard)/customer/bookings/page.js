"use client";

import React, { useState, useEffect, useContext } from "react";
import Link from "next/link";
import {
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  MessageSquare,
  Star,
  ShoppingBag,
  Briefcase,
  AlertTriangle,
  Compass,
} from "lucide-react";
import { AuthContext } from "../../../../src/context/AuthContext";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import Input, { Textarea } from "../../../../src/components/Input";
import Modal from "../../../../src/components/Modal";
import ConfirmDialog from "../../../../src/components/ConfirmDialog";
import EmptyState from "../../../../src/components/EmptyState";
import { CardSkeleton } from "../../../../src/components/Skeleton";
import api from "../../../../src/services/api";
import { useToast } from "../../../../src/context/ToastContext";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

export default function BookingsPage() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const { showToast } = useToast();

  // Review Modal
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Complaint Modal
  const [isComplaintModalOpen, setIsComplaintModalOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState("");
  const [complaintDescription, setComplaintDescription] = useState("");
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState(false);

  const fetchBookings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await api.get("/api/bookings/my");
      setBookings(response.data || []);
    } catch (err) {
      console.error("Error fetching bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchBookings();
      api.put("/api/notifications/mark-type", { type: "booking" }).catch(() => {});
    }
  }, [user, authLoading]);

  const handleCancelBooking = async () => {
    const id = confirmCancelId;
    if (!id) return;
    setCancellingId(id);
    try {
      await api.put(`/api/bookings/${id}/status`, { status: "cancelled" });
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))
      );
      showToast(t("msg_cancel_success"), "success");
      setConfirmCancelId(null);
    } catch (err) {
      showToast(err.response?.data?.message || t("msg_cancel_error"), "error");
    } finally {
      setCancellingId(null);
    }
  };

  const handleCompleteBooking = async (id) => {
    try {
      const response = await api.put(`/api/bookings/${id}/status`, {
        status: "completed",
      });
      const updatedBooking = response.data.booking;
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, ...updatedBooking } : b))
      );
      showToast(t("msg_success_status"), "success");
      if (updatedBooking.status === "completed" && !updatedBooking.is_reviewed) {
        handleOpenReviewModal(updatedBooking);
      }
    } catch (err) {
      showToast(err.response?.data?.message || t("msg_error_status"), "error");
    }
  };

  const handleOpenReviewModal = (booking) => {
    setSelectedBooking(booking);
    setRating(5);
    setComment("");
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setIsSubmittingReview(true);
    try {
      await api.post("/api/reviews", {
        booking_id: selectedBooking.id,
        rating,
        comment,
      });
      setIsReviewModalOpen(false);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === selectedBooking.id ? { ...b, is_reviewed: true } : b
        )
      );
      showToast(t("review_submit_success"), "success");
    } catch (err) {
      showToast(err.response?.data?.message || t("review_submit_error"), "error");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleOpenComplaintModal = (booking) => {
    setSelectedBooking(booking);
    setComplaintSubject("");
    setComplaintDescription("");
    setIsComplaintModalOpen(true);
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setIsSubmittingComplaint(true);
    try {
      await api.post("/api/complaints", {
        booking_id: selectedBooking.id,
        provider_id: selectedBooking.provider_user_id,
        subject: complaintSubject,
        description: complaintDescription,
        priority: "high",
      });
      setIsComplaintModalOpen(false);
      showToast("Dispute filed successfully. An admin will review it shortly.", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to file dispute", "error");
    } finally {
      setIsSubmittingComplaint(false);
    }
  };

  const activeBookings = bookings.filter((b) =>
    ["pending", "accepted"].includes(b.status)
  );
  const historyBookings = bookings.filter((b) =>
    ["completed", "rejected", "cancelled"].includes(b.status)
  );
  const displayBookings = activeTab === "active" ? activeBookings : historyBookings;

  return (
    <ProtectedRoute roles={["customer"]}>
      <DashboardLayout>
        <div className="max-w-5xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/customer" },
              { label: "Bookings" },
            ]}
            title={t("customer_orders_title")}
            description={t("customer_orders_subtitle")}
            actions={
              <Button variant="outline" size="sm" onClick={fetchBookings}>
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                {t("btn_refresh_status")}
              </Button>
            }
          />

          {/* Tabs */}
          <div className="inline-flex p-1 bg-surface border border-border rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "active"
                  ? "bg-primary text-primary-foreground"
                  : "text-text-secondary hover:text-foreground hover:bg-surface-hover"
              }`}
            >
              {t("tab_active_orders")}
              {activeBookings.length > 0 && ` (${activeBookings.length})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "history"
                  ? "bg-primary text-primary-foreground"
                  : "text-text-secondary hover:text-foreground hover:bg-surface-hover"
              }`}
            >
              {t("tab_order_history")}
              {historyBookings.length > 0 && ` (${historyBookings.length})`}
            </button>
          </div>

          {/* Bookings List */}
          <div className="space-y-4">
            {loading ? (
              [...Array(3)].map((_, i) => <CardSkeleton key={i} />)
            ) : displayBookings.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title={
                  activeTab === "active"
                    ? t("no_active_orders")
                    : t("no_history_orders")
                }
                description={
                  activeTab === "active"
                    ? t("no_active_orders_desc")
                    : t("no_history_orders_desc")
                }
                action={
                  <Link href="/services">
                    <Button variant="primary">
                      <Compass size={15} />
                      Browse Services
                    </Button>
                  </Link>
                }
              />
            ) : (
              displayBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onCancel={() => setConfirmCancelId(booking.id)}
                  onComplete={() => handleCompleteBooking(booking.id)}
                  onReview={() => handleOpenReviewModal(booking)}
                  onComplain={() => handleOpenComplaintModal(booking)}
                  isCancelling={cancellingId === booking.id}
                />
              ))
            )}
          </div>
        </div>

        <ConfirmDialog
          isOpen={!!confirmCancelId}
          onClose={() => setConfirmCancelId(null)}
          onConfirm={handleCancelBooking}
          loading={!!cancellingId}
          title="Cancel this booking?"
          description="This booking request will be cancelled and the provider will be notified."
          confirmLabel="Yes, Cancel Booking"
        />

        {/* Review Modal */}
        <Modal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          title="Rate your service"
          description={`How was your experience with ${selectedBooking?.provider_name || "this provider"}?`}
        >
          <form onSubmit={handleSubmitReview} className="space-y-5">
            <div className="flex justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    star <= rating
                      ? "bg-amber-50 border-amber-300 text-amber-500 dark:bg-amber-500/15 dark:border-amber-500/40"
                      : "bg-surface border-border text-text-muted"
                  }`}
                >
                  <Star size={20} className={star <= rating ? "fill-current" : ""} />
                </button>
              ))}
            </div>
            <Textarea
              label={t("label_feedback")}
              placeholder={t("placeholder_feedback")}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsReviewModalOpen(false)}
              >
                {t("btn_cancel")}
              </Button>
              <Button type="submit" loading={isSubmittingReview}>
                {t("btn_submit_review")}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Dispute Modal */}
        <Modal
          isOpen={isComplaintModalOpen}
          onClose={() => setIsComplaintModalOpen(false)}
          title="Report an issue"
          description="File a dispute regarding this booking. An administrator will review and respond."
        >
          <form onSubmit={handleSubmitComplaint} className="space-y-4">
            <Input
              label="Subject"
              placeholder="e.g. Service not completed as agreed"
              required
              value={complaintSubject}
              onChange={(e) => setComplaintSubject(e.target.value)}
            />
            <Textarea
              label="Description"
              placeholder="Please share details about what happened…"
              required
              value={complaintDescription}
              onChange={(e) => setComplaintDescription(e.target.value)}
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsComplaintModalOpen(false)}
              >
                {t("btn_cancel")}
              </Button>
              <Button type="submit" variant="danger" loading={isSubmittingComplaint}>
                Submit Dispute
              </Button>
            </div>
          </form>
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

const STATUS_META = {
  pending: { label: "Pending Approval", variant: "warning", step: 1 },
  accepted: { label: "In Progress", variant: "info", step: 2 },
  completed: { label: "Completed", variant: "success", step: 3 },
  rejected: { label: "Declined", variant: "danger", step: -1 },
  cancelled: { label: "Cancelled", variant: "danger", step: -1 },
};

function BookingCard({ booking, onCancel, onComplete, onReview, onComplain, isCancelling }) {
  const meta = STATUS_META[booking.status] || {
    label: booking.status,
    variant: "default",
    step: 0,
  };
  const step = meta.step;

  const progressSteps = [
    { num: 1, label: "Requested", icon: Clock },
    { num: 2, label: "In Progress", icon: Briefcase },
    { num: 3, label: "Completed", icon: CheckCircle2 },
  ];

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <Badge variant={meta.variant} dot>
              {meta.label}
            </Badge>
            <span className="text-xs text-text-muted">
              {booking.created_at
                ? new Date(booking.created_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : ""}
            </span>
          </div>
          <h3 className="text-lg font-bold font-heading text-foreground">
            {booking.title}
          </h3>
          <p className="text-sm text-text-muted">
            Provider:{" "}
            <span className="font-semibold text-foreground">
              {booking.provider_name || "Service Provider"}
            </span>
          </p>
          {booking.description && (
            <p className="text-sm text-text-secondary bg-surface-subtle border border-border rounded-xl px-3.5 py-2.5 mt-2">
              {booking.description}
            </p>
          )}
        </div>

        <div className="sm:text-right shrink-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Total Price
          </p>
          <p className="text-xl sm:text-2xl font-bold font-heading text-foreground tabular-nums">
            {formatCurrency(booking.total_price)}
          </p>
        </div>
      </div>

      {/* Progress Indicator */}
      {step > 0 && (
        <div className="py-4 border-y border-border">
          <div className="grid grid-cols-3 gap-2 relative">
            <div className="absolute top-4 left-[16.6%] right-[16.6%] h-0.5 bg-border -z-0">
              <div
                className="h-full bg-secondary transition-all duration-300"
                style={{ width: step === 1 ? "0%" : step === 2 ? "50%" : "100%" }}
              />
            </div>
            {progressSteps.map((s) => {
              const Icon = s.icon;
              const reached = step >= s.num;
              return (
                <div key={s.num} className="relative z-10 flex flex-col items-center gap-1.5 text-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                      reached
                        ? "bg-secondary border-secondary text-white"
                        : "bg-surface border-border text-text-muted"
                    }`}
                  >
                    <Icon size={14} />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      reached ? "text-foreground" : "text-text-muted"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {step === -1 && (
        <div className="py-3 px-4 rounded-xl bg-danger-soft border border-danger/15 flex items-center gap-2.5 text-sm text-danger font-medium">
          <XCircle size={17} className="shrink-0" />
          <span>
            This booking was {booking.status === "cancelled" ? "cancelled" : "declined"} and is no longer active.
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {(step === 2 || step === 3) && (
          <Button variant="ghost" size="sm" onClick={onComplain}>
            <AlertTriangle size={14} />
            Report Issue
          </Button>
        )}
        {booking.status === "pending" && (
          <Button
            variant="danger-outline"
            size="sm"
            onClick={onCancel}
            loading={isCancelling}
          >
            Cancel Booking
          </Button>
        )}
        {booking.status === "accepted" && (
          <>
            <Link href={`/chat/${booking.id}`}>
              <Button variant="outline" size="sm">
                <MessageSquare size={15} />
                Message Provider
              </Button>
            </Link>
            {!booking.customer_completed ? (
              <Button variant="success" size="sm" onClick={onComplete}>
                <CheckCircle2 size={15} />
                Mark Completed
              </Button>
            ) : (
              <Badge variant="warning" dot>
                Waiting for provider confirmation
              </Badge>
            )}
          </>
        )}
        {booking.status === "completed" && !booking.is_reviewed && (
          <Button variant="accent" size="sm" onClick={onReview}>
            <Star size={14} />
            Rate Service
          </Button>
        )}
        {booking.status === "completed" && booking.is_reviewed && (
          <Badge variant="success" dot>
            Reviewed
          </Badge>
        )}
      </div>
    </div>
  );
}
