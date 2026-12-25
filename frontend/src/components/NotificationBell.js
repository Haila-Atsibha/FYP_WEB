"use client";

import { useState, useEffect, useRef, useContext } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Calendar, MessageSquare, AlertCircle, Clock } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import api, {
  NOTIFICATIONS_UPDATED_EVENT,
  emitNotificationsUpdated,
} from "../services/api";

export default function NotificationBell() {
  const { user } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const fetchSeqRef = useRef(0);

  const unread = items.filter((n) => !n.is_read).length;

  const fetchNotifications = async (showLoader = false) => {
    if (!user) return;
    const seq = ++fetchSeqRef.current;
    if (showLoader) setLoading(true);
    try {
      const res = await api.get("/api/notifications", { silent: true });
      if (seq !== fetchSeqRef.current) return;
      const list = Array.isArray(res.data) ? res.data : [];
      setItems(list);
    } catch {
      // keep silent in background header widget
    } finally {
      if (showLoader && seq === fetchSeqRef.current) setLoading(false);
    }
  };

  // Visibility-aware polling + instant cross-component sync
  useEffect(() => {
    if (!user) return;
    fetchNotifications(false);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchNotifications(false);
      }
    }, 30000);

    const handleVisibility = () => {
      if (!document.hidden) fetchNotifications(false);
    };

    const handleUpdated = (e) => {
      const detail = e?.detail || {};
      if (detail.action === "mark-all") {
        fetchSeqRef.current += 1;
        setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      } else if (detail.action === "mark-one" && detail.id !== undefined) {
        fetchSeqRef.current += 1;
        setItems((prev) =>
          prev.map((n) => (n.id === detail.id ? { ...n, is_read: true } : n))
        );
      } else {
        fetchNotifications(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    };
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) fetchNotifications(items.length === 0);
  };

  const handleMarkAllRead = async () => {
    fetchSeqRef.current += 1;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    emitNotificationsUpdated({ action: "mark-all" });
    try {
      await api.put("/api/notifications/read-all", {}, { silent: true });
    } catch {
      fetchNotifications(false);
    }
  };

  const handleMarkRead = async (id) => {
    fetchSeqRef.current += 1;
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    emitNotificationsUpdated({ action: "mark-one", id });
    try {
      await api.put(`/api/notifications/${id}/read`, {}, { silent: true });
    } catch {
      fetchNotifications(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "booking":
        return <Calendar size={14} className="text-info" />;
      case "message":
        return <MessageSquare size={14} className="text-success" />;
      default:
        return <AlertCircle size={14} className="text-warning" />;
    }
  };

  const timeAgo = (dateString) => {
    const secs = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (secs < 60) return "Just now";
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-border bg-surface text-text-secondary hover:text-foreground hover:bg-surface-hover transition-colors cursor-pointer"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[min(360px,calc(100vw-2rem))] bg-surface border border-border rounded-2xl shadow-[var(--popover-shadow)] overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">Notifications</h3>
              <p className="text-[11px] text-text-muted">
                {unread > 0 ? `${unread} unread` : "All caught up"}
              </p>
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline cursor-pointer"
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border/60 custom-scrollbar">
            {loading ? (
              <div className="py-10 text-center text-xs text-text-muted">Loading…</div>
            ) : items.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <Bell size={22} className="text-text-muted/50 mx-auto" />
                <p className="text-xs font-medium text-text-muted">No notifications yet</p>
              </div>
            ) : (
              items.slice(0, 8).map((n) => {
                const Wrapper = n.link ? Link : "div";
                return (
                  <Wrapper
                    key={n.id}
                    href={n.link || "#"}
                    onClick={() => {
                      if (!n.is_read) handleMarkRead(n.id);
                      if (n.link) setOpen(false);
                    }}
                    className={`flex gap-3 p-3.5 hover:bg-surface-hover transition-colors ${
                      n.is_read ? "" : "bg-secondary-soft/40"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-surface-subtle border border-border flex items-center justify-center shrink-0 mt-0.5">
                      {getIcon(n.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs truncate ${n.is_read ? "font-medium text-foreground" : "font-bold text-foreground"}`}>
                          {n.title}
                        </p>
                        <span className="text-[10px] text-text-muted shrink-0 inline-flex items-center gap-0.5">
                          <Clock size={9} /> {timeAgo(n.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-text-muted line-clamp-2 mt-0.5">
                        {n.message}
                      </p>
                    </div>
                  </Wrapper>
                );
              })
            )}
          </div>

          {user?.role && (
            <Link
              href={`/${user.role}/notifications`}
              onClick={() => setOpen(false)}
              className="block py-2.5 text-center text-xs font-semibold text-primary border-t border-border hover:bg-surface-hover transition-colors"
            >
              View all notifications
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
