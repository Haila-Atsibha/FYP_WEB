"use client";

import React from "react";
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here yet",
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={`bg-surface border border-dashed border-border rounded-2xl py-14 px-6 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-text-muted mb-4">
        <Icon size={22} strokeWidth={1.75} />
      </div>
      <h3 className="text-base font-bold text-foreground font-heading">{title}</h3>
      {description && (
        <p className="text-sm text-text-muted mt-1.5 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
