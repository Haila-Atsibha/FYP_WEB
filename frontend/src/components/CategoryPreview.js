"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Layers } from "lucide-react";
import { useTranslation } from "../hooks/useTranslation";

export default function CategoryPreview({ categories }) {
  const { t } = useTranslation();

  if (!categories || categories.length === 0) return null;

  return (
    <section id="categories" className="py-16 sm:py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              Browse by category
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              {t("explore_services_title")}
            </h2>
            <p className="text-text-muted mt-2 max-w-xl text-sm sm:text-base">
              {t("explore_services_subtitle")}
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-secondary transition-colors shrink-0"
          >
            {t("view_all_services")}
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.2) }}
            >
              <Link
                href={`/services?category=${cat.id}`}
                className="group flex flex-col h-full bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] hover:border-secondary/40 hover:shadow-[var(--card-shadow-hover)] hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary-soft border border-primary/10 flex items-center justify-center text-primary group-hover:bg-secondary group-hover:text-white group-hover:border-secondary transition-colors">
                    <Layers size={18} strokeWidth={1.8} />
                  </div>
                  <ArrowUpRight
                    size={16}
                    className="text-text-muted group-hover:text-secondary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                  />
                </div>
                <h3 className="text-base font-bold font-heading text-foreground group-hover:text-secondary transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs sm:text-sm text-text-muted line-clamp-2 leading-relaxed mt-1.5 flex-1">
                  {cat.description || t("category_default_desc")}
                </p>
                {cat.providerCount !== undefined && (
                  <p className="text-xs font-semibold text-text-secondary mt-3 pt-3 border-t border-border">
                    {cat.providerCount} verified provider{cat.providerCount === 1 ? "" : "s"}
                  </p>
                )}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
