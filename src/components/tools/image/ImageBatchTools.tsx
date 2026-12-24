"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Download,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import {
  type ImageMime,
  type LoadedImage,
  downloadBlob,
  formatBytes,
  isImageMime,
  loadImageFile,
  outputFileName,
  processImageFile,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import { ImageResizer } from "@/components/tools/image/ImageResizer";
import { ImageCropper } from "@/components/tools/image/ImageCropper";
import { ImageCompressor } from "@/components/tools/image/ImageCompressor";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

export function CompressImage({
  slug = "compress-image",
}: Partial<ToolComponentProps> = {}) {
  return (
    <ImageCompressor
      pendingKey={slug}
      defaultFormat="image/webp"
      formats={["image/webp", "auto", "image/jpeg", "image/png"]}
      title="Drop images to compress"
      hint="PNG · JPG · WebP · batch supported · nothing uploaded"
    />
  );
}

export function CompressJpg({
  slug = "compress-jpg",
  preset,
}: Partial<ToolComponentProps> = {}) {
  const targetKb =
    preset?.kind === "image-compress" ? preset.targetKb : undefined;
  return (
    <ImageCompressor
      pendingKey={slug}
      defaultFormat="image/jpeg"
      formats={["image/jpeg"]}
      accept="image/jpeg,.jpg,.jpeg"
      title={
        targetKb
          ? `Drop JPG photos to compress under ${targetKb} KB`
          : "Drop JPG photos to compress"
      }
      hint="JPG / JPEG in · JPG out · quality controlled"
      initialQuality={0.8}
      targetKb={targetKb}
    />
  );
}

export function CompressPng({
  slug = "compress-png",
  preset,
}: Partial<ToolComponentProps> = {}) {
  const targetKb =
    preset?.kind === "image-compress" ? preset.targetKb : undefined;
  return (
    <ImageCompressor
      pendingKey={slug}
      defaultFormat="image/png"
      formats={["image/png"]}
      accept="image/png,.png"
      title={
        targetKb
          ? `Drop PNG images to compress under ${targetKb} KB`
          : "Drop PNG images to compress"
      }
      hint="PNG in · PNG out · transparency preserved"
      initialQuality={0.85}
      targetKb={targetKb}
    />
  );
}

export function ResizeImageTool({
  slug = "resize-image",
  preset,
}: Partial<ToolComponentProps> = {}) {
  const targetKb =
    preset?.kind === "image-resize" ? preset.targetKb : undefined;
  return <ImageResizer pendingKey={slug} targetKb={targetKb} />;
}

export function CropImageTool() {
  return <ImageCropper pendingKey="crop-image" />;
}

type Rotation = 0 | 90 | 180 | 270;

interface SimpleTransformToolProps {
  pendingKey: string;
  mode: "rotate" | "flip";
}

function SimpleTransformTool({ pendingKey, mode }: SimpleTransformToolProps) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [rotation, setRotation] = useState<Rotation>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [background, setBackground] = useState("#ffffff");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    mime: ImageMime;
  } | null>(null);
  const resultUrl = useRef<string | null>(null);

  const revokeResult = useCallback(() => {
    if (resultUrl.current) {
      URL.revokeObjectURL(resultUrl.current);
      resultUrl.current = null;
    }
  }, []);

  useEffect(() => () => revokeResult(), [revokeResult]);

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
      revokeResult();
      setResult(null);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      try {
        const loaded = await loadImageFile(nextFile);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(nextFile);
        setFormat(isImageMime(nextFile.type) ? nextFile.type : "image/png");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load this image.");
      }
    },
    [revokeResult]
  );

  usePendingInput(pendingKey, (files) => {
    void acceptFile(files);
  });

  const rotateBy = (delta: 90 | -90 | 180) => {
    setRotation(((((rotation + delta) % 360) + 360) % 360) as Rotation);
    setResult(null);
  };

  const reset = () => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    revokeResult();
    setResult(null);
    setError(null);
  };

  const apply = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    revokeResult();
    setResult(null);
    try {
      const processed = await processImageFile(file, {
        mime: format,
        quality,
        rotate: rotation,
        flipH,
        flipV,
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not transform this image.");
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
    setError(null);
  };

  const title =
    mode === "rotate"
      ? "Drop an image to rotate"
      : "Drop an image to flip horizontally or vertically";

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different image" : title}
        hint="PNG · JPG · WebP · non-destructive live preview"
        compact={Boolean(source)}
      />

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </p>
      )}

      {source && file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(file.size)} · {rotation}°
                {flipH ? " · flipped H" : ""}
                {flipV ? " · flipped V" : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={clear}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--danger)]"
            >
              Remove image
            </button>
          </div>

          <div className="mx-auto flex h-72 w-72 max-w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <Image
              src={source.url}
              alt={mode === "rotate" ? "Rotation preview" : "Flip preview"}
              draggable={false}
              width={source.width}
              height={source.height}
              sizes="(max-width: 768px) 100vw, 288px"
              unoptimized
              className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-200"
              style={{
                transform: `scaleX(${flipH ? -1 : 1}) scaleY(${
                  flipV ? -1 : 1
                }) rotate(${rotation}deg)`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {mode === "rotate" ? (
              <>
                <button
                  type="button"
                  onClick={() => rotateBy(-90)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rotate left 90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => rotateBy(90)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rotate right 90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRotation(rotation === 180 ? 0 : 180);
                    setResult(null);
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  180°
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFlipH((prev) => !prev);
                    setResult(null);
                  }}
                  aria-pressed={flipH}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                    flipH
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  <FlipHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Flip horizontal</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipV((prev) => !prev);
                    setResult(null);
                  }}
                  aria-pressed={flipV}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                    flipV
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  <FlipVertical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Flip vertical</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`${pendingKey}-format`}
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Output format
              </label>
              <select
                id={`${pendingKey}-format`}
                value={format}
                onChange={(event) => {
                  setFormat(event.target.value as ImageMime);
                  setResult(null);
                }}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="image/png">PNG (lossless)</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
            <div>
              <label
                htmlFor={`${pendingKey}-quality`}
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id={`${pendingKey}-quality`}
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={quality}
                disabled={format === "image/png"}
                onChange={(event) => setQuality(Number(event.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)] disabled:opacity-40"
              />
            </div>
            {format === "image/jpeg" && (
              <div>
                <label
                  htmlFor={`${pendingKey}-background`}
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  JPG background
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={`${pendingKey}-background`}
                    type="color"
                    value={background}
                    onChange={(event) => setBackground(event.target.value)}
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
              onClick={() => void apply()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {mode === "rotate" ? (
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <FlipHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{busy ? "Applying…" : "Apply & preview"}</span>
            </button>
            {result && (
              <button
                type="button"
                onClick={() =>
                  downloadBlob(result.blob, outputFileName(file.name, result.mime))
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Download {result.width}×{result.height} · {formatBytes(result.blob.size)}
                </span>
              </button>
            )}
          </div>

          {result && (
            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <figcaption className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Exported result
              </figcaption>
              <Image
                src={result.url}
                alt="Transformed image result"
                width={result.width}
                height={result.height}
                sizes="(max-width: 768px) 100vw, 80vw"
                unoptimized
                className="mx-auto max-h-72 rounded-lg object-contain"
              />
            </figure>
          )}
        </>
      )}

      <p className="text-[11px] text-[var(--text-muted)]">
        {mode === "rotate"
          ? "Rotations re-render pixels in your browser. Choose PNG to avoid additional compression loss."
          : "Flips mirror the image horizontally, vertically or both. Everything runs locally on your device."}
      </p>
    </div>
  );
}

export function RotateImageTool() {
  return <SimpleTransformTool pendingKey="rotate-image" mode="rotate" />;
}

export function FlipImageTool() {
  return <SimpleTransformTool pendingKey="flip-image" mode="flip" />;
}
