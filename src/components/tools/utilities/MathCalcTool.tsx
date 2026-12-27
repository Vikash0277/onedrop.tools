"use client";

import { useMemo, useState } from "react";
import { Calculator, RotateCcw, Sparkles } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { CALCULATORS_PHASE1 } from "@/lib/engines/mathPhase1";
import { CALCULATORS_PHASE2 } from "@/lib/engines/mathPhase2";
import { CONVERTERS_PHASE2 } from "@/lib/engines/converterPhase2";
import { CONVERTERS_PHASE3 } from "@/lib/engines/converterPhase3";
import { CONVERTERS_PHASE4 } from "@/lib/engines/converterPhase4";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";

export function MathCalculator({ slug }: ToolComponentProps) {
  const definition =
    CALCULATORS_PHASE1[slug] ??
    CALCULATORS_PHASE2[slug] ??
    CONVERTERS_PHASE2[slug] ??
    CONVERTERS_PHASE3[slug] ??
    CONVERTERS_PHASE4[slug];
  if (!definition) throw new Error(`Unknown calculator: ${slug}`);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(definition.fields.map((field) => [field.id, ""]))
  );
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const canCompute = useMemo(
    () => definition.fields.every((field) => (values[field.id] ?? "").trim().length > 0),
    [definition.fields, values]
  );

  const calculate = (nextValues: Record<string, string> = values) => {
    setError(null);
    try {
      setOutput(definition.compute(nextValues));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not calculate the result.");
    }
  };

  const update = (id: string, value: string) => {
    setValues((current) => ({ ...current, [id]: value }));
  };

  const loadSample = () => {
    setValues({ ...definition.sample });
    setError(null);
    try {
      setOutput(definition.compute(definition.sample));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not calculate the sample.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => calculate()} className={primaryButton}>
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          Calculate
        </button>
        <button type="button" onClick={loadSample} className={secondaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setValues(Object.fromEntries(definition.fields.map((field) => [field.id, ""])));
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {definition.fields.map((field) => (
          <div key={field.id} className="min-w-0 space-y-1.5">
            <label htmlFor={`${slug}-${field.id}`} className={labelClass}>
              {field.label}
            </label>
            {field.options ? (
              <select
                id={`${slug}-${field.id}`}
                value={values[field.id] ?? field.options[0]?.value ?? ""}
                onChange={(event) => update(field.id, event.target.value)}
                className={inputClass}
              >
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${slug}-${field.id}`}
                value={values[field.id] ?? ""}
                onChange={(event) => update(field.id, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") calculate({ ...values, [field.id]: event.currentTarget.value });
                }}
                inputMode="text"
                placeholder={field.placeholder}
                className={inputClass}
              />
            )}
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${slug}-output`} className={labelClass}>
            Result
          </label>
          <ResultActions value={output} fileName={`${slug}.txt`} />
        </div>
        <pre
          id={`${slug}-output`}
          className="mt-2 min-h-16 overflow-auto whitespace-pre-wrap break-words font-mono text-lg leading-relaxed text-[var(--text-primary)]"
        >
          {output || "Enter values and press Calculate. Use Sample to try an example."}
        </pre>
        {!canCompute && !output && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Fill every field to run this calculation.
          </p>
        )}
      </div>
    </div>
  );
}
