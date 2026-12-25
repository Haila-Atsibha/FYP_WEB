"use client";

import { useState, useEffect, Suspense, useContext } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import ServiceCard from "../../../src/components/ServiceCard";
import api from "../../../src/services/api";
import { AuthContext } from "../../../src/context/AuthContext";
import ProviderMiniCard from "../../../src/components/ProviderMiniCard";
import EmptyState from "../../../src/components/EmptyState";
import { CardSkeleton } from "../../../src/components/Skeleton";
import { Search, FolderOpen, Users, Briefcase, X, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "../../../src/hooks/useTranslation";

function SectionHeading({ icon: Icon, title, count }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground flex items-center gap-2">
        <Icon size={18} className="text-secondary shrink-0" />
        {title}
      </h2>
      {count !== undefined && (
        <span className="text-xs font-semibold text-text-muted bg-surface-subtle border border-border px-2.5 py-0.5 rounded-full">
          {count}
        </span>
      )}
    </div>
  );
}

function ServicesContent() {
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [sortBy, setSortBy] = useState("default");
  const [loading, setLoading] = useState(true);

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();

  const isSearchMode = search.trim().length > 0;
  const pillCategories = isSearchMode ? categories : allCategories;

  useEffect(() => {
    const q = searchParams.get("q");
    setSearch(q || "");

    const cat = searchParams.get("category");
    if (cat === "null" || cat === "undefined" || !cat) {
      setCategoryFilter(null);
    } else {
      setCategoryFilter(cat);
    }
  }, [searchParams]);

  useEffect(() => {
    api
      .get("/api/categories")
      .then((res) => setAllCategories(res.data || []))
      .catch((e) => console.error(e));
  }, []);

  const handleCategoryChange = (val) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val) {
      params.set("category", val);
    } else {
      params.delete("category");
    }
    if (search.trim()) params.set("q", search.trim());
    router.push(`${pathname}?${params.toString()}`);
  };

  useEffect(() => {
    const trimmedSearch = search.trim();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const categoryParams = categoryFilter ? { category: categoryFilter } : {};
        const qParams = trimmedSearch ? { q: trimmedSearch } : {};

        const [servicesRes, providersRes, categoriesRes] = await Promise.all([
          api.get("/api/services", { params: { ...categoryParams, ...qParams } }),
          api.get("/api/providers", { params: { ...categoryParams, ...qParams } }),
          api.get("/api/categories", { params: qParams }),
        ]);
        setServices(servicesRes.data || []);
        setProviders(providersRes.data || []);
        setCategories(categoriesRes.data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [search, categoryFilter]);

  const sortedServices = [...services].sort((a, b) => {
    if (sortBy === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
    if (sortBy === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
    if (sortBy === "rating")
      return Number(b.average_rating || 0) - Number(a.average_rating || 0);
    return 0;
  });

  const totalResults = services.length + categories.length + providers.length;
  const hasAnyResults = totalResults > 0;
  const activeCategoryName = allCategories.find((c) => c.id == categoryFilter)?.name;

  return (
    <div className="bg-background min-h-screen">
      {/* Header Banner */}
      <div className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              Service marketplace
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-heading text-foreground tracking-tight">
              {t("services_explore")}
            </h1>
            <p className="text-text-muted text-sm sm:text-base mt-2 leading-relaxed">
              {t("services_explore_desc")}
            </p>
          </div>

          {/* Search & Sort Controls */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
              <input
                type="text"
                placeholder={t("services_search_placeholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-background border border-border text-foreground placeholder:text-text-muted rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-text-muted hover:text-foreground hover:bg-surface-hover cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="relative sm:w-52 shrink-0">
              <SlidersHorizontal
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full bg-background border border-border text-foreground rounded-xl pl-10 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary cursor-pointer"
              >
                <option value="default">Recommended</option>
                <option value="rating">Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category Pills */}
          {pillCategories.length > 0 && (
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                className={`shrink-0 whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-colors border cursor-pointer ${
                  !categoryFilter
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-text-secondary border-border hover:border-border-strong hover:text-foreground"
                }`}
              >
                {t("services_all")}
              </button>
              {pillCategories.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => handleCategoryChange(c.id)}
                  className={`shrink-0 whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-colors border cursor-pointer ${
                    categoryFilter == c.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-text-secondary border-border hover:border-border-strong hover:text-foreground"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Results Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
        {!loading && isSearchMode && (
          <p className="text-xs sm:text-sm text-text-muted">
            Found{" "}
            <span className="font-semibold text-foreground">{providers.length}</span>{" "}
            {providers.length === 1 ? "provider" : "providers"},{" "}
            <span className="font-semibold text-foreground">{categories.length}</span>{" "}
            {categories.length === 1 ? "category" : "categories"}, and{" "}
            <span className="font-semibold text-foreground">{services.length}</span>{" "}
            {services.length === 1 ? "service" : "services"} for{" "}
            <span className="font-semibold text-foreground">&ldquo;{search.trim()}&rdquo;</span>
          </p>
        )}

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        )}

        {!loading && isSearchMode && !hasAnyResults && (
          <EmptyState
            icon={Search}
            title="No matching results"
            description={`We couldn't find any providers, categories, or services matching "${search.trim()}". Try a different keyword.`}
          />
        )}

        {!loading && isSearchMode && providers.length > 0 && (
          <section>
            <SectionHeading
              icon={Users}
              title="Matching Providers"
              count={providers.length}
            />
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
          </section>
        )}

        {!loading && isSearchMode && categories.length > 0 && (
          <section>
            <SectionHeading
              icon={FolderOpen}
              title="Matching Categories"
              count={categories.length}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCategoryChange(c.id)}
                  className={`text-left bg-surface rounded-2xl p-5 transition-all border cursor-pointer ${
                    categoryFilter == c.id
                      ? "border-secondary bg-secondary-soft"
                      : "border-border hover:border-border-strong"
                  }`}
                >
                  <h3 className="font-bold font-heading text-foreground mb-1">{c.name}</h3>
                  {c.description && (
                    <p className="text-xs sm:text-sm text-text-muted line-clamp-2 mb-2">
                      {c.description}
                    </p>
                  )}
                  <span className="text-xs font-semibold text-secondary">
                    {c.providerCount ?? 0} provider{(c.providerCount ?? 0) === 1 ? "" : "s"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {!loading && (!isSearchMode || sortedServices.length > 0) && (
          <section>
            <SectionHeading
              icon={Briefcase}
              title={activeCategoryName ? `${activeCategoryName} Services` : "Available Services"}
              count={sortedServices.length}
            />

            {!isSearchMode && sortedServices.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title={t("services_no_found")}
                description="Try selecting another category or clearing your filter."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {sortedServices.map((s) => (
                  <ServiceCard key={s.id} service={s} user={user} />
                ))}
              </div>
            )}
          </section>
        )}

        {!loading && !isSearchMode && providers.length > 0 && (
          <section className="pt-8 border-t border-border">
            <SectionHeading
              icon={Users}
              title={
                categoryFilter
                  ? `${t("services_top_providers")}${activeCategoryName || t("services_category")}`
                  : t("services_featured_providers")
              }
              count={providers.slice(0, 6).length}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {providers.slice(0, 6).map((p) => (
                <ProviderMiniCard
                  key={p.provider_profile_id || p.id}
                  provider={{
                    ...p,
                    rating: p.average_rating,
                    completedJobs: p.completedJobs ?? 0,
                    category: activeCategoryName || p.categories?.[0] || "General Services",
                  }}
                  variant="vertical"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
