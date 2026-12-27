"use client";

import { useState } from "react";
import { Calculator, RotateCcw, Sparkles } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { getSeoDefinition } from "@/lib/engines/seoPhase2";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-28 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";

export function SeoDefinitionTool({ slug }: ToolComponentProps) {
  const definition = getSeoDefinition(slug);
  const emptyValues = () => Object.fromEntries(definition.fields.map((field) => [field.id, ""]));
  const [values, setValues] = useState<Record<string, string>>(emptyValues);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = (nextValues: Record<string, string> = values) => {
    setError(null);
    try {
      setOutput(definition.compute(nextValues));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not generate the output.");
    }
  };

  const loadSample = () => {
    setValues({ ...definition.sample });
    setError(null);
    try {
      setOutput(definition.compute(definition.sample));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not generate the sample.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => run()} className={primaryButton}>
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          Generate
        </button>
        <button type="button" onClick={loadSample} className={secondaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setValues(emptyValues());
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
        {definition.fields.map((field) => {
          const id = `${slug}-${field.id}`;
          const wide = field.type === "textarea" || field.type === "url" || definition.fields.length === 1;
          return (
            <div key={field.id} className={`min-w-0 space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
              <label htmlFor={id} className={labelClass}>
                {field.label}
              </label>
              {field.type === "select" ? (
                <select
                  id={id}
                  value={values[field.id] ?? ""}
                  onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
                >
                  {(field.options ?? []).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "textarea" ? (
                <textarea
                  id={id}
                  value={values[field.id] ?? ""}
                  onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
                  placeholder={field.placeholder}
                  className={textareaClass}
                />
              ) : (
                <input
                  id={id}
                  type={field.type === "url" ? "url" : "text"}
                  value={values[field.id] ?? ""}
                  onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
                  placeholder={field.placeholder}
                  className={inputClass}
                />
              )}
            </div>
          );
        })}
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
            Generated output
          </label>
          <ResultActions value={output} fileName={`${slug}.txt`} />
        </div>
        <pre
          id={`${slug}-output`}
          className="mt-2 min-h-32 overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-[var(--text-primary)]"
        >
          {output || "Fill in the fields and press Generate. Use Sample to try an example."}
        </pre>
      </div>
    </div>
  );
}
