"use client";

import { useEffect, useRef, useState } from "react";
import { ImageDown, RefreshCw, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
  DownloadResult,
  ErrorAlert,
  cardClass,
  labelClass,
  primaryButton,
  secondaryButton,
  selectClass,
  useDecodedSource,
} from "@/components/tools/image/ImageStudioKit";
import { PLATFORM_PRESETS, computeContainRect, computeCoverRect } from "@/lib/engines/imageStudio";
import { encodeCanvasToBlob, rgbaToCanvas } from "@/lib/imageCodecClient";
import { formatBytes, safeBaseName } from "@/lib/image";
import { STUDIO_FORMATS, type StudioFormat } from "@/lib/engines/imageCodec";

type FitMode = "cover" | "contain";
type RasterOut = Extract<StudioFormat, "png" | "jpg" | "webp">;

function renderPlatformCanvas(
  source: { width: number; height: number; data: Uint8ClampedArray },
  targetWidth: number,
  targetHeight: number,
  mode: FitMode,
  background: string
): HTMLCanvasElement {
  const sourceCanvas = rgbaToCanvas(source);
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mode === "cover") {
    const rect = computeCoverRect(
      source.width,
      source.height,
      targetWidth,
      targetHeight
    );
    ctx.drawImage(sourceCanvas, rect.x, rect.y, rect.width, rect.height);
  } else {
    const rect = computeContainRect(
      source.width,
      source.height,
      targetWidth,
      targetHeight
    );
    ctx.drawImage(sourceCanvas, rect.x, rect.y, rect.width, rect.height);
  }
  return canvas;
}

export function PlatformResizerTool({ slug }: ToolComponentProps) {
  const preset = PLATFORM_PRESETS[slug];
  const [mode, setMode] = useState<FitMode>("cover");
  const [background, setBackground] = useState("#ffffff");
  const [format, setFormat] = useState<RasterOut>("jpg");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    sig: string;
  } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const { source, busy: decoding, error, acceptFiles, clear } =
    useDecodedSource(slug);

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${mode}:${background}:${format}:${quality}`;

  useEffect(() => {
    if (!source || !previewRef.current || !preset) return;
    const canvas = previewRef.current;
    try {
      const rendered = renderPlatformCanvas(
        source,
        preset.width,
        preset.height,
        mode,
        background
      );
      canvas.width = preset.width;
      canvas.height = preset.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(rendered, 0, 0);
    } catch {
      // Preview errors are surfaced when the user exports.
    }
  }, [source, mode, background, preset]);

  if (!preset) {
    return <ErrorAlert message="This platform preset is unavailable." />;
  }

  const exportImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = renderPlatformCanvas(
        source,
        preset.width,
        preset.height,
        mode,
        background
      );
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-${preset.fileNameSuffix}.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not resize this image."
      );
    } finally {
      setBusy(false);
    }
  };

  const clearAll = () => {
    clear();
    setResult(null);
    setRunError(null);
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff"
        title={`Drop an image for ${preset.label} (${preset.width}×${preset.height})`}
        hint="PNG · JPG · WebP · AVIF · BMP · TIFF · resized locally"
        compact={Boolean(source) || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding image in your browser…
        </div>
      )}

      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {source.file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px → {preset.width}×{preset.height}px
              </div>
            </div>
            <button type="button" onClick={clearAll} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor={`${slug}-fit`} className={labelClass}>
                Resize mode
              </label>
              <select
                id={`${slug}-fit`}
                value={mode}
                onChange={(event) => setMode(event.target.value as FitMode)}
                className={`${selectClass} mt-1.5`}
              >
                <option value="cover">Crop to fill (no bars)</option>
                <option value="contain">Fit with padding</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-bg`} className={labelClass}>
                Padding / JPG background
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id={`${slug}-bg`}
                  type="color"
                  value={background}
                  onChange={(event) => setBackground(event.target.value)}
                  className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                />
                <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                  {background}
                </span>
              </div>
            </div>
            <div>
              <label htmlFor={`${slug}-format`} className={labelClass}>
                Output format
              </label>
              <select
                id={`${slug}-format`}
                value={format}
                onChange={(event) => {
                  setFormat(event.target.value as RasterOut);
                  setResult(null);
                }}
                className={`${selectClass} mt-1.5`}
              >
                <option value="jpg">JPG</option>
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-quality`} className={labelClass}>
                Quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id={`${slug}-quality`}
                type="range"
                min={0.5}
                max={1}
                step={0.05}
                value={quality}
                disabled={format === "png"}
                onChange={(event) => setQuality(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)] disabled:opacity-40"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void exportImage()}
              disabled={busy}
              className={primaryButton}
            >
              <ImageDown className="size-3.5" aria-hidden="true" />
              <span>
                {busy
                  ? "Resizing…"
                  : `Create ${preset.width}×${preset.height} ${STUDIO_FORMATS[format].label}`}
              </span>
            </button>
            {result && result.sig === currentSig && (
              <DownloadResult
                blob={result.blob}
                fileName={result.fileName}
                label={`Download ${STUDIO_FORMATS[format].label} · ${formatBytes(result.blob.size)}`}
              />
            )}
            <button
              type="button"
              onClick={() => setResult(null)}
              className={secondaryButton}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Reset result</span>
            </button>
          </div>

          <div className={`${cardClass} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Live crop preview
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                {preset.width}×{preset.height}px
              </span>
            </div>
            <div className="flex items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
              <canvas
                ref={previewRef}
                aria-label={`${preset.label} crop preview`}
                className="max-h-72 max-w-full rounded-lg"
              />
            </div>
          </div>

          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-3`}>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Exported result · {formatBytes(result.blob.size)}
              </div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt={`${preset.label} resized preview`} />
              </div>
            </div>
          )}
        </>
      )}

      {!source && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Export a ready-to-upload {preset.width}×{preset.height} image for{" "}
            {preset.label}. Choose crop-to-fill for edge-to-edge artwork or fit
            with padding to keep the whole photo visible.
          </p>
        </div>
      )}
    </div>
  );
}
