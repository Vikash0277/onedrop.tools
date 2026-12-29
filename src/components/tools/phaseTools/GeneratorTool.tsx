"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";

export function GeneratorTool({
  slug,
  generate,
  buttonLabel = "Generate",
  fileName,
  mimeType = "text/plain",
  children,
}: {
  slug: string;
  generate: () => string;
  buttonLabel?: string;
  fileName?: string;
  mimeType?: string;
  children?: React.ReactNode;
}) {
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    try {
      setOutput(generate());
      setError(null);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not generate a result.");
    }
  };

  return (
    <div className="space-y-4">
      {children}
      <button
        type="button"
        onClick={run}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        {buttonLabel}
      </button>
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      {output && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${slug}-output`} className="block text-xs font-medium text-[var(--text-secondary)]">
              Result
            </label>
            <ResultActions value={output} fileName={fileName ?? `${slug}.txt`} mimeType={mimeType} />
          </div>
          <pre
            id={`${slug}-output`}
            className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-base leading-relaxed text-[var(--text-primary)]"
          >
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}
