"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Camera,
  Check,
  Copy,
  Download,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  type ImageMime,
  type LoadedImage,
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageFile,
  safeBaseName,
} from "@/lib/image";
import { formatGps, parseExif, type ExifResult } from "@/lib/exifReader";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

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

/* ------------------------------------------------------------------ */
/* EXIF data viewer                                                     */
/* ------------------------------------------------------------------ */

export function ExifViewer() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ExifResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const acceptFiles = useCallback(async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setError(null);
    setResult(null);
    setCopied(false);
    setBusy(true);
    try {
      const buffer = await next.arrayBuffer();
      if (buffer.byteLength === 0) throw new Error("This file is empty.");
      const parsed = parseExif(new Uint8Array(buffer));
      setResult(parsed);
      setFile(next);
    } catch (err) {
      setFile(null);
      setError(err instanceof Error ? err.message : "Could not read metadata from this file.");
    } finally {
      setBusy(false);
    }
  }, []);

  usePendingInput("exif-viewer", (files) => {
    void acceptFiles(files);
  });

  const groups = useMemo(() => {
    if (!result) return [];
    const order: ExifResult["tags"][number]["group"][] = ["IFD0", "Exif", "GPS", "Interop"];
    const labels: Record<string, string> = {
      IFD0: "Image & camera",
      Exif: "Exposure & lens",
      GPS: "Location",
      Interop: "Interoperability",
    };
    return order
      .map((group) => ({
        group,
        label: labels[group],
        tags: result.tags.filter((tag) => tag.group === group),
      }))
      .filter((section) => section.tags.length > 0);
  }, [result]);

  const json = useMemo(() => (result ? JSON.stringify(result, null, 2) : ""), [result]);

  const copyAll = async () => {
    if (!json) return;
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy to the clipboard. Select the values manually.");
    }
  };

  const downloadJson = () => {
    if (!result || !file) return;
    const blob = new Blob([json], { type: "application/json" });
    downloadBlob(blob, `${safeBaseName(file.name)}-exif.json`);
  };

  const clear = () => {
    setFile(null);
    setResult(null);
    setError(null);
    setCopied(false);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/jpeg,image/png,image/tiff,image/heic,image/heif,.jpg,.jpeg,.png,.tif,.tiff,.heic,.heif"
        title={file ? "Choose a different photo to inspect" : "Drop a photo to view its EXIF metadata"}
        hint="JPG · TIFF · PNG eXIf · camera, exposure and GPS tags read locally"
        compact={Boolean(file)}
      />
      {error && <ErrorAlert message={error} />}
      {busy && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Reading metadata…
        </div>
      )}

      {file && result && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {formatBytes(file.size)} ·{" "}
                {result.container === "none" ? "no EXIF container" : result.container.toUpperCase()}
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>

          {result.error && <ErrorAlert message={`Could not parse this metadata: ${result.error}`} />}

          {!result.found && !result.error && (
            <div className={cardClass}>
              <p className="text-sm text-[var(--text-secondary)]">
                No EXIF metadata was found in this file. It may have been removed during export or
                editing, or the image may not include camera metadata.
              </p>
            </div>
          )}

          {result.found && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className={cardClass}>
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">Container</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {result.container.toUpperCase()}
                  </div>
                </div>
                <div className={cardClass}>
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">Fields found</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {result.tags.length}
                  </div>
                </div>
                <div className={cardClass}>
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">GPS location</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                    {result.gps ? "Present" : "Not found"}
                  </div>
                </div>
              </div>

              {result.gps && (
                <div className={cardClass}>
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
                    <Camera className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>GPS coordinates</span>
                  </div>
                  <div className="font-mono text-sm text-[var(--text-primary)]">
                    {formatGps(result.gps)}
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    This photo records where it was taken. Use Remove EXIF Data before sharing it
                    publicly if you want to keep the location private.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void copyAll()} className={secondaryButton}>
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copied ? "Copied" : "Copy all metadata"}</span>
                </button>
                <button type="button" onClick={downloadJson} className={primaryButton}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download JSON</span>
                </button>
              </div>

              {groups.length > 0 ? (
                <div className="space-y-3">
                  {groups.map((section) => (
                    <div key={section.group} className={cardClass}>
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        {section.label}
                      </h2>
                      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                        {section.tags.map((tag) => (
                          <div
                            key={`${tag.group}-${tag.tag}`}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3"
                          >
                            <dt className="text-[11px] font-medium text-[var(--text-muted)]">
                              {tag.name}
                            </dt>
                            <dd className="mt-0.5 break-words font-mono text-sm text-[var(--text-primary)]">
                              {tag.value || "—"}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={cardClass}>
                  <p className="text-sm text-[var(--text-secondary)]">
                    The EXIF container is present, but no readable fields were found.
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Photo collage maker                                                  */
/* ------------------------------------------------------------------ */

interface CollageItem {
  id: string;
  name: string;
  image: HTMLImageElement;
  url: string;
  width: number;
  height: number;
}

const COLLAGE_LAYOUTS = [
  { id: "grid-2x2", label: "2 × 2 grid (4 photos)", cols: 2, rows: 2 },
  { id: "grid-3x3", label: "3 × 3 grid (9 photos)", cols: 3, rows: 3 },
  { id: "grid-3x2", label: "3 × 2 grid (6 photos)", cols: 3, rows: 2 },
  { id: "side-by-side", label: "Side by side (2 photos)", cols: 2, rows: 1 },
  { id: "stacked", label: "Stacked (2 photos)", cols: 1, rows: 2 },
] as const;

type CollageFormat = "image/png" | "image/jpeg";
const COLLAGE_CELL = 400;

function roundedRectPath(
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

export function PhotoCollageMaker() {
  const [items, setItems] = useState<CollageItem[]>([]);
  const [layoutId, setLayoutId] = useState<(typeof COLLAGE_LAYOUTS)[number]["id"]>("grid-2x2");
  const [gap, setGap] = useState(16);
  const [radius, setRadius] = useState(16);
  const [background, setBackground] = useState("#ffffff");
  const [format, setFormat] = useState<CollageFormat>("image/png");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(
    () => () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current = [];
    },
    []
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      setError(null);
      setDone(false);
      const available = 9 - items.length;
      if (available <= 0) {
        setError("A collage can hold up to 9 photos. Remove one or start over first.");
        return;
      }
      const chosen = files.slice(0, available);
      if (files.length > available) {
        setError("Only the first 9 photos can fit in one collage.");
      }
      const loaded: CollageItem[] = [];
      for (let index = 0; index < chosen.length; index += 1) {
        const file = chosen[index];
        try {
          const image = await loadImageFile(file);
          urlsRef.current.push(image.url);
          loaded.push({
            id: `${file.name}-${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
            name: file.name,
            image: image.image,
            url: image.url,
            width: image.width,
            height: image.height,
          });
        } catch {
          setError(`Could not load "${file.name}". Use PNG, JPG or WebP images.`);
        }
      }
      if (loaded.length > 0) {
        setItems((prev) => [...prev, ...loaded].slice(0, 9));
      }
    },
    [items.length]
  );

  usePendingInput("photo-collage-maker", (files) => {
    void addFiles(files);
  });

  const layout = COLLAGE_LAYOUTS.find((entry) => entry.id === layoutId) ?? COLLAGE_LAYOUTS[0];
  const capacity = layout.cols * layout.rows;
  const visibleItems = items.slice(0, capacity);
  const canvasWidth = layout.cols * COLLAGE_CELL + (layout.cols + 1) * gap;
  const canvasHeight = layout.rows * COLLAGE_CELL + (layout.rows + 1) * gap;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || items.length === 0) return;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D is unavailable in this browser.");
      return;
    }
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    visibleItems.forEach((item, index) => {
      const col = index % layout.cols;
      const row = Math.floor(index / layout.cols);
      const x = gap + col * (COLLAGE_CELL + gap);
      const y = gap + row * (COLLAGE_CELL + gap);
      const scale = Math.max(COLLAGE_CELL / item.width, COLLAGE_CELL / item.height);
      const drawWidth = item.width * scale;
      const drawHeight = item.height * scale;
      ctx.save();
      roundedRectPath(ctx, x, y, COLLAGE_CELL, COLLAGE_CELL, radius);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        item.image,
        x + (COLLAGE_CELL - drawWidth) / 2,
        y + (COLLAGE_CELL - drawHeight) / 2,
        drawWidth,
        drawHeight
      );
      ctx.restore();
    });
    setError(null);
  }, [items.length, visibleItems, layout.cols, layout.rows, gap, radius, background, canvasWidth, canvasHeight]);

  const download = async () => {
    if (!canvasRef.current || items.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await canvasToBlob(
        canvasRef.current,
        format,
        format === "image/jpeg" ? 0.92 : undefined
      );
      downloadBlob(blob, format === "image/jpeg" ? "collage.jpg" : "collage.png");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export this collage.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
    setItems([]);
    setError(null);
    setDone(false);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void addFiles(files)}
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        multiple
        title="Drop photos to build a collage"
        hint="Add up to 9 photos · PNG, JPG or WebP · arranged locally in your browser"
        compact={items.length > 0}
      />
      {error && <ErrorAlert message={error} />}

      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-xs text-[var(--text-secondary)]">
              {items.length} photo{items.length === 1 ? "" : "s"} added · layout shows{" "}
              {Math.min(items.length, capacity)} of {capacity}
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear photos</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="collage-layout" className={labelClass}>
                Collage layout
              </label>
              <select
                id="collage-layout"
                value={layoutId}
                onChange={(event) => {
                  setLayoutId(event.target.value as (typeof COLLAGE_LAYOUTS)[number]["id"]);
                  setDone(false);
                }}
                className={`${selectClass} mt-1`}
              >
                {COLLAGE_LAYOUTS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="collage-gap" className={labelClass}>
                Gap and outer padding ({gap}px)
              </label>
              <input
                id="collage-gap"
                type="range"
                min={0}
                max={48}
                step={2}
                value={gap}
                onChange={(event) => {
                  setGap(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="collage-radius" className={labelClass}>
                Cell corner radius ({radius}px)
              </label>
              <input
                id="collage-radius"
                type="range"
                min={0}
                max={48}
                step={2}
                value={radius}
                onChange={(event) => {
                  setRadius(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="collage-background" className={labelClass}>
                Background color
              </label>
              <input
                id="collage-background"
                type="color"
                value={background}
                onChange={(event) => {
                  setBackground(event.target.value);
                  setDone(false);
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
            </div>
            <div>
              <label htmlFor="collage-format" className={labelClass}>
                Download format
              </label>
              <select
                id="collage-format"
                value={format}
                onChange={(event) => {
                  setFormat(event.target.value as CollageFormat);
                  setDone(false);
                }}
                className={`${selectClass} mt-1`}
              >
                <option value="image/png">PNG (sharp edges and text)</option>
                <option value="image/jpeg">JPG (smaller file)</option>
              </select>
            </div>
          </div>

          {items.length > capacity && (
            <p className="text-xs text-[var(--text-muted)]">
              This layout fits {capacity} photos. Choose a larger layout or clear photos to show the
              rest.
            </p>
          )}

          <ul className="flex flex-wrap gap-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5 pr-2"
              >
                <Image
                  src={item.url}
                  alt={`Collage source ${item.name}`}
                  width={item.width}
                  height={item.height}
                  unoptimized
                  className="h-9 w-9 rounded-lg object-cover"
                />
                <span className="max-w-32 truncate text-xs text-[var(--text-primary)]">{item.name}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <canvas
              ref={canvasRef}
              aria-label="Photo collage preview"
              className="max-h-[420px] max-w-full rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void download()} disabled={busy} className={primaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {busy
                  ? "Exporting…"
                  : `Download ${format === "image/jpeg" ? "JPG" : "PNG"}`}
              </span>
            </button>
            {done && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Collage exported</span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meme generator                                                       */
/* ------------------------------------------------------------------ */

const MEME_FONTS = [
  { id: "impact", label: "Impact (classic meme)", stack: "Impact, 'Arial Narrow Bold', sans-serif" },
  { id: "black", label: "Arial Black", stack: "'Arial Black', Arial, sans-serif" },
  { id: "serif", label: "Georgia serif", stack: "Georgia, 'Times New Roman', serif" },
  { id: "mono", label: "Courier Mono", stack: "'Courier New', Courier, monospace" },
] as const;

const MEME_ACCEPT = "image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif";

function wrapMemeLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawMemeCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  position: "top" | "bottom",
  fontSize: number,
  color: string,
  strokeColor: string
) {
  if (!text.trim()) return;
  const lines = wrapMemeLines(ctx, text, ctx.canvas.width * 0.9);
  if (lines.length === 0) return;
  const lineHeight = fontSize * 1.08;
  const margin = Math.max(8, fontSize * 0.35);
  ctx.save();
  ctx.font = `${fontSize}px ${ctx.canvas.dataset.fontStack ?? "Impact, sans-serif"}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(2, fontSize / 9);
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = color;
  lines.forEach((line, index) => {
    const y =
      position === "top"
        ? margin + fontSize * 0.8 + index * lineHeight
        : ctx.canvas.height - margin - (lines.length - 1 - index) * lineHeight;
    ctx.strokeText(line, ctx.canvas.width / 2, y);
    ctx.fillText(line, ctx.canvas.width / 2, y);
  });
  ctx.restore();
}

function useMemeSource(pendingKey: string) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const acceptFiles = useCallback(async (files: File[]) => {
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

  usePendingInput(pendingKey, (files) => {
    void acceptFiles(files);
  });

  const clear = () => {
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setFile(null);
    setError(null);
  };

  return { source, file, error, setError, acceptFiles, clear };
}

async function exportCanvasBlob(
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

export function MemeGenerator() {
  const { source, file, error, setError, acceptFiles, clear } = useMemeSource("meme-generator");
  const [topText, setTopText] = useState("");
  const [bottomText, setBottomText] = useState("");
  const [fontSizePercent, setFontSizePercent] = useState(10);
  const [fontId, setFontId] = useState<(typeof MEME_FONTS)[number]["id"]>("impact");
  const [textColor, setTextColor] = useState("#ffffff");
  const [strokeColor, setStrokeColor] = useState("#000000");
  const [uppercase, setUppercase] = useState(true);
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const font = MEME_FONTS.find((entry) => entry.id === fontId) ?? MEME_FONTS[0];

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
    ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);

    const fontSize = Math.max(
      16,
      Math.round((Math.min(canvas.width, canvas.height) * fontSizePercent) / 100)
    );
    ctx.canvas.dataset.fontStack = font.stack;
    const shouldUpper = uppercase;
    const top = shouldUpper ? topText.toUpperCase() : topText;
    const bottom = shouldUpper ? bottomText.toUpperCase() : bottomText;
    drawMemeCaption(ctx, top, "top", fontSize, textColor, strokeColor);
    drawMemeCaption(ctx, bottom, "bottom", fontSize, textColor, strokeColor);
    setError(null);
  }, [source, topText, bottomText, fontSizePercent, font.stack, textColor, strokeColor, uppercase, setError]);

  const download = async () => {
    if (!source || !file || !canvasRef.current) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await exportCanvasBlob(canvasRef.current, format, quality);
      const ext = format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png";
      downloadBlob(blob, `${safeBaseName(file.name)}-meme.${ext}`);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export this meme.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => {
          setDone(false);
          void acceptFiles(files);
        }}
        accept={MEME_ACCEPT}
        title={source ? "Choose a different photo for your meme" : "Drop a photo to make a meme"}
        hint="PNG · JPG · WebP · add top and bottom captions · exported locally"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="meme-top-text" className={labelClass}>
                Top caption
              </label>
              <input
                id="meme-top-text"
                type="text"
                maxLength={120}
                value={topText}
                onChange={(event) => {
                  setTopText(event.target.value);
                  setDone(false);
                }}
                placeholder="When the deadline is tomorrow"
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="meme-bottom-text" className={labelClass}>
                Bottom caption
              </label>
              <input
                id="meme-bottom-text"
                type="text"
                maxLength={120}
                value={bottomText}
                onChange={(event) => {
                  setBottomText(event.target.value);
                  setDone(false);
                }}
                placeholder="And you just opened the file"
                className={`${inputClass} mt-1`}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="meme-font" className={labelClass}>
                Caption font
              </label>
              <select
                id="meme-font"
                value={fontId}
                onChange={(event) => {
                  setFontId(event.target.value as (typeof MEME_FONTS)[number]["id"]);
                  setDone(false);
                }}
                className={`${selectClass} mt-1`}
              >
                {MEME_FONTS.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="meme-font-size" className={labelClass}>
                Caption size ({fontSizePercent}% of short side)
              </label>
              <input
                id="meme-font-size"
                type="range"
                min={4}
                max={22}
                step={1}
                value={fontSizePercent}
                onChange={(event) => {
                  setFontSizePercent(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="meme-format" className={labelClass}>
                Download format
              </label>
              <select
                id="meme-format"
                value={format}
                onChange={(event) => {
                  setFormat(event.target.value as ImageMime);
                  setDone(false);
                }}
                className={`${selectClass} mt-1`}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
            <div>
              <label htmlFor="meme-text-color" className={labelClass}>
                Caption color
              </label>
              <input
                id="meme-text-color"
                type="color"
                value={textColor}
                onChange={(event) => {
                  setTextColor(event.target.value);
                  setDone(false);
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
            </div>
            <div>
              <label htmlFor="meme-stroke-color" className={labelClass}>
                Outline color
              </label>
              <input
                id="meme-stroke-color"
                type="color"
                value={strokeColor}
                onChange={(event) => {
                  setStrokeColor(event.target.value);
                  setDone(false);
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
            </div>
            {format !== "image/png" && (
              <div>
                <label htmlFor="meme-quality" className={labelClass}>
                  Output quality ({Math.round(quality * 100)}%)
                </label>
                <input
                  id="meme-quality"
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value));
                    setDone(false);
                  }}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(event) => {
                setUppercase(event.target.checked);
                setDone(false);
              }}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            Uppercase captions
          </label>

          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <canvas
              ref={canvasRef}
              aria-label="Meme preview with captions"
              className="max-h-[440px] max-w-full rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void download()} disabled={busy} className={primaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Exporting…" : `Download ${format === "image/jpeg" ? "JPG" : format === "image/webp" ? "WebP" : "PNG"}`}</span>
            </button>
            {done && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Meme exported</span>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
