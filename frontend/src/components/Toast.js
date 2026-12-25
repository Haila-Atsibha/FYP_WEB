"use client";

import React from "react";
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react";

const icons = {
  success: <CheckCircle2 className="text-success" size={18} />,
  error: <AlertCircle className="text-danger" size={18} />,
  warning: <AlertTriangle className="text-warning" size={18} />,
  info: <Info className="text-info" size={18} />,
};

const accents = {
  success: "border-l-success",
  error: "border-l-danger",
  warning: "border-l-warning",
  info: "border-l-info",
};

export default function Toast({ toast, onRemove }) {
  return (
    <div
      role="status"
      className={`flex items-center gap-3 p-3.5 rounded-xl bg-surface border border-border border-l-4 ${
        accents[toast.type] || accents.info
      } shadow-[var(--popover-shadow)] min-w-[260px] max-w-[calc(100vw-2rem)]`}
    >
      <div className="shrink-0">{icons[toast.type] || icons.info}</div>
      <div className="flex-1 text-sm font-medium text-foreground">{toast.message}</div>
      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        className="shrink-0 p-1 rounded-lg text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
        aria-label="Dismiss notification"
      >
        <X size={15} />
      </button>
    </div>
  );
}
