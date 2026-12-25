"use client";

import React from "react";

const VARIANTS = {
  default: "bg-surface-subtle border-border text-text-secondary",
  primary: "bg-primary-soft border-primary/15 text-primary",
  accent: "bg-secondary-soft border-secondary/20 text-secondary",
  success: "bg-success-soft border-success/20 text-success",
  warning: "bg-warning-soft border-warning/20 text-warning",
  danger: "bg-danger-soft border-danger/20 text-danger",
  info: "bg-info-soft border-info/20 text-info",
  secondary: "bg-surface-subtle border-border text-text-muted",
};

const DOT_COLORS = {
  default: "bg-text-muted",
  primary: "bg-primary",
  accent: "bg-secondary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  secondary: "bg-text-muted",
};

const Badge = ({
  children,
  variant = "default",
  dot = false,
  className = "",
}) => {
  const v = VARIANTS[variant] || VARIANTS.default;
  const dotColor = DOT_COLORS[variant] || DOT_COLORS.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${v} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />}
      {children}
    </span>
  );
};

export default Badge;
