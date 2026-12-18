"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import {
  IMAGE_FORMATS,
  ImageMime,
  formatBytes,
  outputFileName,
  downloadBlob,
  processImageFile,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

interface QueueItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  blob?: Blob;
  url?: string;
  outputSize?: number;
  dimensions?: { width: number; height: number };
  error?: string;
}

interface ImageFormatConverterProps {
  pendingKey: string;
  target: ImageMime;
  accept?: string;
  hint?: string;
  multiple?: boolean;
}

export function ImageFormatConverter({
  pendingKey,
  target,
  accept,
  hint,
  multiple = true,
}: ImageFormatConverterProps) {
  const targetMeta = IMAGE_FORMATS[target];
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [quality, setQuality] = useState(0.9);
  const [background, setBackground] = useState("#ffffff");
  const outputUrls = useRef<string[]>([]);

  const revokeOutputs = useCallback(() => {
    outputUrls.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrls.current = [];
  }, []);

  useEffect(() => () => revokeOutputs(), [revokeOutputs]);

  const enqueueFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;

      revokeOutputs();
      const items: QueueItem[] = files.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}`,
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
          const result = await processImageFile(item.file, {
            mime: target,
            quality,
            background: target === "image/jpeg" ? background : undefined,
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
                      err instanceof Error ? err.message : "Conversion failed.",
                  }
                : q
            )
          );
        }
      }
    },
    [background, quality, revokeOutputs, target]
  );

  usePendingInput(pendingKey, (files) => {
    void enqueueFiles(files);
  });

  const doneItems = queue.filter((q) => q.status === "done");

  const downloadItem = (item: QueueItem) => {
    if (!item.blob) return;
    downloadBlob(item.blob, outputFileName(item.file.name, target));
  };

  const downloadAll = () => {
    doneItems.forEach((item, index) => {
      window.setTimeout(() => downloadItem(item), index * 250);
    });
  };

  const resetQueue = () => {
    revokeOutputs();
    setQueue([]);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void enqueueFiles(files)}
        accept={accept}
        multiple={multiple}
        title={
          multiple
            ? "Drop image(s) or click to browse"
            : "Drop an image or click to browse"
        }
        hint={hint ?? "Processed 100% in your browser"}
        compact={queue.length > 0}
      />

      <div className="flex flex-wrap items-end gap-4">
        {targetMeta.supportsQuality && (
          <div className="min-w-48 flex-1 sm:max-w-xs">
            <label
              htmlFor="format-quality"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {targetMeta.label} quality ({Math.round(quality * 100)}%)
            </label>
            <input
              id="format-quality"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        )}

        {target === "image/jpeg" && (
          <div>
            <label
              htmlFor="format-background"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Transparency background
            </label>
            <div className="flex items-center gap-2">
              <input
                id="format-background"
                type="color"
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
              <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                {background}
              </span>
            </div>
          </div>
        )}

        {queue.length > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void enqueueFiles(queue.map((q) => q.file))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Apply &amp; re-convert</span>
            </button>
            <button
              type="button"
              onClick={resetQueue}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
            {doneItems.length > 1 && (
              <button
                type="button"
                onClick={downloadAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download all ({doneItems.length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {target === "image/png" && queue.length > 0 && (
        <p className="text-[11px] text-[var(--text-muted)]">
          PNG is lossless, so quality controls do not apply. Output files can be
          larger than compressed sources.
        </p>
      )}

      {queue.length > 0 && (
        <ul className="space-y-3">
          {queue.map((item) => {
            const delta =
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
                        {item.dimensions &&
                          `${item.dimensions.width}×${item.dimensions.height}px · `}
                        {formatBytes(item.file.size)} →{" "}
                        {formatBytes(item.outputSize)}
                        {delta !== 0 &&
                          ` (${Math.abs(delta)}% ${delta > 0 ? "smaller" : "larger"})`}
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download {targetMeta.label}</span>
                    </button>
                  )}
                </div>

                {queue.length === 1 && item.url && item.dimensions && (
                  <Image
                    src={item.url}
                    alt={`${targetMeta.label} conversion preview`}
                    width={item.dimensions.width}
                    height={item.dimensions.height}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    unoptimized
                    className="mt-3 max-h-72 rounded-xl border border-[var(--border-subtle)] object-contain"
                  />
                )}

                {item.status === "done" &&
                  item.outputSize !== undefined &&
                  item.outputSize > item.file.size && (
                    <p className="mt-2 text-[11px] text-[var(--warning)]">
                      {targetMeta.label} encoding produced a larger file.
                      Photo-heavy sources usually shrink, while small graphics
                      or already-compressed images can grow — try a lower
                      quality.
                    </p>
                  )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
