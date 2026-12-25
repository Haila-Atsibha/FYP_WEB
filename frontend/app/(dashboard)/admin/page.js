"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Star,
  AlertCircle,
  Activity,
  Clock,
  ShieldCheck,
  CreditCard,
  ArrowRight,
  UserX,
  Shapes,
} from "lucide-react";
import ProtectedRoute from "../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../src/components/DashboardLayout";
import PageHeader from "../../../src/components/PageHeader";
import StatCard from "../../../src/components/StatCard";
import Badge from "../../../src/components/Badge";
import Button from "../../../src/components/Button";
import EmptyState from "../../../src/components/EmptyState";
import {
  TrendLineChart,
  CategoryDoughnutChart,
} from "../../../src/components/DashboardCharts";
import Skeleton, { CardSkeleton } from "../../../src/components/Skeleton";
import api from "../../../src/services/api";
import { useTranslation } from "../../../src/hooks/useTranslation";
import { formatCurrency } from "../../../src/utils/formatCurrency";

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subscriptions, setSubscriptions] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        const results = await Promise.allSettled([
          api.get("/api/admin/stats"),
          api.get("/api/admin/bookings"),
          api.get("/api/admin/categories"),
          api.get("/api/admin/subscriptions"),
          api.get("/api/admin/activity"),
        ]);

        if (results[0].status === "fulfilled") setStats(results[0].value.data);
        else setError(t("admin_error_fetch"));

        if (results[1].status === "fulfilled") setBookings(results[1].value.data || []);
        if (results[2].status === "fulfilled") setCategories(results[2].value.data || []);
        if (results[3].status === "fulfilled") setSubscriptions(results[3].value.data);
        if (results[4].status === "fulfilled") setActivity(results[4].value.data || []);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        setError(t("admin_error_fetch"));
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (!loading && error && !stats) {
    return (
      <ProtectedRoute roles={["admin"]}>
        <DashboardLayout>
          <EmptyState
            icon={AlertCircle}
            title={t("admin_error_loading")}
            description={error}
            action={
              <Button onClick={() => window.location.reload()}>
                {t("admin_retry")}
              </Button>
            }
          />
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            title={t("admin_system_overview")}
            description={t("admin_system_overview_desc")}
            actions={
              <Link href="/admin/reports">
                <Button variant="outline" size="sm">
                  View Executive Report
                  <ArrowRight size={14} />
                </Button>
              </Link>
            }
          />

          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {loading ? (
              [...Array(8)].map((_, i) => <CardSkeleton key={i} />)
            ) : (
              <>
                <StatCard
                  label={t("admin_total_users")}
                  value={stats?.totalUsers ?? 0}
                  icon={<Users />}
                  tone="primary"
                  href="/admin/users"
                />
                <StatCard
                  label={t("admin_total_bookings")}
                  value={stats?.totalBookings ?? 0}
                  icon={<ShoppingBag />}
                  tone="info"
                  href="/admin/bookings"
                />
                <StatCard
                  label={t("admin_active_bookings")}
                  value={stats?.activeBookings ?? 0}
                  icon={<Clock />}
                  tone="warning"
                  href="/admin/bookings"
                />
                <StatCard
                  label={t("admin_completed")}
                  value={stats?.completedBookings ?? 0}
                  icon={<CheckCircle2 />}
                  tone="success"
                  href="/admin/bookings"
                />
                <StatCard
                  label={t("admin_rejected")}
                  value={stats?.rejectedBookings ?? 0}
                  icon={<XCircle />}
                  tone="danger"
                />
                <StatCard
                  label={t("admin_booking_revenue")}
                  value={formatCurrency(stats?.totalRevenue ?? 0)}
                  icon={<TrendingUp />}
                  tone="success"
                />
                <StatCard
                  label={t("admin_sub_revenue")}
                  value={formatCurrency(stats?.subscriptionRevenue ?? 0)}
                  icon={<CreditCard />}
                  tone="accent"
                  href="/admin/subscriptions"
                />
                <StatCard
                  label={t("admin_avg_rating")}
                  value={
                    stats?.avgRating && !Number.isNaN(parseFloat(stats.avgRating))
                      ? `${parseFloat(stats.avgRating).toFixed(1)}/5`
                      : "N/A"
                  }
                  icon={<Star />}
                  tone="warning"
                />
              </>
            )}
          </div>

          {/* Analytics Charts */}
          {!loading && stats && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)]">
                <div className="mb-4">
                  <h2 className="text-base font-bold font-heading text-foreground">
                    Revenue Trend
                  </h2>
                  <p className="text-xs text-text-muted">Recent platform revenue activity</p>
                </div>
                <TrendLineChart
                  labels={stats.revenueData?.labels || []}
                  values={stats.revenueData?.values || []}
                  label="Revenue"
                />
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)]">
                <div className="mb-4">
                  <h2 className="text-base font-bold font-heading text-foreground">
                    Top Categories
                  </h2>
                  <p className="text-xs text-text-muted">Share by booking count</p>
                </div>
                <CategoryDoughnutChart
                  labels={stats.categoryData?.labels || []}
                  values={stats.categoryData?.values || []}
                />
              </div>
            </div>
          )}

          {/* Management Hub + Activity Feed */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NavHubCard
                title={t("sidebar_bookings")}
                description={t("admin_bookings_desc")}
                icon={<ShoppingBag size={18} />}
                href="/admin/bookings"
                stat={`${bookings.length} total`}
                tone="primary"
              />
              <NavHubCard
                title={t("admin_user_mgmt")}
                description={t("admin_user_mgmt_desc")}
                icon={<Users size={18} />}
                href="/admin/users"
                stat={`${stats?.totalUsers || 0} members`}
                tone="info"
              />
              <NavHubCard
                title={t("admin_verifications")}
                description={t("admin_verifications_desc")}
                icon={<ShieldCheck size={18} />}
                href="/admin/pending"
                stat={`${stats?.pendingVerifications || 0} pending`}
                tone="warning"
                urgent={(stats?.pendingVerifications || 0) > 0}
              />
              <NavHubCard
                title={t("sidebar_categories")}
                description={t("admin_categories_desc")}
                icon={<Shapes size={18} />}
                href="/admin/categories"
                stat={`${categories.length} active`}
                tone="accent"
              />
              <NavHubCard
                title={t("sidebar_complaints")}
                description={t("admin_complaints_desc")}
                icon={<AlertCircle size={18} />}
                href="/admin/complaints"
                stat={`${stats?.complaintsSummary?.open || 0} open`}
                tone="danger"
                urgent={(stats?.complaintsSummary?.highPriority || 0) > 0}
              />
              <NavHubCard
                title={t("sidebar_subscriptions")}
                description={t("admin_subscriptions_desc")}
                icon={<CreditCard size={18} />}
                href="/admin/subscriptions"
                stat={`${formatCurrency(subscriptions?.monthlyRevenue || 0)} monthly`}
                tone="success"
              />
              <NavHubCard
                title={t("admin_inactive_providers_title")}
                description={t("admin_inactive_providers_desc")}
                icon={<UserX size={18} />}
                href="/admin/inactive-providers"
                stat={`${stats?.inactiveSubscribers || 0} inactive`}
                tone="danger"
                className="sm:col-span-2"
              />
            </div>

            {/* Activity Feed */}
            <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <Activity size={17} className="text-secondary" />
                  {t("admin_recent_activities")}
                </h3>
                <Badge variant="success" dot>
                  {t("admin_live")}
                </Badge>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[420px] pr-1 custom-scrollbar flex-1">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-xl" />
                  ))
                ) : activity.length > 0 ? (
                  activity.map((act, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-surface-hover transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary font-bold text-xs flex items-center justify-center shrink-0">
                        {act.userName?.[0]?.toUpperCase() || "U"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm text-foreground leading-snug">
                          <span className="font-semibold">{act.userName}</span>{" "}
                          <span className="text-text-muted">{act.action}</span>
                        </p>
                        <p className="text-[11px] text-text-muted mt-0.5 flex items-center gap-1">
                          <Clock size={11} />
                          {act.time}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-text-muted text-center py-8">
                    No recent activity recorded.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

const TONE_MAP = {
  primary: "bg-primary-soft text-primary",
  accent: "bg-secondary-soft text-secondary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};

function NavHubCard({ title, description, icon, href, stat, tone = "primary", urgent, className = "" }) {
  return (
    <Link
      href={href}
      className={`group bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] hover:border-border-strong hover:shadow-[var(--card-shadow-hover)] transition-all flex flex-col justify-between gap-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONE_MAP[tone] || TONE_MAP.primary}`}>
          {icon}
        </div>
        {urgent && (
          <Badge variant="danger" dot>
            Action needed
          </Badge>
        )}
      </div>
      <div>
        <h3 className="text-base font-bold font-heading text-foreground group-hover:text-secondary transition-colors flex items-center justify-between gap-2">
          <span>{title}</span>
          <ArrowRight
            size={15}
            className="text-text-muted group-hover:text-secondary group-hover:translate-x-0.5 transition-all shrink-0"
          />
        </h3>
        <p className="text-xs text-text-muted mt-1 line-clamp-2 leading-relaxed">
          {description}
        </p>
      </div>
      <div className="pt-3 border-t border-border">
        <span className="text-xs font-semibold text-foreground">{stat}</span>
      </div>
    </Link>
  );
}
