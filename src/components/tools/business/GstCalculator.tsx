"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import {
  GST_RATES,
  calculateGst,
  formatIndianCurrency,
  numberToIndianWords,
} from "@/lib/indianGst";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

export function GstCalculator({
  preset,
}: Partial<ToolComponentProps> = {}) {
  const [amountInput, setAmountInput] = useState("");
  const [rate, setRate] = useState<number>(
    preset?.kind === "gst" ? preset.rate : 18
  );
  const [mode, setMode] = useState<"exclusive" | "inclusive">("exclusive");
  const [supplyType, setSupplyType] = useState<"intra" | "inter">("intra");
  const [copied, setCopied] = useState(false);

  const hasAmount = amountInput.trim().length > 0;
  const amount = parseFloat(amountInput) || 0;
  const result = calculateGst(amount, rate, mode, supplyType);

  const copySummary = async () => {
    if (!hasAmount) return;
    const lines = [
      `Mode: ${mode === "exclusive" ? "Add GST (Exclusive)" : "Remove GST (Inclusive)"}`,
      `Base Amount: ${formatIndianCurrency(result.baseAmount)}`,
      supplyType === "intra"
        ? `CGST (${rate / 2}%): ${formatIndianCurrency(result.cgst)} | SGST (${rate / 2}%): ${formatIndianCurrency(result.sgst)}`
        : `IGST (${rate}%): ${formatIndianCurrency(result.igst)}`,
      `Total Amount: ${formatIndianCurrency(result.totalAmount)}`,
    ].join("\n");
    await navigator.clipboard.writeText(lines);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Mode + Supply Type */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="GST Calculation Mode"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
        >
          <button
            type="button"
            onClick={() => setMode("exclusive")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "exclusive"
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Add GST (Exclusive)
          </button>
          <button
            type="button"
            onClick={() => setMode("inclusive")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "inclusive"
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Remove GST (Inclusive)
          </button>
        </div>

        <div
          role="group"
          aria-label="Supply Type"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
        >
          <button
            type="button"
            onClick={() => setSupplyType("intra")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              supplyType === "intra"
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Intra-State (CGST + SGST)
          </button>
          <button
            type="button"
            onClick={() => setSupplyType("inter")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              supplyType === "inter"
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Inter-State (IGST)
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="gst-amount"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            {mode === "exclusive" ? "Net / Base Amount (₹)" : "Total GST-Inclusive Amount (₹)"}
          </label>
          <input
            id="gst-amount"
            type="number"
            min={0}
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="10000"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-lg font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            GST Slab (%)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {GST_RATES.map((slab) => (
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
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={rate}
              onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
              aria-label="Custom GST rate"
              className="w-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 font-mono text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Base Amount</div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            {hasAmount ? formatIndianCurrency(result.baseAmount) : "—"}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs text-[var(--text-muted)]">
            Total GST ({rate}%)
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--accent-primary)]">
            {hasAmount ? formatIndianCurrency(result.gstAmount) : "—"}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
            {supplyType === "intra"
              ? hasAmount
                ? `CGST ${formatIndianCurrency(result.cgst)} + SGST ${formatIndianCurrency(result.sgst)}`
                : "Enter an amount to calculate GST"
              : hasAmount
                ? `IGST ${formatIndianCurrency(result.igst)}`
                : "Enter an amount to calculate GST"}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs text-[var(--text-muted)]">Gross Total</div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--success)]">
            {hasAmount ? formatIndianCurrency(result.totalAmount) : "—"}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
        <p className="text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">In Words: </span>
          {hasAmount ? numberToIndianWords(result.totalAmount) : "—"}
        </p>
        <button
          type="button"
          onClick={() => void copySummary()}
          disabled={!hasAmount}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Breakdown</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
