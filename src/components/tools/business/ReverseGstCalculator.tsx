"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import {
  GST_RATES,
  calculateGst,
  formatIndianCurrency,
  numberToIndianWords,
} from "@/lib/indianGst";

export function ReverseGstCalculator() {
  const [inclusiveInput, setInclusiveInput] = useState("");
  const [rate, setRate] = useState<number>(18);
  const [copied, setCopied] = useState(false);

  const hasAmount = inclusiveInput.trim().length > 0;
  const inclusive = parseFloat(inclusiveInput) || 0;
  const result = calculateGst(inclusive, rate, "inclusive", "intra");
  const taxSharePct =
    result.totalAmount > 0 ? (result.gstAmount / result.totalAmount) * 100 : 0;

  const copyBase = async () => {
    if (!hasAmount) return;
    await navigator.clipboard.writeText(result.baseAmount.toFixed(2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="reverse-gst-amount"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            GST-Inclusive Price / MRP (₹)
          </label>
          <input
            id="reverse-gst-amount"
            type="number"
            min={0}
            step="any"
            value={inclusiveInput}
            onChange={(e) => setInclusiveInput(e.target.value)}
            placeholder="11800"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-lg font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Included GST Rate (%)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {GST_RATES.filter((r) => r > 0).map((slab) => (
              <button
                key={slab}
                type="button"
                onClick={() => setRate(slab)}
                className={`rounded-xl border px-3.5 py-2.5 font-mono text-xs font-semibold transition-colors ${
                  rate === slab
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {slab}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Breakdown */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Pre-Tax Base Price</div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--success)]">
            {hasAmount ? formatIndianCurrency(result.baseAmount) : "—"}
          </div>
          <button
            type="button"
            onClick={() => void copyBase()}
            disabled={!hasAmount}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "Copied base price" : "Copy base price"}</span>
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs text-[var(--text-muted)]">
            Extracted GST ({rate}%)
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--accent-primary)]">
            {hasAmount ? formatIndianCurrency(result.gstAmount) : "—"}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
            {hasAmount
              ? `CGST ${formatIndianCurrency(result.cgst)} · SGST ${formatIndianCurrency(result.sgst)}`
              : "Enter an amount to calculate GST"}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Effective Tax Share</div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            {hasAmount ? `${taxSharePct.toFixed(2)}%` : "—"}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
            of final inclusive price
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">Base Amount in Words: </span>
        {hasAmount ? numberToIndianWords(result.baseAmount) : "—"}
      </div>
    </div>
  );
}
