"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({
  className = "",
  wrapperClassName = "",
  label,
  id,
  ...rest
}) {
  const [visible, setVisible] = useState(false);
  const inputId = id || rest.name;

  return (
    <div className={label ? "space-y-1.5" : ""}>
      {label && (
        <label
          htmlFor={inputId}
          className="block font-medium text-text-secondary text-sm"
        >
          {label}
        </label>
      )}
      <div className={`relative ${wrapperClassName}`}>
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          className={
            className ||
            "w-full bg-surface border border-border text-foreground rounded-xl pl-3.5 pr-11 py-2.5 text-sm transition-all placeholder:text-text-muted/70 focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary hover:border-border-strong"
          }
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
          aria-label={visible ? "Hide password" : "Show password"}
          tabIndex={-1}
        >
          {visible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
        </button>
      </div>
    </div>
  );
}
