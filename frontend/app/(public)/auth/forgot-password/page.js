"use client";

import { useState, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import Input from "../../../../src/components/Input";
import PasswordInput from "../../../../src/components/PasswordInput";
import Button from "../../../../src/components/Button";
import Link from "next/link";
import {
  BriefcaseBusiness,
  KeyRound,
  Mail,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslation } from "../../../../src/hooks/useTranslation";
import PasswordStrengthIndicator from "../../../../src/components/PasswordStrengthIndicator";
import { isStrongPassword } from "../../../../src/utils/passwordValidation";

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { forgotPassword, resetPassword, verifyResetOtp } = useContext(AuthContext);
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter your email address.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await forgotPassword(email);
      setSuccess(res.message || "OTP sent successfully.");
      setStep(2);
      setTimeout(() => setSuccess(null), 3500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to request password reset.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp) {
      setError("Please enter the OTP.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await verifyResetOtp(email, otp);
      setSuccess("OTP verified successfully.");
      setStep(3);
      setTimeout(() => setSuccess(null), 3500);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!isStrongPassword(newPassword)) {
      setError("Please meet all password requirements.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await resetPassword(email, otp, newPassword);
      setSuccess(res.message || "Password reset successfully!");
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  const steps = ["Email", "Verify Code", "New Password"];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 bg-[#0f2a43] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 25%, #14b8a6 0%, transparent 45%), radial-gradient(circle at 80% 75%, #38bdf8 0%, transparent 45%)",
          }}
        />
        <Link href="/" className="relative z-10 flex items-center gap-2.5 w-fit">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-teal-300">
            <BriefcaseBusiness size={20} strokeWidth={2.2} />
          </div>
          <span className="text-2xl font-bold font-heading tracking-tight">
            Quick<span className="text-teal-300">Serve</span>
          </span>
        </Link>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-4xl font-bold font-heading leading-tight tracking-tight">
            {t("auth_hero_forgot_title_1")}{" "}
            <span className="text-teal-300">{t("auth_hero_forgot_title_2")}</span>
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            {t("auth_hero_forgot_desc")}
          </p>
          <ul className="space-y-3 pt-2">
            {[
              t("auth_feature_bank"),
              t("auth_feature_2fa"),
              t("auth_feature_recovery"),
            ].map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-slate-200">
                <CheckCircle2 size={17} className="text-teal-300 shrink-0" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          &copy; {new Date().getFullYear()} QuickServe. All rights reserved.
        </p>
      </div>

      {/* Right Reset Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <BriefcaseBusiness size={18} />
            </div>
            <span className="text-xl font-bold font-heading text-foreground">
              Quick<span className="text-secondary">Serve</span>
            </span>
          </Link>

          <div className="mb-6">
            <div className="w-11 h-11 rounded-xl bg-primary-soft border border-primary/15 flex items-center justify-center text-primary mb-4">
              {step === 4 ? (
                <ShieldCheck size={22} />
              ) : step === 1 ? (
                <Mail size={22} />
              ) : (
                <KeyRound size={22} />
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              {step === 4
                ? t("auth_reset_pass_title")
                : step === 3
                  ? t("auth_new_password")
                  : step === 2
                    ? t("auth_verify_otp_title")
                    : t("auth_forgot_pass_title")}
            </h2>
            <p className="text-sm text-text-muted mt-1.5">
              {step === 4
                ? t("auth_reset_pass_subtitle")
                : step === 3
                  ? t("auth_enter_new_password")
                  : step === 2
                    ? t("auth_verify_otp_subtitle")
                    : t("auth_forgot_pass_subtitle")}
            </p>
          </div>

          {step < 4 && (
            <div className="flex items-center gap-2 mb-6">
              {steps.map((label, idx) => {
                const sNum = idx + 1;
                const active = step >= sNum;
                return (
                  <div key={label} className="flex-1 space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        active ? "bg-secondary" : "bg-border"
                      }`}
                    />
                    <p
                      className={`text-[11px] font-semibold ${
                        step === sNum ? "text-foreground" : "text-text-muted"
                      }`}
                    >
                      {sNum}. {label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {error && (
            <div className="bg-danger-soft border border-danger/20 text-danger p-3.5 rounded-xl mb-5 text-sm flex items-start gap-2.5">
              <AlertCircle size={17} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="bg-success-soft border border-success/20 text-success p-3.5 rounded-xl mb-5 text-sm flex items-start gap-2.5">
              <CheckCircle2 size={17} className="shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-[var(--card-shadow)]">
            {step === 1 && (
              <form onSubmit={handleRequestOtp} className="space-y-5">
                <Input
                  label={t("auth_email_address")}
                  type="email"
                  name="email"
                  id="email"
                  autoComplete="email"
                  placeholder={t("auth_enter_registered_email")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  {loading ? t("auth_sending") : t("auth_send_reset_code")}
                </Button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <Input
                  label={t("auth_reset_code_otp")}
                  type="text"
                  name="otp"
                  id="otp"
                  placeholder={t("auth_eg_otp")}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  className="text-center tracking-[0.35em] text-lg font-bold"
                />
                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  {loading ? "Verifying…" : "Verify OTP"}
                </Button>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={loading}
                    className="text-xs font-semibold text-secondary hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {t("auth_didnt_receive_code")}
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div>
                  <PasswordInput
                    label={t("auth_new_password")}
                    name="newPassword"
                    id="newPassword"
                    placeholder={t("auth_enter_new_password")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <PasswordStrengthIndicator password={newPassword} />
                </div>

                <PasswordInput
                  label={t("auth_confirm_new_password_label")}
                  name="confirmPassword"
                  id="confirmPassword"
                  placeholder={t("auth_confirm_new_password")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />

                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  {loading ? t("auth_resetting") : t("auth_reset_password_btn")}
                </Button>
              </form>
            )}

            {step === 4 && (
              <Button
                size="lg"
                onClick={() => router.push("/auth/login")}
                className="w-full"
              >
                {t("auth_go_to_login")}
                <ArrowRight size={16} />
              </Button>
            )}
          </div>

          {step !== 4 && (
            <div className="mt-6">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-text-muted hover:text-foreground transition-colors"
              >
                <ArrowLeft size={15} />
                {t("auth_back_to_login")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
