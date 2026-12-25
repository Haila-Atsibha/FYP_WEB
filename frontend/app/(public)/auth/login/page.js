"use client";

import { useState, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import Input from "../../../../src/components/Input";
import PasswordInput from "../../../../src/components/PasswordInput";
import Button from "../../../../src/components/Button";
import Link from "next/link";
import { BriefcaseBusiness, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useContext(AuthContext);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(formData.email, formData.password);
      setFormData({ email: "", password: "" });
    } catch (err) {
      const errorMessage = err.response?.data?.message || t("auth_failed_login");
      if (errorMessage.includes("EMAIL_NOT_VERIFIED|")) {
        window.location.href = `/auth/verify-email?email=${encodeURIComponent(formData.email)}`;
        return;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 bg-[#0f2a43] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #14b8a6 0%, transparent 45%), radial-gradient(circle at 80% 80%, #38bdf8 0%, transparent 45%)",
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
            {t("auth_hero_login_title_1")}{" "}
            <span className="text-teal-300">{t("auth_hero_login_title_2")}</span>
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            {t("auth_hero_login_desc")}
          </p>
          <ul className="space-y-3 pt-2">
            {[
              t("auth_feature_verified"),
              t("auth_feature_secure_pay"),
              t("auth_feature_instant"),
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

      {/* Right Form Panel */}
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

          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              {t("auth_login_title")}
            </h2>
            <p className="text-sm text-text-muted mt-1.5">{t("auth_login_subtitle")}</p>
          </div>

          {error && (
            <div className="bg-danger-soft border border-danger/20 text-danger p-3.5 rounded-xl mb-6 text-sm flex items-start gap-2.5">
              <AlertCircle size={17} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-[var(--card-shadow)]">
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label={t("auth_email")}
                type="email"
                name="email"
                id="email"
                autoComplete="email"
                placeholder={t("auth_email_placeholder")}
                value={formData.email}
                onChange={handleChange}
                required
              />

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-text-secondary"
                  >
                    {t("auth_password")}
                  </label>
                  <Link
                    href="/auth/forgot-password"
                    className="text-xs font-semibold text-secondary hover:underline"
                  >
                    {t("auth_forgot_pass_link")}
                  </Link>
                </div>
                <PasswordInput
                  name="password"
                  id="password"
                  autoComplete="current-password"
                  placeholder={t("auth_password_placeholder")}
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <Button type="submit" size="lg" className="w-full mt-2" loading={loading}>
                {loading ? t("auth_logging_in") : t("auth_login_btn")}
                {!loading && <ArrowRight size={16} />}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-text-muted">
            {t("auth_no_account")}{" "}
            <Link
              href="/auth/register"
              className="text-primary font-semibold hover:text-secondary transition-colors"
            >
              {t("auth_create_account_link")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
