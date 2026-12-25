"use client";

import React from "react";
import Breadcrumbs from "./Breadcrumbs";

export default function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  badge,
  className = "",
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-sm text-text-muted mt-1 max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex items-center flex-wrap gap-2.5 shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}
