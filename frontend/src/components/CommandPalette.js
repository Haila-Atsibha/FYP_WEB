"use client";

import { useState, useEffect, useRef, useContext } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  CalendarCheck,
  MessageSquare,
  Bell,
  AlertCircle,
  UserCog,
  Star,
  FileBarChart2,
  Shapes,
  Users,
  CreditCard,
  ShieldCheck,
  Sparkles,
  UserX,
  Compass,
  Home,
  ArrowRight,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";

const COMMANDS_BY_ROLE = {
  customer: [
    { label: "Dashboard", href: "/customer", icon: LayoutDashboard, group: "Workspace" },
    { label: "My Bookings", href: "/customer/bookings", icon: CalendarCheck, group: "Workspace" },
    { label: "Messages", href: "/customer/messages", icon: MessageSquare, group: "Workspace" },
    { label: "Notifications", href: "/customer/notifications", icon: Bell, group: "Workspace" },
    { label: "Complaints & Support", href: "/customer/complaints", icon: AlertCircle, group: "Workspace" },
    { label: "Profile Settings", href: "/customer/profile", icon: UserCog, group: "Workspace" },
  ],
  provider: [
    { label: "Dashboard", href: "/provider", icon: LayoutDashboard, group: "Workspace" },
    { label: "Bookings", href: "/provider/bookings", icon: CalendarCheck, group: "Workspace" },
    { label: "Messages", href: "/provider/messages", icon: MessageSquare, group: "Workspace" },
    { label: "Notifications", href: "/provider/notifications", icon: Bell, group: "Workspace" },
    { label: "Reviews & Ratings", href: "/provider/reviews", icon: Star, group: "Workspace" },
    { label: "Complaints", href: "/provider/complaints", icon: AlertCircle, group: "Workspace" },
    { label: "Reports & Earnings", href: "/provider/reports", icon: FileBarChart2, group: "Workspace" },
    { label: "Profile & Availability", href: "/provider/profile", icon: UserCog, group: "Workspace" },
  ],
  admin: [
    { label: "Platform Overview", href: "/admin", icon: LayoutDashboard, group: "Admin" },
    { label: "Bookings Management", href: "/admin/bookings", icon: CalendarCheck, group: "Admin" },
    { label: "User Management", href: "/admin/users", icon: Users, group: "Admin" },
    { label: "Verification Queue", href: "/admin/pending", icon: ShieldCheck, group: "Admin" },
    { label: "AI Approved Users", href: "/admin/ai-approved", icon: Sparkles, group: "Admin" },
    { label: "Service Categories", href: "/admin/categories", icon: Shapes, group: "Admin" },
    { label: "Subscriptions & Payments", href: "/admin/subscriptions", icon: CreditCard, group: "Admin" },
    { label: "Inactive Providers", href: "/admin/inactive-providers", icon: UserX, group: "Admin" },
    { label: "Complaints & Disputes", href: "/admin/complaints", icon: AlertCircle, group: "Admin" },
    { label: "Executive Reports", href: "/admin/reports", icon: FileBarChart2, group: "Admin" },
    { label: "Notifications", href: "/admin/notifications", icon: Bell, group: "Admin" },
  ],
};

const PUBLIC_COMMANDS = [
  { label: "Browse Marketplace", href: "/services", icon: Compass, group: "Marketplace" },
  { label: "Homepage", href: "/", icon: Home, group: "Marketplace" },
];

export default function CommandPalette() {
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const commands = [...(COMMANDS_BY_ROLE[user?.role] || []), ...PUBLIC_COMMANDS];
  const filtered = commands.filter((cmd) =>
    cmd.label.toLowerCase().includes(query.trim().toLowerCase()) ||
    cmd.group.toLowerCase().includes(query.trim().toLowerCase())
  );

  const navigate = (href) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden lg:inline-flex items-center gap-2 h-9 px-3 rounded-xl border border-border bg-background text-text-muted hover:text-foreground hover:border-border-strong transition-colors text-xs cursor-pointer"
        title="Quick Jump (Ctrl+K)"
      >
        <Search size={14} />
        <span>Quick jump…</span>
        <kbd className="ml-2 px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-[10px] font-semibold text-text-secondary">
          Ctrl K
        </kbd>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Quick navigation"
          >
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full max-w-lg bg-surface border border-border rounded-2xl shadow-[var(--popover-shadow)] overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <Search size={17} className="text-text-muted shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filtered[0]) {
                    navigate(filtered[0].href);
                  }
                }}
                placeholder="Jump to a page…"
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-text-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-text-muted cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto py-2 custom-scrollbar">
              {filtered.length === 0 ? (
                <p className="text-center text-sm text-text-muted py-8">
                  No matching pages found.
                </p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => navigate(item.href)}
                      className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-hover text-left transition-colors cursor-pointer group"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon size={16} className="text-text-muted group-hover:text-secondary shrink-0" />
                        <span className="text-sm font-medium text-foreground truncate">
                          {item.label}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-[11px] text-text-muted shrink-0">
                        {item.group}
                        <ArrowRight size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
          </div>,
          document.body
        )}
    </>
  );
}
