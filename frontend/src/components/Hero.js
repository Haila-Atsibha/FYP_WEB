"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, ShieldCheck, Clock, Star, ArrowRight } from "lucide-react";
import { useTranslation } from "../hooks/useTranslation";

export default function Hero() {
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/services?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/services");
    }
  };

  return (
    <section className="relative bg-hero-surface border-b border-border overflow-hidden">
      <div className="absolute inset-0 bg-grid-subtle opacity-35 pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 mb-6 px-3.5 py-1.5 rounded-full bg-secondary-soft border border-secondary/20 text-secondary text-xs font-semibold tracking-wide"
          >
            <ShieldCheck size={14} />
            <span>{t("hero_badge")}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold font-heading text-foreground tracking-tight leading-[1.1]"
          >
            {t("hero_title_1")}{" "}
            <span className="text-secondary">{t("hero_title_2")}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="mt-5 text-base sm:text-lg text-text-muted max-w-2xl mx-auto leading-relaxed"
          >
            {t("hero_subtitle")}
          </motion.p>

          {/* Search bar */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15 }}
            className="mt-8 max-w-2xl mx-auto"
          >
            <div className="flex flex-col sm:flex-row gap-2.5 p-2 bg-surface border border-border rounded-2xl shadow-[var(--card-shadow-hover)] focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15 transition-all">
              <div className="relative flex-1 flex items-center">
                <Search size={18} className="absolute left-3.5 text-text-muted pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What service do you need? e.g. plumber, cleaner, tutor…"
                  className="w-full bg-transparent pl-10 pr-3 py-2.5 text-sm sm:text-base text-foreground placeholder:text-text-muted focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer shrink-0"
              >
                {t("hero_order_btn")}
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.form>

          {/* Secondary actions */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.25 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-text-muted"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-secondary" />
              Identity-verified providers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={14} className="text-secondary" />
              Real-time booking tracking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star size={14} className="text-secondary" />
              Honest customer ratings
            </span>
          </motion.div>

          <div className="mt-7 flex items-center justify-center gap-3">
            <Link
              href="/auth/register"
              className="text-sm font-semibold text-primary hover:text-secondary transition-colors inline-flex items-center gap-1"
            >
              Offer your services on QuickServe
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
