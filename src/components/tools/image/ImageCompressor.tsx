"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, Gauge, RefreshCw, Trash2 } from "lucide-react";
import {
  ImageMime,
  formatBytes,
  isImageMime,
  outputFileName,
  downloadBlob,
  processImageFile,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

type OutputChoice = "auto" | ImageMime;

interface QueueItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  blob?: Blob;
  url?: string;
  outputSize?: number;
  outputMime?: ImageMime;
  dimensions?: { width: number; height: number };
  error?: string;
}

function resolveOutputMime(file: File, choice: OutputChoice): ImageMime {
  if (choice !== "auto") return choice;
  return isImageMime(file.type) ? file.type : "image/jpeg";
}

export function ImageCompressor() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [quality, setQuality] = useState(0.7);
  const [format, setFormat] = useState<OutputChoice>("image/webp");
  const [maxWidth, setMaxWidth] = useState("");
  const [background, setBackground] = useState("#ffffff");
  const outputUrls = useRef<string[]>([]);

  const revokeOutputs = useCallback(() => {
    outputUrls.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrls.current = [];
  }, []);

  useEffect(() => revokeOutputs, [revokeOutputs]);

  const compressFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;

      revokeOutputs();
      const items: QueueItem[] = files.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}`,
        file,
        status: "pending",
      }));
      setQueue(items);

      const maxWidthValue = Number.parseInt(maxWidth, 10);

      for (const item of items) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "processing" } : q
          )
        );

        const outputMime = resolveOutputMime(item.file, format);

        try {
          const result = await processImageFile(item.file, {
            mime: outputMime,
            quality,
            maxWidth: Number.isFinite(maxWidthValue) ? maxWidthValue : undefined,
            background:
              outputMime === "image/jpeg" ? background : undefined,
          });
          const url = URL.createObjectURL(result.blob);
          outputUrls.current.push(url);

          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "done",
                    blob: result.blob,
                    url,
                    outputSize: result.blob.size,
                    outputMime,
                    dimensions: { width: result.width, height: result.height },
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
                      err instanceof Error ? err.message : "Compression failed.",
                  }
                : q
            )
          );
        }
      }
    },
    [background, format, maxWidth, quality, revokeOutputs]
  );

  usePendingInput("image-compressor", (files) => {
    void compressFiles(files);
  });

  const doneItems = queue.filter(
    (item) => item.status === "done" && item.outputSize !== undefined
  );

  const totalOriginal = doneItems.reduce((sum, item) => sum + item.file.size, 0);
  const totalOutput = doneItems.reduce(
    (sum, item) => sum + (item.outputSize ?? 0),
    0
  );
  const totalSavedPercent =
    totalOriginal > 0
      ? Math.round(((totalOriginal - totalOutput) / totalOriginal) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void compressFiles(files)}
        multiple
        title="Drop images to compress"
        hint="PNG · JPG · WebP · batch supported · nothing uploaded"
        compact={queue.length > 0}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="compress-format"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Output format
          </label>
          <select
            id="compress-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as OutputChoice)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="image/webp">WebP (best savings)</option>
            <option value="auto">Keep original</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="compress-quality"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Quality ({Math.round(quality * 100)}%)
          </label>
          <input
            id="compress-quality"
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={quality}
            disabled={format === "image/png"}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--accent-primary)] disabled:opacity-40"
          />
        </div>

        <div>
          <label
            htmlFor="compress-max-width"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Max width (px, optional)
          </label>
          <input
            id="compress-max-width"
            type="number"
            min={16}
            placeholder="Original"
            value={maxWidth}
            onChange={(e) => setMaxWidth(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="compress-background"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            JPG background
          </label>
          <div className="flex items-center gap-2">
            <input
              id="compress-background"
              type="color"
              value={background}
              onChange={(e) => setBackground(e.target.value)}
              className="h-9 w-14 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            />
            <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
              {background}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void compressFiles(queue.map((q) => q.file))}
          disabled={queue.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Compress with settings</span>
        </button>

        {queue.length > 0 && (
          <button
            type="button"
            onClick={() => {
              revokeOutputs();
              setQueue([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}

        {doneItems.length > 1 && (
          <button
            type="button"
            onClick={() =>
              doneItems.forEach((item, index) => {
                window.setTimeout(() => {
                  if (!item.blob || !item.outputMime) return;
                  downloadBlob(
                    item.blob,
                    outputFileName(item.file.name, item.outputMime)
                  );
                }, index * 250);
              })
            }
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download all</span>
          </button>
        )}
      </div>

      {doneItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--success)] bg-[var(--success-soft)] px-4 py-3 text-xs text-[var(--text-primary)]">
          <Gauge
            className="h-4 w-4 text-[var(--success)]"
            aria-hidden="true"
          />
          <span>
            {formatBytes(totalOriginal)} → {formatBytes(totalOutput)}
          </span>
          <span
            className={`font-semibold ${
              totalSavedPercent >= 0
                ? "text-[var(--success)]"
                : "text-[var(--warning)]"
            }`}
          >
            {totalSavedPercent >= 0
              ? `${totalSavedPercent}% smaller`
              : `${Math.abs(totalSavedPercent)}% larger`}
          </span>
          <span className="text-[var(--text-muted)]">
            · Re-encoding also strips EXIF and embedded metadata
          </span>
        </div>
      )}

      {queue.length > 0 && (
        <ul className="space-y-3">
          {queue.map((item) => {
            const saved =
              item.outputSize !== undefined
                ? Math.round(
                    ((item.file.size - item.outputSize) / item.file.size) * 100
                  )
                : 0;

            return (
              <li
                key={item.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                      <span className="max-w-full truncate">{item.file.name}</span>
                      <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        {item.status}
                      </span>
                    </div>

                    {item.status === "done" && item.outputSize !== undefined && (
                      <div className="font-mono text-xs text-[var(--text-secondary)]">
                        {item.dimensions
                          ? `${item.dimensions.width}×${item.dimensions.height}px · `
                          : ""}
                        {formatBytes(item.file.size)} →{" "}
                        {formatBytes(item.outputSize)} ·{" "}
                        <span
                          className={
                            saved >= 0
                              ? "text-[var(--success)]"
                              : "text-[var(--warning)]"
                          }
                        >
                          {saved >= 0
                            ? `${saved}% smaller`
                            : `${Math.abs(saved)}% larger`}
                        </span>
                      </div>
                    )}

                    {item.status === "error" && (
                      <p className="text-xs text-[var(--danger)]">{item.error}</p>
                    )}
                  </div>

                  {item.status === "done" && item.blob && item.outputMime && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadBlob(
                          item.blob as Blob,
                          outputFileName(item.file.name, item.outputMime as ImageMime)
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </button>
                  )}
                </div>

                {queue.length === 1 && item.url && item.dimensions && (
                  <Image
                    src={item.url}
                    alt="Compressed preview"
                    width={item.dimensions.width}
                    height={item.dimensions.height}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    unoptimized
                    className="mt-3 max-h-72 rounded-xl border border-[var(--border-subtle)] object-contain"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-[11px] text-[var(--text-muted)]">
        Tip: WebP usually saves the most at the same visual quality. Keeping PNG
        lossless limits savings — choose JPG or WebP when transparency is not
        required.
      </p>
    </div>
  );
}
