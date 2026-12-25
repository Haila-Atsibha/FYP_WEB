"use client";

import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import api from "../../../../src/services/api";
import {
  CheckCircle2,
  Calendar,
  Briefcase,
  MessageSquare,
  ShieldAlert,
  PlusCircle,
} from "lucide-react";
import Badge from "../../../../src/components/Badge";
import Button from "../../../../src/components/Button";
import Input, { Textarea } from "../../../../src/components/Input";
import Modal from "../../../../src/components/Modal";
import { CardSkeleton } from "../../../../src/components/Skeleton";
import { useToast } from "../../../../src/context/ToastContext";

export default function CustomerComplaints() {
  const { user, loading: authLoading } = useContext(AuthContext);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      fetchComplaints();
    }
  }, [user, authLoading]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/complaints/my");
      setComplaints(response.data || []);
    } catch (err) {
      console.error("Error fetching customer complaints:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPlatformComplaint = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/api/complaints", {
        subject,
        description,
        priority: "medium",
      });
      showToast("Platform issue submitted successfully.", "success");
      setIsModalOpen(false);
      setSubject("");
      setDescription("");
      fetchComplaints();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to submit issue", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProtectedRoute roles={["customer"]}>
      <DashboardLayout>
        <div className="max-w-6xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/customer" },
              { label: "Complaints" },
            ]}
            title="My Disputes & Issues"
            description="Track the status and official resolutions of your filed complaints."
            actions={
              <Button onClick={() => setIsModalOpen(true)}>
                <PlusCircle size={16} />
                File Platform Issue
              </Button>
            }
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
              title="No disputes found"
              description="You haven't filed any complaints. Everything looks good!"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {complaints.map((complaint) => (
                <ComplaintCard key={complaint.id} complaint={complaint} />
              ))}
            </div>
          )}
        </div>

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Report a Platform Issue"
          description="Having trouble with the website or your account? Let our team know."
        >
          <form onSubmit={handleSubmitPlatformComplaint} className="space-y-4">
            <Input
              label="Subject"
              placeholder="e.g. Trouble updating profile photo"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <Textarea
              label="Description"
              placeholder="Describe the issue in detail…"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting}>
                Submit Issue
              </Button>
            </div>
          </form>
        </Modal>
      </DashboardLayout>
    </ProtectedRoute>
  );
}

function ComplaintCard({ complaint }) {
  const isResolved = complaint.status === "resolved";
  const isPlatformIssue = !complaint.provider_name;

  return (
    <div className="bg-surface border border-border p-6 rounded-2xl shadow-[var(--card-shadow)] flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={isResolved ? "success" : "warning"} dot>
              {isResolved ? "Resolved" : "Under Review"}
            </Badge>
            {isPlatformIssue && <Badge variant="info">Platform Issue</Badge>}
          </div>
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
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
            isPlatformIssue
              ? "bg-info-soft text-info border-info/20"
              : "bg-primary-soft text-primary border-primary/15"
          }`}
        >
          {isPlatformIssue ? <ShieldAlert size={14} /> : <Briefcase size={14} />}
        </div>
        <div>
          <p className="text-xs font-bold text-foreground">
            {isPlatformIssue ? "QuickServe Support" : complaint.provider_name}
          </p>
          <p className="text-[11px] text-text-muted">
            {isPlatformIssue ? "Platform" : "Provider"}
          </p>
        </div>
      </div>

      {complaint.provider_response && (
        <div className="p-3.5 bg-info-soft border border-info/20 rounded-xl space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-info flex items-center gap-1.5">
            <MessageSquare size={12} /> Provider Response
          </p>
          <p className="text-xs text-foreground leading-relaxed">
            {complaint.provider_response}
          </p>
        </div>
      )}

      {complaint.admin_reply && (
        <div className="p-3.5 bg-success-soft border border-success/20 rounded-xl space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-success flex items-center gap-1.5">
            <ShieldAlert size={12} /> Admin Resolution
          </p>
          <p className="text-xs text-foreground leading-relaxed font-medium">
            {complaint.admin_reply}
          </p>
        </div>
      )}
    </div>
  );
}
