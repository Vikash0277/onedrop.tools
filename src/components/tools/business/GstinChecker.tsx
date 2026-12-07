"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { validateGstin } from "@/lib/indianGst";

const SAMPLES = [
  { label: "Valid (MH)", value: "27AABCU9603R1ZM" },
  { label: "Valid (KA)", value: "29AAACB2894G1ZY" },
  { label: "Bad Checksum", value: "27AABCU9603R1Z9" },
];

export function GstinChecker() {
  const [gstin, setGstin] = useState("27AABCU9603R1ZM");
  const result = validateGstin(gstin);

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="gstin-input"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Enter 15-Character GSTIN
          </label>
          <div className="flex gap-1.5">
            {SAMPLES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setGstin(s.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <input
          id="gstin-input"
          type="text"
          maxLength={15}
          value={gstin}
          onChange={(e) => setGstin(e.target.value.toUpperCase())}
          placeholder="27AABCU9603R1ZM"
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-lg font-bold tracking-wider text-[var(--text-primary)] uppercase focus:border-[var(--accent-primary)] focus:outline-none"
        />
      </div>

      {/* Status Banner */}
      <div
        className={`flex items-start gap-3 rounded-2xl border p-4 ${
          result.isValid
            ? "border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-700 dark:text-emerald-300"
            : "border-red-500/25 bg-red-500/[0.08] text-red-700 dark:text-red-300"
        }`}
      >
        {result.isValid ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <div>
          <div className="text-sm font-semibold">
            {result.isValid
              ? "Valid GSTIN Format & Mod-36 Checksum"
              : "Invalid GSTIN"}
          </div>
          {result.errors.length > 0 && (
            <ul className="mt-1 list-disc pl-4 text-xs">
              {result.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Parsed Segments */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">State / UT</div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
            {result.stateCode || "—"}
          </div>
          <div className="truncate text-xs text-[var(--text-secondary)]">
            {result.stateName ?? "Unknown"}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Embedded PAN</div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
            {result.pan || "—"}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">Chars 3–12</div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Entity &amp; Z</div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
            {result.entityNumber || "—"} · {result.defaultChar || "—"}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">Registration #</div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
          <div className="text-[11px] text-[var(--text-muted)]">Check Digit</div>
          <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
            {result.actualCheckChar || "—"}
            {result.expectedCheckChar && !result.checksumValid && (
              <span className="ml-1.5 text-xs text-amber-500">
                (expected {result.expectedCheckChar})
              </span>
            )}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">Mod-36</div>
        </div>
      </div>
    </div>
  );
}
