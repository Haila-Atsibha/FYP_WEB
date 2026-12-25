"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AuthContext } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import { User, LogOut, BriefcaseBusiness, Globe, Menu, X, LayoutDashboard } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "../hooks/useTranslation";

const HIDDEN_PREFIXES = ["/customer", "/provider", "/admin", "/chat"];
const AUTH_SPLIT_ROUTES = ["/auth/login", "/auth/register", "/auth/forgot-password"];

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const { t, language, toggleLanguage } = useTranslation();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  // Dashboard and split auth layouts provide their own navigation chrome
  if (
    pathname &&
    (HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
      AUTH_SPLIT_ROUTES.includes(pathname))
  ) {
    return null;
  }

  const closeMenu = () => setMobileOpen(false);
  const isServicesActive = pathname === "/services" || pathname?.startsWith("/services/");

  return (
    <>
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center gap-4">
        <div className="flex items-center gap-8 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-xs">
              <BriefcaseBusiness size={18} strokeWidth={2.2} />
            </div>
            <span className="text-lg font-bold font-heading tracking-tight text-foreground">
              Quick<span className="text-secondary">Serve</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            <Link
              href="/services"
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                isServicesActive
                  ? "bg-primary-soft text-primary"
                  : "text-text-secondary hover:text-foreground hover:bg-surface-hover"
              }`}
            >
              {t("nav_menu")}
            </Link>
            <Link
              href="/#how-it-works"
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors"
            >
              {t("nav_how_it_works")}
            </Link>
            <Link
              href="/#categories"
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors"
            >
              {t("nav_categories")}
            </Link>
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />

          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border bg-surface text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors text-xs font-semibold cursor-pointer"
            title="Toggle Language"
          >
            <Globe size={15} />
            {language === "en" ? "EN" : "አማ"}
          </button>

          <div className="h-5 w-px bg-border mx-1" />

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={`/${user.role}`}
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-semibold transition-colors shadow-xs"
              >
                <div className="w-5 h-5 rounded-full bg-white/20 overflow-hidden flex items-center justify-center shrink-0">
                  {user?.profile_image_url ? (
                    <img
                      src={user.profile_image_url}
                      alt={user?.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <LayoutDashboard size={12} />
                  )}
                </div>
                {t("nav_dashboard")}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-border text-text-muted hover:text-danger hover:bg-danger-soft hover:border-danger/20 transition-colors cursor-pointer"
                title={t("nav_logout")}
                aria-label={t("nav_logout")}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors"
              >
                {t("nav_login")}
              </Link>
              <Link
                href="/auth/register"
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-sm font-semibold transition-colors shadow-xs"
              >
                {t("nav_join")}
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-border bg-surface text-foreground hover:bg-surface-hover transition-colors"
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
        >
          <Menu size={20} />
        </button>
      </div>
    </header>

    <AnimatePresence>
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
              onClick={closeMenu}
              aria-label="Close menu"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 360 }}
              className="absolute top-0 right-0 bottom-0 w-[min(300px,86vw)] bg-surface border-l border-border shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-5 h-16 border-b border-border">
                <span className="text-base font-bold font-heading text-foreground">
                  Quick<span className="text-secondary">Serve</span>
                </span>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="p-2 rounded-lg text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-1">
                <Link
                  href="/services"
                  onClick={closeMenu}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
                >
                  {t("nav_menu")}
                </Link>
                <Link
                  href="/#how-it-works"
                  onClick={closeMenu}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
                >
                  {t("nav_how_it_works")}
                </Link>
                <Link
                  href="/#categories"
                  onClick={closeMenu}
                  className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
                >
                  {t("nav_categories")}
                </Link>

                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-border my-3">
                  <ThemeToggle />
                  <button
                    type="button"
                    onClick={toggleLanguage}
                    className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-foreground transition-colors"
                  >
                    <Globe size={15} />
                    {language === "en" ? "English" : "አማርኛ"}
                  </button>
                </div>

                {user ? (
                  <div className="space-y-2 mt-2">
                    <Link
                      href={`/${user.role}`}
                      onClick={closeMenu}
                      className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                    >
                      <User size={16} />
                      {t("nav_dashboard")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenu();
                        logout();
                      }}
                      className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-danger text-sm font-semibold bg-danger-soft border border-danger/20"
                    >
                      <LogOut size={16} />
                      {t("nav_logout")}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 mt-2">
                    <Link
                      href="/auth/login"
                      onClick={closeMenu}
                      className="px-4 py-2.5 rounded-xl text-center text-sm font-semibold text-foreground border border-border hover:bg-surface-hover transition-colors"
                    >
                      {t("nav_login")}
                    </Link>
                    <Link
                      href="/auth/register"
                      onClick={closeMenu}
                      className="px-4 py-2.5 rounded-xl text-center text-sm font-semibold text-primary-foreground bg-primary hover:bg-primary-hover transition-colors"
                    >
                      {t("nav_join")}
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
