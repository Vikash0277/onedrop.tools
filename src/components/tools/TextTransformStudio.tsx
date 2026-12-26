"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Download,
  Play,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { usePendingInput } from "@/hooks/usePendingInput";
import { consumePendingText } from "@/lib/pendingInputStore";

export interface TextStudioAction {
  id: string;
  label: string;
  run: (input: string) => Promise<string> | string;
  primary?: boolean;
}

interface TextTransformStudioProps {
  actions: TextStudioAction[];
  sample: string;
  placeholder: string;
  inputLabel?: string;
  outputLabel?: string;
  downloadFileName?: string;
  downloadMime?: string;
  accept?: string;
  pendingKey?: string;
}

export function TextTransformStudio({
  actions,
  sample,
  placeholder,
  inputLabel = "Input",
  outputLabel = "Result",
  downloadFileName = "result.txt",
  downloadMime = "text/plain",
  accept = ".txt,.json,.csv,.xml,.html,.css,.js,.sql,.md,text/plain",
  pendingKey,
}: TextTransformStudioProps) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadFileAsText = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setInput(reader.result);
        setError(null);
        setOutput("");
      }
    };
    reader.readAsText(file);
  }, []);

  usePendingInput(pendingKey ?? "", (files) => {
    if (files[0]) loadFileAsText(files[0]);
  });

  useEffect(() => {
    if (!pendingKey) return;
    const applyPendingText = () => {
      const pending = consumePendingText(pendingKey);
      if (pending !== null) {
        queueMicrotask(() => {
          setInput(pending);
          setError(null);
          setOutput("");
        });
      }
    };
    applyPendingText();
    window.addEventListener("onedrop:pending-input", applyPendingText);
    return () => window.removeEventListener("onedrop:pending-input", applyPendingText);
  }, [pendingKey]);

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    loadFileAsText(file);
    event.target.value = "";
  };

  const runAction = async (action: TextStudioAction) => {
    if (!input.trim()) {
      setError("Add or paste some input first.");
      setOutput("");
      return;
    }
    setError(null);
    setCopied(false);
    setBusyId(action.id);
    try {
      const result = await action.run(input);
      setOutput(result);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  const copyOutput = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const downloadOutput = () => {
    if (!output) return;
    const blob = new Blob([output], { type: downloadMime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = downloadFileName;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            onClick={() => void runAction(action)}
            disabled={busyId !== null}
            className={
              action.primary
                ? "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                : "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
            }
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {busyId === action.id ? "Working…" : action.label}
            </span>
          </button>
        ))}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload</span>
            <input
              type="file"
              accept={accept}
              onChange={handleFile}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setInput(sample);
              setOutput("");
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sample</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setInput("");
              setOutput("");
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="text-studio-input"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            {inputLabel}
          </label>
          <textarea
            id="text-studio-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={placeholder}
            spellCheck={false}
            rows={14}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
          />
          <div className="font-mono text-[11px] text-[var(--text-muted)]">
            {input.length} characters
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="text-studio-output"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {outputLabel}
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void copyOutput()}
                disabled={!output}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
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
                onClick={downloadOutput}
                disabled={!output}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          </div>
          <textarea
            id="text-studio-output"
            value={output}
            readOnly
            placeholder="Output appears here"
            spellCheck={false}
            rows={14}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>
      </div>
    </div>
  );
}
