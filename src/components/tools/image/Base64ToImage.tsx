"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, ImageOff, RotateCcw } from "lucide-react";
import { decodeBase64Image } from "@/lib/base64Image";
import { downloadBlob, formatBytes } from "@/lib/image";

const SAMPLE_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-all font-mono text-sm font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}

export function Base64ToImage() {
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);

  const outcome = useMemo(() => {
    if (!input.trim()) return { result: null, error: null as string | null };
    try {
      return { result: decodeBase64Image(input), error: null as string | null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not decode this Base64 image.",
      };
    }
  }, [input]);

  const result = outcome.result;

  const copyDataUrl = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.dataUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const downloadImage = () => {
    if (!result) return;
    const blob = new Blob([result.bytes as BlobPart], { type: result.mime });
    downloadBlob(blob, `decoded-image.${result.extension}`);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="base64-image-input" className={labelClass}>
            Base64 image data or data URL
          </label>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setInput(SAMPLE_PNG)}
              className={secondaryButton}
            >
              Load sample PNG
            </button>
            <button
              type="button"
              onClick={() => {
                setInput("");
                setCopied(false);
              }}
              disabled={!input}
              className={secondaryButton}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>
        <textarea
          id="base64-image-input"
          rows={7}
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setCopied(false);
          }}
          placeholder="data:image/png;base64,iVBORw0KGgo..."
          spellCheck={false}
          className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
        <p className="text-xs text-[var(--text-muted)]">
          Paste raw Base64 or a full data URL. PNG, JPG, WebP, GIF, SVG, BMP, AVIF, ICO and TIFF
          data are recognised locally in your browser.
        </p>
      </div>

      {outcome.error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {outcome.error}
        </div>
      )}

      {!input.trim() && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-10 text-center">
          <ImageOff className="h-6 w-6 text-[var(--text-muted)]" aria-hidden="true" />
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Paste Base64 data to preview the image
          </p>
          <p className="max-w-md text-xs text-[var(--text-muted)]">
            The decoded preview, file size and download option appear here. Nothing is uploaded.
          </p>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <Image
                src={result.dataUrl}
                alt="Decoded Base64 image preview"
                width={640}
                height={480}
                unoptimized
                className="max-h-80 w-auto max-w-full object-contain"
              />
            </div>
            <div className="space-y-2.5">
              <StatBox label="Detected format" value={`${result.mime} (.${result.extension})`} />
              <StatBox label="Decoded size" value={formatBytes(result.byteLength)} />
              <StatBox
                label="Input style"
                value={result.fromDataUrl ? "Data URL" : "Raw Base64"}
              />
              <StatBox
                label="Declared MIME"
                value={result.declaredMime ?? "Not declared"}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={downloadImage} className={primaryButton}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download .{result.extension}</span>
            </button>
            <button type="button" onClick={() => void copyDataUrl()} className={secondaryButton}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? "Data URL copied" : "Copy data URL"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
