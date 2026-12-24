"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eraser,
  RotateCcw,
  Upload,
} from "lucide-react";
import {
  type ImageMime,
  type LoadedImage,
  downloadBlob,
  formatBytes,
  isImageMime,
  loadImageFile,
  processImageFile,
} from "@/lib/image";
import { hasExifOrXmpMetadata } from "@/lib/exif";
import { encodeCanvasUnderKb } from "@/lib/imageTarget";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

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

function downloadCanvasPng(canvas: HTMLCanvasElement, fileName: string) {
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, fileName);
  }, "image/png");
}

/* ------------------------------------------------------------------ */
/* SVG to PNG                                                          */
/* ------------------------------------------------------------------ */

interface ParsedSvg {
  text: string;
  name: string;
  width: number;
  height: number;
}

function parseSvgSize(text: string): { width: number; height: number } {
  const viewBox = text.match(
    /viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i
  );
  const widthMatch = text.match(/\bwidth=["']([\d.]+)(?:px)?["']/i);
  const heightMatch = text.match(/\bheight=["']([\d.]+)(?:px)?["']/i);
  let width = widthMatch ? Number(widthMatch[1]) : 0;
  let height = heightMatch ? Number(heightMatch[1]) : 0;
  if ((!width || !height) && viewBox) {
    width = Number(viewBox[1]);
    height = Number(viewBox[2]);
  }
  if (!width || !height) {
    width = 512;
    height = 512;
  }
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
  };
}

export function SvgToPng() {
  const [svg, setSvg] = useState<ParsedSvg | null>(null);
  const [scale, setScale] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const acceptFile = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setRendered(false);
    try {
      if (!/\.svg$/i.test(file.name) && file.type !== "image/svg+xml") {
        throw new Error("Choose an SVG file (.svg).");
      }
      const text = await file.text();
      if (!/<svg[\s>]/i.test(text)) {
        throw new Error("This file does not contain an SVG image.");
      }
      const size = parseSvgSize(text);
      setSvg({
        text,
        name: file.name.replace(/\.svg$/i, "") || "image",
        ...size,
      });
    } catch (err) {
      setSvg(null);
      setError(
        err instanceof Error ? err.message : "Could not read this SVG file."
      );
    }
  }, []);

  usePendingInput("svg-to-png", (files) => {
    void acceptFile(files);
  });

  const outputWidth = svg ? Math.min(8192, Math.round(svg.width * scale)) : 0;
  const outputHeight = svg
    ? Math.min(8192, Math.round(svg.height * scale))
    : 0;

  useEffect(() => {
    if (!svg || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const url = URL.createObjectURL(
      new Blob([svg.text], { type: "image/svg+xml;charset=utf-8" })
    );
    const image = new window.Image();
    image.decoding = "async";
    image.onload = () => {
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setError("Canvas 2D is unavailable in this browser.");
        return;
      }
      ctx.clearRect(0, 0, outputWidth, outputHeight);
      ctx.drawImage(image, 0, 0, outputWidth, outputHeight);
      setRendered(true);
      setError(null);
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      setError("The browser could not render this SVG. Check that it is valid.");
      setRendered(false);
      URL.revokeObjectURL(url);
    };
    image.src = url;
    return () => {
      image.onload = null;
      image.onerror = null;
      URL.revokeObjectURL(url);
    };
  }, [outputHeight, outputWidth, svg]);

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        accept=".svg,image/svg+xml"
        title={svg ? "Choose a different SVG file" : "Drop an SVG or click to browse"}
        hint="SVG vector in · crisp PNG out · rendered in your browser"
        compact={Boolean(svg)}
      />

      {error && <ErrorAlert message={error} />}

      {svg && (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-40">
              <label htmlFor="svg-scale" className={labelClass}>
                Output scale
              </label>
              <select
                id="svg-scale"
                value={scale}
                onChange={(event) => setScale(Number(event.target.value))}
                className={selectClass}
              >
                <option value={1}>1× ({Math.round(svg.width)}×{Math.round(svg.height)})</option>
                <option value={2}>2×</option>
                <option value={3}>3×</option>
                <option value={4}>4×</option>
              </select>
            </div>
            <div className="font-mono text-xs text-[var(--text-secondary)]">
              Output: {outputWidth}×{outputHeight}px
            </div>
          </div>

          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <canvas
              ref={canvasRef}
              className="max-h-[360px] max-w-full rounded-lg"
              style={{ display: rendered ? "block" : "none" }}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!rendered}
              onClick={() => {
                if (canvasRef.current) {
                  downloadCanvasPng(canvasRef.current, `${svg.name}.png`);
                }
              }}
              className={primaryButton}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={() => {
                setSvg(null);
                setRendered(false);
                setScale(1);
                setError(null);
              }}
              className={secondaryButton}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Start over
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Passport Photo Maker                                                */
/* ------------------------------------------------------------------ */

interface PhotoPreset {
  id: "in" | "us" | "uk" | "cn" | "aadhaar" | "pan" | "signature";
  label: string;
  widthMm?: number;
  heightMm?: number;
  widthPx?: number;
  heightPx?: number;
  maxKb?: number;
  fit?: "cover" | "contain";
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { id: "in", label: "India / Schengen 35×45 mm", widthMm: 35, heightMm: 45 },
  { id: "us", label: "US / Canada 2×2 in (51×51 mm)", widthMm: 51, heightMm: 51 },
  { id: "uk", label: "UK / Australia 35×45 mm", widthMm: 35, heightMm: 45 },
  { id: "cn", label: "China 33×48 mm", widthMm: 33, heightMm: 48 },
  {
    id: "aadhaar",
    label: "Aadhaar photo 200×230 px (max 50 KB)",
    widthPx: 200,
    heightPx: 230,
    maxKb: 50,
  },
  {
    id: "pan",
    label: "PAN card photo 213×213 px (max 30 KB)",
    widthPx: 213,
    heightPx: 213,
    maxKb: 30,
  },
  {
    id: "signature",
    label: "Form signature 140×60 px (max 20 KB)",
    widthPx: 140,
    heightPx: 60,
    maxKb: 20,
    fit: "contain",
  },
];

export function PassportPhotoMaker({
  slug = "passport-photo-maker",
  preset,
}: Partial<ToolComponentProps> = {}) {
  const lockedPreset = preset?.kind === "photo-size" ? preset : null;
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [presetId, setPresetId] = useState<PhotoPreset["id"]>(
    lockedPreset?.presetId ?? "in"
  );
  const [zoom, setZoom] = useState(1);
  const [offsetY, setOffsetY] = useState(0);
  const [format, setFormat] = useState<"png" | "jpg">("jpg");
  const [error, setError] = useState<string | null>(null);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const photoPreset =
    PHOTO_PRESETS.find((item) => item.id === presetId) ?? PHOTO_PRESETS[0];
  const dpi = 300;
  const hasPixelSize = Boolean(photoPreset.widthPx && photoPreset.heightPx);
  const outWidth = hasPixelSize
    ? photoPreset.widthPx ?? 1
    : Math.round(((photoPreset.widthMm ?? 35) / 25.4) * dpi);
  const outHeight = hasPixelSize
    ? photoPreset.heightPx ?? 1
    : Math.round(((photoPreset.heightMm ?? 45) / 25.4) * dpi);
  const maxKb = lockedPreset?.maxKb ?? photoPreset.maxKb;

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFile = useCallback(async (files: File[]) => {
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
      setZoom(1);
      setOffsetY(0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load this photo."
      );
    }
  }, []);

  usePendingInput(slug, (files) => {
    void acceptFile(files);
  });

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outWidth, outHeight);
    const fit = photoPreset.fit === "contain" ? Math.min : Math.max;
    const scale =
      fit(outWidth / source.width, outHeight / source.height) * zoom;
    const drawWidth = source.width * scale;
    const drawHeight = source.height * scale;
    const dx = (outWidth - drawWidth) / 2;
    const dy = (outHeight - drawHeight) / 2 + (offsetY / 100) * outHeight;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.image, dx, dy, drawWidth, drawHeight);
  }, [offsetY, outHeight, outWidth, photoPreset.fit, source, zoom]);

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    try {
      setError(null);
      setDownloadNote(null);
      const mime = format === "png" ? "image/png" : "image/jpeg";
      const blob = maxKb
        ? await encodeCanvasUnderKb(canvas, mime, maxKb)
        : await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (result) => {
                if (result) resolve(result);
                else reject(new Error("Could not encode the photo."));
              },
              mime,
              format === "jpg" ? 0.95 : undefined
            );
          });
      const base = file.name.replace(/\.[^.]+$/, "") || "photo";
      const suffix = hasPixelSize
        ? `${outWidth}x${outHeight}px`
        : `${photoPreset.widthMm}x${photoPreset.heightMm}mm`;
      downloadBlob(blob, `${base}-${suffix}.${format}`);
      setDownloadNote(
        `Downloaded ${outWidth}×${outHeight}px · ${formatBytes(blob.size)}${
          maxKb ? ` (limit ${maxKb} KB)` : ""
        }`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not encode the photo."
      );
    }
  };

  const reset = () => {
    if (source) URL.revokeObjectURL(source.url);
    setSource(null);
    setFile(null);
    setZoom(1);
    setOffsetY(0);
    setDownloadNote(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different portrait" : "Drop a portrait photo to crop"}
        hint="JPG · PNG · WebP · plain background works best"
        compact={Boolean(source)}
      />

      {error && <ErrorAlert message={error} />}

      {source && file && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                {lockedPreset ? (
                  <>
                    <span className={labelClass}>Preset size</span>
                    <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]">
                      {photoPreset.label}
                    </p>
                  </>
                ) : (
                  <>
                    <label htmlFor="passport-preset" className={labelClass}>
                      Photo size
                    </label>
                    <select
                      id="passport-preset"
                      value={presetId}
                      onChange={(event) =>
                        setPresetId(event.target.value as PhotoPreset["id"])
                      }
                      className={selectClass}
                    >
                      {PHOTO_PRESETS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
              <div>
                <label htmlFor="passport-format" className={labelClass}>
                  File format
                </label>
                <select
                  id="passport-format"
                  value={format}
                  onChange={(event) => setFormat(event.target.value as "png" | "jpg")}
                  className={selectClass}
                >
                  <option value="jpg">JPG (smaller upload)</option>
                  <option value="png">PNG (lossless)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="passport-zoom" className={labelClass}>
                  Zoom: {zoom.toFixed(2)}×
                </label>
                <input
                  id="passport-zoom"
                  type="range"
                  min={1}
                  max={2}
                  step={0.01}
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label htmlFor="passport-offset" className={labelClass}>
                  Move up / down: {offsetY}%
                </label>
                <input
                  id="passport-offset"
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={offsetY}
                  onChange={(event) => setOffsetY(Number(event.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>

            {downloadNote && (
              <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                {downloadNote}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void download()} className={primaryButton}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download{" "}
                {hasPixelSize
                  ? `${outWidth}×${outHeight} px`
                  : `${photoPreset.widthMm}×${photoPreset.heightMm} mm`}{" "}
                photo
                {maxKb ? ` (≤${maxKb} KB)` : ""}
              </button>
              <button type="button" onClick={reset} className={secondaryButton}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Choose another photo
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <canvas
                ref={canvasRef}
                className="max-h-[320px] w-auto max-w-full rounded-lg shadow-sm"
                aria-label="Passport photo crop preview"
              />
            </div>
            <p className="text-center font-mono text-[11px] text-[var(--text-muted)]">
              {outWidth}×{outHeight} px · {hasPixelSize ? "exact pixels" : `${dpi} DPI`}
              {maxKb ? ` · target ≤${maxKb} KB` : ""} · {formatBytes(file.size)} in
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add Text to Image                                                   */
/* ------------------------------------------------------------------ */

const TEXT_POSITIONS = [
  { id: "top", label: "Top" },
  { id: "center", label: "Center" },
  { id: "bottom", label: "Bottom" },
] as const;

type TextPosition = (typeof TEXT_POSITIONS)[number]["id"];

export function AddTextToImage() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("Made with tooldrop");
  const [sizePct, setSizePct] = useState(7);
  const [position, setPosition] = useState<TextPosition>("bottom");
  const [color, setColor] = useState("#ffffff");
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFile = useCallback(async (files: File[]) => {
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
  }, []);

  usePendingInput("add-text-to-image", (files) => {
    void acceptFile(files);
  });

  // Cap preview/work canvas at 2400px on the long edge to stay responsive.
  const renderPlan = useMemo(() => {
    if (!source) return null;
    const maxEdge = 2400;
    const ratio = Math.min(1, maxEdge / Math.max(source.width, source.height));
    const width = Math.max(1, Math.round(source.width * ratio));
    const height = Math.max(1, Math.round(source.height * ratio));
    return { width, height };
  }, [source]);

  useEffect(() => {
    if (!source || !renderPlan || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = renderPlan.width;
    canvas.height = renderPlan.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);

    const lines = text.split(/\n/).filter((line) => line.trim().length > 0);
    if (lines.length === 0) return;
    const fontPx = Math.max(
      12,
      Math.round((Math.min(canvas.width, canvas.height) * sizePct) / 100)
    );
    const lineHeight = Math.round(fontPx * 1.2);
    ctx.font = `700 ${fontPx}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, fontPx * 0.08);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillStyle = color;

    const blockHeight = lineHeight * lines.length;
    let startY =
      position === "top"
        ? canvas.height * 0.08 + lineHeight / 2
        : position === "center"
          ? canvas.height / 2 - blockHeight / 2 + lineHeight / 2
          : canvas.height * 0.92 - blockHeight + lineHeight / 2;
    if (startY < lineHeight / 2) startY = lineHeight / 2;
    lines.forEach((line, index) => {
      const y = startY + index * lineHeight;
      ctx.strokeText(line, canvas.width / 2, y, canvas.width * 0.9);
      ctx.fillText(line, canvas.width / 2, y, canvas.width * 0.9);
    });
  }, [color, position, renderPlan, sizePct, source, text]);

  const download = (mime: "image/png" | "image/jpeg") => {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Could not export this image.");
          return;
        }
        const base = file.name.replace(/\.[^.]+$/, "") || "image";
        downloadBlob(blob, `${base}-text.${mime === "image/png" ? "png" : "jpg"}`);
      },
      mime,
      0.92
    );
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different image" : "Drop an image to add text to"}
        hint="PNG · JPG · WebP · text is drawn on your device"
        compact={Boolean(source)}
      />

      {error && <ErrorAlert message={error} />}

      {source && file && renderPlan && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            <div>
              <label htmlFor="add-text-content" className={labelClass}>
                Text (new lines supported)
              </label>
              <textarea
                id="add-text-content"
                rows={2}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Your caption"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="add-text-position" className={labelClass}>
                  Position
                </label>
                <select
                  id="add-text-position"
                  value={position}
                  onChange={(event) => setPosition(event.target.value as TextPosition)}
                  className={selectClass}
                >
                  {TEXT_POSITIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-text-color" className={labelClass}>
                  Text colour
                </label>
                <input
                  id="add-text-color"
                  type="color"
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-10 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                />
              </div>
              <div>
                <label htmlFor="add-text-size" className={labelClass}>
                  Size: {sizePct}%
                </label>
                <input
                  id="add-text-size"
                  type="range"
                  min={2}
                  max={20}
                  step={1}
                  value={sizePct}
                  onChange={(event) => setSizePct(Number(event.target.value))}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => download("image/png")} className={primaryButton}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PNG
              </button>
              <button type="button" onClick={() => download("image/jpeg")} className={secondaryButton}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download JPG
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <canvas
              ref={canvasRef}
              className="max-h-[320px] max-w-full rounded-lg"
              aria-label="Image with text overlay preview"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add Watermark to Image                                              */
/* ------------------------------------------------------------------ */

const WATERMARK_POSITIONS = [
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "top-right", label: "Top right" },
  { id: "top-left", label: "Top left" },
  { id: "center", label: "Center" },
  { id: "tile", label: "Tiled across image" },
] as const;

type WatermarkPosition = (typeof WATERMARK_POSITIONS)[number]["id"];

export function AddWatermarkToImage() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("© tooldrop");
  const [sizePct, setSizePct] = useState(6);
  const [opacity, setOpacity] = useState(45);
  const [position, setPosition] = useState<WatermarkPosition>("bottom-right");
  const [color, setColor] = useState("#ffffff");
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFile = useCallback(async (files: File[]) => {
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
  }, []);

  usePendingInput("add-watermark-to-image", (files) => {
    void acceptFile(files);
  });

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const maxEdge = 2400;
    const ratio = Math.min(1, maxEdge / Math.max(source.width, source.height));
    canvas.width = Math.max(1, Math.round(source.width * ratio));
    canvas.height = Math.max(1, Math.round(source.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);

    const label = text.trim();
    if (!label) return;
    const fontPx = Math.max(
      12,
      Math.round((Math.min(canvas.width, canvas.height) * sizePct) / 100)
    );
    ctx.font = `700 ${fontPx}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.min(0.95, Math.max(0.05, opacity / 100));
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = Math.max(1, fontPx * 0.08);
    const pad = Math.round(fontPx * 0.8);

    if (position === "tile") {
      ctx.textAlign = "center";
      const stepX = Math.max(ctx.measureText(label).width + pad * 2, fontPx * 6);
      const stepY = Math.max(fontPx * 3.2, 48);
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(-Math.PI / 6);
      const reach = Math.hypot(canvas.width, canvas.height) / 2 + stepX;
      for (let y = -reach; y <= reach; y += stepY) {
        for (let x = -reach; x <= reach; x += stepX) {
          ctx.fillText(label, x, y);
        }
      }
      ctx.restore();
    } else {
      ctx.textAlign = position.endsWith("left") ? "left" : "right";
      const x = position.endsWith("left") ? pad : canvas.width - pad;
      const isTop = position.startsWith("top");
      const y =
        position === "center"
          ? canvas.height / 2
          : isTop
            ? pad + fontPx / 2
            : canvas.height - pad - fontPx / 2;
      if (position === "center") ctx.textAlign = "center";
      ctx.fillText(label, x, y, canvas.width * 0.9);
    }
    ctx.globalAlpha = 1;
  }, [color, opacity, position, sizePct, source, text]);

  const download = (mime: "image/png" | "image/jpeg") => {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Could not export this image.");
          return;
        }
        const base = file.name.replace(/\.[^.]+$/, "") || "image";
        downloadBlob(
          blob,
          `${base}-watermark.${mime === "image/png" ? "png" : "jpg"}`
        );
      },
      mime,
      0.92
    );
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different image" : "Drop an image to watermark"}
        hint="PNG · JPG · WebP · text watermark · 100% local"
        compact={Boolean(source)}
      />

      {error && <ErrorAlert message={error} />}

      {source && file && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            <div>
              <label htmlFor="watermark-text" className={labelClass}>
                Watermark text
              </label>
              <input
                id="watermark-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="© Your name"
                className={inputClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="watermark-position" className={labelClass}>
                  Placement
                </label>
                <select
                  id="watermark-position"
                  value={position}
                  onChange={(event) =>
                    setPosition(event.target.value as WatermarkPosition)
                  }
                  className={selectClass}
                >
                  {WATERMARK_POSITIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="watermark-color" className={labelClass}>
                  Colour
                </label>
                <input
                  id="watermark-color"
                  type="color"
                  value={color}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-10 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="watermark-size" className={labelClass}>
                  Size: {sizePct}%
                </label>
                <input
                  id="watermark-size"
                  type="range"
                  min={3}
                  max={15}
                  value={sizePct}
                  onChange={(event) => setSizePct(Number(event.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label htmlFor="watermark-opacity" className={labelClass}>
                  Opacity: {opacity}%
                </label>
                <input
                  id="watermark-opacity"
                  type="range"
                  min={5}
                  max={90}
                  value={opacity}
                  onChange={(event) => setOpacity(Number(event.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => download("image/png")} className={primaryButton}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PNG
              </button>
              <button type="button" onClick={() => download("image/jpeg")} className={secondaryButton}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download JPG
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <canvas
              ref={canvasRef}
              className="max-h-[320px] max-w-full rounded-lg"
              aria-label="Watermarked image preview"
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image Color Picker                                                  */
/* ------------------------------------------------------------------ */

interface PickedColor {
  hex: string;
  rgb: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

function extractDominantColors(
  data: Uint8ClampedArray,
  limit = 6
): PickedColor[] {
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  const totalPixels = data.length / 4;
  const step = Math.max(1, Math.floor(totalPixels / 20000));
  for (let pixel = 0; pixel < totalPixels; pixel += step) {
    const offset = pixel * 4;
    if (data[offset + 3] < 200) continue;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const entry = buckets.get(key);
    if (entry) {
      entry.count += 1;
      entry.r += r;
      entry.g += g;
      entry.b += b;
    } else {
      buckets.set(key, { count: 1, r, g, b });
    }
  }

  return [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((entry) => {
      const r = Math.round(entry.r / entry.count);
      const g = Math.round(entry.g / entry.count);
      const b = Math.round(entry.b / entry.count);
      return {
        hex: rgbToHex(r, g, b),
        rgb: `rgb(${r}, ${g}, ${b})`,
      };
    });
}

export function ImageColorPicker() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [picked, setPicked] = useState<PickedColor | null>(null);
  const [dominant, setDominant] = useState<PickedColor[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFile = useCallback(async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setError(null);
    setPicked(null);
    setDominant([]);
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
  }, []);

  usePendingInput("image-color-picker", (files) => {
    void acceptFile(files);
  });

  useEffect(() => {
    if (!source || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const maxEdge = 1200;
    const ratio = Math.min(1, maxEdge / Math.max(source.width, source.height));
    canvas.width = Math.max(1, Math.round(source.width * ratio));
    canvas.height = Math.max(1, Math.round(source.height * ratio));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
    try {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      setDominant(extractDominantColors(data));
    } catch {
      setDominant([]);
    }
  }, [source]);

  const sampleAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(
      canvas.width - 1,
      Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * canvas.width))
    );
    const y = Math.min(
      canvas.height - 1,
      Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * canvas.height))
    );
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const color = {
      hex: rgbToHex(pixel[0], pixel[1], pixel[2]),
      rgb: `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`,
    };
    setPicked(color);
    setCopied(null);
  };

  const copyColor = async (color: PickedColor) => {
    try {
      await navigator.clipboard.writeText(color.hex);
      setCopied(color.hex);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("Clipboard access was blocked. Select the HEX value manually.");
    }
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different image" : "Drop an image to sample colours"}
        hint="PNG · JPG · WebP · click anywhere on the image"
        compact={Boolean(source)}
      />

      {error && <ErrorAlert message={error} />}

      {source && file && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-2">
            <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <canvas
                ref={canvasRef}
                onClick={(event) => sampleAt(event.clientX, event.clientY)}
                className="max-h-[380px] max-w-full cursor-crosshair rounded-lg"
                aria-label="Click the image to pick a colour"
              />
            </div>
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              {file.name} · {source.width}×{source.height}px · click a pixel to sample
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Picked colour
              </div>
              {picked ? (
                <div className="mt-3 space-y-3">
                  <div
                    className="h-20 w-full rounded-xl border border-[var(--border-subtle)]"
                    style={{ backgroundColor: picked.hex }}
                  />
                  <div className="font-mono text-base font-semibold text-[var(--text-primary)]">
                    {picked.hex.toUpperCase()}
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)]">
                    {picked.rgb}
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyColor(picked)}
                    className={secondaryButton}
                  >
                    {copied === picked.hex ? (
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copied === picked.hex ? "Copied HEX" : "Copy HEX"}
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Click the image to read the colour at that pixel.
                </p>
              )}
            </div>

            {dominant.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Most common colours
                </div>
                <div className="mt-3 space-y-1.5">
                  {dominant.map((color) => (
                    <button
                      key={color.hex}
                      type="button"
                      onClick={() => void copyColor(color)}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-left hover:border-[var(--border-strong)]"
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-md border border-[var(--border-subtle)]"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="font-mono text-xs text-[var(--text-primary)]">
                        {color.hex.toUpperCase()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Remove EXIF Data                                                    */
/* ------------------------------------------------------------------ */

function pickOutputMime(file: File): ImageMime {
  if (isImageMime(file.type)) return file.type;
  if (/\.png$/i.test(file.name)) return "image/png";
  if (/\.webp$/i.test(file.name)) return "image/webp";
  return "image/jpeg";
}

export function RemoveExifData() {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    hadMetadata: boolean;
    originalSize: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    },
    [sourceUrl]
  );

  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result]
  );

  const acceptFile = useCallback(async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setError(null);
    setBusy(true);
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const bytes = new Uint8Array(await next.arrayBuffer());
      const hadMetadata = hasExifOrXmpMetadata(bytes);
      const mime = pickOutputMime(next);
      const processed = await processImageFile(next, {
        mime,
        quality: 0.92,
      });
      const url = URL.createObjectURL(processed.blob);
      setFile(next);
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(next);
      });
      setResult({
        blob: processed.blob,
        url,
        width: processed.width,
        height: processed.height,
        hadMetadata,
        originalSize: next.size,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not clean this image."
      );
    } finally {
      setBusy(false);
    }
  }, []);

  usePendingInput("remove-exif-data", (files) => {
    void acceptFile(files);
  });

  const download = () => {
    if (!result || !file) return;
    const ext = result.blob.type === "image/png" ? "png" : result.blob.type === "image/webp" ? "webp" : "jpg";
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    downloadBlob(result.blob, `${base}-clean.${ext}`);
  };

  const clear = () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (result) URL.revokeObjectURL(result.url);
    setFile(null);
    setSourceUrl(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={file ? "Choose a different photo" : "Drop a photo to strip metadata"}
        hint="JPG · PNG · WebP · EXIF, GPS, camera info removed"
        compact={Boolean(file)}
      />

      {error && <ErrorAlert message={error} />}
      {busy && (
        <p className="text-sm text-[var(--text-secondary)]" role="status">
          Re-encoding your photo locally and writing a clean copy…
        </p>
      )}

      {result && file && sourceUrl && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Original · {formatBytes(result.originalSize)}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sourceUrl}
                alt="Original upload preview"
                className="mx-auto max-h-56 rounded-lg"
              />
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Cleaned copy · {formatBytes(result.blob.size)}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={result.url}
                alt="Cleaned image preview"
                className="mx-auto max-h-56 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-xs text-[var(--text-secondary)]">
            <Eraser className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>
              {result.hadMetadata
                ? "EXIF or XMP metadata was detected and removed by re-encoding every pixel."
                : "No EXIF or XMP block was detected, but the copy is freshly re-encoded so hidden metadata is gone."}
            </span>
            <span className="font-mono text-[var(--text-muted)]">
              {result.width}×{result.height}px
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={download} className={primaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download clean photo
            </button>
            <button type="button" onClick={clear} className={secondaryButton}>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Clean another photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
