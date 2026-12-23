"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { formatIndianCurrency, numberToIndianWords } from "@/lib/indianGst";

const PRESETS = ["1250", "45800", "125450.50", "1500000", "25000000"];

export function AmountInWords() {
  const [amountInput, setAmountInput] = useState("");
  const [includePrefix, setIncludePrefix] = useState(true);
  const [includeOnly, setIncludeOnly] = useState(true);
  const [copied, setCopied] = useState(false);

  const amount = parseFloat(amountInput);
  const valid = Number.isFinite(amount) && amount >= 0;
  const words = valid
    ? numberToIndianWords(amount, {
        includeRupeesPrefix: includePrefix,
        includeOnlySuffix: includeOnly,
      })
    : amountInput.trim()
      ? "Enter a valid non-negative number"
      : "Enter an amount to see it in words.";

  const copyWords = async () => {
    if (!valid) return;
    await navigator.clipboard.writeText(words);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="words-amount"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Amount (₹)
          </label>
          <input
            id="words-amount"
            type="number"
            min={0}
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="125450.50"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-lg font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="flex flex-col justify-end gap-2">
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Quick Examples
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountInput(preset)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {formatIndianCurrency(Number(preset))}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={includePrefix}
            onChange={(e) => setIncludePrefix(e.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          <span>Include &ldquo;Rupees&rdquo; prefix</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={includeOnly}
            onChange={(e) => setIncludeOnly(e.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          <span>Include &ldquo;Only&rdquo; suffix</span>
        </label>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {valid ? formatIndianCurrency(amount) : "—"}
          </span>
          <button
            type="button"
            onClick={() => void copyWords()}
            disabled={!valid}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Words</span>
              </>
            )}
          </button>
        </div>
        <p className="mt-3 text-lg font-semibold leading-relaxed text-[var(--text-primary)]">
          {words}
        </p>
      </div>
    </div>
  );
}
