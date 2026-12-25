"use client";

import React, { useState, useEffect, useContext } from "react";
import Link from "next/link";
import { AuthContext } from "../../../../src/context/AuthContext";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import { CardSkeleton } from "../../../../src/components/Skeleton";
import api from "../../../../src/services/api";
import {
  Calendar,
  Clock,
  CheckCircle2,
  User,
  Mail,
  Check,
  X,
  History,
  MessageSquare,
  Star,
} from "lucide-react";
import Button from "../../../../src/components/Button";
import { useToast } from "../../../../src/context/ToastContext";
import Badge from "../../../../src/components/Badge";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

export default function ProviderBookings() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");
  const { showToast } = useToast();

  useEffect(() => {
    if (!authLoading && user) {
      fetchBookings();
      api.put("/api/notifications/mark-type", { type: "booking" }).catch(() => {});
    }
  }, [user, authLoading]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/bookings/provider");
      setBookings(response.data || []);
    } catch (err) {
      console.error("Error fetching provider bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (bookingId, status) => {
    try {
      const response = await api.put(`/api/bookings/${bookingId}/status`, { status });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, ...response.data.booking } : b
        )
      );
      showToast(t("msg_success_status"), "success");
    } catch {
      showToast(t("msg_error_status"), "error");
    }
  };

  const activeBookings = bookings.filter((b) =>
    ["pending", "accepted"].includes(b.status)
  );
  const historicalBookings = bookings.filter((b) =>
    ["completed", "rejected", "cancelled"].includes(b.status)
  );
  const displayBookings =
    activeTab === "active" ? activeBookings : historicalBookings;

  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <div className="max-w-6xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/provider" },
              { label: "Bookings" },
            ]}
            title={t("manage_bookings_title")}
            description={t("manage_bookings_desc")}
          />

          {/* Tabs */}
          <div className="inline-flex p-1 bg-surface border border-border rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "active"
                  ? "bg-primary text-primary-foreground"
                  : "text-text-secondary hover:text-foreground hover:bg-surface-hover"
              }`}
            >
              <Clock size={15} />
              {t("tab_active")}
              {activeBookings.length > 0 && ` (${activeBookings.length})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "history"
                  ? "bg-primary text-primary-foreground"
                  : "text-text-secondary hover:text-foreground hover:bg-surface-hover"
              }`}
            >
              <History size={15} />
              {t("tab_history")}
            </button>
          </div>

          <div className="space-y-4">
            {loading ? (
              [...Array(3)].map((_, i) => <CardSkeleton key={i} />)
            ) : displayBookings.length === 0 ? (
              <EmptyState
                icon={activeTab === "active" ? Calendar : History}
                title={t("no_bookings")}
                description={
                  activeTab === "active"
                    ? t("no_active_bookings_desc")
                    : t("no_history_bookings_desc")
                }
              />
            ) : (
              displayBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onUpdateStatus={handleUpdateStatus}
                  t={t}
                />
              ))
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function BookingCard({ booking, onUpdateStatus, t }) {
  const isPending = booking.status === "pending";
  const isAccepted = booking.status === "accepted";

  const statusMeta = {
    pending: { variant: "warning", label: t("status_pending") },
    accepted: { variant: "info", label: t("status_in_progress") },
    completed: { variant: "success", label: t("status_completed") },
    rejected: { variant: "danger", label: t("status_rejected") },
    cancelled: { variant: "danger", label: t("status_cancelled") },
  }[booking.status] || { variant: "default", label: booking.status };

  return (
    <div className="bg-surface border border-border p-5 sm:p-6 rounded-2xl shadow-[var(--card-shadow)] flex flex-col lg:flex-row gap-6">
      <div className="flex-1 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={statusMeta.variant} dot>
            {statusMeta.label}
          </Badge>
          <span className="text-xs text-text-muted flex items-center gap-1.5">
            <Clock size={13} />
            {new Date(booking.created_at).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-bold font-heading text-foreground">
            {booking.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs sm:text-sm text-text-secondary">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <User size={14} className="text-secondary" />
              {booking.customer_name}
            </span>
            <span className="inline-flex items-center gap-1.5 text-text-muted">
              <Mail size={14} />
              {booking.customer_email}
            </span>
          </div>
        </div>

        <div className="p-3.5 bg-surface-subtle border border-border rounded-xl">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1">
            {t("job_description")}
          </p>
          <p className="text-sm text-text-secondary leading-relaxed">
            {booking.description || t("no_desc")}
          </p>
        </div>

        {booking.status === "completed" && booking.review_rating && (
          <div className="p-3.5 bg-warning-soft border border-warning/20 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-warning flex items-center gap-1.5">
                <Star size={13} className="fill-current" />
                {t("customer_rating")}
              </span>
              <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={13}
                    className={
                      i < booking.review_rating
                        ? "fill-amber-500 text-amber-500"
                        : "text-border-strong"
                    }
                  />
                ))}
              </div>
            </div>
            {booking.review_comment && (
              <p className="text-sm text-foreground italic">
                &ldquo;{booking.review_comment}&rdquo;
              </p>
            )}
          </div>
        )}
      </div>

      <div className="lg:w-60 flex flex-col justify-between gap-4 lg:border-l lg:border-border lg:pl-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-border shrink-0">
        <div className="lg:text-right">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
            {t("total_amount")}
          </p>
          <p className="text-xl sm:text-2xl font-bold font-heading text-foreground tabular-nums mt-0.5">
            {formatCurrency(booking.total_price)}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {isPending && (
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1"
                onClick={() => onUpdateStatus(booking.id, "accepted")}
              >
                <Check size={15} /> {t("btn_accept")}
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                className="flex-1"
                onClick={() => onUpdateStatus(booking.id, "rejected")}
              >
                <X size={15} /> {t("btn_reject")}
              </Button>
            </div>
          )}

          {isAccepted && (
            <>
              <Link href={`/chat/${booking.id}`} className="w-full">
                <Button variant="outline" size="sm" className="w-full">
                  <MessageSquare size={15} /> {t("btn_open_chat")}
                </Button>
              </Link>
              {!booking.provider_completed ? (
                <Button
                  variant="success"
                  size="sm"
                  className="w-full"
                  onClick={() => onUpdateStatus(booking.id, "completed")}
                >
                  <CheckCircle2 size={15} /> {t("btn_mark_completed")}
                </Button>
              ) : (
                <Badge variant="warning" dot className="justify-center py-1.5">
                  {t("waiting_customer_completion")}
                </Badge>
              )}
            </>
          )}

          {!isPending && !isAccepted && (
            <span className="text-center text-xs font-medium text-text-muted py-2 px-3 rounded-xl bg-surface-subtle border border-border">
              {t("btn_finalized")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
