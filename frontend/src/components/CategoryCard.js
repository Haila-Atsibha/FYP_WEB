"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import Badge from "./Badge";
import { useTranslation } from "../hooks/useTranslation";

export default function CategoryCard({ category }) {
  const { t } = useTranslation();

  return (
    <Link
      href={`/services?category=${category.id}`}
      className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)] hover:border-secondary/40 hover:shadow-[var(--card-shadow-hover)] hover:-translate-y-0.5 transition-all group flex flex-col h-full"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl bg-primary-soft border border-primary/10 flex items-center justify-center text-primary group-hover:bg-secondary group-hover:text-white group-hover:border-secondary transition-colors">
          <Layers size={20} strokeWidth={1.8} />
        </div>
        <Badge variant="default">
          {category.providerCount ?? 0} {t("Providers")}
        </Badge>
      </div>
      <h3 className="font-bold font-heading text-base text-foreground mb-1.5 group-hover:text-secondary transition-colors">
        {t(category.name)}
      </h3>
      <p className="text-sm text-text-muted leading-relaxed mb-5 flex-1 line-clamp-2">
        {t(category.description) || t("Browse top-rated professionals in this category.")}
      </p>

      <span className="text-xs font-semibold text-primary group-hover:text-secondary inline-flex items-center gap-1.5 transition-colors">
        {t("View All Providers")}
        <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
      </span>
    </Link>
  );
}
