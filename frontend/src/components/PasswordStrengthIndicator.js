"use client";

import { Check, X, ShieldCheck } from "lucide-react";
import { getPasswordChecks, isStrongPassword } from "../utils/passwordValidation";

const RULES = [
  { key: "minLength", label: "At least 8 characters" },
  { key: "hasUppercase", label: "One uppercase letter (A–Z)" },
  { key: "hasLowercase", label: "One lowercase letter (a–z)" },
  { key: "hasNumber", label: "One number (0–9)" },
  { key: "hasSpecial", label: "One special character (!@#$…)" },
];

export default function PasswordStrengthIndicator({ password = "" }) {
  const checks = getPasswordChecks(password);
  const hasInput = password.length > 0;
  const allMet = isStrongPassword(password);

  return (
    <div
      className="mt-2.5 rounded-xl border border-border bg-surface-subtle p-3.5"
      aria-live="polite"
    >
      <p className="text-[11px] font-semibold text-text-muted mb-2 uppercase tracking-wider">
        Password requirements
      </p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {RULES.map(({ key, label }) => {
          const met = checks[key];
          const stateClass = !hasInput
            ? "text-text-muted"
            : met
              ? "text-success"
              : "text-danger";

          return (
            <li
              key={key}
              className={`flex items-center gap-2 text-xs font-medium transition-colors ${stateClass}`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  !hasInput
                    ? "border-border-strong bg-surface"
                    : met
                      ? "border-success/40 bg-success-soft"
                      : "border-danger/40 bg-danger-soft"
                }`}
              >
                {hasInput ? (
                  met ? <Check size={10} strokeWidth={3} /> : <X size={10} strokeWidth={3} />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-text-muted/60" />
                )}
              </span>
              {label}
            </li>
          );
        })}
      </ul>

      {allMet && hasInput && (
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-success/20 bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
          <ShieldCheck size={14} className="shrink-0" />
          Strong password
        </div>
      )}
    </div>
  );
}
