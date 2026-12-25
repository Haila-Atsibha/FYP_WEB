"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import api from "../../../../src/services/api";
import Button from "../../../../src/components/Button";

function VerifyEmailContent() {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  useEffect(() => {
    if (!email) {
      router.push("/auth/login");
    }
  }, [email, router]);

  const handleChange = (element, index) => {
    if (isNaN(element.value)) return false;
    setOtp([...otp.map((d, idx) => (idx === index ? element.value : d))]);
    if (element.value && element.nextSibling) {
      element.nextSibling.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && e.target.previousSibling) {
      e.target.previousSibling.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpCode = otp.join("");
    if (otpCode.length !== 6) {
      setError("Please enter all 6 digits of the verification code.");
      return;
    }

    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await api.post("/api/auth/verify-email", { email, otp: otpCode });
      setMessage(res.data?.message || "Email verified successfully!");
      setTimeout(() => {
        window.location.href = "/auth/login";
      }, 1800);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to verify email. Please check your code and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setError(null);
    setMessage(null);
    try {
      await api.post("/api/auth/resend-otp", { email });
      setMessage("A new verification code has been sent to your email.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend OTP.");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-12 bg-background">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-[var(--card-shadow)]">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary-soft border border-primary/15 flex items-center justify-center text-primary mx-auto mb-4">
            <MailCheck size={24} />
          </div>
          <h1 className="text-2xl font-bold font-heading text-foreground">Verify your email</h1>
          <p className="text-sm text-text-muted mt-2 leading-relaxed">
            Enter the 6-digit code sent to{" "}
            <span className="font-semibold text-foreground">{email}</span>
          </p>
        </div>

        {error && (
          <div className="bg-danger-soft border border-danger/20 text-danger p-3.5 rounded-xl mb-5 text-sm flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="bg-success-soft border border-success/20 text-success p-3.5 rounded-xl mb-5 text-sm flex items-start gap-2">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-between items-center gap-2">
            {otp.map((data, index) => (
              <input
                key={index}
                className="w-11 sm:w-12 h-13 text-center text-xl font-bold bg-background border border-border text-foreground rounded-xl focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all outline-none tabular-nums"
                type="text"
                inputMode="numeric"
                name="otp"
                maxLength="1"
                value={data}
                onChange={(e) => handleChange(e.target, index)}
                onFocus={(e) => e.target.select()}
                onKeyDown={(e) => handleKeyDown(e, index)}
              />
            ))}
          </div>

          <Button type="submit" size="lg" className="w-full" loading={loading}>
            {loading ? "Verifying…" : "Verify Email"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-text-muted">
          Didn&apos;t receive the code?{" "}
          <button
            type="button"
            onClick={resendOtp}
            className="text-secondary font-semibold hover:underline cursor-pointer"
          >
            Resend OTP
          </button>
        </p>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center text-sm text-text-muted">
          Loading…
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
