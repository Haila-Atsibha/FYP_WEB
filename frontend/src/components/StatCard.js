"use client";

import React from "react";
import Link from "next/link";

const TONE_MAP = {
  primary: "bg-primary-soft text-primary border-primary/10",
  accent: "bg-secondary-soft text-secondary border-secondary/15",
  success: "bg-success-soft text-success border-success/15",
  warning: "bg-warning-soft text-warning border-warning/15",
  danger: "bg-danger-soft text-danger border-danger/15",
  info: "bg-info-soft text-info border-info/15",
};

export default function StatCard({
  label,
  value,
  unit,
  hint,
  icon,
  tone = "primary",
  href,
  onClick,
  highlight = false,
}) {
  const toneClass = TONE_MAP[tone] || TONE_MAP.primary;

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
          {label}
        </span>
        {icon && (
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${toneClass}`}
          >
            {React.isValidElement(icon)
              ? React.cloneElement(icon, { size: 17 })
              : icon}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight tabular-nums">
          {value ?? 0}
        </span>
        {unit && <span className="text-xs font-semibold text-text-muted">{unit}</span>}
      </div>
      {hint && <p className="text-xs text-text-muted mt-1">{hint}</p>}
      {highlight && (
        <span
          className="absolute top-3 right-3 w-2 h-2 rounded-full bg-secondary"
          aria-hidden="true"
        />
      )}
    </>
  );

  const baseClass =
    "relative block bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] transition-all duration-150 text-left w-full";
  const interactiveClass =
    href || onClick
      ? "hover:border-border-strong hover:shadow-[var(--card-shadow-hover)] hover:-translate-y-0.5 cursor-pointer"
      : "";

  if (href) {
    return (
      <Link href={href} className={`${baseClass} ${interactiveClass}`}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} ${interactiveClass}`}>
        {content}
      </button>
    );
  }
  return <div className={baseClass}>{content}</div>;
}
