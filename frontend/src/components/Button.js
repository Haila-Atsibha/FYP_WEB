"use client";

import React from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-primary hover:bg-primary-hover text-primary-foreground border border-transparent shadow-xs",
  accent:
    "bg-secondary hover:bg-secondary-hover text-secondary-foreground border border-transparent shadow-xs",
  secondary:
    "bg-surface-subtle hover:bg-surface-hover text-foreground border border-border",
  outline:
    "bg-transparent hover:bg-surface-hover text-foreground border border-border",
  ghost:
    "bg-transparent hover:bg-surface-hover text-text-secondary hover:text-foreground border border-transparent",
  danger:
    "bg-danger hover:opacity-90 text-white border border-transparent shadow-xs",
  "danger-outline":
    "bg-danger-soft hover:bg-danger text-danger hover:text-white border border-danger/20",
  success:
    "bg-success hover:opacity-90 text-white border border-transparent shadow-xs",
};

const SIZE_CLASSES = {
  sm: "px-3.5 py-2 text-xs rounded-lg gap-1.5",
  md: "px-5 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3.5 text-sm sm:text-base rounded-xl gap-2.5",
  icon: "p-2.5 rounded-xl",
};

export default function Button({
  children,
  className = "",
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  type = "button",
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none cursor-pointer whitespace-nowrap ${variantClass} ${sizeClass} ${className}`}
      disabled={loading || disabled}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin h-4 w-4 shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
