"use client";

import React, { useState, useEffect } from "react";
import {
  ShoppingBag,
  Search,
  Calendar,
  Filter,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import StatCard from "../../../../src/components/StatCard";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import EmptyState from "../../../../src/components/EmptyState";
import AdminDataTable from "../../../../src/components/AdminDataTable";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

export default function AdminBookings() {
  const { t } = useTranslation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      try {
        const res = await api.get("/api/admin/bookings");
        setBookings(res.data || []);
      } catch {
        setError(t("admin_bookings_fetch_error"));
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const filteredBookings = bookings.filter((booking) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      booking.customer?.toLowerCase().includes(q) ||
      booking.provider?.toLowerCase().includes(q) ||
      booking.service?.toLowerCase().includes(q) ||
      booking.id?.toString().includes(searchTerm);

    const matchesStatus =
      statusFilter === "all" ||
      booking.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const handleExportCSV = () => {
    if (!filteredBookings.length) return;
    const headers = ["ID", "Customer", "Provider", "Service", "Status", "Price", "Date"];
    const csvRows = filteredBookings.map((b) => [
      b.id,
      `"${(b.customer || "").replace(/"/g, '""')}"`,
      `"${(b.provider || "").replace(/"/g, '""')}"`,
      `"${(b.service || "").replace(/"/g, '""')}"`,
      `"${b.status}"`,
      b.price,
      `"${new Date(b.booking_date).toLocaleDateString()}"`,
    ]);
    const csvContent = [headers.join(","), ...csvRows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `bookings_export_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns = [
    {
      header: t("admin_bookings_col_id"),
      render: (row) => <span className="font-mono text-xs font-semibold text-text-muted">#{row.id}</span>,
    },
    { header: t("admin_bookings_col_customer"), accessor: "customer" },
    { header: t("admin_bookings_col_provider"), accessor: "provider" },
    { header: t("admin_bookings_col_service"), accessor: "service" },
    {
      header: t("admin_bookings_col_status"),
      render: (row) => (
        <Badge
          dot
          variant={
            row.status === "completed"
              ? "success"
              : row.status === "accepted"
                ? "info"
                : row.status === "cancelled" || row.status === "rejected"
                  ? "danger"
                  : "warning"
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      header: t("admin_bookings_col_price"),
      render: (row) => <span className="font-bold tabular-nums">{formatCurrency(row.price)}</span>,
    },
    {
      header: t("admin_bookings_col_date"),
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-text-muted text-xs">
          <Calendar size={13} />
          {new Date(row.booking_date).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const stats = {
    total: bookings.length,
    active: bookings.filter((b) => b.status === "accepted").length,
    completed: bookings.filter((b) => b.status === "completed").length,
    cancelled: bookings.filter(
      (b) => b.status === "cancelled" || b.status === "rejected"
    ).length,
  };

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Bookings" },
            ]}
            title={t("admin_bookings_title")}
            description={t("admin_bookings_desc_long")}
            actions={
              <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={!filteredBookings.length}>
                <Download size={15} />
                {t("admin_bookings_export")}
              </Button>
            }
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label={t("admin_bookings_total")} value={stats.total} icon={<ShoppingBag />} tone="primary" />
            <StatCard label={t("admin_bookings_active")} value={stats.active} icon={<Clock />} tone="info" />
            <StatCard label={t("admin_bookings_completed")} value={stats.completed} icon={<CheckCircle2 />} tone="success" />
            <StatCard label={t("admin_bookings_cancelled")} value={stats.cancelled} icon={<XCircle />} tone="danger" />
          </div>

          {/* Filter Bar */}
          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-[var(--card-shadow)] flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder={t("admin_bookings_search_placeholder")}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="relative sm:w-48 shrink-0">
              <Filter size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <select
                className="w-full bg-background border border-border rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 cursor-pointer"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">{t("admin_bookings_all_statuses")}</option>
                <option value="pending">{t("admin_bookings_pending")}</option>
                <option value="accepted">{t("admin_bookings_active")}</option>
                <option value="completed">{t("admin_bookings_completed")}</option>
                <option value="cancelled">{t("admin_bookings_cancelled")}</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-[var(--card-shadow)]">
            {error ? (
              <div className="p-10">
                <EmptyState
                  icon={AlertCircle}
                  title="Error loading bookings"
                  description={error}
                  action={<Button onClick={() => window.location.reload()}>{t("admin_retry")}</Button>}
                />
              </div>
            ) : (
              <AdminDataTable
                loading={loading}
                columns={columns}
                data={filteredBookings}
                emptyMessage={t("admin_bookings_no_found")}
              />
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
