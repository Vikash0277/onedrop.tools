"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import { Upload, Download, Image as ImageIcon, RefreshCw } from "lucide-react";
import { consumePendingFiles } from "@/lib/pendingInputStore";

type OutputFormat = "image/webp" | "image/jpeg" | "image/png";

const FORMAT_LABELS: Record<OutputFormat, { label: string; ext: string }> = {
  "image/webp": { label: "WebP", ext: "webp" },
  "image/jpeg": { label: "JPEG", ext: "jpg" },
  "image/png": { label: "PNG", ext: "png" },
};

interface ImageQueueItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  outputBlob?: Blob;
  outputUrl?: string;
  outputSize?: number;
  dimensions?: { origW: number; origH: number; w: number; h: number };
  error?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function convertSingleImage(
  file: File,
  format: OutputFormat,
  quality: number,
  maxWidth: string
): Promise<{
  blob: Blob;
  url: string;
  dimensions: { origW: number; origH: number; w: number; h: number };
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const srcUrl = URL.createObjectURL(file);

    img.onload = () => {
      const parsedMax = Number(maxWidth);
      const targetWidth =
        parsedMax > 0 && parsedMax < img.width ? parsedMax : img.width;
      const targetHeight = Math.round((img.height * targetWidth) / img.width);

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(srcUrl);
        reject(new Error("Canvas 2D context is unavailable."));
        return;
      }

      if (format === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      URL.revokeObjectURL(srcUrl);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Failed to encode image."));
            return;
          }
          resolve({
            blob,
            url: URL.createObjectURL(blob),
            dimensions: {
              origW: img.width,
              origH: img.height,
              w: targetWidth,
              h: targetHeight,
            },
          });
        },
        format,
        format === "image/png" ? undefined : quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(srcUrl);
      reject(new Error("Could not decode image."));
    };

    img.src = srcUrl;
  });
}

export function ImageConverter() {
  const [queue, setQueue] = useState<ImageQueueItem[]>([]);
  const [format, setFormat] = useState<OutputFormat>("image/webp");
  const [quality, setQuality] = useState(0.85);
  const [maxWidth, setMaxWidth] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const enqueueFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      const newItems: ImageQueueItem[] = files.map((file, idx) => ({
        id: `${file.name}-${Date.now()}-${idx}`,
        file,
        status: "pending",
      }));

      setQueue(newItems);

      for (const item of newItems) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "processing" } : q
          )
        );
        try {
          const res = await convertSingleImage(
            item.file,
            format,
            quality,
            maxWidth
          );
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "done",
                    outputBlob: res.blob,
                    outputUrl: res.url,
                    outputSize: res.blob.size,
                    dimensions: res.dimensions,
                  }
                : q
            )
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "error",
                    error:
                      err instanceof Error ? err.message : "Conversion failed",
                  }
                : q
            )
          );
        }
      }
    },
    [format, quality, maxWidth]
  );

  useEffect(() => {
    const loadPending = () => {
      const pending = consumePendingFiles("image-converter");
      if (pending.length) {
        queueMicrotask(() => {
          void enqueueFiles(pending);
        });
      }
    };
    loadPending();
    window.addEventListener("onedrop:pending-input", loadPending);
    return () => window.removeEventListener("onedrop:pending-input", loadPending);
  }, [enqueueFiles]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length) {
      void enqueueFiles(files);
    }
    e.target.value = "";
  };

  const reprocessQueue = () => {
    if (!queue.length) return;
    void enqueueFiles(queue.map((q) => q.file));
  };

  const chainOutputAsInput = (item: ImageQueueItem) => {
    if (!item.outputBlob) return;
    const baseName = item.file.name.replace(/\.[^.]+$/, "");
    const nextFile = new File(
      [item.outputBlob],
      `${baseName}.${FORMAT_LABELS[format].ext}`,
      { type: format }
    );
    void enqueueFiles([nextFile]);
  };

  const downloadItem = (item: ImageQueueItem) => {
    if (!item.outputUrl) return;
    const baseName = item.file.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = item.outputUrl;
    a.download = `${baseName}.${FORMAT_LABELS[format].ext}`;
    a.click();
  };

  const downloadAll = () => {
    queue.filter((q) => q.status === "done").forEach(downloadItem);
  };

  const doneItems = queue.filter((q) => q.status === "done");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{queue.length ? "Select Images (Batch)" : "Select Image(s)"}</span>
        </button>

        {queue.length > 0 && (
          <button
            type="button"
            onClick={reprocessQueue}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-convert Queue</span>
          </button>
        )}

        {doneItems.length > 1 && (
          <button
            type="button"
            onClick={downloadAll}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download All ({doneItems.length})</span>
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="img-format"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Output Format
          </label>
          <select
            id="img-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as OutputFormat)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="image/webp">WebP</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="img-quality"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Quality ({Math.round(quality * 100)}%)
          </label>
          <input
            id="img-quality"
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            disabled={format === "image/png"}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--accent-primary)] disabled:opacity-40"
          />
        </div>

        <div>
          <label
            htmlFor="img-width"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Max Width (px, optional)
          </label>
          <input
            id="img-width"
            type="number"
            min={16}
            placeholder="Original"
            value={maxWidth}
            onChange={(e) => setMaxWidth(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] py-12 text-center">
          <ImageIcon className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Select or drop one or more PNG, JPEG, or WebP images (or a folder) to convert in sequence.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map((item) => {
            const savings =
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
                        {item.dimensions &&
                          `${item.dimensions.origW}×${item.dimensions.origH} → ${item.dimensions.w}×${item.dimensions.h}px · `}
                        {formatBytes(item.file.size)} →{" "}
                        {formatBytes(item.outputSize)} (
                        {savings >= 0
                          ? `${savings}% smaller`
                          : `${Math.abs(savings)}% larger`}
                        )
                      </div>
                    )}
                    {item.status === "error" && (
                      <p className="text-xs text-[var(--danger)]">{item.error}</p>
                    )}
                  </div>

                  {item.status === "done" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => chainOutputAsInput(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Chain as input</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadItem(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download {FORMAT_LABELS[format].label}</span>
                      </button>
                    </div>
                  )}
                </div>

                {item.status === "done" && savings < 0 && (
                  <p className="text-[11px] text-[var(--warning)]">
                    Output is larger than the source file. Switch to WebP or lower quality for smaller size.
                  </p>
                )}

                {queue.length === 1 && item.outputUrl && item.dimensions && (
                  <NextImage
                    src={item.outputUrl}
                    alt="Converted preview"
                    width={item.dimensions.w}
                    height={item.dimensions.h}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    unoptimized
                    className="max-h-80 rounded-xl border border-[var(--border-subtle)] object-contain"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
