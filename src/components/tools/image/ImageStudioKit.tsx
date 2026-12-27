"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Download, Loader2 } from "lucide-react";
import { downloadBlob, formatBytes, safeBaseName } from "@/lib/image";
import { decodeImageFile, type SourceImageFormat } from "@/lib/imageCodecClient";
import { usePendingInput } from "@/hooks/usePendingInput";

export const labelClass =
  "block text-xs font-medium text-[var(--text-secondary)]";
export const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
export const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
export const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
export const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

export function RgbaPreview({
  image,
  alt,
  className = "max-h-72 max-w-full",
  onPick,
}: {
  image: { width: number; height: number; data: Uint8ClampedArray };
  alt: string;
  className?: string;
  onPick?: (hex: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handlePick = (event: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!onPick || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(
      image.width - 1,
      Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * image.width))
    );
    const y = Math.min(
      image.height - 1,
      Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * image.height))
    );
    const index = (y * image.width + x) * 4;
    const hex = `#${[image.data[index], image.data[index + 1], image.data[index + 2]]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("")}`;
    onPick(hex);
  };
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const imageData = ctx.createImageData(image.width, image.height);
    imageData.data.set(image.data);
    ctx.putImageData(imageData, 0, 0);
  }, [image]);
  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      onClick={handlePick}
      className={`rounded-lg ${onPick ? "cursor-crosshair" : ""} ${className}`}
    />
  );
}

export function BlobImage({
  blob,
  alt,
  className = "max-h-72 max-w-full rounded-lg object-contain",
}: {
  blob: Blob | null;
  alt: string;
  className?: string;
}) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url]
  );
  if (!url) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className={className} />
  );
}

export function DownloadResult({
  blob,
  fileName,
  label,
}: {
  blob: Blob;
  fileName: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => downloadBlob(blob, fileName)}
      className={primaryButton}
    >
      <Download className="size-3.5" aria-hidden="true" />
      <span>
        {label ?? `Download ${formatBytes(blob.size)}`}
      </span>
    </button>
  );
}

export function BusyLabel({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]" role="status">
      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

export interface DecodedSource {
  file: File;
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export function useDecodedSource(
  slug: string,
  onError?: (message: string) => void
) {
  const [source, setSource] = useState<DecodedSource | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      setBusy(true);
      try {
        const decoded = await decodeImageFile(file);
        setSource({
          file,
          width: decoded.width,
          height: decoded.height,
          data: decoded.data,
        });
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : "This image could not be decoded in your browser.";
        setError(message);
        onError?.(message);
      } finally {
        setBusy(false);
      }
    },
    [onError]
  );

  usePendingInput(slug, (files) => {
    void acceptFiles(files);
  });

  const clear = useCallback(() => {
    setSource(null);
    setError(null);
  }, []);

  return { source, busy, error, setError, acceptFiles, clear, setSource };
}

export function sourceFormatLabel(format: SourceImageFormat): string {
  switch (format) {
    case "avif":
      return "AVIF";
    case "heic":
      return "HEIC";
    case "bmp":
      return "BMP";
    case "tiff":
      return "TIFF";
    case "gif":
      return "GIF";
    default:
      return "image";
  }
}

export function outputNameForSlug(
  sourceName: string,
  ext: string,
  suffix?: string
): string {
  const base = safeBaseName(sourceName);
  return suffix ? `${base}-${suffix}.${ext}` : `${base}.${ext}`;
}

export const BASIC_OUTPUT_FORMATS = [
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "webp", label: "WebP" },
] as const;
