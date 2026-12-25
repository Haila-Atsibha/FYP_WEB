"use client";

import React, { useState, useEffect } from "react";
import { Printer, DollarSign, Users, CheckCircle2, Activity, AlertCircle } from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import { MetricBarChart, TrendLineChart } from "../../../../src/components/DashboardCharts";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import Button from "../../../../src/components/Button";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

export default function AdminReports() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReportData = async () => {
      setLoading(true);
      try {
        const statsRes = await api.get("/api/admin/stats");
        setStats(statsRes.data);
      } catch {
        setError(t("admin_reports_fetch_error"));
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
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="print:hidden">
            <PageHeader
              breadcrumbs={[
                { label: "Admin", href: "/admin" },
                { label: "Reports" },
              ]}
              title={t("admin_reports_title")}
              description={t("admin_reports_desc")}
              actions={
                <Button onClick={() => window.print()}>
                  <Printer size={16} />
                  {t("admin_reports_print_btn")}
                </Button>
              }
            />
          </div>

          {loading && (
            <div className="py-20 flex flex-col items-center justify-center bg-surface border border-border rounded-2xl gap-3">
              <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
              <p className="text-sm text-text-muted">{t("admin_reports_compiling")}</p>
            </div>
          )}

          {error && (
            <EmptyState icon={AlertCircle} title="Error loading report" description={error} />
          )}

          {!loading && !error && stats && (
            <div className="bg-surface border border-border print:border-none rounded-2xl p-6 sm:p-8 shadow-[var(--card-shadow)] print:shadow-none print:p-0 space-y-8">
              <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold font-heading text-foreground print:text-black">
                    Quick<span className="text-secondary">Serve</span>
                  </h2>
                  <p className="text-sm text-text-muted print:text-gray-600 mt-0.5">
                    {t("admin_reports_exec_title")}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {t("admin_reports_generated_on")}
                  </p>
                  <p className="text-sm font-bold text-foreground print:text-black mt-0.5">
                    {today}
                  </p>
                </div>
              </div>

              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <DollarSign size={17} className="text-secondary" />
                  {t("admin_reports_finance_title")}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ReportMetricBox
                    title={t("admin_reports_total_rev")}
                    value={formatCurrency(stats.totalRevenue ?? 0)}
                  />
                  <ReportMetricBox
                    title={t("admin_reports_sub_rev")}
                    value={formatCurrency(stats.subscriptionRevenue ?? 0)}
                  />
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <Activity size={17} className="text-secondary" />
                  {t("admin_reports_engagement_title")}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <ReportMetricBox title={t("admin_reports_total_users")} value={stats.totalUsers ?? 0} />
                  <ReportMetricBox title={t("admin_reports_total_bookings")} value={stats.totalBookings ?? 0} />
                  <ReportMetricBox title={t("admin_reports_completed_jobs")} value={stats.completedBookings ?? 0} />
                  <ReportMetricBox title={t("admin_reports_active_bookings")} value={stats.activeBookings ?? 0} />
                  <ReportMetricBox title={t("admin_reports_rejected_bookings")} value={stats.rejectedBookings ?? 0} />
                  <ReportMetricBox title={t("admin_reports_avg_rating")} value={stats.avgRating ?? "N/A"} />
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <Users size={17} className="text-secondary" />
                  {t("admin_reports_users_subs_title")}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <ReportMetricBox title={t("admin_reports_active_subs")} value={stats.activeSubscribers ?? 0} />
                  <ReportMetricBox title={t("admin_reports_inactive_subs")} value={stats.inactiveSubscribers ?? 0} />
                  <ReportMetricBox title={t("admin_reports_pending_verifications")} value={stats.pendingVerifications ?? 0} />
                </div>
              </section>

              <section className="space-y-4">
                <h3 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-secondary" />
                  {t("admin_reports_ops_support_title")}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <ReportMetricBox title={t("admin_reports_total_complaints")} value={stats.complaintsSummary?.total || 0} />
                  <ReportMetricBox title={t("admin_reports_open_complaints")} value={stats.complaintsSummary?.open || 0} />
                  <ReportMetricBox title={t("admin_reports_high_priority")} value={stats.complaintsSummary?.highPriority || 0} />
                </div>
              </section>

              {/* Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:hidden">
                <div className="bg-background border border-border rounded-xl p-5">
                  <h4 className="text-sm font-bold text-foreground mb-4">
                    {t("admin_reports_top_categories")}
                  </h4>
                  <MetricBarChart
                    labels={stats.categoryData?.labels || []}
                    values={stats.categoryData?.values || []}
                    label="Bookings"
                  />
                </div>
                <div className="bg-background border border-border rounded-xl p-5">
                  <h4 className="text-sm font-bold text-foreground mb-4">
                    {t("admin_reports_recent_rev_trend")}
                  </h4>
                  <TrendLineChart
                    labels={stats.revenueData?.labels || []}
                    values={stats.revenueData?.values || []}
                    label="Revenue"
                  />
                </div>
              </div>

              {/* Tables */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-border rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr>
                        <th>{t("admin_reports_col_category")}</th>
                        <th className="text-right">{t("admin_reports_col_bookings")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.categoryData?.labels?.length > 0 ? (
                        stats.categoryData.labels.map((label, idx) => (
                          <tr key={idx}>
                            <td className="font-medium">{label}</td>
                            <td className="text-right tabular-nums">
                              {stats.categoryData.values[idx]}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={2} className="text-center text-text-muted italic">
                            {t("admin_reports_no_cat_data")}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border border-border rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr>
                        <th>{t("admin_reports_col_period")}</th>
                        <th className="text-right">{t("admin_reports_col_revenue")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.revenueData?.labels?.length > 0 ? (
                        stats.revenueData.labels.map((label, idx) => (
                          <tr key={idx}>
                            <td className="font-medium">{label}</td>
                            <td className="text-right tabular-nums">
                              {formatCurrency(stats.revenueData.values[idx])}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={2} className="text-center text-text-muted italic">
                            {t("admin_reports_no_rev_data")}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-6 border-t border-border text-center text-xs text-text-muted">
                {t("admin_reports_footer")}
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ReportMetricBox({ title, value }) {
  return (
    <div className="p-4 bg-surface-subtle border border-border rounded-xl">
      <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
        {title}
      </p>
      <p className="text-2xl font-bold font-heading text-foreground mt-1 tabular-nums">
        {value}
      </p>
    </div>
  );
}
