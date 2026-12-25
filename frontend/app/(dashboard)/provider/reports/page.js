"use client";

import React, { useState, useEffect } from "react";
import { Printer, Star, CheckCircle2, Briefcase, AlertCircle } from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import { MetricBarChart } from "../../../../src/components/DashboardCharts";
import api from "../../../../src/services/api";
import Button from "../../../../src/components/Button";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function ProviderReports() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [providerName, setProviderName] = useState("");

  useEffect(() => {
    const fetchReportData = async () => {
      setLoading(true);
      try {
        const [statsRes, profileRes] = await Promise.all([
          api.get("/api/providers/stats"),
          api.get("/api/providers/profile/me"),
        ]);
        setStats(statsRes.data);
        setProviderName(
          profileRes.data?.name ||
            profileRes.data?.profile?.name ||
            profileRes.data?.user?.name ||
            "Provider"
        );
      } catch {
        setError("Failed to load report data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchReportData();
  }, []);

  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="print:hidden">
            <PageHeader
              breadcrumbs={[
                { label: "Dashboard", href: "/provider" },
                { label: "Reports" },
              ]}
              title={t("provider_my_reports")}
              description={t("provider_reports_desc")}
              actions={
                <Button onClick={() => window.print()}>
                  <Printer size={16} />
                  {t("btn_print_export")}
                </Button>
              }
            />
          </div>

          {loading && (
            <div className="py-20 flex flex-col items-center justify-center bg-surface border border-border rounded-2xl gap-3">
              <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
              <p className="text-sm text-text-muted">{t("provider_compiling_report")}</p>
            </div>
          )}

          {error && (
            <EmptyState
              icon={AlertCircle}
              title="Unable to load report"
              description={error}
            />
          )}

          {!loading && !error && stats && (
            <div className="bg-surface border border-border print:border-none rounded-2xl p-6 sm:p-8 shadow-[var(--card-shadow)] print:shadow-none print:p-0 space-y-8">
              <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold font-heading text-foreground print:text-black">
                    Quick<span className="text-secondary">Serve</span>
                  </h2>
                  <p className="text-sm text-text-muted print:text-gray-600 mt-0.5">
                    {t("provider_performance_report")}
                  </p>
                  <p className="text-base font-bold text-primary mt-2">{providerName}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted print:text-gray-500">
                    {t("provider_generated_on")}
                  </p>
                  <p className="text-sm font-bold text-foreground print:text-black mt-0.5">
                    {today}
                  </p>
                </div>
              </div>

              {/* Financial & Rating Overview */}
              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <Star size={17} className="text-secondary" />
                  {t("provider_performance_summary")}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <MetricBox
                    title={t("provider_total_earnings")}
                    value={`${Number(stats.totalEarnings || 0).toLocaleString()} ETB`}
                  />
                  <MetricBox
                    title={t("provider_average_rating")}
                    value={`${Number(stats.averageRating || 0).toFixed(1)} / 5.0`}
                  />
                  <MetricBox
                    title={t("provider_total_reviews")}
                    value={stats.totalReviews ?? 0}
                  />
                  <MetricBox
                    title={t("provider_total_customers")}
                    value={stats.totalCustomers ?? 0}
                  />
                </div>
              </section>

              {/* Booking Analytics */}
              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <Briefcase size={17} className="text-secondary" />
                  {t("provider_booking_analytics")}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <MetricBox
                    title={t("provider_total_bookings")}
                    value={stats.totalBookings ?? 0}
                  />
                  <MetricBox
                    title={t("provider_completed_jobs")}
                    value={stats.completedJobs ?? 0}
                  />
                  <MetricBox
                    title={t("provider_active_bookings")}
                    value={stats.activeBookings ?? 0}
                  />
                  <MetricBox
                    title={t("provider_pending_requests")}
                    value={stats.pendingRequests ?? 0}
                  />
                  <MetricBox
                    title={t("provider_cancelled_rejected")}
                    value={stats.cancelledBookings ?? 0}
                  />
                  <MetricBox
                    title={t("provider_services_offered")}
                    value={stats.totalServices ?? 0}
                  />
                </div>
                <div className="bg-background border border-border rounded-xl p-5 print:hidden">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-4">
                    Booking distribution
                  </p>
                  <MetricBarChart
                    labels={["Completed", "Active", "Pending", "Cancelled/Rejected"]}
                    values={[
                      stats.completedJobs ?? 0,
                      stats.activeBookings ?? 0,
                      stats.pendingRequests ?? 0,
                      stats.cancelledBookings ?? 0,
                    ]}
                    label="Bookings"
                    color="#0d9488"
                  />
                </div>
              </section>

              {/* Subscription Info */}
              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-secondary" />
                  {t("provider_subscription_payments")}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <MetricBox
                    title={t("provider_total_sub_payments")}
                    value={stats.subscriptionPaymentsCount ?? 0}
                  />
                  <MetricBox
                    title={t("provider_total_amount_paid")}
                    value={`${Number(stats.subscriptionPaymentsTotal || 0).toLocaleString()} ETB`}
                  />
                </div>
                <div className="p-4 border border-border rounded-xl flex justify-between items-center bg-surface-subtle">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      {t("provider_subscription_status")}
                    </p>
                    <p className="text-sm font-bold text-foreground capitalize mt-0.5">
                      {stats.subscriptionStatus || "N/A"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      {t("provider_valid_until")}
                    </p>
                    <p className="text-sm font-bold text-foreground mt-0.5">
                      {stats.subscriptionExpiry
                        ? new Date(stats.subscriptionExpiry).toLocaleDateString()
                        : "N/A"}
                    </p>
                  </div>
                </div>
              </section>

              <div className="pt-6 border-t border-border flex flex-col sm:flex-row justify-between gap-2 text-xs text-text-muted">
                <span>{t("provider_end_of_report")}</span>
                <span>{t("provider_portal_footer")}</span>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function MetricBox({ title, value }) {
  return (
    <div className="p-4 bg-surface-subtle border border-border rounded-xl">
      <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
        {title}
      </p>
      <p className="text-xl sm:text-2xl font-bold font-heading text-foreground mt-1 tabular-nums">
        {value}
      </p>
    </div>
  );
}
