"use client";

import { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Globe,
  Compass,
  BriefcaseBusiness,
  LayoutDashboard,
  CalendarCheck,
  MessageSquare,
  UserCog,
  Users,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import CommandPalette from "./CommandPalette";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../hooks/useTranslation";

const MOBILE_TABS = {
  customer: [
    { label: "Home", href: "/customer", icon: LayoutDashboard },
    { label: "Bookings", href: "/customer/bookings", icon: CalendarCheck },
    { label: "Messages", href: "/customer/messages", icon: MessageSquare },
    { label: "Profile", href: "/customer/profile", icon: UserCog },
  ],
  provider: [
    { label: "Home", href: "/provider", icon: LayoutDashboard },
    { label: "Bookings", href: "/provider/bookings", icon: CalendarCheck },
    { label: "Messages", href: "/provider/messages", icon: MessageSquare },
    { label: "Profile", href: "/provider/profile", icon: UserCog },
  ],
  admin: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Bookings", href: "/admin/bookings", icon: CalendarCheck },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Verify", href: "/admin/pending", icon: ShieldCheck },
  ],
};

function isTabActive(pathname, href) {
  if (href === "/customer" || href === "/provider" || href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname?.startsWith(`${href}/`);
}

export default function DashboardLayout({ children }) {
  const { user } = useContext(AuthContext);
  const { language, toggleLanguage } = useTranslation();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const bottomTabs = MOBILE_TABS[user?.role] || [];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen flex bg-background text-foreground w-full">
      {/* Desktop Sidebar */}
      <div className="hidden md:block shrink-0 print:hidden">
        <Sidebar role={user?.role} />
      </div>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-b border-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-border bg-surface text-foreground hover:bg-surface-hover transition-colors"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={18} />
            </button>

            <Link href="/" className="md:hidden flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
                <BriefcaseBusiness size={14} />
              </div>
              <span className="text-base font-bold font-heading text-foreground">
                Quick<span className="text-secondary">Serve</span>
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-2 text-sm text-text-muted">
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-surface-hover hover:text-foreground transition-colors font-medium"
              >
                <Compass size={15} className="text-secondary" />
                Browse Marketplace
              </Link>
              <CommandPalette />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-border bg-surface text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors text-xs font-semibold cursor-pointer"
              title="Toggle language"
            >
              <Globe size={14} />
              <span className="hidden sm:inline">{language === "en" ? "EN" : "አማ"}</span>
            </button>

            <NotificationBell />

            <ThemeToggle />

            <Link
              href={user?.role === "admin" ? "/admin" : `/${user?.role || "customer"}/profile`}
              className="flex items-center gap-2 pl-2 ml-1 border-l border-border"
            >
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground overflow-hidden flex items-center justify-center font-bold text-xs shrink-0">
                {user?.profile_image_url ? (
                  <img
                    src={user.profile_image_url}
                    alt={user?.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  user?.name?.[0]?.toUpperCase() || "U"
                )}
              </div>
              <span className="hidden lg:inline text-sm font-medium text-foreground max-w-[140px] truncate">
                {user?.name}
              </span>
            </Link>
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div
              className="md:hidden fixed inset-0 z-50"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", damping: 32, stiffness: 360 }}
                className="absolute top-0 left-0 bottom-0 w-[min(288px,86vw)] shadow-2xl"
              >
                <Sidebar
                  role={user?.role}
                  isMobile
                  onClose={() => setMobileMenuOpen(false)}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          <div className="max-w-7xl mx-auto space-y-6 pb-20 md:pb-10">{children}</div>
        </main>

        {/* Mobile Bottom Tab Bar */}
        {bottomTabs.length > 0 && (
          <nav
            aria-label="Quick navigation"
            className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-t border-border grid grid-cols-4 print:hidden"
          >
            {bottomTabs.map((tab) => {
              const Icon = tab.icon;
              const active = isTabActive(pathname, tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                    active ? "text-secondary" : "text-text-muted hover:text-foreground"
                  }`}
                >
                  <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
