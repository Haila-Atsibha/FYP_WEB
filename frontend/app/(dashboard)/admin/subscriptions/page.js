"use client";

import React, { useState, useEffect } from "react";
import { CreditCard, Search, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import PageHeader from "../../../../src/components/PageHeader";
import StatCard from "../../../../src/components/StatCard";
import EmptyState from "../../../../src/components/EmptyState";
import Badge from "../../../../src/components/Badge";
import AdminDataTable from "../../../../src/components/AdminDataTable";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

export default function AdminSubscriptions() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchSubscriptions = async () => {
      try {
        const res = await api.get("/api/admin/subscriptions");
        setData(res.data);
      } catch {
        setError(t("admin_subs_fetch_error"));
      } finally {
        setLoading(false);
      }
    };
    fetchSubscriptions();
  }, []);

  const filteredHistory =
    data?.history?.filter(
      (h) =>
        h.providerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        h.tx_ref?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Subscriptions" },
            ]}
            title={t("admin_subs_title")}
            description={t("admin_subs_desc")}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label={t("admin_subs_monthly_rev")}
              value={formatCurrency(data?.monthlyRevenue || 0, { showDecimals: true })}
              icon={<CreditCard />}
              tone="success"
            />
            <StatCard
              label={t("admin_subs_active_premium")}
              value={data?.activePremium ?? 0}
              icon={<CheckCircle2 />}
              tone="info"
            />
            <StatCard
              label={t("admin_subs_expiring_7")}
              value={data?.expiringSoon ?? 0}
              icon={<Clock />}
              tone="warning"
            />
          </div>

          <div className="bg-surface border border-border rounded-2xl shadow-[var(--card-shadow)] overflow-hidden">
            <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold font-heading text-foreground">
                  {t("admin_subs_tx_history")}
                </h2>
                <p className="text-xs text-text-muted">{t("admin_subs_tx_desc")}</p>
              </div>
              <div className="relative sm:w-72">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                />
                <input
                  type="text"
                  placeholder={t("admin_subs_search_placeholder")}
                  className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {error ? (
              <div className="p-10">
                <EmptyState icon={AlertCircle} title="Error loading subscriptions" description={error} />
              </div>
            ) : (
              <AdminDataTable
                loading={loading}
                columns={[
                  {
                    header: t("admin_subs_col_provider"),
                    render: (row) => (
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-soft flex items-center justify-center font-bold text-primary text-xs uppercase">
                          {row.providerName?.[0]}
                        </div>
                        <span className="font-semibold">{row.providerName}</span>
                      </div>
                    ),
                  },
                  {
                    header: t("admin_subs_col_amount"),
                    render: (row) => (
                      <span className="font-bold text-success tabular-nums">
                        {formatCurrency(row.amount)}
                      </span>
                    ),
                  },
                  {
                    header: t("admin_subs_col_status"),
                    render: (row) => (
                      <Badge dot variant={row.status === "success" ? "success" : "warning"}>
                        {row.status}
                      </Badge>
                    ),
                  },
                  {
                    header: t("admin_subs_col_date"),
                    render: (row) => (
                      <span className="text-text-muted text-xs">
                        {new Date(row.date).toLocaleDateString()}
                      </span>
                    ),
                  },
                  {
                    header: t("admin_subs_col_ref"),
                    render: (row) => (
                      <span
                        className="text-xs font-mono text-text-muted truncate max-w-[140px] block"
                        title={row.tx_ref}
                      >
                        {row.tx_ref}
                      </span>
                    ),
                  },
                ]}
                data={filteredHistory}
                emptyMessage={t("admin_subs_no_tx")}
              />
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
