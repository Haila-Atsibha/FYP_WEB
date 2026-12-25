"use client";

import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../../../src/context/AuthContext";
import ProtectedRoute from "../../../../src/components/ProtectedRoute";
import DashboardLayout from "../../../../src/components/DashboardLayout";
import PageHeader from "../../../../src/components/PageHeader";
import EmptyState from "../../../../src/components/EmptyState";
import { CardSkeleton } from "../../../../src/components/Skeleton";
import api from "../../../../src/services/api";
import { Star, MessageSquare, Calendar } from "lucide-react";
import { useTranslation } from "../../../../src/hooks/useTranslation";

export default function ProviderReviews() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useContext(AuthContext);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      fetchReviews();
      api.put("/api/notifications/mark-type", { type: "review" }).catch(() => {});
    }
  }, [user, authLoading]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/reviews/me");
      setReviews(response.data || []);
    } catch (err) {
      console.error("Error fetching provider reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : "0.0";

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    return {
      star,
      count,
      percentage: reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0,
    };
  });

  return (
    <ProtectedRoute roles={["provider"]}>
      <DashboardLayout>
        <div className="max-w-6xl space-y-6">
          <PageHeader
            breadcrumbs={[
              { label: "Dashboard", href: "/provider" },
              { label: "Reviews" },
            ]}
            title={t("provider_reviews_title")}
            description={t("provider_reviews_desc")}
          />

          {/* Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-[#0f2a43] text-white rounded-2xl p-8 flex flex-col items-center justify-center text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-200">
                {t("provider_reviews_overall_rating")}
              </p>
              <p className="text-5xl font-bold font-heading tracking-tight mt-2 tabular-nums">
                {averageRating}
              </p>
              <div className="flex gap-1 my-3">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={18}
                    className={
                      i < Math.round(Number(averageRating))
                        ? "text-amber-400 fill-amber-400"
                        : "text-white/25"
                    }
                  />
                ))}
              </div>
              <p className="text-xs text-slate-300">
                {t("provider_reviews_based_on")} {reviews.length}{" "}
                {t("provider_reviews_total_reviews")}
              </p>
            </div>

            <div className="lg:col-span-2 bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col justify-center space-y-3">
              {ratingCounts.map(({ star, count, percentage }) => (
                <div key={star} className="flex items-center gap-3">
                  <span className="w-10 text-xs font-bold text-foreground flex items-center gap-1 shrink-0">
                    {star} <Star size={12} className="text-amber-500 fill-amber-500" />
                  </span>
                  <div className="flex-1 h-2 bg-surface-subtle rounded-full overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="w-12 text-xs font-medium text-text-muted text-right tabular-nums shrink-0">
                    {percentage}% ({count})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold font-heading text-foreground flex items-center gap-2">
              <MessageSquare size={18} className="text-secondary" />
              {t("provider_reviews_recent_feedback")}
            </h3>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...Array(2)].map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <EmptyState
                icon={Star}
                title={t("provider_reviews_no_reviews")}
                description={t("provider_reviews_no_reviews_desc")}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((review) => (
                  <div
                    key={review.id}
                    className="bg-surface border border-border p-5 rounded-2xl shadow-[var(--card-shadow)] space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            className={
                              i < review.rating
                                ? "text-amber-500 fill-amber-500"
                                : "text-border-strong"
                            }
                          />
                        ))}
                      </div>
                      <span className="text-xs text-text-muted flex items-center gap-1">
                        <Calendar size={12} />
                        {new Date(review.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-sm text-foreground leading-relaxed">
                      &ldquo;{review.comment}&rdquo;
                    </p>

                    <div className="flex items-center gap-3 pt-3 border-t border-border">
                      <div className="w-8 h-8 rounded-full bg-primary-soft text-primary font-bold text-xs flex items-center justify-center shrink-0">
                        {review.customer_name?.[0]?.toUpperCase() || "C"}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {review.customer_name}
                        </p>
                        <p className="text-xs text-text-muted truncate">
                          {t("provider_reviews_booked")}{" "}
                          <span className="font-medium text-secondary">
                            {review.service_title}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
