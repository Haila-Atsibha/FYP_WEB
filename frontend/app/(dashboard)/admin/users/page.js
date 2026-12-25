"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  UserCheck,
  UserMinus,
  AlertCircle,
  Filter,
  Shield,
  User,
  Clock,
  FileText,
  Download,
  ExternalLink,
} from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import StatCard from "../../../../src/components/StatCard";
import EmptyState from "../../../../src/components/EmptyState";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import Modal from "../../../../src/components/Modal";
import ConfirmDialog from "../../../../src/components/ConfirmDialog";
import AdminDataTable from "../../../../src/components/AdminDataTable";
import { useToast } from "../../../../src/context/ToastContext";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import api from "../../../../src/services/api";

export default function UserManagement() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewingFiles, setViewingFiles] = useState(null);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admin/users");
      setUsers(res.data || []);
    } catch {
      setError(t("admin_users_fetch_error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleConfirmStatusUpdate = async () => {
    if (!pendingStatusChange) return;
    setUpdatingStatus(true);
    try {
      await api.patch(`/api/admin/users/${pendingStatusChange.userId}/status`, {
        status: pendingStatusChange.status,
      });
      fetchUsers();
      showToast(
        `${t("admin_users_toast_updated")} ${pendingStatusChange.status}`,
        "success"
      );
      setPendingStatusChange(null);
    } catch (err) {
      showToast(err.response?.data?.message || t("admin_users_update_error"), "error");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      user.name?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q);
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus = statusFilter === "all" || user.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const columns = [
    {
      header: t("admin_users_col_user"),
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary-soft flex items-center justify-center text-primary font-bold text-xs shrink-0">
            {row.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">{row.name}</p>
            <p className="text-xs text-text-muted truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: t("admin_users_col_role"),
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 capitalize text-sm font-medium text-text-secondary">
          {row.role === "admin" ? (
            <Shield size={14} className="text-secondary" />
          ) : (
            <User size={14} className="text-text-muted" />
          )}
          {row.role}
        </span>
      ),
    },
    {
      header: t("admin_users_col_status"),
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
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
          <Badge
            variant={
              row.ai_verification_status === "matched"
                ? "success"
                : row.ai_verification_status === "not_matched"
                  ? "danger"
                  : "warning"
            }
            className="capitalize text-[11px]"
          >
            AI: {row.ai_verification_status || "manual"}
          </Badge>
        </div>
      ),
    },
    {
      header: t("admin_users_col_joined"),
      render: (row) => (
        <span className="text-xs text-text-muted">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: t("admin_users_col_actions"),
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.status !== "approved" && (
            <button
              type="button"
              onClick={() =>
                setPendingStatusChange({
                  userId: row.id,
                  name: row.name,
                  status: "approved",
                })
              }
              className="p-2 hover:bg-success-soft text-success rounded-lg transition-colors cursor-pointer"
              title={t("admin_users_approve_user")}
            >
              <UserCheck size={15} />
            </button>
          )}
          {row.status !== "suspended" && (
            <button
              type="button"
              onClick={() =>
                setPendingStatusChange({
                  userId: row.id,
                  name: row.name,
                  status: "suspended",
                })
              }
              className="p-2 hover:bg-warning-soft text-warning rounded-lg transition-colors cursor-pointer"
              title={t("admin_users_suspend_user")}
            >
              <UserMinus size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewingFiles(row)}
            className="p-2 hover:bg-info-soft text-info rounded-lg transition-colors cursor-pointer"
            title={t("admin_users_view_docs")}
          >
            <FileText size={15} />
          </button>
        </div>
      ),
    },
  ];

  const stats = {
    total: users.length,
    customers: users.filter((u) => u.role === "customer").length,
    providers: users.filter((u) => u.role === "provider").length,
    pending: users.filter((u) => u.status === "pending").length,
  };

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "User Management" },
            ]}
            title={t("admin_users_title")}
            description={t("admin_users_desc")}
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label={t("admin_users_total")} value={stats.total} icon={<Users />} tone="primary" />
            <StatCard label={t("admin_users_customers")} value={stats.customers} icon={<User />} tone="info" />
            <StatCard label={t("admin_users_providers")} value={stats.providers} icon={<Shield />} tone="accent" />
            <StatCard label={t("admin_users_pending")} value={stats.pending} icon={<Clock />} tone="warning" />
          </div>

          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-[var(--card-shadow)] flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder={t("admin_users_search")}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap sm:flex-nowrap gap-3">
              <div className="relative">
                <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <select
                  className="bg-background border border-border rounded-xl pl-8 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 cursor-pointer"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">{t("admin_users_all_roles")}</option>
                  <option value="customer">{t("admin_users_customers")}</option>
                  <option value="provider">{t("admin_users_providers")}</option>
                  <option value="admin">{t("admin_users_admins")}</option>
                </select>
              </div>
              <select
                className="bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 cursor-pointer"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">{t("admin_users_all_statuses")}</option>
                <option value="approved">{t("admin_users_approved")}</option>
                <option value="pending">{t("admin_users_pending")}</option>
                <option value="suspended">{t("admin_users_suspended")}</option>
              </select>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-[var(--card-shadow)]">
            {error ? (
              <div className="p-10">
                <EmptyState
                  icon={AlertCircle}
                  title="Error loading users"
                  description={error}
                  action={<Button onClick={fetchUsers}>{t("admin_retry")}</Button>}
                />
              </div>
            ) : (
              <AdminDataTable
                loading={loading}
                columns={columns}
                data={filteredUsers}
                emptyMessage={t("admin_users_no_users")}
              />
            )}
          </div>
        </div>

        {/* User Documents Modal */}
        <Modal
          isOpen={!!viewingFiles}
          onClose={() => setViewingFiles(null)}
          size="lg"
          title={viewingFiles ? `${t("admin_users_docs_title")} ${viewingFiles.name}` : ""}
        >
          {viewingFiles && (
            <div className="space-y-5">
              <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_users_ai_result")}
                </p>
                <p className="text-sm font-semibold text-foreground capitalize">
                  {viewingFiles.ai_verification_status || "manual_review"}
                  {viewingFiles.ai_verification_score != null
                    ? ` (${Number(viewingFiles.ai_verification_score).toFixed(2)}%)`
                    : ""}
                </p>
                <p className="text-xs text-text-muted">
                  {viewingFiles.ai_verification_message || t("admin_users_ai_no_msg")}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FileCard title={t("admin_users_profile_img")} url={viewingFiles.profile_image_url} />
                <FileCard title={t("admin_users_selfie")} url={viewingFiles.verification_selfie_url} />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_users_national_id")}
                </p>
                <div className={`grid gap-3 ${viewingFiles.national_id_url?.split(",").length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                  {viewingFiles.national_id_url ? (
                    viewingFiles.national_id_url.split(",").map((url, idx) => (
                      <div key={idx} className="relative group overflow-hidden rounded-xl border border-border aspect-[4/3] bg-background">
                        <img src={url} alt={`ID ${idx + 1}`} className="w-full h-full object-contain" />
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-2 text-xs font-semibold"
                        >
                          <ExternalLink size={16} /> View Full Size
                        </a>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-border py-10 text-center text-xs text-danger">
                      {t("admin_users_missing_doc")}
                    </div>
                  )}
                </div>
              </div>

              {viewingFiles.educational_documents?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {t("admin_users_edu_docs")}
                  </p>
                  <div className="space-y-2">
                    {viewingFiles.educational_documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 p-3 bg-surface-subtle rounded-xl border border-border"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText size={16} className="text-secondary shrink-0" />
                          <span className="text-sm font-medium text-foreground truncate">
                            {doc.name || `Document ${idx + 1}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg bg-info-soft text-info hover:opacity-80"
                          >
                            <ExternalLink size={14} />
                          </a>
                          <a
                            href={doc.url}
                            download={doc.name || `doc_${idx + 1}`}
                            className="p-2 rounded-lg bg-success-soft text-success hover:opacity-80"
                          >
                            <Download size={14} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button variant="secondary" onClick={() => setViewingFiles(null)}>
                  {t("admin_users_close")}
                </Button>
              </div>
            </div>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={!!pendingStatusChange}
          onClose={() => setPendingStatusChange(null)}
          onConfirm={handleConfirmStatusUpdate}
          loading={updatingStatus}
          variant={pendingStatusChange?.status === "suspended" ? "danger" : "warning"}
          title={`Set user status to ${pendingStatusChange?.status}?`}
          description={`Are you sure you want to update ${pendingStatusChange?.name || "this user"} to "${pendingStatusChange?.status}"?`}
          confirmLabel={
            pendingStatusChange?.status === "suspended" ? "Suspend User" : "Approve User"
          }
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function FileCard({ title, url }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
        {title}
      </p>
      <div className="relative group overflow-hidden rounded-xl border border-border aspect-video bg-background flex items-center justify-center">
        {url ? (
          <>
            <img src={url} alt={title} className="w-full h-full object-contain" />
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-2 text-xs font-semibold"
            >
              <ExternalLink size={15} /> View Full Size
            </a>
          </>
        ) : (
          <span className="text-xs font-medium text-text-muted">Missing</span>
        )}
      </div>
    </div>
  );
}
