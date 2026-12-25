"use client";

import React, { useState, useEffect, useContext } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  MapPin,
  Star,
  User,
  Briefcase,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  X,
  Check,
  Plus,
} from "lucide-react";
import ProtectedRoute from "../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../src/components/DashboardLayout";
import PageHeader from "../../../src/components/PageHeader";
import StatCard from "../../../src/components/StatCard";
import Badge from "../../../src/components/Badge";
import Button from "../../../src/components/Button";
import Input, { Select, Textarea } from "../../../src/components/Input";
import Modal from "../../../src/components/Modal";
import EmptyState from "../../../src/components/EmptyState";
import Skeleton, { CardSkeleton } from "../../../src/components/Skeleton";
import api from "../../../src/services/api";
import { useToast } from "../../../src/context/ToastContext";
import { AuthContext } from "../../../src/context/AuthContext";
import { useTranslation } from "../../../src/hooks/useTranslation";

export default function ProviderDashboard() {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showToast } = useToast();

  // Add Service Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newService, setNewService] = useState({
    category_id: "",
    title: "",
    description: "",
    price: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Complaint & Rating Modals
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [complaintData, setComplaintData] = useState({
    subject: "",
    description: "",
    priority: "medium",
  });
  const [platformRating, setPlatformRating] = useState({ rating: 5, feedback: "" });
  const [myComplaints, setMyComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [viewComplaintModalOpen, setViewComplaintModalOpen] = useState(false);

  useEffect(() => {
    const fetchProviderData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsRes, bookingsRes, servicesRes, categoriesRes, myComplaintsRes] =
          await Promise.all([
            api.get("/api/providers/stats"),
            api.get("/api/bookings/provider?status=pending"),
            api.get("/api/services/me"),
            api.get("/api/providers/my-categories"),
            api.get("/api/complaints/my").catch(() => ({ data: [] })),
          ]);

        setStats(statsRes.data);
        setBookings(bookingsRes.data || []);
        setServices(servicesRes.data || []);
        setCategories(categoriesRes.data || []);
        setMyComplaints(myComplaintsRes.data || []);
      } catch (err) {
        console.error("Provider dashboard load failed:", err);
        setError(t("provider_dashboard_load_error"));
      } finally {
        setLoading(false);
      }
    };

    fetchProviderData();
  }, []);

  const handleCreateService = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.post("/api/services", newService);
      setServices([res.data.service, ...services]);
      setIsModalOpen(false);
      setNewService({ category_id: "", title: "", description: "", price: "" });
      showToast(t("provider_service_created_success"), "success");
    } catch (err) {
      showToast(
        err.response?.data?.message || t("provider_service_created_error"),
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubscribe = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.post("/api/payments/subscribe", { amount: 200 });
      if (res.data?.checkout_url) {
        window.location.href = res.data.checkout_url;
      } else {
        showToast(t("provider_payment_init_error"), "error");
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || t("provider_payment_init_error"),
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookingAction = async (id, status) => {
    try {
      await api.put(`/api/bookings/${id}/status`, { status });
      setBookings((prev) => prev.filter((b) => b.id !== id));
      const statsRes = await api.get("/api/providers/stats");
      setStats(statsRes.data);
      showToast(t("provider_booking_status_success"), "success");
    } catch {
      showToast(t("provider_booking_status_error"), "error");
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/api/complaints", complaintData);
      showToast(t("toast_complaint_success"), "success");
      setComplaintModalOpen(false);
      setComplaintData({ subject: "", description: "", priority: "medium" });
      api.get("/api/complaints/my").then((res) => setMyComplaints(res.data || []));
    } catch (err) {
      showToast(err.response?.data?.message || t("toast_complaint_error"), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/api/ratings/platform", platformRating);
      showToast(t("toast_feedback_success"), "success");
      setRatingModalOpen(false);
      setPlatformRating({ rating: 5, feedback: "" });
    } catch (err) {
      showToast(
        err.response?.data?.message || t("provider_rating_submit_error"),
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (error) {
    return (
      <ProtectedRoute roles={["provider"]}>
        <DashboardLayout>
          <EmptyState
            icon={AlertCircle}
            title={t("provider_error_loading_dashboard")}
            description={error}
            action={
              <Button onClick={() => window.location.reload()}>
                {t("provider_retry")}
              </Button>
            }
          />
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            title={t("provider_dashboard_title")}
            description={`Manage requests, services, earnings, and verification status.`}
            actions={
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus size={16} />
                {t("provider_add_new_service")}
              </Button>
            }
          />

          {/* Provider Identity Banner */}
          <div className="bg-[#0f2a43] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative shrink-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-white/15 bg-white/10 flex items-center justify-center">
                  {user?.profile_image_url ? (
                    <img
                      src={user.profile_image_url}
                      alt={user?.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-8 h-8 text-white/70" />
                  )}
                </div>
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-emerald-500 border-2 border-[#0f2a43] flex items-center justify-center">
                  <ShieldCheck size={13} className="text-white" />
                </span>
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl sm:text-2xl font-bold font-heading truncate">
                    {t("welcome")}
                    {user?.name || t("auth_provider")}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-teal-200 text-xs font-semibold">
                    {t("provider_verified")}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} className="text-teal-300" />
                    {user?.location || t("provider_default_location_short")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star size={14} className="text-amber-400 fill-amber-400" />
                    <strong className="text-white">
                      {stats?.averageRating ? Number(stats.averageRating).toFixed(1) : "0.0"}
                    </strong>
                    <span>({stats?.totalReviews || 0} reviews)</span>
                  </span>
                </div>
              </div>
            </div>

            <Link href="/provider/profile" className="shrink-0">
              <Button
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
              >
                Manage Profile
              </Button>
            </Link>
          </div>

          {/* KPI Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {loading ? (
              [...Array(4)].map((_, i) => <CardSkeleton key={i} />)
            ) : (
              <>
                <StatCard
                  label={t("provider_pending_requests")}
                  value={stats?.pendingRequests ?? 0}
                  icon={<Clock />}
                  tone="warning"
                  href="/provider/bookings"
                />
                <StatCard
                  label={t("provider_active_bookings")}
                  value={stats?.activeBookings ?? 0}
                  icon={<Calendar />}
                  tone="info"
                  href="/provider/bookings"
                />
                <StatCard
                  label={t("provider_completed_jobs")}
                  value={stats?.completedJobs ?? 0}
                  icon={<CheckCircle2 />}
                  tone="success"
                  href="/provider/bookings"
                />
                <StatCard
                  label={t("provider_total_earnings")}
                  value={stats?.totalEarnings?.toLocaleString() || "0"}
                  unit="ETB"
                  icon={<DollarSign />}
                  tone="accent"
                  href="/provider/reports"
                />
              </>
            )}
          </div>

          {/* Subscription Status Card */}
          <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  stats?.subscriptionStatus === "active"
                    ? "bg-success-soft text-success"
                    : "bg-warning-soft text-warning"
                }`}
              >
                <ShieldCheck size={22} />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold font-heading text-foreground">
                    {t("provider_subscription_title")}
                  </h3>
                  <Badge
                    variant={stats?.subscriptionStatus === "active" ? "success" : "warning"}
                    dot
                  >
                    {stats?.subscriptionStatus || t("provider_inactive")}
                  </Badge>
                </div>
                <p className="text-sm text-text-muted max-w-xl">
                  {stats?.subscriptionStatus === "active" && stats?.subscriptionExpiry
                    ? `${t("provider_expires_on")} ${new Date(
                        stats.subscriptionExpiry
                      ).toLocaleDateString()}`
                    : t("provider_subscription_renew_hint")}
                </p>
              </div>
            </div>
            <Button
              onClick={handleSubscribe}
              loading={isSubmitting}
              variant={stats?.subscriptionStatus === "active" ? "outline" : "primary"}
              className="shrink-0"
            >
              {stats?.subscriptionStatus === "active"
                ? t("provider_renew_early")
                : t("provider_subscribe_now")}
            </Button>
          </div>

          {/* Main Grid: Incoming Requests + My Services */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Incoming Booking Requests */}
            <div className="xl:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                  <Calendar size={18} className="text-secondary" />
                  {t("provider_recent_requests")}
                </h3>
                <Link
                  href="/provider/bookings"
                  className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
                >
                  {t("provider_view_all")} <ChevronRight size={14} />
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...Array(2)].map((_, i) => (
                    <CardSkeleton key={i} />
                  ))}
                </div>
              ) : bookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {bookings.slice(0, 4).map((booking) => (
                    <BookingRequestCard
                      key={booking.id}
                      booking={booking}
                      onAccept={() => handleBookingAction(booking.id, "accepted")}
                      onReject={() => handleBookingAction(booking.id, "rejected")}
                      t={t}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Calendar}
                  title={t("provider_no_pending_requests")}
                  description={t("provider_no_pending_requests_desc")}
                />
              )}
            </div>

            {/* My Services */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
                  <Briefcase size={18} className="text-secondary" />
                  {t("provider_my_services")}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="p-1.5 rounded-lg text-secondary hover:bg-secondary-soft transition-colors cursor-pointer"
                  aria-label="Add service"
                >
                  <Plus size={18} />
                </button>
              </div>

              <div className="space-y-3">
                {loading ? (
                  [...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                  ))
                ) : services.length > 0 ? (
                  services.map((service) => (
                    <div
                      key={service.id}
                      className="bg-surface border border-border p-4 rounded-2xl shadow-[var(--card-shadow)] hover:border-border-strong transition-colors"
                    >
                      <div className="flex justify-between items-start gap-2 mb-1.5">
                        <Badge variant="accent" className="text-[11px]">
                          {service.category_name}
                        </Badge>
                        <span className="font-bold text-sm text-foreground tabular-nums shrink-0">
                          {service.price}{" "}
                          <span className="text-[11px] font-medium text-text-muted">ETB</span>
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-foreground">{service.title}</h4>
                      <p className="text-xs text-text-muted mt-1 line-clamp-1">
                        {service.description}
                      </p>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    icon={Briefcase}
                    title={t("provider_no_services")}
                    action={
                      <Button size="sm" onClick={() => setIsModalOpen(true)}>
                        <Plus size={14} /> {t("provider_add_first_service")}
                      </Button>
                    }
                  />
                )}
              </div>
            </div>
          </div>

          {/* Support & Feedback Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-warning-soft text-warning flex items-center justify-center shrink-0">
                  <AlertCircle size={19} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-foreground">
                    {t("provider_have_complaint")}
                  </h4>
                  <p className="text-xs text-text-muted truncate">
                    {t("provider_complaint_prompt")}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setComplaintModalOpen(true)}
              >
                {t("provider_report_issue")}
              </Button>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-secondary-soft text-secondary flex items-center justify-center shrink-0">
                  <Star size={19} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-foreground">
                    {t("rate_platform")}
                  </h4>
                  <p className="text-xs text-text-muted truncate">
                    {t("provider_rate_prompt")}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRatingModalOpen(true)}
              >
                {t("provider_give_feedback")}
              </Button>
            </div>
          </div>

          {/* My Tickets */}
          {myComplaints.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold font-heading text-foreground">
                {t("my_history")}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myComplaints.map((complaint) => (
                  <button
                    type="button"
                    key={complaint.id}
                    onClick={() => {
                      setSelectedComplaint(complaint);
                      setViewComplaintModalOpen(true);
                    }}
                    className="text-left bg-surface border border-border p-5 rounded-2xl shadow-[var(--card-shadow)] hover:border-border-strong transition-colors cursor-pointer space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant={complaint.status === "open" ? "info" : "success"} dot>
                        {complaint.status}
                      </Badge>
                      <span className="text-[11px] text-text-muted">
                        {new Date(complaint.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-foreground truncate">
                      {complaint.subject}
                    </h4>
                    <p className="text-xs text-text-muted line-clamp-2">
                      {complaint.description}
                    </p>
                    {complaint.admin_reply && String(complaint.admin_reply).trim() !== "" && (
                      <p className="text-xs font-semibold text-secondary flex items-center gap-1">
                        <CheckCircle2 size={13} /> {t("response_available")}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Add Service Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={t("provider_add_new_service")}
          description={t("provider_add_service_desc")}
        >
          <form onSubmit={handleCreateService} className="space-y-4">
            <Input
              label={t("provider_service_title")}
              placeholder={t("provider_service_title_placeholder")}
              required
              value={newService.title}
              onChange={(e) => setNewService({ ...newService, title: e.target.value })}
            />
            <Select
              label={t("provider_category")}
              required
              value={newService.category_id}
              onChange={(e) =>
                setNewService({ ...newService, category_id: e.target.value })
              }
            >
              <option value="">{t("provider_select_category")}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            <Input
              label={t("provider_base_price")}
              type="number"
              placeholder={t("provider_base_price_placeholder")}
              required
              value={newService.price}
              onChange={(e) => setNewService({ ...newService, price: e.target.value })}
            />
            <Textarea
              label={t("label_description")}
              placeholder={t("provider_service_desc_placeholder")}
              required
              value={newService.description}
              onChange={(e) =>
                setNewService({ ...newService, description: e.target.value })
              }
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                {t("btn_cancel")}
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {isSubmitting ? t("provider_creating") : t("provider_create_service")}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Complaint Modal */}
        <Modal
          isOpen={complaintModalOpen}
          onClose={() => setComplaintModalOpen(false)}
          title={t("submit_complaint_title")}
          description={t("submit_complaint_desc")}
        >
          <form onSubmit={handleSubmitComplaint} className="space-y-4">
            <Input
              label={t("label_subject")}
              placeholder={t("placeholder_subject")}
              required
              value={complaintData.subject}
              onChange={(e) =>
                setComplaintData({ ...complaintData, subject: e.target.value })
              }
            />
            <Select
              label={t("label_priority")}
              value={complaintData.priority}
              onChange={(e) =>
                setComplaintData({ ...complaintData, priority: e.target.value })
              }
            >
              <option value="low">{t("priority_low")}</option>
              <option value="medium">{t("priority_medium")}</option>
              <option value="high">{t("priority_high")}</option>
            </Select>
            <Textarea
              label={t("label_description")}
              placeholder={t("placeholder_description")}
              required
              value={complaintData.description}
              onChange={(e) =>
                setComplaintData({ ...complaintData, description: e.target.value })
              }
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setComplaintModalOpen(false)}
              >
                {t("btn_cancel")}
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {t("btn_submit_complaint")}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Platform Rating Modal */}
        <Modal
          isOpen={ratingModalOpen}
          onClose={() => setRatingModalOpen(false)}
          title={t("rate_title")}
          description={t("rate_subtitle")}
        >
          <form onSubmit={handleSubmitRating} className="space-y-5">
            <div className="space-y-3 text-center">
              <p className="text-sm font-semibold text-foreground">
                {t("provider_rate_question")}
              </p>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPlatformRating({ ...platformRating, rating: s })}
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                      platformRating.rating >= s
                        ? "bg-amber-50 border-amber-300 text-amber-500 dark:bg-amber-500/15 dark:border-amber-500/40"
                        : "bg-surface border-border text-text-muted"
                    }`}
                  >
                    <Star
                      size={20}
                      className={platformRating.rating >= s ? "fill-current" : ""}
                    />
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              label={t("label_feedback_optional")}
              placeholder={t("placeholder_feedback_optional")}
              value={platformRating.feedback}
              onChange={(e) =>
                setPlatformRating({ ...platformRating, feedback: e.target.value })
              }
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRatingModalOpen(false)}
              >
                {t("btn_skip")}
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {t("btn_submit_feedback")}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Complaint Detail Modal */}
        <Modal
          isOpen={viewComplaintModalOpen}
          onClose={() => {
            setViewComplaintModalOpen(false);
            setSelectedComplaint(null);
          }}
          title={t("ticket_review")}
        >
          {selectedComplaint && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge
                  variant={selectedComplaint.status === "open" ? "info" : "success"}
                  dot
                >
                  {selectedComplaint.status.toUpperCase()}
                </Badge>
                <span className="text-xs text-text-muted">
                  {new Date(selectedComplaint.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="bg-surface-subtle border border-border rounded-xl p-4 space-y-2">
                <p className="text-sm font-bold text-foreground">
                  {selectedComplaint.subject}
                </p>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {selectedComplaint.description}
                </p>
              </div>
              {selectedComplaint.admin_reply &&
              String(selectedComplaint.admin_reply).trim() !== "" ? (
                <div className="bg-secondary-soft border border-secondary/20 rounded-xl p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                    <ShieldCheck size={14} /> {t("official_response")}
                  </p>
                  <p className="text-sm text-foreground">{selectedComplaint.admin_reply}</p>
                </div>
              ) : (
                <div className="bg-surface-subtle border border-dashed border-border rounded-xl p-6 text-center text-sm text-text-muted">
                  {t("under_review_desc")}
                </div>
              )}
              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  onClick={() => setViewComplaintModalOpen(false)}
                >
                  {t("btn_close_review")}
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function BookingRequestCard({ booking, onAccept, onReject, t }) {
  return (
    <div className="bg-surface border border-border rounded-2xl shadow-[var(--card-shadow)] overflow-hidden flex flex-col">
      <div className="p-5 space-y-3.5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary font-bold text-sm flex items-center justify-center shrink-0">
              {booking.customer_name?.[0]?.toUpperCase() || "C"}
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-foreground truncate">
                {booking.customer_name || booking.customer}
              </h4>
              <Badge variant="warning" className="mt-0.5 text-[10px]">
                {t("status_pending")}
              </Badge>
            </div>
          </div>
          <span className="font-bold font-heading text-base text-foreground tabular-nums shrink-0">
            {booking.price}{" "}
            <span className="text-[10px] font-medium text-text-muted">ETB</span>
          </span>
        </div>

        <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
          {booking.description || t("no_desc")}
        </p>

        <div className="flex items-center gap-2 text-xs text-text-muted">
          <Calendar size={13} className="text-secondary shrink-0" />
          <span>
            {booking.booking_date
              ? new Date(booking.booking_date).toLocaleDateString()
              : "Flexible"}
            {booking.booking_time ? ` · ${booking.booking_time}` : ""}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 border-t border-border divide-x divide-border">
        <button
          type="button"
          onClick={onReject}
          className="py-2.5 text-xs font-semibold text-danger hover:bg-danger-soft transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <X size={14} /> {t("btn_reject")}
        </button>
        <button
          type="button"
          onClick={onAccept}
          className="py-2.5 text-xs font-semibold text-success hover:bg-success-soft transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Check size={14} /> {t("btn_accept")}
        </button>
      </div>
    </div>
  );
}
