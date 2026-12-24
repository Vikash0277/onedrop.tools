"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Upload, Download, FileArchive, Info, RefreshCw } from "lucide-react";
import { consumePendingFiles } from "@/lib/pendingInputStore";
import { compressPdfToTarget } from "@/lib/pdfTarget";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

interface PdfQueueItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  bytes?: Uint8Array;
  pageCount?: number;
  outputSize?: number;
  targetMet?: boolean;
  error?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfCompressor({
  slug = "compress-pdf",
  preset,
}: Partial<ToolComponentProps> = {}) {
  const [queue, setQueue] = useState<PdfQueueItem[]>([]);
  const [stripMetadata, setStripMetadata] = useState(true);
  const [useObjectStreams, setUseObjectStreams] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const targetKb =
    preset?.kind === "pdf-compress" ? preset.targetKb : undefined;
  const targetLabel =
    targetKb && targetKb >= 1024 && targetKb % 1024 === 0
      ? `${targetKb / 1024} MB`
      : `${targetKb} KB`;
  const targetSlug =
    targetKb && targetKb >= 1024 && targetKb % 1024 === 0
      ? `${targetKb / 1024}mb`
      : `${targetKb}kb`;

  const enqueuePdfs = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      const items: PdfQueueItem[] = files.map((file, idx) => ({
        id: `${file.name}-${Date.now()}-${idx}`,
        file,
        status: "pending",
      }));
      setQueue(items);

      for (const item of items) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "processing" } : q
          )
        );
        try {
          const buffer = await item.file.arrayBuffer();

          if (targetKb) {
            const result = await compressPdfToTarget(new Uint8Array(buffer), {
              targetKb,
            });
            setQueue((prev) =>
              prev.map((q) =>
                q.id === item.id
                  ? {
                      ...q,
                      status: "done",
                      bytes: result.bytes,
                      pageCount: result.pageCount,
                      outputSize: result.outputSize,
                      targetMet: result.targetMet,
                    }
                  : q
              )
            );
            continue;
          }

          const pdfDoc = await PDFDocument.load(buffer, {
            ignoreEncryption: false,
          });

          if (stripMetadata) {
            pdfDoc.setTitle("");
            pdfDoc.setAuthor("");
            pdfDoc.setSubject("");
            pdfDoc.setKeywords([]);
            pdfDoc.setProducer("");
            pdfDoc.setCreator("");
          }

          const saved = await pdfDoc.save({ useObjectStreams });
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "done",
                    bytes: saved,
                    pageCount: pdfDoc.getPageCount(),
                    outputSize: saved.byteLength,
                  }
                : q
            )
          );
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to process PDF.";
          const friendly = msg.toLowerCase().includes("encrypt")
            ? "Password-protected/encrypted PDFs cannot be compressed without unlocking first."
            : msg;
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, status: "error", error: friendly } : q
            )
          );
        }
      }
    },
    [stripMetadata, useObjectStreams, targetKb]
  );

  useEffect(() => {
    const loadPending = () => {
      const pending = consumePendingFiles(slug);
      if (pending.length) {
        queueMicrotask(() => {
          void enqueuePdfs(pending);
        });
      }
    };
    loadPending();
    window.addEventListener("onedrop:pending-input", loadPending);
    return () => window.removeEventListener("onedrop:pending-input", loadPending);
  }, [enqueuePdfs, slug]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length) {
      void enqueuePdfs(files);
    }
    e.target.value = "";
  };

  const downloadItem = (item: PdfQueueItem) => {
    if (!item.bytes) return;
    const blob = new Blob([new Uint8Array(item.bytes)], {
      type: "application/pdf",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      item.file.name.replace(/\.pdf$/i, "") +
      (targetKb ? `-under-${targetSlug}.pdf` : "-compressed.pdf");
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{queue.length ? "Select PDFs (Batch)" : "Select PDF(s)"}</span>
        </button>

        {queue.length > 0 && (
          <button
            type="button"
            onClick={() => void enqueuePdfs(queue.map((q) => q.file))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-run Queue</span>
          </button>
        )}
      </div>

      {targetKb ? (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span>
            Target size: under {targetLabel}. Pages are rendered and re-encoded
            locally to reach the cap, so vector text becomes an image.
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={useObjectStreams}
              onChange={(e) => setUseObjectStreams(e.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            <span>Pack object streams</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={stripMetadata}
              onChange={(e) => setStripMetadata(e.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            <span>Strip document metadata</span>
          </label>
        </div>
      )}

      {queue.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] py-12 text-center">
          <FileArchive className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Select or drop one or more PDFs (or a folder) to optimize in sequence.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map((item) => {
            const delta =
              item.outputSize !== undefined
                ? Math.round(
                    ((item.file.size - item.outputSize) / item.file.size) * 100
                  )
                : 0;
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                      <span>{item.file.name}</span>
                      <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        {item.status}
                      </span>
                    </div>
                    {item.status === "done" && item.outputSize !== undefined && (
                      <div className="font-mono text-xs text-[var(--text-secondary)]">
                        {item.pageCount} pages · {formatBytes(item.file.size)} →{" "}
                        {formatBytes(item.outputSize)} (
                        {delta > 0
                          ? `${delta}% smaller`
                          : delta < 0
                          ? `${Math.abs(delta)}% larger`
                          : "0% change"}
                        )
                      </div>
                    )}
                    {item.status === "error" && (
                      <p className="text-xs text-[var(--danger)]">{item.error}</p>
                    )}
                  </div>

                  {item.status === "done" && (
                    <button
                      type="button"
                      onClick={() => downloadItem(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download PDF</span>
                    </button>
                  )}
                </div>

                {item.status === "done" && item.outputSize !== undefined && (
                  <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs text-[var(--text-secondary)]">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <span>
                      {targetKb
                        ? item.targetMet
                          ? `Compressed to ${formatBytes(item.outputSize)}, within the ${targetLabel} target.`
                          : `Smallest result is ${formatBytes(item.outputSize)}; the ${targetLabel} target could not be reached without making pages unreadable.`
                        : item.outputSize >= item.file.size
                        ? `No size reduction (${formatBytes(item.file.size)} → ${formatBytes(item.outputSize)}). This PDF is already compact or dominated by embedded raster images/fonts.`
                        : `Saved ${formatBytes(item.file.size - item.outputSize)} (${delta}%) locally via object-stream packing${stripMetadata ? " and metadata stripping" : ""}.`}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
