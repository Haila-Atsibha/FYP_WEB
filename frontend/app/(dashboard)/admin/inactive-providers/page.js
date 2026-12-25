"use client";

import React, { useState, useEffect } from "react";
import { Search, AlertCircle, UserX, CalendarX } from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import StatCard from "../../../../src/components/StatCard";
import EmptyState from "../../../../src/components/EmptyState";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import AdminDataTable from "../../../../src/components/AdminDataTable";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function InactiveProviders() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { t } = useTranslation();

  const fetchInactiveProviders = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admin/inactive-providers");
      setProviders(res.data || []);
    } catch {
      setError(t("admin_error_fetch") || "Failed to load providers list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInactiveProviders();
  }, []);

  const filteredProviders = providers.filter((provider) => {
    const q = searchTerm.toLowerCase();
    return (
      provider.name?.toLowerCase().includes(q) ||
      provider.email?.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: t("admin_inactive_col_provider"),
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.profile_image_url ? (
            <img
              src={row.profile_image_url}
              alt={row.name}
              className="w-9 h-9 rounded-full object-cover border border-border"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-danger-soft text-danger font-bold text-xs flex items-center justify-center">
              {row.name?.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-foreground">{row.name}</p>
            <p className="text-xs text-text-muted">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: t("admin_inactive_col_status"),
      render: (row) => (
        <Badge
          dot
          variant={
            row.status === "approved"
              ? "success"
              : row.status === "pending"
                ? "warning"
                : row.status === "suspended"
                  ? "danger"
                  : "default"
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      header: t("admin_inactive_col_sub"),
      render: (row) => (
        <div className="space-y-1">
          <Badge variant="danger" className="capitalize">
            {row.subscription_status || t("admin_inactive_not_subscribed")}
          </Badge>
          {row.subscription_expiry && (
            <p className="text-[11px] text-text-muted flex items-center gap-1">
              <CalendarX size={11} />
              {t("admin_inactive_expired")}{" "}
              {new Date(row.subscription_expiry).toLocaleDateString()}
            </p>
          )}
        </div>
      ),
    },
    {
      header: t("admin_inactive_col_joined"),
      render: (row) => (
        <span className="text-xs text-text-muted">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Inactive Providers" },
            ]}
            title={t("admin_inactive_providers_title")}
            description={t("admin_inactive_providers_desc")}
          />

          <div className="max-w-xs">
            <StatCard
              label={t("admin_inactive_total_inactive")}
              value={providers.length}
              icon={<UserX />}
              tone="danger"
            />
          </div>

          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-[var(--card-shadow)]">
            <div className="relative max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder={t("admin_inactive_search_placeholder")}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-[var(--card-shadow)]">
            {error ? (
              <div className="p-10">
                <EmptyState
                  icon={AlertCircle}
                  title="Error loading providers"
                  description={error}
                  action={<Button onClick={fetchInactiveProviders}>{t("admin_retry")}</Button>}
                />
              </div>
            ) : (
              <AdminDataTable
                loading={loading}
                columns={columns}
                data={filteredProviders}
                emptyMessage={t("admin_inactive_all_active")}
              />
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
