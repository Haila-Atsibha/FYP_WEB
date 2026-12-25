"use client";

import React, { useState, useEffect, useContext } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Bell,
  Search,
  ArrowRight,
  Star,
  Users,
  Grid,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Clock,
  Compass,
} from "lucide-react";
import { AuthContext } from "../../../src/context/AuthContext";
import { useTranslation } from "../../../src/hooks/useTranslation";
import ProtectedRoute from "../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../src/components/DashboardLayout";
import PageHeader from "../../../src/components/PageHeader";
import StatCard from "../../../src/components/StatCard";
import Badge from "../../../src/components/Badge";
import Button from "../../../src/components/Button";
import Input, { Select, Textarea } from "../../../src/components/Input";
import Modal from "../../../src/components/Modal";
import EmptyState from "../../../src/components/EmptyState";
import { CardSkeleton, CategorySkeleton } from "../../../src/components/Skeleton";
import CategoryCard from "../../../src/components/CategoryCard";
import api from "../../../src/services/api";
import { useToast } from "../../../src/context/ToastContext";

export default function CustomerDashboard() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    stats: { active: 0, completed: 0, cancelled: 0, unread: 0 },
    categories: [],
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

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
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim().length > 1) {
        setIsSearching(true);
        try {
          const [resServices, resCats, resProv] = await Promise.all([
            api.get("/api/services", { params: { q: searchQuery } }).catch(() => ({ data: [] })),
            api.get("/api/categories", { params: { q: searchQuery } }).catch(() => ({ data: [] })),
            api.get("/api/providers", { params: { q: searchQuery } }).catch(() => ({ data: [] })),
          ]);

          const matchedCats = (resCats.data || []).map((c) => ({
            id: `cat_${c.id}`,
            title: c.name,
            type: "Category",
            originalId: c.id,
          }));
          const matchedProv = (resProv.data || []).map((p) => ({
            id: `prov_${p.id}`,
            title: p.name,
            type: "Provider",
            originalId: p.provider_profile_id || p.id,
          }));
          const matchedServ = (resServices.data || []).map((s) => ({
            id: `srv_${s.id}`,
            title: s.title,
            type: "Service",
            categoryName: s.category_name || s.category?.name,
            providerId: s.provider_id,
          }));

          setSuggestions([...matchedCats, ...matchedProv, ...matchedServ].slice(0, 8));
          setShowSuggestions(true);
        } catch (err) {
          console.error("Failed to fetch suggestions:", err);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/services?q=${encodeURIComponent(searchQuery)}`);
    } else {
      router.push("/services");
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsRes, categoriesRes] = await Promise.all([
          api.get("/api/customer/stats"),
          api.get("/api/categories").catch(() => ({ data: [] })),
        ]);
        setData({
          stats: statsRes.data || { active: 0, completed: 0, cancelled: 0, unread: 0 },
          categories: Array.isArray(categoriesRes.data) ? categoriesRes.data.slice(0, 6) : [],
        });
      } catch (err) {
        console.error("Marketplace Dashboard error:", err);
      } finally {
        setLoading(false);
      }
    };

    const fetchMyComplaints = async () => {
      try {
        const res = await api.get("/api/complaints/my");
        setMyComplaints(res.data || []);
      } catch (err) {
        console.error("Failed to fetch my complaints:", err);
      }
    };

    if (!authLoading && user) {
      fetchData();
      fetchMyComplaints();
    }
  }, [user, authLoading]);

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/api/complaints", complaintData);
      showToast(t("toast_complaint_success"), "success");
      setComplaintModalOpen(false);
      setComplaintData({ subject: "", description: "", priority: "medium" });
      const res = await api.get("/api/complaints/my");
      setMyComplaints(res.data || []);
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
      showToast(err.response?.data?.message || "Failed to submit rating", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProtectedRoute roles={["customer"]}>
      <DashboardLayout>
        <div className="space-y-8">
          <PageHeader
            title={`${t("welcome")}${user?.name?.split(" ")[0] || "Customer"}`}
            description={t("dashboard_subtitle")}
            actions={
              <Link href="/services">
                <Button variant="primary">
                  <Compass size={16} />
                  Browse Services
                </Button>
              </Link>
            }
          />

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="relative w-full max-w-2xl z-20">
            <div className="flex items-center bg-surface border border-border rounded-2xl p-1.5 shadow-[var(--card-shadow)] focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15 transition-all">
              <Search className="ml-3 w-4 h-4 text-text-muted shrink-0" />
              <input
                type="text"
                placeholder={t("search_placeholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="flex-1 bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-text-muted focus:outline-none"
              />
              <Button type="submit" size="sm">
                {t("search_button")}
              </Button>
            </div>

            {showSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-surface border border-border rounded-2xl shadow-[var(--popover-shadow)] overflow-hidden z-30">
                {isSearching ? (
                  <div className="p-4 text-center text-text-muted text-sm">Searching…</div>
                ) : suggestions.length > 0 ? (
                  <ul className="py-1.5 max-h-80 overflow-y-auto divide-y divide-border/50">
                    {suggestions.map((suggestion) => (
                      <li key={suggestion.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setShowSuggestions(false);
                            if (suggestion.type === "Category") {
                              router.push(`/services?category=${suggestion.originalId}`);
                            } else if (suggestion.type === "Provider") {
                              router.push(`/services/${suggestion.originalId}`);
                            } else {
                              router.push(`/services/${suggestion.providerId}`);
                            }
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-surface-hover text-foreground flex items-center gap-3 transition-colors cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg bg-primary-soft flex items-center justify-center shrink-0 text-primary">
                            {suggestion.type === "Category" ? (
                              <Grid size={15} />
                            ) : suggestion.type === "Provider" ? (
                              <Users size={15} />
                            ) : (
                              <Search size={15} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">{suggestion.title}</p>
                            <p className="text-xs text-text-muted">
                              {suggestion.type}
                              {suggestion.categoryName ? ` · ${suggestion.categoryName}` : ""}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-4 text-center text-text-muted text-sm">No results found</div>
                )}
              </div>
            )}
          </form>

          {/* KPI Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {loading ? (
              [...Array(4)].map((_, i) => <CardSkeleton key={i} />)
            ) : (
              <>
                <StatCard
                  label={t("stats_in_progress")}
                  value={data.stats.active ?? 0}
                  icon={<CalendarCheck />}
                  tone="accent"
                  href="/customer/bookings"
                />
                <StatCard
                  label={t("stats_completed")}
                  value={data.stats.completed ?? 0}
                  icon={<CheckCircle2 />}
                  tone="success"
                  href="/customer/bookings"
                />
                <StatCard
                  label="Cancelled"
                  value={data.stats.cancelled ?? 0}
                  icon={<XCircle />}
                  tone="danger"
                  href="/customer/bookings"
                />
                <StatCard
                  label={t("stats_notifications")}
                  value={data.stats.unread ?? 0}
                  icon={<Bell />}
                  tone="info"
                  href="/customer/notifications"
                  highlight={data.stats.unread > 0}
                />
              </>
            )}
          </div>

          {/* Categories Preview */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground">
                {t("service_categories")}
              </h2>
              <Link
                href="/services"
                className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
              >
                {t("explore_all")} <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {loading ? (
                [...Array(6)].map((_, i) => <CategorySkeleton key={i} />)
              ) : data.categories.length === 0 ? (
                <div className="col-span-full">
                  <EmptyState
                    icon={Grid}
                    title="No categories available"
                    description={t("no_categories")}
                  />
                </div>
              ) : (
                data.categories.map((cat) => <CategoryCard key={cat.id} category={cat} />)
              )}
            </div>
          </section>

          {/* Support & Feedback */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-warning-soft text-warning border border-warning/15 flex items-center justify-center shrink-0">
                  <AlertCircle size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold font-heading text-foreground">
                    {t("need_help")}
                  </h3>
                  <p className="text-sm text-text-muted mt-1 leading-relaxed">
                    {t("need_help_desc")}
                  </p>
                </div>
              </div>
              <Button variant="outline" onClick={() => setComplaintModalOpen(true)} className="w-full sm:w-fit">
                {t("report_complaint")}
              </Button>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-secondary-soft text-secondary border border-secondary/15 flex items-center justify-center shrink-0">
                  <Star size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold font-heading text-foreground">
                    {t("your_feedback")}
                  </h3>
                  <p className="text-sm text-text-muted mt-1 leading-relaxed">
                    {t("your_feedback_desc")}
                  </p>
                </div>
              </div>
              <Button variant="accent" onClick={() => setRatingModalOpen(true)} className="w-full sm:w-fit">
                {t("rate_platform")}
              </Button>
            </div>
          </section>

          {/* My Complaints History */}
          {myComplaints.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground">
                  {t("my_history")}
                </h2>
                <Link
                  href="/customer/complaints"
                  className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {myComplaints.slice(0, 6).map((complaint) => (
                  <button
                    type="button"
                    key={complaint.id}
                    onClick={() => {
                      setSelectedComplaint(complaint);
                      setViewComplaintModalOpen(true);
                    }}
                    className="text-left bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] hover:border-border-strong hover:shadow-[var(--card-shadow-hover)] transition-all cursor-pointer flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={complaint.status === "open" ? "info" : "success"} dot>
                        {complaint.status}
                      </Badge>
                      <span className="text-xs text-text-muted">
                        {new Date(complaint.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-foreground truncate">
                      {complaint.subject}
                    </h4>
                    <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                      {complaint.description}
                    </p>
                    {complaint.admin_reply && String(complaint.admin_reply).trim() !== "" && (
                      <div className="mt-auto pt-2 flex items-center gap-1.5 text-xs font-semibold text-secondary">
                        <CheckCircle2 size={13} />
                        {t("response_available")}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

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
                {isSubmitting ? t("btn_submitting") : t("btn_submit_complaint")}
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
              <p className="text-sm font-semibold text-foreground">{t("rate_question")}</p>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPlatformRating({ ...platformRating, rating: s })}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                      platformRating.rating >= s
                        ? "bg-amber-50 border-amber-300 text-amber-500 dark:bg-amber-500/15 dark:border-amber-500/40"
                        : "bg-surface border-border text-text-muted hover:border-border-strong"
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
                {isSubmitting ? t("btn_sending") : t("btn_submit_feedback")}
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
            <div className="space-y-5">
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
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  {t("your_subject")}
                </p>
                <p className="font-bold text-foreground">{selectedComplaint.subject}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted pt-2">
                  {t("your_message")}
                </p>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {selectedComplaint.description}
                </p>
              </div>

              {selectedComplaint.admin_reply &&
              String(selectedComplaint.admin_reply).trim() !== "" ? (
                <div className="bg-secondary-soft border border-secondary/20 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-secondary flex items-center gap-1.5">
                      <ShieldCheck size={14} /> {t("official_response")}
                    </span>
                    <span className="text-[11px] text-text-muted">
                      {selectedComplaint.replied_at
                        ? new Date(selectedComplaint.replied_at).toLocaleDateString()
                        : ""}
                    </span>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">
                    {selectedComplaint.admin_reply}
                  </p>
                </div>
              ) : (
                <div className="bg-surface-subtle border border-dashed border-border rounded-xl p-6 text-center">
                  <Clock className="w-7 h-7 text-text-muted mx-auto mb-2" />
                  <p className="text-sm font-semibold text-foreground">
                    {t("under_review")}
                  </p>
                  <p className="text-xs text-text-muted mt-1">{t("under_review_desc")}</p>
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
