"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ImageDown,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
  BusyLabel,
  DownloadResult,
  ErrorAlert,
  cardClass,
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
  selectClass,
  useDecodedSource,
} from "@/components/tools/image/ImageStudioKit";
import { STUDIO_FORMATS, type RgbaImage, type StudioFormat } from "@/lib/engines/imageCodec";
import {
  computeCoverRect,
  computeMergeLayout,
  computeSplitRects,
  hexWithAlpha,
} from "@/lib/engines/imageStudio";
import { decodeImageFile, encodeCanvasToBlob, rgbaToCanvas } from "@/lib/imageCodecClient";
import { usePendingInput } from "@/hooks/usePendingInput";
import { downloadBlob, formatBytes, safeBaseName } from "@/lib/image";

type RasterOut = Extract<StudioFormat, "png" | "jpg" | "webp">;

const BANNER_PRESETS = [
  { label: "Web banner 1200×628", width: 1200, height: 628 },
  { label: "Wide banner 1200×300", width: 1200, height: 300 },
  { label: "Square 1080×1080", width: 1080, height: 1080 },
  { label: "HD 1920×1080", width: 1920, height: 1080 },
  { label: "Social 1600×900", width: 1600, height: 900 },
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let index = 1; index < words.length; index += 1) {
    const next = `${current} ${words[index]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[index];
    }
  }
  lines.push(current);
  return lines;
}

function renderBannerCanvas(
  source: { width: number; height: number; data: Uint8ClampedArray } | null,
  options: {
    width: number;
    height: number;
    backgroundColor: string;
    overlayOpacity: number;
    title: string;
    subtitle: string;
    textColor: string;
  }
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = options.width;
  canvas.height = options.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  ctx.fillStyle = options.backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (source) {
    const sourceCanvas = rgbaToCanvas(source);
    const rect = computeCoverRect(
      source.width,
      source.height,
      canvas.width,
      canvas.height
    );
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sourceCanvas, rect.x, rect.y, rect.width, rect.height);
  }

  if (options.overlayOpacity > 0) {
    ctx.fillStyle = hexWithAlpha("#111827", options.overlayOpacity / 100);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const hasTitle = options.title.trim().length > 0;
  const hasSubtitle = options.subtitle.trim().length > 0;
  if (hasTitle || hasSubtitle) {
    const padding = Math.round(Math.min(canvas.width, canvas.height) * 0.08);
    const maxWidth = canvas.width - padding * 2;
    const titleSize = Math.max(
      18,
      Math.round(Math.min(canvas.height * 0.2, canvas.width * 0.09))
    );
    const subtitleSize = Math.max(13, Math.round(titleSize * 0.42));
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillStyle = options.textColor;

    ctx.font = `700 ${titleSize}px sans-serif`;
    const titleLines = hasTitle
      ? wrapCanvasText(ctx, options.title.trim(), maxWidth)
      : [];
    ctx.font = `400 ${subtitleSize}px sans-serif`;
    const subtitleLines = hasSubtitle
      ? wrapCanvasText(ctx, options.subtitle.trim(), maxWidth)
      : [];
    const titleLineHeight = Math.round(titleSize * 1.12);
    const subtitleLineHeight = Math.round(subtitleSize * 1.3);
    const gap = titleLines.length > 0 && subtitleLines.length > 0 ? Math.round(titleSize * 0.35) : 0;
    const totalHeight =
      titleLines.length * titleLineHeight +
      subtitleLines.length * subtitleLineHeight +
      gap;
    let y = Math.max(padding, Math.round((canvas.height - totalHeight) / 2));

    ctx.font = `700 ${titleSize}px sans-serif`;
    titleLines.forEach((line) => {
      ctx.fillText(line, padding, y);
      y += titleLineHeight;
    });
    y += gap;
    ctx.font = `400 ${subtitleSize}px sans-serif`;
    subtitleLines.forEach((line) => {
      ctx.fillText(line, padding, y);
      y += subtitleLineHeight;
    });
  }
  return canvas;
}

function BannerMakerTool({ slug }: ToolComponentProps) {
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(628);
  const [backgroundColor, setBackgroundColor] = useState("#14532d");
  const [overlayOpacity, setOverlayOpacity] = useState(35);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [textColor, setTextColor] = useState("#ffffff");
  const [format, setFormat] = useState<RasterOut>("png");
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

  const settingsKey = [
    width,
    height,
    backgroundColor,
    overlayOpacity,
    title,
    subtitle,
    textColor,
  ].join("|");

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${settingsKey}:${format}:${quality}`;

  useEffect(() => {
    if (!previewRef.current) return;
    try {
      const rendered = renderBannerCanvas(source, {
        width,
        height,
        backgroundColor,
        overlayOpacity,
        title,
        subtitle,
        textColor,
      });
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces errors with a message.
    }
  }, [source, width, height, backgroundColor, overlayOpacity, title, subtitle, textColor]);

  const exportBanner = async () => {
    if (!source && !title.trim() && !subtitle.trim()) {
      setRunError("Drop an image or enter a banner title or subtitle first.");
      return;
    }
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = renderBannerCanvas(source, {
        width,
        height,
        backgroundColor,
        overlayOpacity,
        title,
        subtitle,
        textColor,
      });
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      const base = source ? safeBaseName(source.file.name) : "banner";
      setResult({
        blob,
        fileName: `${base}-banner-${width}x${height}.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not create the banner."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif"
        title="Drop a photo for the banner background (optional)"
        hint="PNG · JPG · WebP · AVIF · you can also make a text-only banner"
        compact={Boolean(source) || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && <BusyLabel text="Decoding banner image…" />}

      {source && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            Background: {source.file.name} · {source.width}×{source.height}px
          </div>
          <button
            type="button"
            onClick={() => clear()}
            className={secondaryButton}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>Remove image</span>
          </button>
        </div>
      )}

      <div className={`${cardClass} space-y-4`}>
        <div>
          <div className={labelClass}>Quick sizes</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {BANNER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setWidth(preset.width);
                  setHeight(preset.height);
                }}
                className={
                  width === preset.width && height === preset.height
                    ? primaryButton
                    : secondaryButton
                }
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor={`${slug}-width`} className={labelClass}>
              Width (px)
            </label>
            <input
              id={`${slug}-width`}
              type="number"
              min={100}
              max={4000}
              value={width}
              onChange={(event) =>
                setWidth(Math.max(100, Math.min(4000, Number(event.target.value) || 1200)))
              }
              className={`${inputClass} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor={`${slug}-height`} className={labelClass}>
              Height (px)
            </label>
            <input
              id={`${slug}-height`}
              type="number"
              min={60}
              max={4000}
              value={height}
              onChange={(event) =>
                setHeight(Math.max(60, Math.min(4000, Number(event.target.value) || 628)))
              }
              className={`${inputClass} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor={`${slug}-bg`} className={labelClass}>
              Background color
            </label>
            <input
              id={`${slug}-bg`}
              type="color"
              value={backgroundColor}
              onChange={(event) => setBackgroundColor(event.target.value)}
              className="mt-1.5 h-10 w-16 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            />
          </div>
          <div>
            <label htmlFor={`${slug}-overlay`} className={labelClass}>
              Dark overlay ({overlayOpacity}%)
            </label>
            <input
              id={`${slug}-overlay`}
              type="range"
              min={0}
              max={80}
              value={overlayOpacity}
              onChange={(event) => setOverlayOpacity(Number(event.target.value))}
              className="mt-3 w-full accent-[var(--accent-primary)]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${slug}-title`} className={labelClass}>
              Title
            </label>
            <input
              id={`${slug}-title`}
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Summer Sale"
              className={`${inputClass} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor={`${slug}-subtitle`} className={labelClass}>
              Subtitle
            </label>
            <input
              id={`${slug}-subtitle`}
              type="text"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="Up to 40% off this week"
              className={`${inputClass} mt-1.5`}
            />
          </div>
          <div>
            <label htmlFor={`${slug}-text`} className={labelClass}>
              Text color
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id={`${slug}-text`}
                type="color"
                value={textColor}
                onChange={(event) => setTextColor(event.target.value)}
                className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
              <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                {textColor}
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
              onChange={(event) => setFormat(event.target.value as RasterOut)}
              className={`${selectClass} mt-1.5`}
            >
              <option value="png">PNG</option>
              <option value="jpg">JPG</option>
              <option value="webp">WebP</option>
            </select>
          </div>
          {format !== "png" && (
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
                onChange={(event) => setQuality(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
          )}
        </div>
      </div>

      <div className={cardClass}>
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
          <span>Live banner preview</span>
          <span className="font-mono text-[var(--text-muted)]">
            {width}×{height}px
          </span>
        </div>
        <div className="flex min-h-40 items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
          <canvas
            ref={previewRef}
            aria-label="Banner preview"
            className="max-h-80 max-w-full rounded-lg"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void exportBanner()}
          disabled={busy}
          className={primaryButton}
        >
          <ImageDown className="size-3.5" aria-hidden="true" />
          <span>{busy ? "Creating…" : `Create ${STUDIO_FORMATS[format].label} banner`}</span>
        </button>
        {result && result.sig === currentSig && (
          <DownloadResult
            blob={result.blob}
            fileName={result.fileName}
            label={`Download banner · ${formatBytes(result.blob.size)}`}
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

      {result && result.sig === currentSig && (
        <div className={`${cardClass} space-y-2`}>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Exported banner · {formatBytes(result.blob.size)}
          </div>
          <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
            <BlobImage blob={result.blob} alt="Exported banner preview" />
          </div>
        </div>
      )}
    </div>
  );
}

interface MergeItem {
  id: string;
  file: File;
  image: RgbaImage;
}

function renderMergedCanvas(
  items: MergeItem[],
  layout: ReturnType<typeof computeMergeLayout>,
  background: string
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, layout.width);
  canvas.height = Math.max(1, layout.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  for (const placement of layout.placements) {
    const source = items[placement.index];
    if (!source) continue;
    const sourceCanvas = rgbaToCanvas(source.image);
    ctx.drawImage(
      sourceCanvas,
      placement.x,
      placement.y,
      placement.width,
      placement.height
    );
  }
  return canvas;
}

function ImageMergerTool({ slug }: ToolComponentProps) {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [direction, setDirection] = useState<"horizontal" | "vertical">(
    "horizontal"
  );
  const [gap, setGap] = useState(16);
  const [padding, setPadding] = useState(24);
  const [matchSize, setMatchSize] = useState(true);
  const [background, setBackground] = useState("#ffffff");
  const [format, setFormat] = useState<RasterOut>("png");
  const [quality, setQuality] = useState(0.92);
  const [decoding, setDecoding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    sig: string;
  } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setError(null);
    setResult(null);
    setDecoding(true);
    try {
      const decoded = await Promise.all(
        files.map(async (file, index) => ({
          id: `${file.name}-${file.size}-${Date.now()}-${index}`,
          file,
          image: await decodeImageFile(file),
        }))
      );
      setItems((prev) => [...prev, ...decoded]);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Could not decode one of these images: ${err.message}`
          : "Could not decode one of these images."
      );
    } finally {
      setDecoding(false);
    }
  };

  usePendingInput(slug, (files) => {
    void addFiles(files);
  });

  const layout = useMemo(
    () =>
      computeMergeLayout(
        items.map((item) => item.image),
        direction,
        { gap, padding, matchSize }
      ),
    [items, direction, gap, padding, matchSize]
  );

  const tooLarge =
    layout.width > 12000 || layout.height > 12000 || layout.width * layout.height > 70_000_000;

  const currentSig = `${items.map((item) => `${item.id}:${item.image.width}x${item.image.height}`).join(",")}:${direction}:${gap}:${padding}:${matchSize}:${background}:${format}:${quality}`;

  useEffect(() => {
    if (!previewRef.current || items.length === 0 || tooLarge) return;
    try {
      const rendered = renderMergedCanvas(items, layout, background);
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export shows detailed error.
    }
  }, [items, layout, background, tooLarge]);

  const moveItem = (index: number, delta: number) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const exportMerged = async () => {
    if (items.length === 0) {
      setRunError("Add at least two images to merge.");
      return;
    }
    if (tooLarge) {
      setRunError(
        "The combined image would exceed 12,000 px or 70 megapixels. Remove an image or reduce the gap and padding."
      );
      return;
    }
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = renderMergedCanvas(items, layout, background);
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(items[0].file.name)}-merged.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not merge these images."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        multiple
        onFiles={(files) => void addFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff"
        title="Drop two or more images to merge"
        hint="PNG · JPG · WebP · AVIF · BMP · TIFF · arrange and combine locally"
        compact={items.length > 0 || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && <BusyLabel text="Decoding images…" />}

      {items.length > 0 && (
        <>
          <div className={`${cardClass} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Images ({items.length}) — use arrows to reorder
              </div>
              <button
                type="button"
                onClick={() => {
                  setItems([]);
                  setResult(null);
                }}
                className={secondaryButton}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Remove all</span>
              </button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {index + 1}. {item.file.name}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {item.image.width}×{item.image.height}px ·{" "}
                      {formatBytes(item.file.size)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${item.file.name} earlier`}
                      className={`${secondaryButton} px-2`}
                    >
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, 1)}
                      disabled={index === items.length - 1}
                      aria-label={`Move ${item.file.name} later`}
                      className={`${secondaryButton} px-2`}
                    >
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((entry) => entry.id !== item.id))
                      }
                      aria-label={`Remove ${item.file.name}`}
                      className={`${secondaryButton} px-2`}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className={`${cardClass} grid gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
            <div>
              <label htmlFor={`${slug}-direction`} className={labelClass}>
                Merge direction
              </label>
              <select
                id={`${slug}-direction`}
                value={direction}
                onChange={(event) =>
                  setDirection(event.target.value as "horizontal" | "vertical")
                }
                className={`${selectClass} mt-1.5`}
              >
                <option value="horizontal">Side by side</option>
                <option value="vertical">Stacked vertically</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-gap`} className={labelClass}>
                Gap ({gap}px)
              </label>
              <input
                id={`${slug}-gap`}
                type="range"
                min={0}
                max={120}
                value={gap}
                onChange={(event) => setGap(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-padding`} className={labelClass}>
                Outer padding ({padding}px)
              </label>
              <input
                id={`${slug}-padding`}
                type="range"
                min={0}
                max={200}
                value={padding}
                onChange={(event) => setPadding(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-bg`} className={labelClass}>
                Background
              </label>
              <input
                id={`${slug}-bg`}
                type="color"
                value={background}
                onChange={(event) => setBackground(event.target.value)}
                className="mt-1.5 h-10 w-16 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-format`} className={labelClass}>
                Output format
              </label>
              <select
                id={`${slug}-format`}
                value={format}
                onChange={(event) => setFormat(event.target.value as RasterOut)}
                className={`${selectClass} mt-1.5`}
              >
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
                <option value="webp">WebP</option>
              </select>
            </div>
            {format !== "png" && (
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
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
            <label className="flex items-center gap-2 self-end text-xs text-[var(--text-secondary)] lg:col-span-2">
              <input
                type="checkbox"
                checked={matchSize}
                onChange={(event) => setMatchSize(event.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              Scale images to match the tallest (or widest) image
            </label>
          </div>

          {tooLarge && (
            <ErrorAlert message="Combined canvas would be too large to render safely. Remove an image or reduce gap and padding." />
          )}

          <div className={cardClass}>
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Merged preview</span>
              <span className="font-mono text-[var(--text-muted)]">
                {layout.width}×{layout.height}px
              </span>
            </div>
            <div className="flex min-h-40 items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
              {tooLarge ? (
                <span className="text-xs text-[var(--text-muted)]">
                  Preview skipped — output is too large.
                </span>
              ) : (
                <canvas
                  ref={previewRef}
                  aria-label="Merged image preview"
                  className="max-h-80 max-w-full rounded-lg"
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void exportMerged()}
              disabled={busy || tooLarge}
              className={primaryButton}
            >
              <ImageDown className="size-3.5" aria-hidden="true" />
              <span>
                {busy
                  ? "Merging…"
                  : `Merge ${items.length} images as ${STUDIO_FORMATS[format].label}`}
              </span>
            </button>
            {result && result.sig === currentSig && (
              <DownloadResult
                blob={result.blob}
                fileName={result.fileName}
                label={`Download merged image · ${formatBytes(result.blob.size)}`}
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

          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-2`}>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {layout.width}×{layout.height}px ·{" "}
                {formatBytes(result.blob.size)}
              </div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Exported merged image preview" />
              </div>
            </div>
          )}
        </>
      )}

      {items.length === 0 && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Combine product photos, screenshots or panels into one canvas. Add
            images, choose a horizontal or vertical stack, adjust spacing and
            background, then export PNG, JPG or WebP.
          </p>
        </div>
      )}
    </div>
  );
}

function ImageSplitterTool({ slug }: ToolComponentProps) {
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [format, setFormat] = useState<RasterOut>("png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [tiles, setTiles] = useState<
    Array<{
      id: string;
      blob: Blob;
      fileName: string;
      width: number;
      height: number;
      row: number;
      col: number;
      sig: string;
    }>
  >([]);
  const { source, busy: decoding, error, acceptFiles, clear } =
    useDecodedSource(slug);

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${rows}:${cols}:${format}:${quality}`;
  const visibleTiles = tiles.filter((tile) => tile.sig === currentSig);

  const splitImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setTiles([]);
    try {
      const sig = currentSig;
      const sourceCanvas = rgbaToCanvas(source);
      const rects = computeSplitRects(source.width, source.height, rows, cols);
      const base = safeBaseName(source.file.name);
      const outputs: typeof tiles = [];
      for (const rect of rects) {
        const canvas = document.createElement("canvas");
        canvas.width = rect.width;
        canvas.height = rect.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
        ctx.drawImage(
          sourceCanvas,
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          0,
          0,
          rect.width,
          rect.height
        );
        const blob = await encodeCanvasToBlob(canvas, format, { quality });
        outputs.push({
          id: `${rect.row}-${rect.col}`,
          blob,
          fileName: `${base}-r${rect.row + 1}-c${rect.col + 1}.${STUDIO_FORMATS[format].ext}`,
          width: rect.width,
          height: rect.height,
          row: rect.row,
          col: rect.col,
          sig,
        });
      }
      setTiles(outputs);
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not split this image."
      );
    } finally {
      setBusy(false);
    }
  };

  const downloadAll = () => {
    visibleTiles.forEach((tile, index) => {
      window.setTimeout(() => downloadBlob(tile.blob, tile.fileName), index * 180);
    });
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff"
        title="Drop an image to split into tiles"
        hint="PNG · JPG · WebP · AVIF · grid slices generated locally"
        compact={Boolean(source) || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && <BusyLabel text="Decoding image…" />}

      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {source.file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(source.file.size)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                clear();
                setTiles([]);
              }}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className={`${cardClass} grid gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
            <div>
              <label htmlFor={`${slug}-rows`} className={labelClass}>
                Rows ({rows})
              </label>
              <input
                id={`${slug}-rows`}
                type="range"
                min={1}
                max={10}
                value={rows}
                onChange={(event) => setRows(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-cols`} className={labelClass}>
                Columns ({cols})
              </label>
              <input
                id={`${slug}-cols`}
                type="range"
                min={1}
                max={10}
                value={cols}
                onChange={(event) => setCols(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-format`} className={labelClass}>
                Output format
              </label>
              <select
                id={`${slug}-format`}
                value={format}
                onChange={(event) => setFormat(event.target.value as RasterOut)}
                className={`${selectClass} mt-1.5`}
              >
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
                <option value="webp">WebP</option>
              </select>
            </div>
            {format !== "png" && (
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
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void splitImage()}
              disabled={busy}
              className={primaryButton}
            >
              <ImageDown className="size-3.5" aria-hidden="true" />
              <span>{busy ? "Splitting…" : `Split into ${rows * cols} tiles`}</span>
            </button>
            {visibleTiles.length > 1 && (
              <button type="button" onClick={downloadAll} className={secondaryButton}>
                Download all {visibleTiles.length} tiles
              </button>
            )}
          </div>

          {visibleTiles.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTiles.map((tile) => (
                <li
                  key={tile.id}
                  className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                >
                  <div className="flex h-36 items-center justify-center bg-[var(--bg-card)] p-2">
                    <BlobImage
                      blob={tile.blob}
                      alt={`Tile row ${tile.row + 1} column ${tile.col + 1}`}
                      className="max-h-full max-w-full rounded object-contain"
                    />
                  </div>
                  <div className="space-y-1.5 p-3">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {tile.fileName}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {tile.width}×{tile.height}px · {formatBytes(tile.blob.size)}
                    </div>
                    <DownloadResult blob={tile.blob} fileName={tile.fileName} label="Download tile" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {!source && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Slice an image into a clean row and column grid for carousels,
            stickers, sprite sheets or print layouts. Tiles are generated at
            full resolution in your browser and can be downloaded individually.
          </p>
        </div>
      )}
    </div>
  );
}

export function ImageComposerTool(props: ToolComponentProps) {
  if (props.slug === "banner-maker") return <BannerMakerTool {...props} />;
  if (props.slug === "image-merger") return <ImageMergerTool {...props} />;
  if (props.slug === "image-splitter") return <ImageSplitterTool {...props} />;
  return null;
}
