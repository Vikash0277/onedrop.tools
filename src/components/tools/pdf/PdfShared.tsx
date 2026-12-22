"use client";

import { useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";

export const pdfLabelClass = "block text-xs font-medium text-[var(--text-secondary)]";
export const pdfInputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const pdfMonoInputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const pdfPrimaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50";
export const pdfSecondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50";
export const pdfCardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4";

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readFileBytes(file: File): Promise<Uint8Array> {
  return file.arrayBuffer().then((buffer) => new Uint8Array(buffer));
}

export function downloadBytes(
  bytes: Uint8Array,
  fileName: string,
  mimeType = "application/pdf"
): void {
  const blob = new Blob([new Uint8Array(bytes)], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function outputPdfName(fileName: string, suffix: string): string {
  const base = fileName.replace(/\.pdf$/i, "") || "document";
  return `${base}-${suffix}.pdf`;
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-0.5 break-words font-mono text-sm font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}

interface PdfDropzoneProps {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  title?: string;
  hint?: string;
  compact?: boolean;
  accept?: string;
}

export function PdfDropzone({
  onFiles,
  multiple = false,
  title = "Drop a PDF or click to browse",
  hint = "PDF processed locally in your browser · nothing uploaded",
  compact = false,
  accept = ".pdf,application/pdf",
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    onFiles(multiple ? list : list.slice(0, 1));
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      data-file-dropzone="true"
      onDragOver={(event) => {
        if (event.dataTransfer?.types.includes("Files")) {
          event.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        setDragOver(false);
      }}
      onDrop={(event) => {
        if (event.dataTransfer?.files?.length) {
          event.preventDefault();
          setDragOver(false);
          handleFiles(event.dataTransfer.files);
        }
      }}
      className={`rounded-2xl border-2 border-dashed transition-colors ${
        dragOver
          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
          : "border-[var(--border-strong)] bg-[var(--bg-canvas)]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(event) => handleFiles(event.target.files)}
        className="hidden"
        aria-label={title}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
          compact ? "px-4 py-6" : "px-4 py-10"
        }`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          {dragOver ? (
            <Upload className="h-5 w-5" aria-hidden="true" />
          ) : (
            <FileText className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <span className="text-sm font-semibold text-[var(--text-primary)]">{title}</span>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">{hint}</span>
      </button>
    </div>
  );
}
