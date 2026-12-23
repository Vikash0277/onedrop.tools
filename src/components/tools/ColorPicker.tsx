"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, ArrowRight } from "lucide-react";
import { setPendingText } from "@/lib/pendingInputStore";
import {
  colorEngine,
  inspectColor,
  validateColorInput,
} from "@/lib/engines/color";
import { EngineError } from "@/lib/engines/runtime";

export function ColorPicker() {
  const router = useRouter();
  const [hexInput, setHexInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const issues = useMemo(
    () => (hexInput.trim() ? validateColorInput({ text: hexInput }) : []),
    [hexInput]
  );
  const inspection = useMemo(() => inspectColor(hexInput), [hexInput]);
  const { hex: validHex, formats, strip } = inspection;

  const copyValue = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const exportPalette = async () => {
    try {
      const result = await colorEngine.run(
        { text: validHex },
        {},
        { signal: new AbortController().signal }
      );
      const jsonOutput = result.outputs.find((output) => output.id === "json");
      if (!jsonOutput?.text) return;

      setPendingText("json-formatter", jsonOutput.text);
      window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
      router.push("/json-formatter");
    } catch (error) {
      if (!(error instanceof EngineError)) throw error;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <input
          type="color"
          aria-label="Color picker"
          value={validHex}
          onChange={(e) => setHexInput(e.target.value)}
          className="h-14 w-20 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
        />

        <div className="flex-1 min-w-[180px]">
          <label
            htmlFor="hex-input"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            HEX Value
          </label>
          <input
            id="hex-input"
            type="text"
            value={hexInput}
            onChange={(e) => setHexInput(e.target.value)}
            placeholder="#2563eb"
            aria-invalid={issues.length > 0}
            aria-describedby={issues.length > 0 ? "hex-input-error" : undefined}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
          {issues.length > 0 && (
            <p
              id="hex-input-error"
              role="alert"
              className="mt-1 text-xs text-[var(--danger)]"
            >
              {issues[0].message}
            </p>
          )}
        </div>
      </div>

      {/* Live Swatch */}
      <div
        style={{ backgroundColor: validHex }}
        className="h-24 w-full rounded-2xl border border-[var(--border-subtle)] transition-colors"
      />

      {/* 5-step Tints & Shades */}
      <div>
        <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
          Tints & Shades
        </div>
        <div className="grid grid-cols-5 gap-2">
          {strip.map((c, idx) => (
            <button
              key={`${c}-${idx}`}
              type="button"
              onClick={() => setHexInput(c)}
              title={`Use ${c}`}
              className="group flex flex-col items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 transition-colors hover:border-[var(--border-strong)]"
            >
              <span
                style={{ backgroundColor: c }}
                className="h-8 w-full rounded-lg border border-[var(--border-subtle)]"
              />
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                {c}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* One-click Copy Formats */}
      <div className="grid gap-3 sm:grid-cols-3">
        {formats.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => copyValue(f.key, f.value)}
            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--border-strong)]"
          >
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {f.key}
              </div>
              <div className="font-mono text-xs text-[var(--text-primary)]">
                {f.value}
              </div>
            </div>
            {copiedKey === f.key ? (
              <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void exportPalette()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90"
        >
          <span>Export Palette to JSON Formatter</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
