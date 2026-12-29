"use client";

import { useMemo, useState } from "react";
import { Calculator, RotateCcw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass =
  "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

export interface FormFieldDef {
  id: string;
  label: string;
  type: "number" | "text" | "textarea" | "select" | "date" | "color" | "checkbox";
  defaultValue: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number | "any";
  rows?: number;
  help?: string;
  wide?: boolean;
}

export interface FormToolConfig {
  fields: FormFieldDef[];
  run: (values: Record<string, string>) => string;
  outputLabel?: string;
  fileName?: string;
  mimeType?: string;
  submitLabel?: string;
  outputRows?: number;
  live?: boolean;
}

export function ConfigFormTool({
  slug,
  config,
  children,
}: {
  slug: string;
  config: FormToolConfig;
  children?: React.ReactNode;
}) {
  const defaults = useMemo(
    () => Object.fromEntries(config.fields.map((field) => [field.id, field.defaultValue])),
    [config.fields]
  );
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<string>("");

  const compute = (next: Record<string, string>) => {
    try {
      setOutput(config.run(next));
      setError(null);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not calculate the result.");
    }
  };

  const update = (id: string, value: string) => {
    const next = { ...values, [id]: value };
    setValues(next);
    if (config.live) compute(next);
  };

  const field = (def: FormFieldDef) => {
    const id = `${slug}-${def.id}`;
    if (def.type === "checkbox") {
      return (
        <label key={def.id} htmlFor={id} className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)]">
          <input
            id={id}
            type="checkbox"
            checked={values[def.id] === "true"}
            onChange={(event) => update(def.id, event.target.checked ? "true" : "false")}
            className="size-4 accent-[var(--accent-primary)]"
          />
          <span>{def.label}</span>
        </label>
      );
    }
    return (
      <div key={def.id} className={`space-y-1.5 ${def.wide ? "sm:col-span-2" : ""}`}>
        <label htmlFor={id} className={labelClass}>
          {def.label}
        </label>
        {def.type === "select" ? (
          <select id={id} value={values[def.id]} onChange={(event) => update(def.id, event.target.value)} className={selectClass}>
            {(def.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        ) : def.type === "textarea" ? (
          <textarea
            id={id}
            rows={def.rows ?? 5}
            value={values[def.id]}
            placeholder={def.placeholder}
            onChange={(event) => update(def.id, event.target.value)}
            className={textareaClass}
            spellCheck={false}
          />
        ) : def.type === "color" ? (
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`${def.label} picker`}
              value={/^#[0-9a-fA-F]{6}$/.test(values[def.id]) ? values[def.id] : "#2563eb"}
              onChange={(event) => update(def.id, event.target.value)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent"
            />
            <input
              id={id}
              type="text"
              value={values[def.id]}
              placeholder={def.placeholder}
              onChange={(event) => update(def.id, event.target.value)}
              className={inputClass}
            />
          </div>
        ) : (
          <input
            id={id}
            type={def.type}
            value={values[def.id]}
            placeholder={def.placeholder}
            min={def.min}
            max={def.max}
            step={def.step}
            onChange={(event) => update(def.id, event.target.value)}
            className={inputClass}
          />
        )}
        {def.help && <p className="text-xs text-[var(--text-muted)]">{def.help}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {children}
      <div className="grid gap-3 sm:grid-cols-2">{config.fields.map(field)}</div>
      <div className="flex flex-wrap items-center gap-2">
        {!config.live && (
          <button type="button" onClick={() => compute(values)} className={primaryButton}>
            <Calculator className="h-4 w-4" aria-hidden="true" />
            {config.submitLabel ?? "Calculate"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setValues(defaults);
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
      </div>
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      {output && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${slug}-output`} className={labelClass}>
              {config.outputLabel ?? "Result"}
            </label>
            <ResultActions value={output} fileName={config.fileName ?? `${slug}.txt`} mimeType={config.mimeType ?? "text/plain"} />
          </div>
          <pre
            id={`${slug}-output`}
            className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-base leading-relaxed text-[var(--text-primary)]"
          >
            {output}
          </pre>
        </div>
      )}
      {config.live && !output && !error && (
        <p className="text-sm text-[var(--text-muted)]">Adjust the fields to see the generated result.</p>
      )}
    </div>
  );
}
