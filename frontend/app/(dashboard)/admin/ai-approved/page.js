"use client";

import { useEffect, useState } from "react";
import { Eye, CheckCircle2, User, ExternalLink, ShieldCheck, AlertCircle } from "lucide-react";
import api from "../../../../src/services/api";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import Modal from "../../../../src/components/Modal";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function AiApprovedUsers() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(null);
  const [error, setError] = useState(null);

  const fetchAiApproved = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/admin/ai-approved-users");
      setUsers(res.data || []);
    } catch (e) {
      setError(
        e?.response?.data?.message || e?.message || t("admin_ai_fetch_error_msg")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAiApproved();
  }, []);

  return (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Admin", href: "/admin" },
              { label: "AI Approved" },
            ]}
            title={t("admin_ai_title")}
            description={t("admin_ai_desc")}
            badge={
              <Badge variant="success" dot>
                <ShieldCheck size={12} />
                {users.length} {t("admin_ai_approvals_count")}
              </Badge>
            }
          />

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center bg-surface border border-border rounded-2xl gap-3">
              <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
              <p className="text-sm text-text-muted">{t("admin_ai_fetching")}</p>
            </div>
          ) : error ? (
            <EmptyState
              icon={AlertCircle}
              title={t("admin_ai_fetch_error_title")}
              description={error}
              action={<Button onClick={fetchAiApproved}>{t("admin_retry")}</Button>}
            />
          ) : users.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={t("admin_ai_no_users_title")}
              description={t("admin_ai_no_users_desc")}
            />
          ) : (
            <div className="space-y-3">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-primary-soft border border-border overflow-hidden flex items-center justify-center text-primary shrink-0">
                      {u.profile_image_url ? (
                        <img src={u.profile_image_url} alt={u.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={22} />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold font-heading text-base text-foreground">
                          {u.name}
                        </h3>
                        <Badge variant="success">AI: matched</Badge>
                        <Badge variant="info" className="capitalize">
                          {u.role}
                        </Badge>
                        {u.ai_verification_score != null && (
                          <Badge variant="default">
                            {Number(u.ai_verification_score).toFixed(2)}%
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-text-muted truncate">{u.email}</p>
                      {u.ai_verification_message && (
                        <p className="text-xs text-text-secondary max-w-xl">
                          {u.ai_verification_message}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setReviewing(u)}
                    className="shrink-0"
                  >
                    <Eye size={15} /> {t("admin_ai_review_btn")}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Modal
          isOpen={!!reviewing}
          onClose={() => setReviewing(null)}
          size="lg"
          title={t("admin_ai_modal_title")}
        >
          {reviewing && (
            <div className="space-y-5">
              <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_users_ai_result")}
                </p>
                <p className="text-sm font-semibold text-foreground capitalize">
                  {reviewing.ai_verification_status || "matched"}
                  {reviewing.ai_verification_score != null
                    ? ` (${Number(reviewing.ai_verification_score).toFixed(2)}%)`
                    : ""}
                </p>
                <p className="text-xs text-text-muted">
                  {reviewing.ai_verification_message || t("admin_users_ai_no_msg")}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_users_national_id")}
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
                    <div className="rounded-xl border border-dashed border-border py-10 text-center text-xs text-text-muted">
                      {t("admin_ai_missing")}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {t("admin_users_selfie")}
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
                    <span className="text-xs text-text-muted">{t("admin_ai_missing")}</span>
                  )}
                </div>
              </div>

              <p className="text-xs text-text-muted">{t("admin_ai_note")}</p>
            </div>
          )}
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
