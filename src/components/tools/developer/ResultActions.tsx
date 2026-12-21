"use client";

import { useState } from "react";
import { Check, ClipboardCopy, Download } from "lucide-react";

interface ResultActionsProps {
  value: string;
  fileName?: string;
  mimeType?: string;
}

export function ResultActions({
  value,
  fileName = "result.txt",
  mimeType = "text/plain",
}: ResultActionsProps) {
  const [copied, setCopied] = useState(false);

  const copyValue = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const downloadValue = () => {
    if (!value) return;
    const blob = new Blob([value], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => void copyValue()}
        disabled={!value}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
        ) : (
          <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{copied ? "Copied" : "Copy"}</span>
      </button>
      <button
        type="button"
        onClick={downloadValue}
        disabled={!value}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Download</span>
      </button>
    </div>
  );
}
