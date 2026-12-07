"use client";

import { useMemo, useState } from "react";
import { Search, Copy, Check } from "lucide-react";
import { HSN_SAC_DATABASE, GST_RATES } from "@/lib/indianGst";

export function HsnSacFinder() {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "HSN" | "SAC">("ALL");
  const [rateFilter, setRateFilter] = useState<number | "ALL">("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HSN_SAC_DATABASE.filter((entry) => {
      if (typeFilter !== "ALL" && entry.type !== typeFilter) return false;
      if (rateFilter !== "ALL" && entry.gstRate !== rateFilter) return false;
      if (!q) return true;
      return (
        entry.code.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q)
      );
    });
  }, [query, typeFilter, rateFilter]);

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by code (998314, 8471) or keyword (software, laptop, apparel)..."
            aria-label="Search HSN or SAC codes"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
          {(["ALL", "HSN", "SAC"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === t
                  ? "bg-[var(--accent-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-[var(--text-muted)]">GST Slab:</span>
        <button
          type="button"
          onClick={() => setRateFilter("ALL")}
          className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
            rateFilter === "ALL"
              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
          }`}
        >
          All
        </button>
        {GST_RATES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRateFilter(r)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-medium ${
              rateFilter === r
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
            }`}
          >
            {r}%
          </button>
        ))}
      </div>

      <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            No matching HSN/SAC codes found.
          </div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.code}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                    {entry.code}
                  </span>
                  <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
                    {entry.type}
                  </span>
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {entry.gstRate}% GST
                  </span>
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    {entry.category}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {entry.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void copyCode(entry.code)}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:self-center"
              >
                {copiedCode === entry.code ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
