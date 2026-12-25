"use client";

import React, { useState, useEffect, useContext } from "react";
import Link from "next/link";
import {
  Bell,
  Clock,
  MessageSquare,
  AlertCircle,
  CheckCheck,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import PageHeader from "./PageHeader";
import Badge from "./Badge";
import Button from "./Button";
import EmptyState from "./EmptyState";
import Skeleton from "./Skeleton";
import api, {
  NOTIFICATIONS_UPDATED_EVENT,
  emitNotificationsUpdated,
} from "../services/api";

export default function NotificationsView({ homeHref = "/customer" }) {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await api.get("/api/notifications");
      setNotifications(response.data || []);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchNotifications();
    }
  }, [user, authLoading]);

  useEffect(() => {
    const handleUpdated = (e) => {
      const detail = e?.detail || {};
      if (detail.action === "mark-all") {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      } else if (detail.action === "mark-one" && detail.id !== undefined) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === detail.id ? { ...n, is_read: true } : n))
        );
      }
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    };
  }, []);

  const handleMarkAsRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    emitNotificationsUpdated({ action: "mark-one", id });
    try {
      await api.put(`/api/notifications/${id}/read`, {}, { silent: true });
    } catch (err) {
      console.error("Error marking as read:", err);
      fetchNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    emitNotificationsUpdated({ action: "mark-all" });
    try {
      await api.put("/api/notifications/read-all", {}, { silent: true });
    } catch (err) {
      console.error("Error marking all as read:", err);
      fetchNotifications();
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const getIcon = (type) => {
    switch (type) {
      case "booking":
        return <Calendar size={17} />;
      case "message":
        return <MessageSquare size={17} />;
      case "system":
        return <Bell size={17} />;
      default:
        return <AlertCircle size={17} />;
    }
  };

  const getTone = (type) => {
    switch (type) {
      case "booking":
        return "bg-info-soft text-info";
      case "message":
        return "bg-success-soft text-success";
      case "system":
        return "bg-primary-soft text-primary";
      default:
        return "bg-warning-soft text-warning";
    }
  };

  const timeAgo = (dateString) => {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return t("time_just_now");
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} ${t("time_m_ago")}`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${t("time_h_ago")}`;
    return date.toLocaleDateString();
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: homeHref },
          { label: "Notifications" },
        ]}
        title={t("notifications_title")}
        description={t("notifications_subtitle")}
        badge={
          unreadCount > 0 ? (
            <Badge variant="accent" dot>
              {unreadCount} unread
            </Badge>
          ) : null
        }
        actions={
          unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck size={15} />
              {t("mark_all_read")}
            </Button>
          )
        }
      />

      <div className="space-y-3">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={t("all_caught_up")}
            description={t("no_notifications_desc")}
          />
        ) : (
          notifications.map((notification) => {
            const Wrapper = notification.link ? Link : "div";
            return (
              <Wrapper
                key={notification.id}
                href={notification.link || "#"}
                onClick={() =>
                  !notification.is_read && handleMarkAsRead(notification.id)
                }
                className={`block bg-surface border rounded-2xl p-4 sm:p-5 transition-all hover:border-border-strong ${
                  notification.is_read
                    ? "border-border"
                    : "border-secondary/40 border-l-4 border-l-secondary shadow-[var(--card-shadow)]"
                }`}
              >
                <div className="flex gap-4">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getTone(
                      notification.type
                    )}`}
                  >
                    {getIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-bold text-sm text-foreground">
                        {notification.title}
                      </h4>
                      <span className="text-[11px] text-text-muted flex items-center gap-1 shrink-0">
                        <Clock size={11} />
                        {timeAgo(notification.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-text-muted leading-relaxed">
                      {notification.message}
                    </p>
                    {notification.link && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-secondary pt-1">
                        {t("view_details")} <ChevronRight size={13} />
                      </span>
                    )}
                  </div>
                </div>
              </Wrapper>
            );
          })
        )}
      </div>
    </div>
  );
}
