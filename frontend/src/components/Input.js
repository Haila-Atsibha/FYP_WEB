"use client";

import React from "react";
import { ChevronDown } from "lucide-react";

const BASE_FIELD =
  "w-full bg-surface border border-border text-foreground rounded-xl px-3.5 py-2.5 text-sm transition-all placeholder:text-text-muted/70 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary hover:border-border-strong disabled:opacity-60 disabled:cursor-not-allowed";

export default function Input({
  label,
  hint,
  error,
  icon: Icon,
  type = "text",
  className = "",
  wrapperClassName = "",
  id,
  ...rest
}) {
  const inputId = id || rest.name;

  return (
    <div className={`${label ? "space-y-1.5" : ""} ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block font-medium text-text-secondary text-sm"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
        )}
        <input
          id={inputId}
          type={type}
          className={`${BASE_FIELD} ${Icon ? "pl-10" : ""} ${
            error ? "border-danger focus:border-danger focus:ring-danger/20" : ""
          } ${className}`}
          {...rest}
        />
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
}

export function Textarea({
  label,
  hint,
  error,
  rows = 4,
  className = "",
  wrapperClassName = "",
  id,
  ...rest
}) {
  const fieldId = id || rest.name;
  return (
    <div className={`${label ? "space-y-1.5" : ""} ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block font-medium text-text-secondary text-sm"
        >
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        className={`${BASE_FIELD} resize-y ${
          error ? "border-danger focus:border-danger focus:ring-danger/20" : ""
        } ${className}`}
        {...rest}
      />
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
}

export function Select({
  label,
  hint,
  error,
  icon: Icon,
  children,
  className = "",
  wrapperClassName = "",
  id,
  ...rest
}) {
  const fieldId = id || rest.name;
  return (
    <div className={`${label ? "space-y-1.5" : ""} ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block font-medium text-text-secondary text-sm"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
          />
        )}
        <select
          id={fieldId}
          className={`${BASE_FIELD} appearance-none pr-10 cursor-pointer ${
            Icon ? "pl-10" : ""
          } ${
            error ? "border-danger focus:border-danger focus:ring-danger/20" : ""
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          size={16}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
        />
      </div>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
}
