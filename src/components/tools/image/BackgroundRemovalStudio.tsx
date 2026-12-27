"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { CSSProperties } from "react";
import {
  Download,
  Eraser,
  Pipette,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  IMAGE_FORMATS,
  ImageMime,
  canvasToBlob,
  downloadBlob,
  formatBytes,
  safeBaseName,
} from "@/lib/image";
import {
  WHITE,
  detectBackgroundColor,
  hexToRgbColor,
  loadImageDataFile,
  removeImageBackground,
  rgbColorToHex,
  type LoadedImageData,
} from "@/lib/backgroundRemoval";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

type BackgroundVariant = "remover" | "color-changer" | "png";

interface VariantConfig {
  pendingKey: string;
  dropTitle: string;
  dropHint: string;
  resultLabel: string;
  downloadVerb: string;
  suffix: string;
  allowReplacement: boolean;
  websiteNote: boolean;
}

const VARIANTS: Record<BackgroundVariant, VariantConfig> = {
  remover: {
    pendingKey: "background-remover",
    dropTitle: "Drop an image to remove its background",
    dropHint: "PNG · JPG · WebP · best for logos, products & solid backdrops",
    resultLabel: "Transparent result",
    downloadVerb: "Download",
    suffix: "-no-bg",
    allowReplacement: false,
    websiteNote: false,
  },
  "color-changer": {
    pendingKey: "background-color-changer",
    dropTitle: "Drop an image to change its background color",
    dropHint: "PNG · JPG · WebP · pick the old color, choose the new one",
    resultLabel: "New background",
    downloadVerb: "Download",
    suffix: "-background",
    allowReplacement: true,
    websiteNote: false,
  },
  png: {
    pendingKey: "png-background-remover",
    dropTitle: "Drop a PNG or image to make it transparent",
    dropHint: "PNG · JPG · WebP in · website-ready transparent PNG out",
    resultLabel: "Website-ready transparent PNG",
    downloadVerb: "Download",
    suffix: "-transparent",
    allowReplacement: false,
    websiteNote: true,
  },
};

const CHECKERBOARD: CSSProperties = {
  backgroundImage:
    "linear-gradient(45deg, rgba(120,120,140,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(120,120,140,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(120,120,140,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(120,120,140,0.16) 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
};

const FILL_SWATCHES = [
  "#ffffff",
  "#0f172a",
  "#f1f5f9",
  "#0ea5e9",
  "#22c55e",
  "#f43f5e",
];

interface RemovalResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  removedPixels: number;
  totalPixels: number;
}

function clampPixel(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}

export function BackgroundRemovalStudio({
  variant,
  slug,
}: {
  variant: BackgroundVariant;
  slug?: string;
}) {
  const config = VARIANTS[variant];

  const [source, setSource] = useState<LoadedImageData | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [colorHex, setColorHex] = useState("#ffffff");
  const [tolerance, setTolerance] = useState(18);
  const [feather, setFeather] = useState(12);
  const [connectedOnly, setConnectedOnly] = useState(true);
  const [backgroundMode, setBackgroundMode] = useState<
    "transparent" | "solid"
  >("transparent");
  const [fillHex, setFillHex] = useState("#ffffff");
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [result, setResult] = useState<RemovalResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resultUrl = useRef<string | null>(null);
  const runId = useRef(0);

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
      runId.current += 1;
      revokeResult();
      setResult(null);

      try {
        const loaded = await loadImageDataFile(nextFile);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(nextFile);
        setColorHex(rgbColorToHex(detectBackgroundColor(loaded.imageData)));
        setBackgroundMode("transparent");
        setFormat("image/png");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load image.");
      }
    },
    [revokeResult]
  );

  usePendingInput(slug ?? config.pendingKey, (files) => {
    void acceptFile(files);
  });

  const allowJpeg = config.allowReplacement && backgroundMode === "solid";

  const chooseBackgroundMode = (mode: "transparent" | "solid") => {
    setBackgroundMode(mode);
    if (mode === "transparent" && format === "image/jpeg") {
      setFormat("image/png");
    }
  };

  useEffect(() => {
    if (!source) return;

    const run = runId.current + 1;
    runId.current = run;

    const timer = window.setTimeout(() => {
      setProcessing(true);
      try {
        const target = hexToRgbColor(colorHex) ?? WHITE;
        const fill = hexToRgbColor(fillHex) ?? WHITE;
        const replacement =
          config.allowReplacement && backgroundMode === "solid" ? fill : null;

        const processed = removeImageBackground(source.imageData, {
          color: target,
          tolerance,
          feather,
          connectedOnly,
          replacement,
        });

        const canvas = document.createElement("canvas");
        canvas.width = source.width;
        canvas.height = source.height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas 2D is unavailable in this browser.");
        }

        ctx.putImageData(processed.imageData, 0, 0);

        void canvasToBlob(canvas, format, quality)
          .then((blob) => {
            if (run !== runId.current) return;

            revokeResult();
            const url = URL.createObjectURL(blob);
            resultUrl.current = url;

            setResult({
              blob,
              url,
              width: source.width,
              height: source.height,
              removedPixels: processed.removedPixels,
              totalPixels: source.width * source.height,
            });
            setProcessing(false);
          })
          .catch((err: unknown) => {
            if (run !== runId.current) return;
            setError(
              err instanceof Error ? err.message : "Could not encode image."
            );
            setProcessing(false);
          });
      } catch (err) {
        if (run !== runId.current) return;
        setError(err instanceof Error ? err.message : "Could not remove background.");
        setProcessing(false);
      }
    }, 140);

    return () => window.clearTimeout(timer);
  }, [
    source,
    colorHex,
    tolerance,
    feather,
    connectedOnly,
    backgroundMode,
    fillHex,
    format,
    quality,
    config.allowReplacement,
    revokeResult,
  ]);

  const autoDetect = () => {
    if (!source) return;
    setColorHex(rgbColorToHex(detectBackgroundColor(source.imageData)));
  };

  const sampleColor = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!source) return;

    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const x = clampPixel(
      Math.round(((e.clientX - rect.left) / rect.width) * source.width),
      source.width - 1
    );
    const y = clampPixel(
      Math.round(((e.clientY - rect.top) / rect.height) * source.height),
      source.height - 1
    );

    const index = (y * source.width + x) * 4;
    const data = source.imageData.data;
    setColorHex(
      rgbColorToHex({
        r: data[index],
        g: data[index + 1],
        b: data[index + 2],
      })
    );
  };

  const clear = () => {
    runId.current += 1;
    if (source) URL.revokeObjectURL(source.url);
    revokeResult();
    setSource(null);
    setFile(null);
    setResult(null);
    setError(null);
    setProcessing(false);
  };

  const download = () => {
    if (!result || !file) return;
    downloadBlob(
      result.blob,
      `${safeBaseName(file.name)}${config.suffix}.${IMAGE_FORMATS[format].ext}`
    );
  };

  const removedPercent =
    result && result.totalPixels > 0
      ? Math.round((result.removedPixels / result.totalPixels) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different image" : config.dropTitle}
        hint={config.dropHint}
        compact={Boolean(source)}
      />

      {error && (
        <p className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {source && file && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <figcaption className="mb-2 flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                <span>Original</span>
                <span className="inline-flex items-center gap-1 normal-case tracking-normal">
                  <Pipette className="h-3 w-3" aria-hidden="true" />
                  Click to pick background
                </span>
              </figcaption>

              <div
                className="flex items-center justify-center overflow-hidden rounded-lg"
                style={CHECKERBOARD}
              >
                <Image
                  src={source.url}
                  alt="Original preview — click to sample the background color"
                  onClick={sampleColor}
                  width={source.width}
                  height={source.height}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  unoptimized
                  className="block h-auto max-h-64 w-auto max-w-full cursor-crosshair"
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
                <span>
                  {source.width}×{source.height}px · {formatBytes(file.size)}
                </span>
                <span>{file.name}</span>
              </div>
            </figure>

            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <figcaption className="mb-2 flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                <span>{config.resultLabel}</span>
                <span className="normal-case tracking-normal">
                  {processing ? "Updating preview…" : "Live preview"}
                </span>
              </figcaption>

              <div
                className="flex items-center justify-center overflow-hidden rounded-lg"
                style={CHECKERBOARD}
              >
                {result ? (
                  <Image
                    src={result.url}
                    alt="Background removal preview"
                    width={result.width}
                    height={result.height}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    unoptimized
                    className="block h-auto max-h-64 w-auto max-w-full"
                  />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
                    <RefreshCw
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Processing image…</span>
                  </div>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-secondary)]">
                <span>
                  {result
                    ? `${result.width}×${result.height}px · ${formatBytes(
                        result.blob.size
                      )}`
                    : "—"}
                </span>
                <span className="text-[var(--text-muted)]">
                  {result ? `${removedPercent}% removed` : ""}
                </span>
              </div>
            </figure>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="background-color"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Background color to remove
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="background-color"
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="h-9 w-14 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                />
                <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                  {colorHex}
                </span>
              </div>
              <button
                type="button"
                onClick={autoDetect}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Auto-detect edges</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="background-tolerance"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Colour tolerance ({tolerance}%)
              </label>
              <input
                id="background-tolerance"
                type="range"
                min={0}
                max={60}
                step={1}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)]"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Raise it for noisy JPEG backdrops.
              </p>
            </div>

            <div>
              <label
                htmlFor="background-feather"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Edge softness ({feather}%)
              </label>
              <input
                id="background-feather"
                type="range"
                min={0}
                max={60}
                step={1}
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)]"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Feathers harsh cut-outs so edges blend in.
              </p>
            </div>

            <div>
              <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Erase mode
              </span>
              <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2">
                <input
                  type="checkbox"
                  checked={connectedOnly}
                  onChange={(e) => setConnectedOnly(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  Only erase colors connected to the image edge
                  <span className="block text-[var(--text-muted)]">
                    Keeps matching colors inside the subject safe.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {config.allowReplacement && (
            <div className="grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  New background
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "transparent", label: "Transparent" },
                      { id: "solid", label: "Solid color" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={backgroundMode === mode.id}
                      onClick={() => chooseBackgroundMode(mode.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        backgroundMode === mode.id
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {backgroundMode === "solid" && (
                <div>
                  <label
                    htmlFor="background-fill"
                    className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Fill color
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="background-fill"
                      type="color"
                      value={fillHex}
                      onChange={(e) => setFillHex(e.target.value)}
                      className="h-9 w-14 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {fillHex}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {FILL_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setFillHex(swatch)}
                          aria-label={`Use ${swatch} as background`}
                          aria-pressed={fillHex === swatch}
                          className={`h-5 w-5 rounded-md border transition-transform hover:scale-110 ${
                            fillHex === swatch
                              ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30"
                              : "border-[var(--border-subtle)]"
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="background-format"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Output format
              </label>
              <select
                id="background-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ImageMime)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="image/png">PNG (transparent)</option>
                <option value="image/webp">WebP (smaller, transparent)</option>
                {allowJpeg && <option value="image/jpeg">JPG (opaque)</option>}
              </select>
            </div>

            <div>
              <label
                htmlFor="background-quality"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id="background-quality"
                type="range"
                min={0.4}
                max={1}
                step={0.02}
                value={quality}
                disabled={format === "image/png"}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)] disabled:opacity-40"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={download}
                disabled={!result || processing}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {processing
                    ? "Processing…"
                    : `${config.downloadVerb} ${IMAGE_FORMATS[format].label}`}
                </span>
              </button>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={clear}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear image</span>
              </button>
            </div>
          </div>

          {config.websiteNote ? (
            <div className="flex gap-3 rounded-xl border border-[var(--accent-primary)]/20 bg-[var(--accent-soft)] px-4 py-3">
              <Eraser
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  Website-ready transparency:
                </span>{" "}
                PNG keeps the alpha channel, so the cut-out sits cleanly on any
                page background, hero section, or card. Export WebP when you want
                the same transparency at a smaller file size.
              </p>
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              Works best on solid or near-solid backdrops such as product
              photos, logos, screenshots, and green-screen shots. For busy
              photo backgrounds, nudge the tolerance and softness sliders, or
              click the background to sample its exact color.
            </p>
          )}
        </>
      )}

      {!source && (
        <p className="text-[11px] text-[var(--text-muted)]">
          Everything runs locally with the Canvas API — images are never
          uploaded. Click the original preview to sample the exact background
          color after choosing a file.
        </p>
      )}
    </div>
  );
}
