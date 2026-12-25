"use client";

import { useState, useEffect, useContext } from "react";
import Link from "next/link";
import {
  Search,
  CalendarCheck,
  MessageSquare,
  CheckCircle2,
  Star,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import Hero from "../../src/components/Hero";
import Features from "../../src/components/Features";
import CategoryPreview from "../../src/components/CategoryPreview";
import ServiceCard from "../../src/components/ServiceCard";
import ProviderMiniCard from "../../src/components/ProviderMiniCard";
import { CategorySkeleton, CardSkeleton } from "../../src/components/Skeleton";
import { AuthContext } from "../../src/context/AuthContext";
import api from "../../src/services/api";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Find the right service",
    description:
      "Search by category, skill, or provider name and compare transparent pricing and verified reviews.",
    icon: Search,
  },
  {
    step: "02",
    title: "Book in seconds",
    description:
      "Pick a service, share job details, and submit your request directly to an available verified provider.",
    icon: CalendarCheck,
  },
  {
    step: "03",
    title: "Chat & coordinate securely",
    description:
      "Message your provider directly inside QuickServe, share photos or locations, and confirm completion.",
    icon: MessageSquare,
  },
  {
    step: "04",
    title: "Rate your experience",
    description:
      "Mark the job complete once satisfied and leave an honest rating to help the community.",
    icon: CheckCircle2,
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Booking a reliable electrician used to take days of asking around. On QuickServe I found a verified pro and had the job finished the same afternoon.",
    author: "Sara Bekele",
    role: "Homeowner, Addis Ababa",
  },
  {
    quote:
      "Since getting verified on QuickServe, my cleaning business gets steady bookings every week. Messaging and tracking requests in one place saves me hours.",
    author: "Dawit Tesfaye",
    role: "Verified Service Provider",
  },
  {
    quote:
      "Clear pricing, real customer reviews, and direct chat made hiring help for our office move effortless and stress-free.",
    author: "Hanna Girma",
    role: "Operations Manager",
  },
];

export default function Home() {
  const { user } = useContext(AuthContext);
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [testimonials, setTestimonials] = useState(TESTIMONIALS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get("/api/categories", { silent: true }),
      api.get("/api/services", { silent: true }),
      api.get("/api/providers", { silent: true }),
      api.get("/api/ratings/public", { silent: true }),
    ])
      .then(([catRes, svcRes, provRes, ratingRes]) => {
        if (catRes.status === "fulfilled" && Array.isArray(catRes.value.data)) {
          setCategories(catRes.value.data);
        }
        if (svcRes.status === "fulfilled" && Array.isArray(svcRes.value.data)) {
          setServices(svcRes.value.data.slice(0, 6));
        }
        if (provRes.status === "fulfilled" && Array.isArray(provRes.value.data)) {
          setProviders(provRes.value.data.slice(0, 6));
        }
        if (
          ratingRes.status === "fulfilled" &&
          Array.isArray(ratingRes.value.data) &&
          ratingRes.value.data.length > 0
        ) {
          setTestimonials(
            ratingRes.value.data.slice(0, 3).map((r) => ({
              quote: r.feedback,
              author: r.author || "QuickServe User",
              role: r.role === "provider" ? "Verified Service Provider" : "Verified Customer",
              rating: Number(r.rating) || 5,
            }))
          );
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-background text-foreground">
      {/* 1. Hero with integrated search */}
      <Hero />

      {/* 2. Categories */}
      {loading ? (
        <section className="py-16 sm:py-20 bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[...Array(4)].map((_, i) => (
                <CategorySkeleton key={i} />
              ))}
            </div>
          </div>
        </section>
      ) : (
        categories.length > 0 && <CategoryPreview categories={categories} />
      )}

      {/* 3. How It Works */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-surface border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              Simple workflow
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              How QuickServe works
            </h2>
            <p className="text-text-muted mt-2 text-sm sm:text-base">
              From finding a trusted specialist to confirming completion in four simple steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-background border border-border rounded-2xl p-6 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-10 h-10 rounded-xl bg-secondary-soft border border-secondary/20 flex items-center justify-center text-secondary">
                      <Icon size={19} strokeWidth={1.9} />
                    </div>
                    <span className="text-xs font-bold text-text-muted tabular-nums">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold font-heading text-foreground mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-text-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Featured Services */}
      <section className="py-16 sm:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
                Popular right now
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
                Featured services
              </h2>
              <p className="text-text-muted mt-2 text-sm sm:text-base">
                Browse ready-to-book services offered by verified professionals.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-secondary transition-colors shrink-0"
            >
              Explore all services
              <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(3)].map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : services.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {services.map((svc) => (
                <ServiceCard key={svc.id} service={svc} user={user} />
              ))}
            </div>
          ) : (
            <div className="bg-surface border border-dashed border-border rounded-2xl p-10 text-center text-sm text-text-muted">
              New services are being added daily.{" "}
              <Link href="/services" className="text-secondary font-semibold hover:underline">
                Visit the marketplace
              </Link>{" "}
              to check back soon.
            </div>
          )}
        </div>
      </section>

      {/* 5. Top Verified Providers */}
      {!loading && providers.length > 0 && (
        <section className="py-16 sm:py-20 bg-surface border-t border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
                  KYC verified professionals
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
                  Top-rated service providers
                </h2>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-secondary transition-colors shrink-0"
              >
                See all providers
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {providers.map((p) => (
                <ProviderMiniCard
                  key={p.provider_profile_id || p.id}
                  provider={{
                    ...p,
                    rating: p.average_rating,
                    completedJobs: p.completedJobs ?? 0,
                    category: p.categories?.[0] || "General Services",
                  }}
                  variant="vertical"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Value Props / Trust Features */}
      <Features />

      {/* 7. Testimonials */}
      <section className="py-16 sm:py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              Community feedback
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground tracking-tight">
              Trusted by customers and pros
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((item, idx) => (
              <div
                key={`${item.author}-${idx}`}
                className="bg-surface border border-border rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        className={
                          i < (item.rating || 5)
                            ? "text-amber-500 fill-amber-500"
                            : "text-border-strong"
                        }
                      />
                    ))}
                  </div>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border">
                  <p className="text-sm font-bold text-foreground">{item.author}</p>
                  <p className="text-xs text-text-muted mt-0.5">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Bottom CTA Banner */}
      <section className="pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-primary text-primary-foreground rounded-3xl px-6 py-12 sm:px-12 sm:py-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-200 mb-3">
                <ShieldCheck size={14} />
                Get started today
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading tracking-tight">
                Ready to book trusted help or grow your service business?
              </h2>
              <p className="text-sm sm:text-base text-white/80 mt-2.5 leading-relaxed">
                Create a free QuickServe account in minutes with identity verification built in for everyone&apos;s peace of mind.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-100 px-6 py-3 rounded-xl text-sm font-semibold transition-colors"
              >
                Browse Services
                <ArrowRight size={15} />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-6 py-3 rounded-xl text-sm font-semibold transition-colors"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
