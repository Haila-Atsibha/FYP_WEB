"use client";

import { useState, useEffect, useContext, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Star,
  ShieldCheck,
  Clock,
  CheckCircle2,
  MessageSquare,
  CalendarX,
  ArrowLeft,
  Check,
  AlertCircle,
  ShoppingBag,
} from "lucide-react";
import api from "../../../../src/services/api";
import { AuthContext } from "../../../../src/context/AuthContext";
import Button from "../../../../src/components/Button";
import Badge from "../../../../src/components/Badge";
import EmptyState from "../../../../src/components/EmptyState";
import { formatCurrency } from "../../../../src/utils/formatCurrency";

function ProviderProfileContent() {
  const { providerId } = useParams();
  const searchParams = useSearchParams();
  const preselectId = searchParams.get("service");
  const { user } = useContext(AuthContext);
  const router = useRouter();

  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [unavailableDates, setUnavailableDates] = useState([]);

  useEffect(() => {
    const fetchProviderData = async () => {
      try {
        const [providerRes, reviewsRes] = await Promise.all([
          api.get(`/api/providers/${providerId}`),
          api.get(`/api/reviews/provider/${providerId}`),
        ]);
        const providerData = providerRes.data;
        setProvider(providerData);
        setReviews(reviewsRes.data || []);

        if (preselectId && providerData?.services?.length) {
          const found = providerData.services.find((s) => String(s.id) === String(preselectId));
          if (found) setSelectedService(found);
        }

        if (providerData?.provider_profile_id) {
          const unavailRes = await api.get(
            `/api/providers/${providerData.provider_profile_id}/unavailability`
          );
          setUnavailableDates(unavailRes.data || []);
        }
      } catch (e) {
        console.error(e);
        setError("Failed to load provider profile.");
      } finally {
        setLoading(false);
      }
    };
    fetchProviderData();
  }, [providerId, preselectId]);

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      router.push("/auth/login");
      return;
    }
    if (!selectedService) {
      setError("Please select a service first.");
      return;
    }

    const blockedSet = new Set(
      unavailableDates.map((d) => new Date(d.date).toISOString().split("T")[0])
    );
    if (scheduledDate && blockedSet.has(scheduledDate)) {
      setError("Provider is unavailable on the selected date. Please pick another date.");
      return;
    }

    setBookingLoading(true);
    setError("");
    try {
      await api.post("/api/bookings", {
        service_id: selectedService.id,
        description: description || "No special instructions.",
        ...(scheduledDate ? { scheduled_date: scheduledDate } : {}),
        ...(scheduledTime ? { scheduled_time: scheduledTime } : {}),
      });
      setSuccess(true);
      setTimeout(() => {
        router.push("/customer/bookings");
      }, 1600);
    } catch (e) {
      console.error(e);
      setError(e.response?.data?.message || "Booking failed. Please try again.");
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex justify-center">
        <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Provider not found"
          description="This provider profile may have been removed or is unavailable."
          action={
            <Link href="/services">
              <Button variant="primary">Browse Services</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="bg-background min-h-screen pb-16">
      {/* Subtle Top Band */}
      <div className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} />
            Back to Marketplace
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Provider Summary */}
          <div className="lg:col-span-1 space-y-5 lg:sticky lg:top-24">
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)]">
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-2xl bg-primary-soft border border-border overflow-hidden flex items-center justify-center text-3xl font-bold text-primary">
                  {provider.profile_image_url ? (
                    <img
                      src={provider.profile_image_url}
                      alt={provider.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    provider.name?.[0]?.toUpperCase() || "P"
                  )}
                </div>

                <h1 className="text-2xl font-bold font-heading text-foreground mt-4">
                  {provider.name}
                </h1>

                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="success" dot>
                    <ShieldCheck size={12} /> Verified Provider
                  </Badge>
                </div>

                <div className="flex items-center gap-1.5 mt-3 text-sm">
                  <Star size={15} className="text-amber-500 fill-amber-500" />
                  <span className="font-bold text-foreground">
                    {Number(provider.average_rating || 0).toFixed(1)}
                  </span>
                  <span className="text-text-muted">({reviews.length} reviews)</span>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-border space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  About
                </h2>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {provider.bio ||
                    "Dedicated to providing reliable, high-quality services for every customer."}
                </p>
              </div>

              <div className="mt-5 pt-5 border-t border-border space-y-3 text-sm text-text-secondary">
                <div className="flex items-center gap-2.5">
                  <Clock size={15} className="text-secondary shrink-0" />
                  <span>Typical response: 10–15 mins</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 size={15} className="text-secondary shrink-0" />
                  <span>{provider.completedJobs || 0} completed jobs</span>
                </div>
              </div>
            </div>

            {/* Availability Card */}
            <div className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">
                Availability
              </h3>
              {unavailableDates.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-danger flex items-center gap-1.5">
                    <CalendarX size={14} /> Unavailable on these dates:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {unavailableDates.map((d) => (
                      <Badge key={d.id} variant="danger">
                        {new Date(d.date).toLocaleDateString()}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm font-medium text-success flex items-center gap-2">
                  <CheckCircle2 size={16} /> Currently accepting bookings
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Services, Booking Panel & Reviews */}
          <div className="lg:col-span-2 space-y-10 min-w-0">
            {/* Step 1: Select Service */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                  Available Services
                </h2>
                <p className="text-sm text-text-muted mt-1">
                  Select a service below to configure and submit your booking request.
                </p>
              </div>

              {provider.services?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {provider.services.map((svc) => {
                    const isSelected = selectedService?.id === svc.id;
                    return (
                      <button
                        type="button"
                        key={svc.id}
                        onClick={() => {
                          setSelectedService(svc);
                          setError("");
                        }}
                        className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? "bg-primary-soft border-secondary ring-2 ring-secondary/15"
                            : "bg-surface border-border hover:border-border-strong shadow-[var(--card-shadow)]"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <h3 className="font-bold font-heading text-base text-foreground">
                              {svc.title}
                            </h3>
                            <span className="font-bold font-heading text-base text-foreground tabular-nums shrink-0">
                              {formatCurrency(svc.price)}
                            </span>
                          </div>
                          <p className="text-sm text-text-muted line-clamp-2 leading-relaxed">
                            {svc.description}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between pt-3 border-t border-border/70">
                          <span
                            className={`text-xs font-semibold ${
                              isSelected ? "text-secondary" : "text-text-muted"
                            }`}
                          >
                            {isSelected ? "Selected for booking" : "Click to select"}
                          </span>
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                              isSelected
                                ? "bg-secondary border-secondary text-white"
                                : "border-border-strong text-transparent"
                            }`}
                          >
                            <Check size={13} strokeWidth={3} />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={ShoppingBag}
                  title="No services listed"
                  description="This provider has not published any services yet."
                />
              )}
            </section>

            {/* Step 2: Booking Confirmation */}
            {selectedService && (
              <section className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow-hover)]">
                <div className="flex items-center gap-3 pb-4 border-b border-border mb-5">
                  <div className="w-9 h-9 rounded-xl bg-secondary-soft text-secondary flex items-center justify-center">
                    <ShoppingBag size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold font-heading text-foreground">
                      Complete Booking Request
                    </h2>
                    <p className="text-xs text-text-muted">
                      Review your selected service and add any helpful details for the provider.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleBooking} className="space-y-5">
                  <div className="p-4 bg-surface-subtle border border-border rounded-xl flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        Selected Service
                      </p>
                      <p className="text-base font-bold text-foreground truncate">
                        {selectedService.title}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        Total Price
                      </p>
                      <p className="text-xl sm:text-2xl font-bold font-heading text-foreground tabular-nums">
                        {formatCurrency(selectedService.price)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="booking-date"
                        className="block text-sm font-medium text-text-secondary"
                      >
                        Preferred Date (Optional)
                      </label>
                      <input
                        id="booking-date"
                        type="date"
                        min={new Date().toISOString().split("T")[0]}
                        value={scheduledDate}
                        onChange={(e) => {
                          setScheduledDate(e.target.value);
                          setError("");
                        }}
                        className="w-full bg-surface border border-border text-foreground rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="booking-time"
                        className="block text-sm font-medium text-text-secondary"
                      >
                        Preferred Time (Optional)
                      </label>
                      <input
                        id="booking-time"
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full bg-surface border border-border text-foreground rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="booking-notes"
                      className="block text-sm font-medium text-text-secondary"
                    >
                      Job Details &amp; Instructions (Optional)
                    </label>
                    <textarea
                      id="booking-notes"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the job, preferred timing, location notes, or tools needed…"
                      rows={3}
                      className="w-full bg-surface border border-border text-foreground placeholder:text-text-muted rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                    />
                  </div>

                  {error && (
                    <div className="p-3.5 bg-danger-soft border border-danger/20 text-danger rounded-xl text-sm font-medium flex items-center gap-2">
                      <AlertCircle size={16} className="shrink-0" />
                      {error}
                    </div>
                  )}
                  {success && (
                    <div className="p-3.5 bg-success-soft border border-success/20 text-success rounded-xl text-sm font-medium flex items-center gap-2">
                      <CheckCircle2 size={16} className="shrink-0" />
                      Booking submitted! Redirecting to your bookings…
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    loading={bookingLoading}
                    disabled={bookingLoading || success}
                  >
                    {!user ? "Login to Book Service" : "Confirm Booking Request"}
                  </Button>
                </form>
              </section>
            )}

            {/* Reviews */}
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold font-heading text-foreground">
                  Customer Reviews
                </h2>
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold bg-surface border border-border px-3 py-1.5 rounded-xl">
                  <Star size={14} className="text-amber-500 fill-amber-500" />
                  <span>{Number(provider.average_rating || 0).toFixed(1)}</span>
                  <span className="text-text-muted font-normal">/ 5.0</span>
                </div>
              </div>

              {reviews.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      className="bg-surface border border-border rounded-2xl p-5 shadow-[var(--card-shadow)] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary-soft text-primary font-bold text-xs flex items-center justify-center shrink-0">
                            {review.customer_name?.[0]?.toUpperCase() || "C"}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-foreground leading-tight">
                              {review.customer_name}
                            </h4>
                            <div className="flex items-center gap-0.5 mt-1">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  size={12}
                                  className={
                                    i < review.rating
                                      ? "text-amber-500 fill-amber-500"
                                      : "text-border-strong"
                                  }
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] text-text-muted whitespace-nowrap">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-text-secondary leading-relaxed">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={MessageSquare}
                  title="No reviews yet"
                  description="Be the first customer to book and review this provider."
                />
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProviderProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex justify-center">
          <div className="w-8 h-8 border-2 border-border border-t-secondary rounded-full animate-spin" />
        </div>
      }
    >
      <ProviderProfileContent />
    </Suspense>
  );
}
