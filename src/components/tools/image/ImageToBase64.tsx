"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, FileText } from "lucide-react";
import {
  formatBytes,
  safeBaseName,
  downloadBlob,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

type SnippetMode = "dataurl" | "raw" | "css" | "html";

const MODES: { id: SnippetMode; label: string }[] = [
  { id: "dataurl", label: "Data URL" },
  { id: "raw", label: "Base64" },
  { id: "css", label: "CSS" },
  { id: "html", label: "HTML" },
];

export function ImageToBase64() {
  const [file, setFile] = useState<File | null>(null);
  const [dataUrl, setDataUrl] = useState("");
  const [mode, setMode] = useState<SnippetMode>("dataurl");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptFile = useCallback(async (files: File[]) => {
    const nextFile = files[0];
    if (!nextFile) return;

    setError(null);
    setCopied(false);

    try {
      const result = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("Could not read this file."));
        reader.onerror = () =>
          reject(new Error("Could not read this file."));
        reader.readAsDataURL(nextFile);
      });

      setFile(nextFile);
      setDataUrl(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Encoding failed.");
    }
  }, []);

  usePendingInput("image-to-base64", (files) => {
    void acceptFile(files);
  });

  const base64 = dataUrl.split(",")[1] ?? "";
  const mimeLength = dataUrl.indexOf(";base64,");
  const mime =
    mimeLength > 0 ? dataUrl.slice(5, mimeLength) : "application/octet-stream";
  const baseName = file ? safeBaseName(file.name) : "image";

  const encodedSize = Math.round((base64.length * 3) / 4);
  const overhead =
    file && file.size > 0
      ? Math.round(((encodedSize - file.size) / file.size) * 100)
      : 0;

  const snippet = (() => {
    if (!dataUrl) return "";
    if (mode === "raw") return base64;
    if (mode === "css") {
      return `.${baseName.replace(/[^a-zA-Z0-9_-]/g, "-")} {\n  background-image: url("${dataUrl}");\n  background-size: cover;\n}`;
    }
    if (mode === "html") {
      return `<img src="${dataUrl}" alt="${baseName}" />`;
    }
    return dataUrl;
  })();

  const copySnippet = async () => {
    if (!snippet) return;
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const downloadText = () => {
    if (!snippet) return;
    downloadBlob(
      new Blob([snippet], { type: "text/plain;charset=utf-8" }),
      `${baseName}-base64.txt`
    );
  };

  const clear = () => {
    setFile(null);
    setDataUrl("");
    setCopied(false);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        accept="image/*,.svg"
        title={file ? "Encode a different image" : "Drop an image to encode as Base64"}
        hint="PNG · JPG · WebP · GIF · SVG · read locally"
        compact={Boolean(file)}
      />

      {error && (
        <p className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {file && dataUrl && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Image
                src={dataUrl}
                alt="Encoded preview"
                width={48}
                height={48}
                sizes="48px"
                unoptimized
                className="h-12 w-12 rounded-lg border border-[var(--border-subtle)] object-cover"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                  {file.name}
                </div>
                <div className="font-mono text-xs text-[var(--text-secondary)]">
                  {formatBytes(file.size)} → {formatBytes(encodedSize)} encoded
                  {overhead > 0 && ` (+${overhead}%)`} · {base64.length.toLocaleString()} chars
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={clear}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--danger)]"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={mode === item.id}
                onClick={() => setMode(item.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  mode === item.id
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {mime} · {mode}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void copySnippet()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={downloadText}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>.txt</span>
                </button>
              </div>
            </div>

            <textarea
              readOnly
              value={snippet}
              rows={8}
              spellCheck={false}
              aria-label="Base64 output"
              className="w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-[11px] text-[var(--text-secondary)]">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <p>
              Base64 inflates files by roughly 33%. Inline images are handy for
              emails, small icons, and single-file HTML, but they block caching
              and bloat CSS for large photos.
            </p>
          </div>
        </>
      )}

      {!file && (
        <p className="text-[11px] text-[var(--text-muted)]">
          Encoding happens with the browser FileReader API. Your image never
          leaves this device.
        </p>
      )}
    </div>
  );
}
