"use client";

import type { ReactNode } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";

export const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
export const inputClass =
  "w-full min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
export const selectClass =
  "w-full min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
export const textareaClass =
  "min-h-32 w-full min-w-0 resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
export const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
export const cardClass =
  "min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-base text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

export function Field({
  id,
  label,
  children,
  hint,
}: {
  id: string;
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-relaxed text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}

export function OutputCard({
  label,
  value,
  fileName = "result.txt",
  mimeType = "text/plain",
  placeholder = "Output appears here.",
  children,
  maxHeightClass = "max-h-80",
}: {
  label: string;
  value: string;
  fileName?: string;
  mimeType?: string;
  placeholder?: string;
  children?: ReactNode;
  maxHeightClass?: string;
}) {
  return (
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={labelClass}>{label}</span>
        <ResultActions value={value} fileName={fileName} mimeType={mimeType} />
      </div>
      {children ?? (
        <pre
          className={`mt-2 ${maxHeightClass} overflow-auto whitespace-pre-wrap break-all font-mono text-base leading-relaxed text-[var(--text-primary)]`}
        >
          {value || <span className="text-[var(--text-muted)]">{placeholder}</span>}
        </pre>
      )}
    </div>
  );
}
