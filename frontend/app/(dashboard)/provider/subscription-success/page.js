"use client";

import React, { useEffect, useState, Suspense } from "react";
import { CheckCircle2, Home, Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import Button from "../../../../src/components/Button";
import api from "../../../../src/services/api";
import { useTranslation } from "../../../../src/hooks/useTranslation";

function SubscriptionSuccessContent() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const tx_ref = searchParams.get("tx_ref");
  const [status, setStatus] = useState("verifying");

  useEffect(() => {
    const verify = async () => {
      if (!tx_ref) {
        setStatus("success");
        return;
      }
      try {
        await api.get(`/api/payments/verify-payment/${tx_ref}`);
        setStatus("success");
      } catch (err) {
        console.error("Verification failed:", err);
        setStatus("error");
      }
    };
    verify();
  }, [tx_ref]);

  return (
    <div className="max-w-lg mx-auto my-12 bg-surface border border-border rounded-2xl p-8 sm:p-10 shadow-[var(--card-shadow)] text-center space-y-5">
      {status === "verifying" ? (
        <>
          <Loader2 className="w-12 h-12 text-secondary animate-spin mx-auto" />
          <h1 className="text-xl font-bold font-heading text-foreground">
            {t("verifying_payment")}
          </h1>
          <p className="text-sm text-text-muted">{t("verifying_payment_desc")}</p>
        </>
      ) : status === "error" ? (
        <>
          <div className="w-14 h-14 bg-danger-soft text-danger rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle size={28} />
          </div>
          <h1 className="text-xl font-bold font-heading text-foreground">
            {t("verification_pending")}
          </h1>
          <p className="text-sm text-text-muted">{t("verification_pending_desc")}</p>
          <Link href="/provider" className="inline-block pt-2">
            <Button>
              <Home size={16} />
              {t("btn_go_to_dashboard")}
            </Button>
          </Link>
        </>
      ) : (
        <>
          <div className="w-14 h-14 bg-success-soft text-success rounded-2xl flex items-center justify-center mx-auto">
            <CheckCircle2 size={30} />
          </div>
          <h1 className="text-2xl font-bold font-heading text-foreground">
            {t("payment_successful")}
          </h1>
          <p className="text-sm text-text-muted leading-relaxed">
            {t("payment_successful_desc")}
          </p>
          <Link href="/provider" className="inline-block pt-2">
            <Button size="lg">
              <Home size={16} />
              {t("btn_go_to_dashboard")}
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}

export default function SubscriptionSuccess() {
  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-10 h-10 text-secondary animate-spin" />
            </div>
          }
        >
          <SubscriptionSuccessContent />
        </Suspense>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
