"use client";

import React from "react";

const Skeleton = ({ className = "" }) => {
  return (
    <div
      className={`animate-pulse bg-surface-subtle rounded-lg ${className}`}
      aria-hidden="true"
    />
  );
};

export const CardSkeleton = () => (
  <div className="bg-surface border border-border p-5 rounded-2xl shadow-[var(--card-shadow)] space-y-3">
    <div className="flex items-center justify-between">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-9 w-9 rounded-xl" />
    </div>
    <Skeleton className="h-7 w-20" />
    <Skeleton className="h-3 w-16" />
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="w-full space-y-3 p-4">
    {[...Array(rows)].map((_, i) => (
      <Skeleton key={i} className="h-12 w-full rounded-xl" />
    ))}
  </div>
);

export const CategorySkeleton = () => (
  <div className="bg-surface border border-border p-6 rounded-2xl shadow-[var(--card-shadow)] space-y-4">
    <div className="flex justify-between items-center">
      <Skeleton className="h-11 w-11 rounded-xl" />
      <Skeleton className="h-5 w-20 rounded-full" />
    </div>
    <Skeleton className="h-5 w-2/3" />
    <div className="space-y-2">
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
    </div>
    <Skeleton className="h-4 w-28" />
  </div>
);

export const ProviderSkeleton = () => (
  <div className="flex items-center justify-between p-4 bg-surface border border-border rounded-2xl">
    <div className="flex items-center gap-3">
      <Skeleton className="h-11 w-11 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
    <Skeleton className="h-7 w-16 rounded-lg" />
  </div>
);

export default Skeleton;
