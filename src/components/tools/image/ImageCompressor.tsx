"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, Gauge, RefreshCw, Trash2 } from "lucide-react";
import {
  ImageMime,
  formatBytes,
  outputFileName,
  downloadBlob,
} from "@/lib/image";
import {
  imageCompressEngine,
  resolveOutputMime,
  type ImageCompressFormat,
} from "@/lib/engines/image";
import { compressImageToTarget } from "@/lib/imageTarget";
import { EngineError } from "@/lib/engines/runtime";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

type OutputChoice = ImageCompressFormat;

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

interface ImageCompressorProps {
  pendingKey?: string;
  defaultFormat?: OutputChoice;
  formats?: OutputChoice[];
  accept?: string;
  title?: string;
  hint?: string;
  initialQuality?: number;
  targetKb?: number;
}

export function ImageCompressor({
  pendingKey = "image-compressor",
  defaultFormat = "image/webp",
  formats = ["image/webp", "auto", "image/jpeg", "image/png"],
  accept,
  title = "Drop images to compress",
  hint = "PNG · JPG · WebP · batch supported · nothing uploaded",
  initialQuality = 0.7,
  targetKb,
}: ImageCompressorProps = {}) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [quality, setQuality] = useState(initialQuality);
  const [format, setFormat] = useState<OutputChoice>(defaultFormat);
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
      const options = {
        format,
        quality,
        maxWidth: Number.isFinite(maxWidthValue) ? maxWidthValue : undefined,
        background,
      };

      for (const item of items) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: "processing" } : q
          )
        );

        try {
          let blob: Blob;
          let data: {
            outputMime: ImageMime;
            width: number;
            height: number;
          };

          if (targetKb) {
            const outputMime = resolveOutputMime(item.file, format);
            const targetResult = await compressImageToTarget(item.file, {
              targetKb,
              mime: outputMime,
              background,
              maxWidth: Number.isFinite(maxWidthValue)
                ? maxWidthValue
                : undefined,
            });
            blob = targetResult.blob;
            data = {
              outputMime,
              width: targetResult.width,
              height: targetResult.height,
            };
          } else {
            const result = await imageCompressEngine.run(
              { files: [item.file] },
              options,
              { signal: new AbortController().signal }
            );
            const output = result.outputs[0];
            const blobFromEngine = output?.blob;
            const dataFromEngine = output?.data;
            if (!blobFromEngine || !dataFromEngine) {
              throw new Error("Compression returned no output.");
            }
            blob = blobFromEngine;
            data = dataFromEngine;
          }

          const outputMime = data.outputMime;
          const url = URL.createObjectURL(blob);
          outputUrls.current.push(url);

          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "done",
                    blob,
                    url,
                    outputSize: blob.size,
                    outputMime,
                    dimensions: {
                      width: data.width,
                      height: data.height,
                    },
                  }
                : q
            )
          );
        } catch (err) {
          const message =
            err instanceof EngineError
              ? err.issues[0]?.message ?? err.message
              : err instanceof Error
                ? err.message
                : "Compression failed.";
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? {
                    ...q,
                    status: "error",
                    error: message,
                  }
                : q
            )
          );
        }
      }
    },
    [background, format, maxWidth, quality, revokeOutputs, targetKb]
  );

  usePendingInput(pendingKey, (files) => {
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
        accept={accept}
        title={title}
        hint={hint}
        compact={queue.length > 0}
      />

      {targetKb && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <Gauge className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>
            Target: {targetKb} KB or smaller. Dimensions and quality step down
            automatically until the file fits.
          </span>
        </div>
      )}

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
            {formats.map((option) => (
              <option key={option} value={option}>
                {option === "image/webp"
                  ? "WebP (best savings)"
                  : option === "auto"
                    ? "Keep original"
                    : option === "image/jpeg"
                      ? "JPG"
                      : "PNG"}
              </option>
            ))}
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

        {formats.includes("image/jpeg") && (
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
        )}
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
