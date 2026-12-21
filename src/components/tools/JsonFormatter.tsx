"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Check,
  Download,
  Upload,
  Trash2,
  Sparkles,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import {
  consumePendingFile,
  consumePendingText,
  setPendingText,
} from "@/lib/pendingInputStore";
import {
  formatJsonIfValid,
  jsonEngine,
  validateJsonInput,
} from "@/lib/engines/json";

const SAMPLE_JSON = {
  app: "tooldrop",
  version: 1,
  clientSide: true,
  features: ["JSON Formatter", "QR Generator", "Image Converter", "PDF Compressor"],
  theme: { light: "#f4f4f5", dark: "#09090b" },
};

export function JsonFormatter() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<2 | 4>(2);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadPending = () => {
      const pendingText = consumePendingText("json-formatter");
      if (pendingText !== null) {
        queueMicrotask(() => {
          setInput(formatJsonIfValid(pendingText, 2));
        });
      }
      const pendingFile = consumePendingFile("json-formatter");
      if (pendingFile) {
        void pendingFile.text().then((content) => {
          setInput(content);
        });
      }
    };
    loadPending();
    window.addEventListener("onedrop:pending-input", loadPending);
    return () => window.removeEventListener("onedrop:pending-input", loadPending);
  }, []);

  const parsed = useMemo(() => {
    const issues = validateJsonInput(
      { text: input },
      { mode: "format", indent }
    );
    return {
      valid: issues.length === 0,
      error: issues[0]?.message ?? null,
    };
  }, [indent, input]);

  const stats = useMemo(() => {
    const lines = input ? input.split("\n").length : 0;
    const chars = input.length;
    return { lines, chars };
  }, [input]);

  const handleFormat = async (spaces: 2 | 4) => {
    setIndent(spaces);
    if (!input.trim()) return;
    try {
      const result = await jsonEngine.run(
        { text: input },
        { mode: "format", indent: spaces },
        { signal: new AbortController().signal }
      );
      const output = result.outputs[0];
      if (typeof output?.text === "string") setInput(output.text);
    } catch {
      // Error banner already displays syntax issue
    }
  };

  const handleMinify = async () => {
    if (!input.trim()) return;
    try {
      const result = await jsonEngine.run(
        { text: input },
        { mode: "minify", indent },
        { signal: new AbortController().signal }
      );
      const output = result.outputs[0];
      if (typeof output?.text === "string") setInput(output.text);
    } catch {
      // Error banner already displays syntax issue
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setInput(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCopy = async () => {
    if (!input) return;
    await navigator.clipboard.writeText(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!input) return;
    const blob = new Blob([input], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "formatted.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleFormat(2)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              indent === 2
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Format (2 spaces)
          </button>
          <button
            type="button"
            onClick={() => void handleFormat(4)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              indent === 4
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Format (4 spaces)
          </button>
          <button
            type="button"
            onClick={() => void handleMinify()}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            Minify
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload</span>
          </button>
          <button
            type="button"
            onClick={() => setInput(JSON.stringify(SAMPLE_JSON, null, indent))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sample</span>
          </button>
          <button
            type="button"
            onClick={() => setInput("")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Live Syntax Error Banner */}
      {!parsed.valid && parsed.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-mono">{parsed.error}</span>
        </div>
      )}

      {/* Editor */}
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder='Paste JSON here or upload a .json file...'
        aria-label="JSON input"
        spellCheck={false}
        rows={14}
        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]"
      />

      {/* Footer stats & export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono text-xs text-[var(--text-muted)]">
          {stats.lines} lines · {stats.chars} chars
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!input.trim()) return;
              setPendingText("link-to-qr-generator", input);
              window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
              router.push("/link-to-qr-generator");
            }}
            disabled={!input}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90 disabled:opacity-40"
          >
            <span>Send to QR</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!input}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!input}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download .json</span>
          </button>
        </div>
      </div>
    </div>
  );
}
