"use client";

import Link from "next/link";
import { BriefcaseBusiness, ShieldCheck, Lock, Mail } from "lucide-react";
import { useTranslation } from "../hooks/useTranslation";

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-surface border-t border-border mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-border">
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
                <BriefcaseBusiness size={18} strokeWidth={2.2} />
              </div>
              <span className="text-lg font-bold font-heading tracking-tight text-foreground">
                Quick<span className="text-secondary">Serve</span>
              </span>
            </Link>
            <p className="text-sm text-text-muted max-w-sm leading-relaxed">
              Connecting customers with verified, top-rated local professionals.
              Fast scheduling, transparent pricing, and secure communication in one place.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-secondary" />
                KYC Verified Pros
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={14} className="text-secondary" />
                Secure Messaging
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail size={14} className="text-secondary" />
                24/7 Support Tickets
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">
              Marketplace
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="text-text-muted hover:text-foreground transition-colors">
                  {t("footer_home")}
                </Link>
              </li>
              <li>
                <Link href="/services" className="text-text-muted hover:text-foreground transition-colors">
                  {t("footer_services")}
                </Link>
              </li>
              <li>
                <Link href="/#categories" className="text-text-muted hover:text-foreground transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="text-text-muted hover:text-foreground transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-4">
              Account
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/auth/login" className="text-text-muted hover:text-foreground transition-colors">
                  {t("footer_login")}
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="text-text-muted hover:text-foreground transition-colors">
                  {t("footer_register")}
                </Link>
              </li>
              <li>
                <Link href="/auth/forgot-password" className="text-text-muted hover:text-foreground transition-colors">
                  Reset Password
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
          <p>&copy; {new Date().getFullYear()} {t("footer_copyright")}</p>
          <p>Built for reliable, transparent service booking.</p>
        </div>
      </div>
    </footer>
  );
}
