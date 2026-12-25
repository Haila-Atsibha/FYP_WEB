"use client";

import React, { useState, useEffect } from "react";
import {
  AlertCircle,
  Search,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  MessageSquare,
  Ban,
} from "lucide-react";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import StatCard from "../../../../src/components/StatCard";
import EmptyState from "../../../../src/components/EmptyState";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import { Textarea } from "../../../../src/components/Input";
import AdminDataTable from "../../../../src/components/AdminDataTable";
import Modal from "../../../../src/components/Modal";
import ConfirmDialog from "../../../../src/components/ConfirmDialog";
import { useToast } from "../../../../src/context/ToastContext";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function AdminComplaints() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [suspendTargetId, setSuspendTargetId] = useState(null);
  const [suspending, setSuspending] = useState(false);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admin/complaints");
      setComplaints(res.data || []);
    } catch {
      setError(t("admin_complaints_fetch_error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleReply = async (complaintId) => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      await api.post(`/api/complaints/${complaintId}/reply`, { reply: replyText });
      showToast("Reply sent and ticket resolved.", "success");
      await fetchComplaints();
      setIsModalOpen(false);
      setReplyText("");
      setSelectedComplaint(null);
    } catch {
      showToast(t("admin_complaints_reply_error"), "error");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!suspendTargetId) return;
    setSuspending(true);
    try {
      await api.patch(`/api/admin/users/${suspendTargetId}/status`, {
        status: "suspended",
      });
      showToast(t("admin_complaints_suspend_success"), "success");
      setSuspendTargetId(null);
      fetchComplaints();
    } catch {
      showToast(t("admin_complaints_suspend_error"), "error");
    } finally {
      setSuspending(false);
    }
  };

  const filteredComplaints = complaints.filter((complaint) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      complaint.userName?.toLowerCase().includes(q) ||
      complaint.subject?.toLowerCase().includes(q) ||
      complaint.description?.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "all" ||
      complaint.status?.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      header: t("admin_complaints_col_user"),
      render: (row) => <span className="font-semibold">{row.userName}</span>,
    },
    { header: t("admin_complaints_col_subject"), accessor: "subject" },
    {
      header: "Type",
      render: (row) => (
        <Badge variant={row.provider_id ? "warning" : "info"}>
          {row.provider_id ? "Booking Dispute" : "Platform Issue"}
        </Badge>
      ),
    },
    {
      header: "Priority",
      render: (row) => (
        <Badge variant={row.priority === "high" ? "danger" : "warning"}>
          {row.priority}
        </Badge>
      ),
    },
    {
      header: t("admin_complaints_col_status"),
      render: (row) => (
        <Badge variant={row.status === "open" ? "info" : "success"} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      header: t("admin_complaints_col_date"),
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-text-muted text-xs">
          <Calendar size={13} />
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const stats = {
    total: complaints.length,
    open: complaints.filter((c) => c.status === "open").length,
    resolved: complaints.filter((c) => c.status === "resolved").length,
    highPriority: complaints.filter((c) => c.priority === "high").length,
  };

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Complaints" },
            ]}
            title={t("admin_complaints_title")}
            description={t("admin_complaints_desc")}
            badge={
              stats.highPriority > 0 ? (
                <Badge variant="danger" dot>
                  {stats.highPriority} High Priority
                </Badge>
              ) : null
            }
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Tickets" value={stats.total} icon={<MessageSquare />} tone="primary" />
            <StatCard label="Open" value={stats.open} icon={<Clock />} tone="info" />
            <StatCard label="Resolved" value={stats.resolved} icon={<CheckCircle2 />} tone="success" />
            <StatCard label="High Priority" value={stats.highPriority} icon={<AlertCircle />} tone="danger" />
          </div>

          <div className="bg-surface border border-border rounded-2xl p-3.5 shadow-[var(--card-shadow)] flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder={t("admin_complaints_search_placeholder")}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="relative sm:w-44 shrink-0">
              <Filter size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <select
                className="w-full bg-background border border-border rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 cursor-pointer"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">{t("admin_complaints_filter_all")}</option>
                <option value="open">{t("admin_complaints_filter_pending")}</option>
                <option value="resolved">{t("admin_complaints_filter_resolved")}</option>
              </select>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-[var(--card-shadow)]">
            {error ? (
              <div className="p-10">
                <EmptyState
                  icon={AlertCircle}
                  title="Error loading complaints"
                  description={error}
                  action={<Button onClick={fetchComplaints}>{t("admin_retry")}</Button>}
                />
              </div>
            ) : (
              <AdminDataTable
                loading={loading}
                columns={columns}
                data={filteredComplaints}
                emptyMessage={t("admin_complaints_no_found")}
                onRowClick={(row) => {
                  setSelectedComplaint(row);
                  setReplyText("");
                  setIsModalOpen(true);
                }}
              />
            )}
          </div>
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          size="lg"
          title={
            selectedComplaint?.provider_id
              ? t("admin_complaints_type_booking")
              : t("admin_complaints_type_platform")
          }
        >
          {selectedComplaint && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={selectedComplaint.status === "open" ? "info" : "success"} dot>
                    {selectedComplaint.status}
                  </Badge>
                  <Badge variant={selectedComplaint.priority === "high" ? "danger" : "warning"}>
                    {selectedComplaint.priority} priority
                  </Badge>
                </div>
                <span className="text-xs text-text-muted">
                  {new Date(selectedComplaint.created_at).toLocaleString()}
                </span>
              </div>

              <div className="p-4 bg-surface-subtle rounded-xl border border-border space-y-1">
                <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                  {t("admin_complaints_from_user")}
                </p>
                <p className="font-bold text-foreground">{selectedComplaint.userName}</p>
                <p className="text-xs text-text-muted">{selectedComplaint.user_email}</p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_complaints_subject")}
                </p>
                <p className="font-bold text-foreground">{selectedComplaint.subject}</p>
                <p className="text-sm text-text-secondary bg-surface-subtle p-4 rounded-xl border border-border whitespace-pre-wrap leading-relaxed mt-2">
                  {selectedComplaint.description}
                </p>
              </div>

              {selectedComplaint.provider_id && (
                <div className="border-t border-border pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      {t("admin_complaints_provider_resp")} ({selectedComplaint.provider_name})
                    </p>
                    <Button
                      variant="danger-outline"
                      size="sm"
                      onClick={() => setSuspendTargetId(selectedComplaint.provider_id)}
                    >
                      <Ban size={13} /> Suspend Provider
                    </Button>
                  </div>
                  {selectedComplaint.provider_response ? (
                    <div className="bg-info-soft p-4 rounded-xl border border-info/20 text-sm text-foreground whitespace-pre-wrap">
                      {selectedComplaint.provider_response}
                    </div>
                  ) : (
                    <div className="bg-surface-subtle p-4 rounded-xl border border-dashed border-border text-xs text-text-muted italic">
                      {t("admin_complaints_provider_no_resp")}
                    </div>
                  )}
                </div>
              )}

              {selectedComplaint.status === "open" ? (
                <Textarea
                  label={t("admin_complaints_official_reply")}
                  placeholder={t("admin_complaints_reply_placeholder")}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
              ) : (
                selectedComplaint.admin_reply && (
                  <div className="bg-success-soft p-4 rounded-xl border border-success/20 space-y-1">
                    <p className="text-xs font-semibold text-success uppercase tracking-wider">
                      {t("admin_complaints_our_response")}
                    </p>
                    <p className="text-sm text-foreground">
                      {selectedComplaint.admin_reply}
                    </p>
                  </div>
                )
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                  {t("admin_complaints_close")}
                </Button>
                {selectedComplaint.status === "open" && (
                  <Button
                    disabled={!replyText.trim()}
                    loading={submittingReply}
                    onClick={() => handleReply(selectedComplaint.id)}
                  >
                    {t("admin_complaints_send_resolve")}
                  </Button>
                )}
              </div>
            </div>
          )}
        </Modal>

        <ConfirmDialog
          isOpen={!!suspendTargetId}
          onClose={() => setSuspendTargetId(null)}
          onConfirm={handleConfirmSuspend}
          loading={suspending}
          title="Suspend this provider?"
          description={t("admin_complaints_suspend_confirm")}
          confirmLabel="Suspend Provider"
        />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
