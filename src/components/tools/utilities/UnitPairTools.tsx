"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, RotateCcw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { convertUnitPair, getUnitPair, unitPairFormula } from "@/lib/engines/unitPairs";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";

export function UnitPairConverter({ slug }: ToolComponentProps) {
  const pair = getUnitPair(slug);
  const [value, setValue] = useState("1");

  const outcome = useMemo(() => {
    if (!value.trim()) return { output: "", error: null as string | null };
    try {
      return { output: convertUnitPair(slug, value), error: null as string | null };
    } catch (error) {
      return { output: "", error: error instanceof Error ? error.message : "Conversion failed." };
    }
  }, [slug, value]);

  const resultLine = outcome.output
    ? `${value} ${pair.fromLabel} = ${outcome.output} ${pair.toLabel}`
    : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          {pair.fromLabel} to {pair.toLabel}
        </span>
        <button
          type="button"
          onClick={() => setValue("1")}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset to 1
        </button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`unit-pair-${slug}`} className={labelClass}>
          Value in {pair.fromLabel.toLowerCase()}
        </label>
        <input
          id={`unit-pair-${slug}`}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          inputMode="decimal"
          placeholder={`Enter ${pair.fromLabel.toLowerCase()}`}
          className={inputClass}
        />
      </div>

      {outcome.error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {outcome.error}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Converted result</span>
          <ResultActions value={resultLine} fileName={`${slug}.txt`} />
        </div>
        <p className="mt-2 break-words font-mono text-2xl font-semibold text-[var(--text-primary)]">
          {outcome.output ? `${outcome.output} ${pair.toLabel}` : "—"}
        </p>
        <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
          {unitPairFormula(slug)}
        </p>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Conversions use standard reference factors and run entirely in your browser. For measurement or trade use, confirm the rounding your context requires.
      </p>
    </div>
  );
}
