"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Inbox, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";

const AdminDataTable = ({
  columns,
  data = [],
  loading,
  emptyMessage = "No records found",
  onRowClick,
  pageSize = 10,
}) => {
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: null, dir: "asc" });

  useEffect(() => {
    setPage(1);
  }, [data.length]);

  const handleSort = (key) => {
    if (!key) return;
    setSortConfig((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc",
    }));
  };

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;
    const copy = [...data];
    copy.sort((a, b) => {
      const av = a?.[sortConfig.key];
      const bv = b?.[sortConfig.key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const numA = Number(av);
      const numB = Number(bv);
      let cmp = 0;
      if (!Number.isNaN(numA) && !Number.isNaN(numB) && av !== "" && bv !== "") {
        cmp = numA - numB;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, { sensitivity: "base" });
      }
      return sortConfig.dir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [data, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedData = sortedData.slice(startIdx, startIdx + pageSize);

  if (loading) {
    return (
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th key={i}>
                  <div className="h-3.5 w-20 animate-pulse bg-border/60 rounded" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((_, j) => (
                  <td key={j}>
                    <div className="h-4 w-full max-w-[180px] animate-pulse bg-surface-subtle rounded" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="py-16 px-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center mx-auto mb-3 text-text-muted">
          <Inbox size={22} />
        </div>
        <p className="text-sm font-medium text-text-muted">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Desktop Table */}
      <div className="hidden sm:block w-full overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr>
              {columns.map((col, i) => {
                const sortKey = col.sortKey || col.accessor;
                return (
                  <th key={i} className={col.className || ""}>
                    {sortKey ? (
                      <button
                        type="button"
                        onClick={() => handleSort(sortKey)}
                        className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-foreground transition-colors cursor-pointer"
                      >
                        {col.header}
                        <ArrowUpDown
                          size={12}
                          className={
                            sortConfig.key === sortKey
                              ? "text-secondary"
                              : "opacity-40"
                          }
                        />
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pagedData.map((row, i) => (
              <tr
                key={row.id ?? `${safePage}-${i}`}
                className={`transition-colors ${onRowClick ? "cursor-pointer" : ""}`}
                onClick={() => onRowClick && onRowClick(row)}
              >
                {columns.map((col, j) => (
                  <td key={j} className={col.cellClassName || ""}>
                    {col.render ? col.render(row) : row[col.accessor]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="sm:hidden divide-y divide-border">
        {pagedData.map((row, i) => (
          <div
            key={row.id ?? `m-${safePage}-${i}`}
            onClick={() => onRowClick && onRowClick(row)}
            className={`p-4 space-y-2.5 ${onRowClick ? "cursor-pointer active:bg-surface-hover" : ""}`}
          >
            {columns.map((col, j) => (
              <div key={j} className="flex items-start justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted shrink-0 pt-0.5">
                  {col.header}
                </span>
                <div className="text-sm text-foreground text-right min-w-0">
                  {col.render ? col.render(row) : row[col.accessor]}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-3 bg-surface-subtle/40 text-xs">
          <span className="text-text-muted">
            Showing{" "}
            <strong className="text-foreground">
              {startIdx + 1}–{Math.min(startIdx + pageSize, sortedData.length)}
            </strong>{" "}
            of <strong className="text-foreground">{sortedData.length}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-foreground hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <span className="px-2 font-semibold text-foreground tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-foreground hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDataTable;
