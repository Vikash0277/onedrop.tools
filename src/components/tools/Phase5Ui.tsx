"use client";

import { ResultActions } from "@/components/tools/developer/ResultActions";

export const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
export const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const textareaClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const resultCardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function numberValue(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

export function fmt(value: number, decimals = 2): string {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  });
}

export function rupees(value: number, decimals = 0): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}₹${Math.abs(value).toLocaleString("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  })}`;
}

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

export function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-words font-mono text-base font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}

export function ResultCard({
  title,
  headline,
  summary,
  children,
  report,
  fileName,
}: {
  title: string;
  headline: string;
  summary?: string;
  children?: React.ReactNode;
  report: string;
  fileName: string;
}) {
  return (
    <div className={resultCardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <ResultActions value={report} fileName={fileName} />
      </div>
      <p className="mt-2 break-words font-mono text-2xl font-semibold text-[var(--text-primary)]">
        {headline}
      </p>
      {summary && <p className="mt-1 text-sm text-[var(--text-secondary)]">{summary}</p>}
      {children && <div className="mt-4 grid gap-3 sm:grid-cols-2">{children}</div>}
    </div>
  );
}
