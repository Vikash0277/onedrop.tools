"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  Download,
  Palette,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  type ImageMime,
  type LoadedImage,
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageFile,
  outputFileName,
} from "@/lib/image";
import {
  type PixelBuffer,
  blurPixels,
  extractPalette,
  grayscalePixels,
  invertPixels,
  paletteToJson,
  pixelatePixels,
} from "@/lib/imageEffects";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";
const EFFECT_ACCEPT = "image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif";

const FORMAT_OPTIONS: { value: ImageMime; label: string; ext: string }[] = [
  { value: "image/png", label: "PNG", ext: "png" },
  { value: "image/jpeg", label: "JPG", ext: "jpg" },
  { value: "image/webp", label: "WebP", ext: "webp" },
];

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

function formatLabel(format: ImageMime): string {
  return FORMAT_OPTIONS.find((item) => item.value === format)?.label ?? "PNG";
}

function useImageSource(pendingKey: string) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFile = useCallback(
    async (files: File[]) => {
      const next = files[0];
      if (!next) return;
      setError(null);
      try {
        const loaded = await loadImageFile(next);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load this image.");
      }
    },
    []
  );

  usePendingInput(pendingKey, (files) => {
    void acceptFile(files);
  });

  const clear = useCallback(() => {
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setFile(null);
    setError(null);
  }, []);

  return { source, file, error, setError, acceptFile, clear };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  format: ImageMime,
  quality: number
): Promise<Blob> {
  if (format === "image/png") return canvasToBlob(canvas, format);
  const flat = document.createElement("canvas");
  flat.width = canvas.width;
  flat.height = canvas.height;
  const ctx = flat.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(canvas, 0, 0);
  return canvasToBlob(flat, format, quality);
}

function FormatQualityControls({
  idPrefix,
  format,
  setFormat,
  quality,
  setQuality,
}: {
  idPrefix: string;
  format: ImageMime;
  setFormat: (value: ImageMime) => void;
  quality: number;
  setQuality: (value: number) => void;
}) {
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-format`} className={labelClass}>
          Output format
        </label>
        <select
          id={`${idPrefix}-format`}
          value={format}
          onChange={(event) => setFormat(event.target.value as ImageMime)}
          className={`${selectClass} mt-1`}
        >
          {FORMAT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {format !== "image/png" && (
        <div>
          <label htmlFor={`${idPrefix}-quality`} className={labelClass}>
            Output quality ({Math.round(quality * 100)}%)
          </label>
          <input
            id={`${idPrefix}-quality`}
            type="range"
            min={0.4}
            max={1}
            step={0.05}
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
            className="mt-3 w-full accent-[var(--accent-primary)]"
          />
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Pixel effects: blur, pixelate, grayscale, invert                     */
/* ------------------------------------------------------------------ */

type PixelEffectKind = "blur" | "pixelate" | "grayscale" | "invert";

const EFFECT_META: Record<
  PixelEffectKind,
  {
    pendingKey: string;
    title: string;
    hint: string;
    buttonLabel: string;
    fileSuffix: string;
  }
> = {
  blur: {
    pendingKey: "blur-image",
    title: "Drop an image to blur",
    hint: "PNG · JPG · WebP · soft blur applied locally in your browser",
    buttonLabel: "Blur image",
    fileSuffix: "blurred",
  },
  pixelate: {
    pendingKey: "pixelate-image",
    title: "Drop an image to pixelate",
    hint: "PNG · JPG · WebP · mosaic blocks applied locally in your browser",
    buttonLabel: "Pixelate image",
    fileSuffix: "pixelated",
  },
  grayscale: {
    pendingKey: "image-to-grayscale",
    title: "Drop an image to convert to grayscale",
    hint: "PNG · JPG · WebP · black and white conversion in your browser",
    buttonLabel: "Convert to grayscale",
    fileSuffix: "grayscale",
  },
  invert: {
    pendingKey: "invert-image-colors",
    title: "Drop an image to invert its colors",
    hint: "PNG · JPG · WebP · negative colors generated locally",
    buttonLabel: "Invert colors",
    fileSuffix: "inverted",
  },
};

function PixelEffectTool({ kind }: { kind: PixelEffectKind }) {
  const meta = EFFECT_META[kind];
  const { source, file, error, setError, acceptFile, clear } = useImageSource(meta.pendingKey);
  const [radius, setRadius] = useState(12);
  const [blockSize, setBlockSize] = useState(18);
  const [grayAmount, setGrayAmount] = useState(100);
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source.image, 0, 0, source.width, source.height);

    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const buffer: PixelBuffer = {
        data: imageData.data,
        width: canvas.width,
        height: canvas.height,
      };
      let result: Uint8ClampedArray | null = null;
      if (kind === "blur") result = blurPixels(buffer, radius);
      else if (kind === "pixelate") result = pixelatePixels(buffer, blockSize);
      else if (kind === "grayscale") result = grayscalePixels(buffer, grayAmount / 100);
      else if (kind === "invert") result = invertPixels(buffer);
      if (result) {
        imageData.data.set(result);
        ctx.putImageData(imageData, 0, 0);
      }
      setError(null);
    } catch {
      setError("Could not apply this effect to the image.");
    }
  }, [source, kind, radius, blockSize, grayAmount, setError]);

  const download = async () => {
    if (!source || !file || !canvasRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await encodeCanvas(canvasRef.current, format, quality);
      const base = outputFileName(file.name, format).replace(/\.[^.]+$/, "");
      downloadBlob(blob, `${base}-${meta.fileSuffix}.${FORMAT_OPTIONS.find((o) => o.value === format)?.ext}`);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export this image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => {
          setDone(false);
          void acceptFile(files);
        }}
        accept={EFFECT_ACCEPT}
        title={source ? "Choose a different image" : meta.title}
        hint={source ? "The preview updates as you adjust the controls" : meta.hint}
        compact={Boolean(source)}
      />

      {error && <ErrorAlert message={error} />}

      {source && file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(file.size)}
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kind === "blur" && (
              <div>
                <label htmlFor="blur-radius" className={labelClass}>
                  Blur strength ({radius})
                </label>
                <input
                  id="blur-radius"
                  type="range"
                  min={1}
                  max={40}
                  step={1}
                  value={radius}
                  onChange={(event) => {
                    setRadius(Number(event.target.value));
                    setDone(false);
                  }}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
            {kind === "pixelate" && (
              <div>
                <label htmlFor="pixelate-block" className={labelClass}>
                  Block size ({blockSize}px)
                </label>
                <input
                  id="pixelate-block"
                  type="range"
                  min={2}
                  max={64}
                  step={1}
                  value={blockSize}
                  onChange={(event) => {
                    setBlockSize(Number(event.target.value));
                    setDone(false);
                  }}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
            {kind === "grayscale" && (
              <div>
                <label htmlFor="grayscale-amount" className={labelClass}>
                  Grayscale strength ({grayAmount}%)
                </label>
                <input
                  id="grayscale-amount"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={grayAmount}
                  onChange={(event) => {
                    setGrayAmount(Number(event.target.value));
                    setDone(false);
                  }}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
            <FormatQualityControls
              idPrefix={meta.pendingKey}
              format={format}
              setFormat={(value) => {
                setFormat(value);
                setDone(false);
              }}
              quality={quality}
              setQuality={(value) => {
                setQuality(value);
                setDone(false);
              }}
            />
          </div>

          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <canvas
              ref={canvasRef}
              aria-label={`${meta.buttonLabel} preview`}
              className="max-h-[360px] max-w-full rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void download()} disabled={busy} className={primaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Exporting…" : `Download ${formatLabel(format)}`}</span>
            </button>
            {done && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>
                  {meta.buttonLabel} exported as {formatLabel(format)}
                </span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function BlurImage() {
  return <PixelEffectTool kind="blur" />;
}

export function PixelateImage() {
  return <PixelEffectTool kind="pixelate" />;
}

export function ImageToGrayscale() {
  return <PixelEffectTool kind="grayscale" />;
}

export function InvertImageColors() {
  return <PixelEffectTool kind="invert" />;
}

/* ------------------------------------------------------------------ */
/* Round image corners                                                  */
/* ------------------------------------------------------------------ */

export function RoundImageCorners() {
  const { source, file, error, setError, acceptFile, clear } = useImageSource(
    "round-image-corners"
  );
  const [radiusPercent, setRadiusPercent] = useState(20);
  const [transparentCorners, setTransparentCorners] = useState(true);
  const [background, setBackground] = useState("#ffffff");
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const keepTransparent = transparentCorners && format !== "image/jpeg";
    if (!keepTransparent) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const radius = (Math.min(canvas.width, canvas.height) * radiusPercent) / 100;
    ctx.save();
    drawRoundedRect(ctx, 0, 0, canvas.width, canvas.height, radius);
    ctx.clip();
    ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }, [source, radiusPercent, transparentCorners, background, format, setError]);

  const download = async () => {
    if (!source || !file || !canvasRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await encodeCanvas(canvasRef.current, format, quality);
      const ext = FORMAT_OPTIONS.find((item) => item.value === format)?.ext ?? "png";
      const base = outputFileName(file.name, format).replace(/\.[^.]+$/, "");
      downloadBlob(blob, `${base}-rounded.${ext}`);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export this image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => {
          setDone(false);
          void acceptFile(files);
        }}
        accept={EFFECT_ACCEPT}
        title={source ? "Choose a different image" : "Drop an image to round its corners"}
        hint="PNG · JPG · WebP · adjustable corner radius and background"
        compact={Boolean(source)}
      />
      {error && <ErrorAlert message={error} />}
      {source && file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(file.size)}
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="round-radius" className={labelClass}>
                Corner radius ({radiusPercent}% of short side)
              </label>
              <input
                id="round-radius"
                type="range"
                min={1}
                max={50}
                step={1}
                value={radiusPercent}
                onChange={(event) => {
                  setRadiusPercent(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="round-background" className={labelClass}>
                Corner background
              </label>
              <input
                id="round-background"
                type="color"
                value={background}
                onChange={(event) => {
                  setBackground(event.target.value);
                  setDone(false);
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
            </div>
            <FormatQualityControls
              idPrefix="round"
              format={format}
              setFormat={(value) => {
                setFormat(value);
                setDone(false);
              }}
              quality={quality}
              setQuality={(value) => {
                setQuality(value);
                setDone(false);
              }}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={transparentCorners}
              disabled={format === "image/jpeg"}
              onChange={(event) => {
                setTransparentCorners(event.target.checked);
                setDone(false);
              }}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            Keep corners transparent (PNG and WebP only)
          </label>
          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <canvas
              ref={canvasRef}
              aria-label="Rounded corners image preview"
              className="max-h-[360px] max-w-full rounded-lg"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void download()} disabled={busy} className={primaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Exporting…" : `Download ${formatLabel(format)}`}</span>
            </button>
            {done && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Rounded image exported</span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add border to image                                                  */
/* ------------------------------------------------------------------ */

export function AddBorderToImage() {
  const { source, file, error, setError, acceptFile, clear } = useImageSource(
    "add-border-to-image"
  );
  const [borderWidth, setBorderWidth] = useState(24);
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const width = source.width + borderWidth * 2;
    const height = source.height + borderWidth * 2;
    if (width > 12000 || height > 12000 || width * height > 60_000_000) {
      setError("This border would create an image larger than 60 megapixels. Reduce the border width.");
      return;
    }
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.fillStyle = borderColor;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source.image, borderWidth, borderWidth, source.width, source.height);
    setError(null);
  }, [source, borderWidth, borderColor, setError]);

  const download = async () => {
    if (!source || !file || !canvasRef.current) return;
    if (error) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await encodeCanvas(canvasRef.current, format, quality);
      const ext = FORMAT_OPTIONS.find((item) => item.value === format)?.ext ?? "png";
      const base = outputFileName(file.name, format).replace(/\.[^.]+$/, "");
      downloadBlob(blob, `${base}-border.${ext}`);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export this image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => {
          setDone(false);
          void acceptFile(files);
        }}
        accept={EFFECT_ACCEPT}
        title={source ? "Choose a different image" : "Drop an image to add a border"}
        hint="PNG · JPG · WebP · solid border in any color and thickness"
        compact={Boolean(source)}
      />
      {error && <ErrorAlert message={error} />}
      {source && file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(file.size)}
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="border-width" className={labelClass}>
                Border width ({borderWidth}px)
              </label>
              <input
                id="border-width"
                type="range"
                min={0}
                max={200}
                step={2}
                value={borderWidth}
                onChange={(event) => {
                  setBorderWidth(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="border-color" className={labelClass}>
                Border color
              </label>
              <input
                id="border-color"
                type="color"
                value={borderColor}
                onChange={(event) => {
                  setBorderColor(event.target.value);
                  setDone(false);
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
            </div>
            <FormatQualityControls
              idPrefix="border"
              format={format}
              setFormat={(value) => {
                setFormat(value);
                setDone(false);
              }}
              quality={quality}
              setQuality={(value) => {
                setQuality(value);
                setDone(false);
              }}
            />
          </div>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            Output: {source.width + borderWidth * 2}×{source.height + borderWidth * 2}px
          </div>
          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <canvas
              ref={canvasRef}
              aria-label="Image with border preview"
              className="max-h-[360px] max-w-full rounded-lg"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void download()}
              disabled={busy || Boolean(error)}
              className={primaryButton}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Exporting…" : `Download ${formatLabel(format)}`}</span>
            </button>
            {done && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Bordered image exported</span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Extract colors from image                                            */
/* ------------------------------------------------------------------ */

export function ExtractColorsFromImage() {
  const { source, file, error, setError, acceptFile, clear } = useImageSource(
    "extract-colors-from-image"
  );
  const [colorCount, setColorCount] = useState(6);
  const [copied, setCopied] = useState<"hex" | "json" | null>(null);

  const { buffer, scanError } = useMemo<{
    buffer: PixelBuffer | null;
    scanError: string | null;
  }>(() => {
    if (!source) {
      return { buffer: null, scanError: null };
    }
    try {
      const canvas = document.createElement("canvas");
      const maxSide = 480;
      const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
      canvas.width = Math.max(1, Math.round(source.width * scale));
      canvas.height = Math.max(1, Math.round(source.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D is unavailable.");
      ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return {
        buffer: { data: data.data, width: canvas.width, height: canvas.height },
        scanError: null,
      };
    } catch {
      return {
        buffer: null,
        scanError: "Could not read pixels from this image.",
      };
    }
  }, [source]);

  const palette = useMemo(
    () => (buffer ? extractPalette(buffer, colorCount) : []),
    [buffer, colorCount]
  );

  const copy = async (value: string, kind: "hex" | "json") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setError("Could not copy to the clipboard. Select the values manually.");
    }
  };

  const downloadJson = () => {
    if (!palette.length) return;
    const blob = new Blob([paletteToJson(palette)], { type: "application/json" });
    const base = (file?.name ?? "image").replace(/\.[^.]+$/, "");
    downloadBlob(blob, `${base}-palette.json`);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => {
          setCopied(null);
          void acceptFile(files);
        }}
        accept={EFFECT_ACCEPT}
        title={source ? "Choose a different image" : "Drop an image to extract its color palette"}
        hint="PNG · JPG · WebP · dominant colors found locally with median cut"
        compact={Boolean(source)}
      />
      {error && <ErrorAlert message={error} />}
      {scanError && <ErrorAlert message={scanError} />}
      {source && buffer && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{file?.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · analysed at {buffer.width}×{buffer.height}px
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="palette-count" className={labelClass}>
                Number of colors ({colorCount})
              </label>
              <input
                id="palette-count"
                type="range"
                min={2}
                max={12}
                step={1}
                value={colorCount}
                onChange={(event) => setColorCount(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div className="sm:col-span-1 lg:col-span-2">
              <div className={labelClass}>Original image</div>
              <div className="mt-1 flex h-24 items-center justify-start overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
                <Image
                  src={source.url}
                  alt={`Original image ${file?.name ?? ""}`}
                  width={source.width}
                  height={source.height}
                  unoptimized
                  className="max-h-full w-auto rounded object-contain"
                />
              </div>
            </div>
          </div>

          {palette.length > 0 && (
            <div className={cardClass}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
                  <Palette className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Dominant colors</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void copy(palette.map((color) => color.hex).join(", "), "hex")}
                    className={secondaryButton}
                  >
                    {copied === "hex" ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copied === "hex" ? "Copied" : "Copy hex list"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copy(paletteToJson(palette), "json")}
                    className={secondaryButton}
                  >
                    {copied === "json" ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copied === "json" ? "Copied" : "Copy JSON"}</span>
                  </button>
                  <button type="button" onClick={downloadJson} className={primaryButton}>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download palette JSON</span>
                  </button>
                </div>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {palette.map((color, index) => (
                  <li
                    key={`${color.hex}-${index}`}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5"
                  >
                    <span
                      className="h-12 w-12 shrink-0 rounded-lg border border-[var(--border-subtle)]"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block font-mono text-sm font-semibold text-[var(--text-primary)]">
                        {color.hex}
                      </span>
                      <span className="block font-mono text-[11px] text-[var(--text-secondary)]">
                        rgb({color.r}, {color.g}, {color.b})
                      </span>
                      <span className="block font-mono text-[11px] text-[var(--text-muted)]">
                        {Math.round(color.share * 100)}% of sampled pixels
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {palette.length === 0 && (
            <div className={cardClass}>
              <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>No opaque colors were found. Fully transparent images have no visible palette.</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
