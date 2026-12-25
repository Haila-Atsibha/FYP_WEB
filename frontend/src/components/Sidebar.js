"use client";

import Link from "next/link";
import { useContext, useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  LogOut,
  X,
  BriefcaseBusiness,
  LayoutDashboard,
  CalendarCheck,
  MessageSquare,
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
  Bell,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import api, { NOTIFICATIONS_UPDATED_EVENT } from "../services/api";

const menuByRole = {
  customer: [
    { id: "Dashboard", key: "sidebar_dashboard", href: "/customer", icon: LayoutDashboard },
    { id: "Bookings", key: "sidebar_bookings", href: "/customer/bookings", icon: CalendarCheck },
    { id: "Messages", key: "sidebar_messages", href: "/customer/messages", icon: MessageSquare },
    { id: "Notifications", key: "sidebar_notifications", href: "/customer/notifications", icon: Bell },
    { id: "Complaints", key: "sidebar_complaints", href: "/customer/complaints", icon: AlertCircle },
    { id: "Profile", key: "sidebar_profile", href: "/customer/profile", icon: UserCog },
  ],
  provider: [
    { id: "Dashboard", key: "sidebar_dashboard", href: "/provider", icon: LayoutDashboard },
    { id: "Bookings", key: "sidebar_bookings", href: "/provider/bookings", icon: CalendarCheck },
    { id: "Messages", key: "sidebar_messages", href: "/provider/messages", icon: MessageSquare },
    { id: "Notifications", key: "sidebar_notifications", href: "/provider/notifications", icon: Bell },
    { id: "Reviews", key: "sidebar_reviews", href: "/provider/reviews", icon: Star },
    { id: "Complaints", key: "sidebar_complaints", href: "/provider/complaints", icon: AlertCircle },
    { id: "Reports", key: "sidebar_reports", href: "/provider/reports", icon: FileBarChart2 },
    { id: "Profile", key: "sidebar_profile", href: "/provider/profile", icon: UserCog },
  ],
  admin: [
    { id: "Dashboard", key: "sidebar_dashboard", href: "/admin", icon: LayoutDashboard },
    { id: "Bookings", key: "sidebar_bookings", href: "/admin/bookings", icon: CalendarCheck },
    { id: "User Management", key: "sidebar_users", href: "/admin/users", icon: Users },
    { id: "Verification", key: "sidebar_verification", href: "/admin/pending", icon: ShieldCheck },
    { id: "AI Approved", key: "sidebar_ai_approved", href: "/admin/ai-approved", icon: Sparkles },
    { id: "Categories", key: "sidebar_categories", href: "/admin/categories", icon: Shapes },
    { id: "Subscriptions", key: "sidebar_subscriptions", href: "/admin/subscriptions", icon: CreditCard },
    { id: "Inactive Providers", key: "sidebar_inactive_providers", href: "/admin/inactive-providers", icon: UserX },
    { id: "Complaints", key: "sidebar_complaints", href: "/admin/complaints", icon: AlertCircle },
    { id: "Reports", key: "sidebar_reports", href: "/admin/reports", icon: FileBarChart2 },
    { id: "Notifications", key: "sidebar_notifications", href: "/admin/notifications", icon: Bell },
  ],
};

function isActivePath(pathname, href) {
  if (href === "/customer" || href === "/provider" || href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname?.startsWith(`${href}/`);
}

export default function Sidebar({ role, isMobile = false, onClose }) {
  const { t } = useTranslation();
  const { logout, user } = useContext(AuthContext);
  const pathname = usePathname();
  const [stats, setStats] = useState({
    bookings: 0,
    messages: 0,
    reviews: 0,
    verification: 0,
    notifications: 0,
  });

  const links = menuByRole[role] || [];

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get("/api/notifications/stats", { silent: true });
        setStats(res.data || {});
      } catch (err) {
        console.error("Error fetching badge stats:", err);
      }
    };

    if (user) {
      fetchStats();
      const interval = setInterval(() => {
        if (typeof document !== "undefined" && !document.hidden) {
          fetchStats();
        }
      }, 30000);
      const handleVisibility = () => {
        if (!document.hidden) fetchStats();
      };
      const handleNotificationsUpdated = (e) => {
        const detail = e?.detail || {};
        if (detail.action === "mark-all") {
          setStats({
            bookings: 0,
            messages: 0,
            reviews: 0,
            verification: 0,
            notifications: 0,
          });
        } else if (detail.action === "sync") {
          fetchStats();
        }
      };
      document.addEventListener("visibilitychange", handleVisibility);
      window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated);
      return () => {
        clearInterval(interval);
        document.removeEventListener("visibilitychange", handleVisibility);
        window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated);
      };
    }
  }, [user]);

  const getBadgeCount = (label) => {
    switch (label) {
      case "Bookings":
        return stats.bookings || 0;
      case "Messages":
        return stats.messages || 0;
      case "Reviews":
        return stats.reviews || 0;
      case "Verification":
        return stats.verification || 0;
      default:
        return 0;
    }
  };

  return (
    <aside
      className={`flex flex-col h-full bg-surface border-r border-border ${
        isMobile ? "w-full" : "w-64 sticky top-0 h-screen"
      }`}
    >
      {/* Brand */}
      <div className="shrink-0 h-16 px-5 border-b border-border flex items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 group min-w-0"
          onClick={isMobile ? onClose : undefined}
        >
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0">
            <BriefcaseBusiness size={16} strokeWidth={2.2} />
          </div>
          <span className="text-base font-bold font-heading text-foreground tracking-tight truncate">
            Quick<span className="text-secondary">Serve</span>
          </span>
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Role label */}
      <div className="px-5 pt-5 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          {role ? `${role} workspace` : t("sidebar_menu_header")}
        </p>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-4" aria-label="Dashboard navigation">
        <ul className="space-y-0.5">
          {links.map((item) => {
            const Icon = item.icon;
            const badgeCount = getBadgeCount(item.id);
            const active = isActivePath(pathname, item.href);
            const labelText = item.key ? t(item.key) : item.label;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={isMobile ? onClose : undefined}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary-soft text-primary font-semibold"
                      : "text-text-secondary hover:bg-surface-hover hover:text-foreground"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      size={17}
                      className={`shrink-0 ${active ? "text-secondary" : "text-text-muted"}`}
                      strokeWidth={active ? 2.2 : 1.8}
                    />
                    <span className="truncate">{labelText}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span className="bg-secondary text-secondary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center leading-tight">
                      {badgeCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer / User card */}
      <div className="shrink-0 p-3 border-t border-border space-y-2">
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-surface-subtle">
          <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground overflow-hidden flex items-center justify-center font-bold text-sm shrink-0">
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
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{user?.name || "User"}</p>
            <p className="text-[11px] font-medium text-text-muted capitalize truncate">
              {user?.role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onClose?.();
            logout();
          }}
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl text-sm font-medium text-text-secondary hover:text-danger hover:bg-danger-soft border border-transparent hover:border-danger/15 transition-colors cursor-pointer"
        >
          <LogOut size={16} />
          {t("nav_logout")}
        </button>
      </div>
    </aside>
  );
}
