"use client";

export default function Card({
  children,
  className = "",
  hover = false,
  padding = "md",
  ...props
}) {
  const paddingClasses = {
    none: "",
    sm: "p-4",
    md: "p-5 sm:p-6",
    lg: "p-6 sm:p-8",
  };

  return (
    <div
      className={`bg-surface border border-border text-foreground rounded-2xl shadow-[var(--card-shadow)] transition-all duration-200 ${
        hover ? "hover:border-border-strong hover:shadow-[var(--card-shadow-hover)]" : ""
      } ${paddingClasses[padding] ?? paddingClasses.md} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
