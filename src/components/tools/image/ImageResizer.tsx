"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, Link2, Link2Off, RotateCcw, Scaling } from "lucide-react";
import {
  ImageMime,
  LoadedImage,
  formatBytes,
  isImageMime,
  loadImageFile,
  outputFileName,
  downloadBlob,
  processImageFile,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { compressImageToTarget } from "@/lib/imageTarget";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

const PERCENT_PRESETS = [25, 50, 75, 100];

export function ImageResizer({
  pendingKey = "image-resizer",
  targetKb,
}: { pendingKey?: string; targetKb?: number } = {}) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [widthInput, setWidthInput] = useState("");
  const [heightInput, setHeightInput] = useState("");
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState<ImageMime>(
    targetKb ? "image/jpeg" : "image/png"
  );
  const [quality, setQuality] = useState(0.9);
  const [background, setBackground] = useState("#ffffff");
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    mime: ImageMime;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultNote, setResultNote] = useState<string | null>(null);
  const resultUrl = useRef<string | null>(null);

  const revokeResult = useCallback(() => {
    if (resultUrl.current) {
      URL.revokeObjectURL(resultUrl.current);
      resultUrl.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      revokeResult();
    },
    [revokeResult]
  );

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFile = useCallback(
    async (files: File[]) => {
      const nextFile = files[0];
      if (!nextFile) return;
      setError(null);
      setResultNote(null);
      revokeResult();
      setResult(null);

      try {
        const loaded = await loadImageFile(nextFile);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(nextFile);
        setWidthInput(String(loaded.width));
        setHeightInput(String(loaded.height));
        setFormat(
          targetKb
            ? "image/jpeg"
            : isImageMime(nextFile.type)
              ? nextFile.type
              : "image/png"
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load image.");
      }
    },
    [revokeResult, targetKb]
  );

  usePendingInput(pendingKey, (files) => {
    void acceptFile(files);
  });

  const aspect = source ? source.width / source.height : 1;

  const handleWidthChange = (value: string) => {
    setWidthInput(value);
    if (!source || !lockAspect) return;
    const width = Number.parseInt(value, 10);
    if (Number.isFinite(width) && width > 0) {
      setHeightInput(String(Math.max(1, Math.round(width / aspect))));
    }
  };

  const handleHeightChange = (value: string) => {
    setHeightInput(value);
    if (!source || !lockAspect) return;
    const height = Number.parseInt(value, 10);
    if (Number.isFinite(height) && height > 0) {
      setWidthInput(String(Math.max(1, Math.round(height * aspect))));
    }
  };

  const applyPercent = (percent: number) => {
    if (!source) return;
    setWidthInput(String(Math.max(1, Math.round((source.width * percent) / 100))));
    setHeightInput(
      String(Math.max(1, Math.round((source.height * percent) / 100)))
    );
  };

  const resetDimensions = () => {
    if (!source) return;
    setWidthInput(String(source.width));
    setHeightInput(String(source.height));
  };

  const resize = async () => {
    if (!file) return;

    const width = Number.parseInt(widthInput, 10);
    const height = Number.parseInt(heightInput, 10);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
      setError("Enter valid width and height values in pixels.");
      return;
    }

    setBusy(true);
    setError(null);
    setResultNote(null);
    revokeResult();

    try {
      if (targetKb) {
        const processed = await compressImageToTarget(file, {
          targetKb,
          mime: format,
          background: format === "image/jpeg" ? background : undefined,
          maxWidth: source && width < source.width ? width : undefined,
          maxHeight: source && height < source.height ? height : undefined,
        });
        const url = URL.createObjectURL(processed.blob);
        resultUrl.current = url;
        setResult({
          blob: processed.blob,
          url,
          width: processed.width,
          height: processed.height,
          mime: format,
        });
        setResultNote(
          processed.targetMet
            ? `Fits under ${targetKb} KB at ${processed.width}×${processed.height}px.`
            : `The smallest result is ${formatBytes(processed.blob.size)}, above the ${targetKb} KB target.`
        );
      } else {
        const processed = await processImageFile(file, {
          mime: format,
          quality,
          width,
          height,
          background: format === "image/jpeg" ? background : undefined,
        });
        const url = URL.createObjectURL(processed.blob);
        resultUrl.current = url;
        setResult({
          blob: processed.blob,
          url,
          width: processed.width,
          height: processed.height,
          mime: format,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resize image.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    if (source) URL.revokeObjectURL(source.url);
    revokeResult();
    setSource(null);
    setFile(null);
    setResult(null);
    setResultNote(null);
    setError(null);
    setWidthInput("");
    setHeightInput("");
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={
          source
            ? "Choose a different image"
            : targetKb
              ? `Drop an image to resize under ${targetKb} KB`
              : "Drop an image to resize"
        }
        hint="PNG · JPG · WebP · exact pixels or percentage"
        compact={Boolean(source)}
      />

      {targetKb && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <Scaling className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>
            Target: {targetKb} KB or smaller. Width and height act as upper
            bounds; pixels shrink until the file fits.
          </span>
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {source && file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(file.size)}
              </div>
            </div>
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="resize-width"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Width (px)
              </label>
              <input
                id="resize-width"
                type="number"
                min={1}
                value={widthInput}
                onChange={(e) => handleWidthChange(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="resize-height"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Height (px)
              </label>
              <input
                id="resize-height"
                type="number"
                min={1}
                value={heightInput}
                onChange={(e) => handleHeightChange(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Aspect ratio
              </span>
              <button
                type="button"
                aria-pressed={lockAspect}
                onClick={() => setLockAspect((prev) => !prev)}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                  lockAspect
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                }`}
              >
                {lockAspect ? (
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Link2Off className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{lockAspect ? "Locked" : "Unlocked"}</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="resize-format"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Output format
              </label>
              <select
                id="resize-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ImageMime)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Scale:
            </span>
            {PERCENT_PRESETS.map((percent) => (
              <button
                key={percent}
                type="button"
                onClick={() => applyPercent(percent)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {percent}%
              </button>
            ))}
            <button
              type="button"
              onClick={resetDimensions}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Original size
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="resize-quality"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id="resize-quality"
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

            {format === "image/jpeg" && (
              <div>
                <label
                  htmlFor="resize-background"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  JPG background
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="resize-background"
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
              onClick={() => void resize()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <Scaling className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {busy
                  ? "Resizing…"
                  : targetKb
                    ? `Resize under ${targetKb} KB`
                    : "Resize image"}
              </span>
            </button>

            {result && file && (
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    result.blob,
                    outputFileName(file.name, result.mime)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Download {result.width}×{result.height} ·{" "}
                  {formatBytes(result.blob.size)}
                </span>
              </button>
            )}
          </div>

          {resultNote && (
            <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]">
              {resultNote}
            </p>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <figcaption className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                <span>Original</span>
                <span className="font-mono normal-case">
                  {source.width}×{source.height}
                </span>
              </figcaption>
              <Image
                src={source.url}
                alt="Original preview"
                width={source.width}
                height={source.height}
                sizes="(max-width: 768px) 100vw, 50vw"
                unoptimized
                className="mx-auto max-h-64 rounded-lg object-contain"
              />
            </figure>

            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <figcaption className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                <span>Resized output</span>
                <span className="font-mono normal-case">
                  {result ? `${result.width}×${result.height}` : "—"}
                </span>
              </figcaption>
              {result ? (
                <Image
                  src={result.url}
                  alt="Resized preview"
                  width={result.width}
                  height={result.height}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  unoptimized
                  className="mx-auto max-h-64 rounded-lg object-contain"
                />
              ) : (
                <div className="flex h-40 items-center justify-center text-xs text-[var(--text-muted)]">
                  Choose dimensions and click Resize image.
                </div>
              )}
            </figure>
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Output uses high-quality canvas resampling. Enlarging beyond the
            original resolution cannot add detail.
          </p>
        </>
      )}

      {!source && (
        <p className="text-[11px] text-[var(--text-muted)]">
          Your image stays in this tab. Nothing is uploaded to a server.
        </p>
      )}
    </div>
  );
}
