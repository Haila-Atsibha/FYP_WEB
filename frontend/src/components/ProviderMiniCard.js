"use client";

import Link from "next/link";
import { Star, ShieldCheck, ArrowUpRight } from "lucide-react";
import Button from "./Button";

export default function ProviderMiniCard({ provider, variant = "horizontal" }) {
  const profileId = provider.provider_profile_id || provider.id;
  const imgUrl = provider.image || provider.profile_image_url;
  const rating = provider.rating || provider.average_rating;
  const category = provider.category || provider.categories?.[0] || "General Services";

  if (variant === "vertical") {
    return (
      <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] hover:border-border-strong hover:shadow-[var(--card-shadow-hover)] transition-all group flex flex-col h-full">
        <Link href={`/services/${profileId}`} className="flex items-start gap-3.5 mb-4">
          <div className="w-12 h-12 rounded-xl bg-primary-soft border border-border overflow-hidden shrink-0 flex items-center justify-center text-primary font-bold text-base">
            {imgUrl ? (
              <img src={imgUrl} alt={provider.name} className="w-full h-full object-cover" />
            ) : (
              provider.name?.[0]?.toUpperCase() || "P"
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h4 className="text-sm font-bold font-heading text-foreground group-hover:text-secondary transition-colors truncate">
                {provider.name}
              </h4>
              <ShieldCheck size={14} className="text-secondary shrink-0" title="Verified" />
            </div>
            <p className="text-xs text-text-muted truncate mt-0.5">{category}</p>
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                <Star size={12} className="text-amber-500 fill-amber-500" />
                {rating ? Number(rating).toFixed(1) : "New"}
              </span>
              <span className="text-border-strong">•</span>
              <span className="text-text-muted">{provider.completedJobs ?? 0} jobs</span>
            </div>
          </div>
        </Link>

        <div className="mt-auto pt-3 border-t border-border">
          <Link href={`/services/${profileId}`} className="block">
            <Button variant="outline" size="sm" className="w-full">
              View Profile
              <ArrowUpRight size={14} />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={`/services/${profileId}`}
      className="flex items-center justify-between gap-3 p-3 bg-surface border border-border rounded-xl hover:border-border-strong hover:bg-surface-hover transition-colors group"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-primary-soft border border-border overflow-hidden shrink-0 flex items-center justify-center text-primary font-bold text-xs">
          {imgUrl ? (
            <img src={imgUrl} alt={provider.name} className="w-full h-full object-cover" />
          ) : (
            provider.name?.[0]?.toUpperCase() || "P"
          )}
        </div>
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-secondary transition-colors">
            {provider.name}
          </h4>
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <span className="inline-flex items-center gap-0.5 text-foreground font-semibold">
              <Star size={11} className="text-amber-500 fill-amber-500" />
              {rating ? Number(rating).toFixed(1) : "New"}
            </span>
            <span>•</span>
            <span>{provider.completedJobs ?? 0} jobs</span>
          </div>
        </div>
      </div>
      <span className="text-xs font-semibold text-secondary shrink-0">View</span>
    </Link>
  );
}
