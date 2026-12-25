"use client";

import Link from "next/link";
import { Star, ArrowRight, Briefcase } from "lucide-react";
import Badge from "./Badge";
import { formatCurrency } from "../utils/formatCurrency";

export default function ServiceCard({ service, user }) {
  const { title, price, provider_name, provider_id, id } = service;
  const categoryLabel =
    service.category_name || service.category?.name || service.category || "Service";
  const providerLabel =
    provider_name || service.provider?.name || service.provider || "Verified Provider";
  const ratingVal = service.average_rating
    ? Number(service.average_rating).toFixed(1)
    : null;

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] hover:border-border-strong hover:shadow-[var(--card-shadow-hover)] hover:-translate-y-0.5 transition-all flex flex-col justify-between h-full group">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <Badge variant="accent" className="max-w-[65%] truncate">
            {categoryLabel}
          </Badge>
          <span className="font-bold font-heading text-base sm:text-lg text-foreground tabular-nums shrink-0">
            {formatCurrency(price)}
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-bold font-heading text-foreground group-hover:text-secondary transition-colors leading-snug line-clamp-2">
          {title}
        </h3>

        <Link
          href={`/services/${provider_id}`}
          className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-foreground transition-colors mt-1.5"
        >
          <Briefcase size={13} className="shrink-0" />
          <span className="truncate">{providerLabel}</span>
        </Link>

        {service.description && (
          <p className="text-xs text-text-muted mt-3 line-clamp-2 leading-relaxed">
            {service.description}
          </p>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-border space-y-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-foreground">
            <Star
              size={13}
              className={ratingVal ? "text-amber-500 fill-amber-500" : "text-text-muted"}
            />
            {ratingVal || "New"}
          </span>
          <span className="text-text-muted font-medium">
            {service.completedJobs ?? 0} bookings
          </span>
        </div>

        {user ? (
          <Link
            href={`/services/${provider_id}?service=${id}`}
            className="inline-flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-primary-foreground py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors"
          >
            <span>Book Service</span>
            <ArrowRight size={15} />
          </Link>
        ) : (
          <Link
            href={`/services/${provider_id}`}
            className="inline-flex items-center justify-center gap-2 w-full bg-surface-subtle hover:bg-primary hover:text-primary-foreground text-foreground border border-border hover:border-primary py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors"
          >
            <span>View &amp; Book</span>
            <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </div>
  );
}
