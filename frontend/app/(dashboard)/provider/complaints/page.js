"use client";

import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import { CardSkeleton } from "../../../../src/components/Skeleton";
import api from "../../../../src/services/api";
import Button from "../../../../src/components/Button";
import { Textarea } from "../../../../src/components/Input";
import Modal from "../../../../src/components/Modal";
import { useToast } from "../../../../src/context/ToastContext";
import { MessageSquare, User, Calendar, CheckCircle2 } from "lucide-react";
import Badge from "../../../../src/components/Badge";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function ProviderComplaints() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const [isResponseModalOpen, setIsResponseModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [responseText, setResponseText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      fetchComplaints();
      api.put("/api/notifications/mark-type", { type: "dispute" }).catch(() => {});
    }
  }, [user, authLoading]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/complaints/provider");
      setComplaints(response.data || []);
    } catch (err) {
      console.error("Error fetching provider complaints:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenResponseModal = (complaint) => {
    setSelectedComplaint(complaint);
    setResponseText(complaint.provider_response || "");
    setIsResponseModalOpen(true);
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.put(
        `/api/complaints/${selectedComplaint.id}/provider-response`,
        { response: responseText }
      );
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === selectedComplaint.id
            ? {
                ...c,
                provider_response: responseText,
                provider_responded_at: new Date(),
              }
            : c
        )
      );
      setIsResponseModalOpen(false);
      showToast(t("msg_response_success"), "success");
    } catch (err) {
      showToast(err.response?.data?.message || t("msg_response_error"), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <div className="max-w-6xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/provider" },
              { label: "Complaints" },
            ]}
            title={t("provider_disputes_title")}
            description={t("provider_disputes_desc")}
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[...Array(2)].map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : complaints.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={t("provider_no_disputes")}
              description={t("provider_no_disputes_desc")}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {complaints.map((complaint) => (
                <ComplaintCard
                  key={complaint.id}
                  complaint={complaint}
                  onRespond={() => handleOpenResponseModal(complaint)}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>

        <Modal
          isOpen={isResponseModalOpen}
          onClose={() => setIsResponseModalOpen(false)}
          title={t("provider_respond_dispute")}
          description={t("provider_respond_dispute_desc")}
        >
          <div className="space-y-4">
            {selectedComplaint && (
              <div className="bg-surface-subtle border border-border p-4 rounded-xl">
                <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1">
                  {t("provider_customer_claim")}
                </p>
                <p className="text-sm text-foreground">
                  &ldquo;{selectedComplaint.description}&rdquo;
                </p>
              </div>
            )}

            <form onSubmit={handleSubmitResponse} className="space-y-4">
              <Textarea
                label={t("provider_your_response")}
                placeholder={t("provider_response_placeholder")}
                required
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
              />
              <div className="flex justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsResponseModalOpen(false)}
                >
                  {t("btn_cancel")}
                </Button>
                <Button type="submit" loading={isSubmitting}>
                  {t("btn_submit_response")}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ComplaintCard({ complaint, onRespond, t }) {
  const hasResponded = !!complaint.provider_response;
  const isResolved = complaint.status === "resolved";

  return (
    <div className="bg-surface border border-border p-6 rounded-2xl shadow-[var(--card-shadow)] flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <Badge variant={isResolved ? "success" : "warning"} dot>
              {isResolved ? t("status_resolved") : t("status_active_dispute")}
            </Badge>
            <h3 className="font-bold font-heading text-base text-foreground">
              {complaint.subject}
            </h3>
          </div>
          <span className="text-xs text-text-muted flex items-center gap-1 shrink-0">
            <Calendar size={13} />
            {new Date(complaint.created_at).toLocaleDateString()}
          </span>
        </div>

        <p className="text-sm text-text-secondary leading-relaxed bg-surface-subtle border border-border rounded-xl p-3.5">
          &ldquo;{complaint.description}&rdquo;
        </p>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-danger-soft text-danger flex items-center justify-center">
            <User size={14} />
          </div>
          <div>
            <p className="text-xs font-bold text-foreground">{complaint.customer_name}</p>
            <p className="text-[11px] text-text-muted">{t("label_customer")}</p>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-border">
        {hasResponded ? (
          <div className="p-3 bg-info-soft border border-info/20 rounded-xl space-y-1">
            <p className="text-[11px] font-semibold text-info uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 size={12} /> {t("label_you_responded")}
            </p>
            <p className="text-xs text-foreground line-clamp-2">
              &ldquo;{complaint.provider_response}&rdquo;
            </p>
          </div>
        ) : (
          <Button variant="outline" size="sm" onClick={onRespond} className="w-full">
            <MessageSquare size={15} /> {t("btn_submit_your_response")}
          </Button>
        )}
      </div>
    </div>
  );
}
