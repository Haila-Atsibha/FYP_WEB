"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  size = "md",
  children,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handler);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handler);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Dialog"}
    >
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <div
        className={`relative bg-surface border border-border rounded-2xl shadow-[var(--popover-shadow)] w-full ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        } max-h-[90vh] flex flex-col overflow-hidden`}
      >
        {(title || onClose) && (
          <div
            className={`flex items-start justify-between gap-4 px-6 pt-5 ${
              title ? "pb-4 border-b border-border" : "pb-0"
            }`}
          >
            <div className="min-w-0">
              {title && (
                <h3 className="text-lg font-bold text-foreground font-heading truncate">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-sm text-text-muted mt-0.5">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors shrink-0 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">{children}</div>
      </div>
    </div>
  );
}
