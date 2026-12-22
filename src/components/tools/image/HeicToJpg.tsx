"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import { downloadBlob, formatBytes, outputFileName } from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

interface QueueItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  blob?: Blob;
  url?: string;
  dimensions?: { width: number; height: number };
  error?: string;
}

export function HeicToJpg() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [quality, setQuality] = useState(0.92);
  const outputUrls = useRef<string[]>([]);

  const revokeOutputs = useCallback(() => {
    outputUrls.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrls.current = [];
  }, []);

  useEffect(() => () => revokeOutputs(), [revokeOutputs]);

  const convertFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      revokeOutputs();
      const items: QueueItem[] = files.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}`,
        file,
        status: "pending",
      }));
      setQueue(items);

      let heic2any: (options: {
        blob: Blob;
        toType?: string;
        quality?: number;
      }) => Promise<Blob | Blob[]>;

      try {
        const mod = await import("heic2any");
        heic2any = mod.default;
      } catch {
        setQueue(
          items.map((item) => ({
            ...item,
            status: "error",
            error: "The HEIC decoder could not be loaded. Refresh the page and try again.",
          }))
        );
        return;
      }

      for (const item of items) {
        setQueue((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, status: "processing" } : entry
          )
        );

        try {
          const converted = await heic2any({
            blob: item.file,
            toType: "image/jpeg",
            quality,
          });
          const blob = Array.isArray(converted) ? converted[0] : converted;
          if (!blob) throw new Error("No image was produced.");

          const url = URL.createObjectURL(blob);
          const probe = await new Promise<{ width: number; height: number }>(
            (resolve, reject) => {
              const img = new window.Image();
              img.onload = () =>
                resolve({ width: img.naturalWidth, height: img.naturalHeight });
              img.onerror = () => reject(new Error("Could not preview the converted JPG."));
              img.src = url;
            }
          );
          outputUrls.current.push(url);

          setQueue((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? {
                    ...entry,
                    status: "done",
                    blob,
                    url,
                    dimensions: probe,
                  }
                : entry
            )
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? {
                    ...entry,
                    status: "error",
                    error:
                      err instanceof Error && err.message
                        ? `Could not decode this HEIC file: ${err.message}`
                        : "Could not decode this HEIC file. Make sure it is a valid HEIC or HEIF photo.",
                  }
                : entry
            )
          );
        }
      }
    },
    [quality, revokeOutputs]
  );

  usePendingInput("heic-to-jpg", (files) => {
    void convertFiles(files);
  });

  const doneItems = queue.filter((item) => item.status === "done" && item.blob);

  const downloadItem = (item: QueueItem) => {
    if (!item.blob) return;
    downloadBlob(item.blob, outputFileName(item.file.name, "image/jpeg"));
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void convertFiles(files)}
        accept=".heic,.heif,image/heic,image/heif"
        multiple
        title="Drop HEIC or HEIF photos to convert to JPG"
        hint="iPhone HEIC/HEIF in · JPG out · batch supported · decoded in your browser"
        compact={queue.length > 0}
      />

      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1 sm:max-w-xs">
          <label
            htmlFor="heic-quality"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            JPG quality ({Math.round(quality * 100)}%)
          </label>
          <input
            id="heic-quality"
            type="range"
            min={0.4}
            max={1}
            step={0.05}
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>

        {queue.length > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void convertFiles(queue.map((item) => item.file))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Re-convert</span>
            </button>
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
            {doneItems.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  doneItems.forEach((item, index) =>
                    window.setTimeout(() => downloadItem(item), index * 250)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download all ({doneItems.length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {queue.length > 0 && (
        <ul className="space-y-3">
          {queue.map((item) => (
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
                  {item.status === "done" && item.blob && (
                    <div className="font-mono text-xs text-[var(--text-secondary)]">
                      {item.dimensions
                        ? `${item.dimensions.width}×${item.dimensions.height}px · `
                        : ""}
                      {formatBytes(item.file.size)} → {formatBytes(item.blob.size)}
                    </div>
                  )}
                  {item.status === "error" && (
                    <p className="text-xs text-[var(--danger)]">{item.error}</p>
                  )}
                </div>
                {item.status === "done" && item.blob && (
                  <button
                    type="button"
                    onClick={() => downloadItem(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download JPG</span>
                  </button>
                )}
              </div>
              {queue.length === 1 && item.url && item.dimensions && (
                <Image
                  src={item.url}
                  alt="Converted JPG preview"
                  width={item.dimensions.width}
                  height={item.dimensions.height}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  unoptimized
                  className="mt-3 max-h-72 rounded-xl border border-[var(--border-subtle)] object-contain"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="text-[11px] text-[var(--text-muted)]">
        HEIC/HEIF decoding uses a bundled WebAssembly decoder and runs entirely
        in your browser. Animated or burst HEIC images convert to a JPG of the
        primary frame.
      </p>
    </div>
  );
}
