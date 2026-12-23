"use client";

import { useMemo, useState } from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { formatIndianCurrency, numberToIndianWords } from "@/lib/indianGst";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const monoInputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const resultCardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function formatNumberInput(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

export function AmountInWordsConverter() {
  const [amountInput, setAmountInput] = useState("");
  const [reference, setReference] = useState("");
  const [purpose, setPurpose] = useState("");
  const [includePrefix, setIncludePrefix] = useState(true);
  const [includeOnly, setIncludeOnly] = useState(true);
  const [copied, setCopied] = useState(false);

  const outcome = useMemo(() => {
    if (!amountInput.trim()) return { words: "", canonical: "", error: null as string | null };
    const amount = formatNumberInput(amountInput);
    if (!Number.isFinite(amount) || amount < 0) {
      return { words: "", canonical: "", error: "Enter a valid non-negative amount in rupees." };
    }
    if (amount > 1e15) {
      return {
        words: "",
        canonical: "",
        error: "That amount is too large to spell out. Use a value up to 1,000 trillion.",
      };
    }
    const words = numberToIndianWords(amount, {
      includeRupeesPrefix: includePrefix,
      includeOnlySuffix: includeOnly,
    });
    const canonical = numberToIndianWords(amount, {
      includeRupeesPrefix: true,
      includeOnlySuffix: true,
    });
    return { words, canonical, error: null as string | null };
  }, [amountInput, includePrefix, includeOnly]);

  const amount = formatNumberInput(amountInput);
  const valid = !outcome.error && outcome.words !== "";
  const formattedAmount = valid ? formatIndianCurrency(amount) : "—";

  const chequeLine = valid ? outcome.canonical : "";
  const invoiceLine = valid
    ? `Amount: ${formattedAmount} (${outcome.words})${reference.trim() ? ` — Ref: ${reference.trim()}` : ""}${purpose.trim() ? ` for ${purpose.trim()}` : ""}`
    : "";

  const report = valid
    ? [
        "Amount in Indian Rupee words",
        `Figure: ${formattedAmount}`,
        `Words: ${outcome.words}`,
        `Cheque / demand draft wording: ${chequeLine}`,
        reference.trim() ? `Reference: ${reference.trim()}` : "",
        purpose.trim() ? `Purpose: ${purpose.trim()}` : "",
        `Invoice remark: ${invoiceLine}`,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const copyWords = async () => {
    if (!valid) return;
    try {
      await navigator.clipboard.writeText(outcome.words);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const reset = () => {
    setAmountInput("");
    setReference("");
    setPurpose("");
    setIncludePrefix(true);
    setIncludeOnly(true);
    setCopied(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="amount-words-input" className={labelClass}>
            Amount (₹)
          </label>
          <input
            id="amount-words-input"
            type="number"
            min={0}
            step="any"
            value={amountInput}
            onChange={(event) => {
              setAmountInput(event.target.value);
              setCopied(false);
            }}
            placeholder="1250250.75"
            className={monoInputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="amount-words-reference" className={labelClass}>
            Invoice or cheque reference (optional)
          </label>
          <input
            id="amount-words-reference"
            type="text"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="INV-2026-018"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="amount-words-purpose" className={labelClass}>
            Purpose (optional)
          </label>
          <input
            id="amount-words-purpose"
            type="text"
            value={purpose}
            onChange={(event) => setPurpose(event.target.value)}
            placeholder="Website redesign services / rent for January"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={includePrefix}
              onChange={(event) => setIncludePrefix(event.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            <span>Include &ldquo;Rupees&rdquo; prefix</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={includeOnly}
              onChange={(event) => setIncludeOnly(event.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            <span>Include &ldquo;Only&rdquo; suffix</span>
          </label>
        </div>
        <button
          type="button"
          onClick={reset}
          disabled={!amountInput && !reference && !purpose}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {outcome.error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {outcome.error}
        </div>
      )}

      {!amountInput.trim() && (
        <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-center">
          <p className="max-w-md text-sm text-[var(--text-secondary)]">
            Enter any rupee amount with optional paise to convert it into Indian numbering words
            for cheques, invoices and receipts.
          </p>
        </div>
      )}

      {valid && (
        <>
          <div className={resultCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Amount in figures
                </div>
                <div className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">
                  {formattedAmount}
                </div>
              </div>
              <button type="button" onClick={() => void copyWords()} className={secondaryButton}>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copied ? "Copied words" : "Copy words"}</span>
              </button>
            </div>
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Amount in words
              </div>
              <p className="mt-1 break-words text-lg font-semibold leading-relaxed text-[var(--accent-primary)]">
                {outcome.words}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className={resultCardClass}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Cheque / demand draft wording
              </div>
              <p className="mt-2 break-words font-mono text-sm leading-relaxed text-[var(--text-primary)]">
                {chequeLine}
              </p>
            </div>
            <div className={resultCardClass}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Invoice / receipt remark
              </div>
              <p className="mt-2 break-words font-mono text-sm leading-relaxed text-[var(--text-primary)]">
                {invoiceLine}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="max-w-xl text-xs text-[var(--text-muted)]">
              Uses the Indian numbering system (thousand, lakh, crore) and includes paise when
              present. Cheque wording always keeps the full Rupees prefix and Only suffix.
            </span>
            <ResultActions value={report} fileName="amount-in-words.txt" />
          </div>
        </>
      )}
    </div>
  );
}
