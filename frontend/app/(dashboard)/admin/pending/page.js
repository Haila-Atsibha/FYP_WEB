"use client";

import { useState, useEffect } from "react";
import {
  Eye,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  User,
  ExternalLink,
} from "lucide-react";
import api from "../../../../src/services/api";
import { useToast } from "../../../../src/context/ToastContext";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import Button from "../../../../src/components/Button";
import { Textarea } from "../../../../src/components/Input";
import Modal from "../../../../src/components/Modal";
import Badge from "../../../../src/components/Badge";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function PendingUsers() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/admin/pending-users");
      setUsers(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
    api.put("/api/notifications/mark-type", { type: "verification" }).catch(() => {});
  }, []);

  const approve = async (id) => {
    try {
      await api.post(`/api/admin/approve/${id}`);
      setUsers((u) => u.filter((x) => x.id !== id));
      setReviewing(null);
      showToast(t("admin_pending_toast_approve_success"), "success");
    } catch {
      showToast(t("admin_pending_toast_approve_fail"), "error");
    }
  };

  const openReject = (user) => {
    setRejecting(user);
    setReason("");
  };

  const submitReject = async () => {
    if (!reason.trim()) {
      showToast(t("admin_pending_toast_no_reason"), "error");
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/api/admin/reject/${rejecting.id}`, {
        rejection_reason: reason,
      });
      setUsers((u) => u.filter((x) => x.id !== rejecting.id));
      setRejecting(null);
      setReviewing(null);
      showToast(t("admin_pending_toast_reject_success"), "warning");
    } catch {
      showToast(t("admin_pending_toast_reject_fail"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "Verification Queue" },
            ]}
            title={t("admin_pending_title")}
            description={t("admin_pending_desc")}
            badge={
              <Badge variant="warning" dot>
                <Clock size={12} />
                {users.length} {t("admin_pending_waiting")}
              </Badge>
            }
          />

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center bg-surface border border-border rounded-2xl gap-3">
              <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
              <p className="text-sm text-text-muted">{t("admin_pending_fetching")}</p>
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={t("admin_pending_caught_up")}
              description={t("admin_pending_no_pending")}
            />
          ) : (
            <div className="space-y-3">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-primary-soft border border-border overflow-hidden flex items-center justify-center text-primary shrink-0">
                      {u.profile_image_url ? (
                        <img
                          src={u.profile_image_url}
                          alt={u.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={22} />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold font-heading text-base text-foreground">
                          {u.name}
                        </h3>
                        <Badge variant="primary" className="capitalize">
                          {u.role}
                        </Badge>
                        <Badge
                          variant={
                            u.ai_verification_status === "matched"
                              ? "success"
                              : u.ai_verification_status === "not_matched"
                                ? "danger"
                                : "warning"
                          }
                          className="capitalize"
                        >
                          AI: {u.ai_verification_status || "manual review"}
                        </Badge>
                      </div>
                      <p className="text-xs text-text-muted truncate">{u.email}</p>
                      {u.ai_verification_message && (
                        <p className="text-xs text-text-secondary max-w-xl leading-snug pt-0.5">
                          <span className="font-semibold">AI note:</span>{" "}
                          {u.ai_verification_message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setReviewing(u)}>
                      <Eye size={14} /> {t("admin_pending_review_btn")}
                    </Button>
                    <Button variant="success" size="sm" onClick={() => approve(u.id)}>
                      <CheckCircle2 size={14} /> {t("admin_pending_approve_btn")}
                    </Button>
                    <Button variant="danger-outline" size="sm" onClick={() => openReject(u)}>
                      <XCircle size={14} /> {t("admin_pending_reject_btn")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Modal */}
        <Modal
          isOpen={!!reviewing}
          onClose={() => setReviewing(null)}
          size="lg"
          title={t("admin_pending_modal_title")}
        >
          {reviewing && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-3.5 bg-surface-subtle rounded-xl border border-border">
                <div className="w-11 h-11 rounded-xl bg-primary-soft overflow-hidden flex items-center justify-center shrink-0">
                  {reviewing.profile_image_url ? (
                    <img
                      src={reviewing.profile_image_url}
                      alt={reviewing.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={20} className="text-primary" />
                  )}
                </div>
                <div>
                  <p className="font-bold text-foreground">{reviewing.name}</p>
                  <p className="text-xs text-text-muted capitalize">
                    {reviewing.role} · {reviewing.email}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_pending_ai_result")}
                </p>
                <p className="text-sm font-semibold text-foreground capitalize">
                  {reviewing.ai_verification_status || "manual_review"}
                  {reviewing.ai_verification_score != null
                    ? ` (${Number(reviewing.ai_verification_score).toFixed(2)}%)`
                    : ""}
                </p>
                <p className="text-xs text-text-muted">
                  {reviewing.ai_verification_message || t("admin_pending_ai_no_msg")}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_pending_national_id")}
                </p>
                <div
                  className={`grid gap-3 ${
                    reviewing.national_id_url?.split(",").length > 1
                      ? "grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  {reviewing.national_id_url ? (
                    reviewing.national_id_url.split(",").map((url, idx) => (
                      <div
                        key={idx}
                        className="relative group overflow-hidden rounded-xl border border-border aspect-[4/3] bg-background"
                      >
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
                      {t("admin_pending_doc_missing")}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_pending_selfie")}
                </p>
                <div className="relative group overflow-hidden rounded-xl border border-border aspect-video bg-background flex items-center justify-center">
                  {reviewing.verification_selfie_url ? (
                    <>
                      <img
                        src={reviewing.verification_selfie_url}
                        alt="Selfie"
                        className="w-full h-full object-contain"
                      />
                      <a
                        href={reviewing.verification_selfie_url}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-2 text-xs font-semibold"
                      >
                        <ExternalLink size={16} /> View Full Size
                      </a>
                    </>
                  ) : (
                    <span className="text-xs text-danger">{t("admin_pending_selfie_missing")}</span>
                  )}
                </div>
              </div>

              {reviewing.educational_documents?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {t("admin_pending_edu_docs")}
                  </p>
                  <div className="space-y-2">
                    {reviewing.educational_documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 p-3 bg-surface-subtle rounded-xl border border-border"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText size={15} className="text-secondary shrink-0" />
                          <span className="text-sm font-medium text-foreground truncate">
                            {doc.name || `Document ${idx + 1}`}
                          </span>
                        </div>
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg bg-info-soft text-info"
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
                <Button variant="danger-outline" onClick={() => openReject(reviewing)}>
                  {t("admin_pending_reject_app")}
                </Button>
                <Button variant="success" onClick={() => approve(reviewing.id)}>
                  {t("admin_pending_approve_user")}
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* Reject Modal */}
        <Modal
          isOpen={!!rejecting}
          onClose={() => setRejecting(null)}
          title={t("admin_pending_reject_modal_title")}
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-text-muted">
              {t("admin_pending_reject_msg1")}{" "}
              <strong className="text-foreground">{rejecting?.name}</strong>{" "}
              {t("admin_pending_reject_msg2")}
            </p>
            <Textarea
              placeholder={t("admin_pending_reject_placeholder")}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="flex justify-end gap-2.5">
              <Button variant="outline" onClick={() => setRejecting(null)}>
                {t("admin_pending_go_back")}
              </Button>
              <Button variant="danger" onClick={submitReject} loading={submitting}>
                {t("admin_pending_confirm_reject")}
              </Button>
            </div>
          </div>
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
