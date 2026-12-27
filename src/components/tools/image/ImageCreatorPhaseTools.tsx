"use client";

import { useEffect, useRef, useState } from "react";
import { ImageDown, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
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
import {
  STUDIO_FORMATS,
  type StudioFormat,
} from "@/lib/engines/imageCodec";
import {
  computeCoverRect,
  hexWithAlpha,
} from "@/lib/engines/imageStudio";
import { encodeCanvasToBlob, rgbaToCanvas } from "@/lib/imageCodecClient";
import { formatBytes, safeBaseName } from "@/lib/image";

type RasterOut = Extract<StudioFormat, "png" | "jpg" | "webp">;

const IMAGE_ACCEPT =
  "image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff";

function drawCover(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  srcWidth: number,
  srcHeight: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const rect = computeCoverRect(srcWidth, srcHeight, dw, dh);
  ctx.drawImage(
    source,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    dx,
    dy,
    dw,
    dh
  );
}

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
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text.trim()) return [];
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function CreatorShell({
  children,
  error,
  decoding,
  busy,
  runError,
}: {
  children: React.ReactNode;
  error: string | null;
  decoding: boolean;
  busy: boolean;
  runError: string | null;
}) {
  return (
    <div className="space-y-4">
      {children}
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding image in your browser…
        </div>
      )}
      {busy && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Rendering export in your browser…
        </div>
      )}
    </div>
  );
}

/* ------------------------- Profile Picture Maker ------------------------- */

export function ProfilePictureMaker({ slug }: ToolComponentProps) {
  const [size, setSize] = useState(512);
  const [shape, setShape] = useState<"circle" | "rounded" | "square">("circle");
  const [background, setBackground] = useState("#e8f0ea");
  const [padding, setPadding] = useState(8);
  const [ringWidth, setRingWidth] = useState(0);
  const [ringColor, setRingColor] = useState("#2f6f4e");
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
  const { source, busy: decoding, error, acceptFiles, clear } = useDecodedSource(slug);

  const render = () => {
    if (!source) return null;
    const sourceCanvas = rgbaToCanvas(source);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
    const pad = Math.round((size * padding) / 100);
    const inner = Math.max(1, size - pad * 2);
    ctx.save();
    if (shape === "circle") {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, inner / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
    } else if (shape === "rounded") {
      roundedRectPath(ctx, pad, pad, inner, inner, inner * 0.22);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(pad, pad, inner, inner);
      ctx.clip();
    }
    drawCover(ctx, sourceCanvas, source.width, source.height, pad, pad, inner, inner);
    ctx.restore();
    if (ringWidth > 0) {
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = ringWidth;
      if (shape === "circle") {
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, Math.max(1, inner / 2 - ringWidth / 2), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        roundedRectPath(
          ctx,
          pad + ringWidth / 2,
          pad + ringWidth / 2,
          inner - ringWidth,
          inner - ringWidth,
          shape === "rounded" ? Math.max(0, inner * 0.22 - ringWidth / 2) : 0
        );
        ctx.stroke();
      }
    }
    return canvas;
  };

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${size}:${shape}:${background}:${padding}:${ringWidth}:${ringColor}:${format}:${quality}`;

  useEffect(() => {
    if (!source || !previewRef.current) return;
    try {
      const canvas = previewRef.current;
      const rendered = render();
      if (!rendered) return;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces render errors.
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, size, shape, background, padding, ringWidth, ringColor]);

  const exportImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = render();
      if (!canvas) throw new Error("Could not render this profile picture.");
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-profile-${size}.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(err instanceof Error && err.message ? err.message : "Could not export this profile picture.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <CreatorShell error={error} decoding={decoding} busy={busy} runError={runError}>
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept={IMAGE_ACCEPT}
        title="Drop a photo to make a profile picture"
        hint="PNG · JPG · WebP · AVIF · square avatar · processed locally"
        compact={Boolean(source) || decoding}
      />
      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{source.file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(source.file.size)}
              </div>
            </div>
            <button type="button" onClick={() => { clear(); setResult(null); setRunError(null); }} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <div className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            <div>
              <label htmlFor={`${slug}-size`} className={labelClass}>Output size (px)</label>
              <select id={`${slug}-size`} value={size} onChange={(e) => setSize(Number(e.target.value))} className={`${selectClass} mt-1.5`}>
                {[128, 256, 512, 1024].map((value) => (
                  <option key={value} value={value}>{value} × {value}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-shape`} className={labelClass}>Shape</label>
              <select id={`${slug}-shape`} value={shape} onChange={(e) => setShape(e.target.value as typeof shape)} className={`${selectClass} mt-1.5`}>
                <option value="circle">Circle</option>
                <option value="rounded">Rounded square</option>
                <option value="square">Square</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-bg`} className={labelClass}>Background color</label>
              <input id={`${slug}-bg`} type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="mt-2 h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1" />
            </div>
            <div>
              <label htmlFor={`${slug}-pad`} className={labelClass}>Padding ({padding}%)</label>
              <input id={`${slug}-pad`} type="range" min={0} max={30} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)]" />
            </div>
            <div>
              <label htmlFor={`${slug}-ring`} className={labelClass}>Ring width ({ringWidth}px)</label>
              <input id={`${slug}-ring`} type="range" min={0} max={32} value={ringWidth} onChange={(e) => setRingWidth(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)]" />
            </div>
            <div>
              <label htmlFor={`${slug}-ring-color`} className={labelClass}>Ring color</label>
              <input id={`${slug}-ring-color`} type="color" value={ringColor} onChange={(e) => setRingColor(e.target.value)} className="mt-2 h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Live preview</div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <canvas ref={previewRef} aria-label="Profile picture preview" className="max-h-64 max-w-full rounded-lg" />
              </div>
            </div>
            <div className={`${cardClass} flex flex-col justify-between gap-3`}>
              <div className="grid gap-3">
                <div>
                  <label htmlFor={`${slug}-format`} className={labelClass}>Output format</label>
                  <select id={`${slug}-format`} value={format} onChange={(e) => setFormat(e.target.value as RasterOut)} className={`${selectClass} mt-1.5`}>
                    <option value="png">PNG</option>
                    <option value="jpg">JPG</option>
                    <option value="webp">WebP</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${slug}-quality`} className={labelClass}>Quality ({Math.round(quality * 100)}%)</label>
                  <input id={`${slug}-quality`} type="range" min={0.5} max={1} step={0.05} value={quality} disabled={format === "png"} onChange={(e) => setQuality(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)] disabled:opacity-40" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void exportImage()} disabled={busy} className={primaryButton}>
                  <ImageDown className="size-3.5" aria-hidden="true" />
                  <span>{busy ? "Exporting…" : "Export profile picture"}</span>
                </button>
                {result && result.sig === currentSig && (
                  <DownloadResult blob={result.blob} fileName={result.fileName} label={`Download · ${formatBytes(result.blob.size)}`} />
                )}
              </div>
            </div>
          </div>
          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-2`}>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Exported file · {formatBytes(result.blob.size)}</div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Exported profile picture preview" />
              </div>
            </div>
          )}
        </>
      )}
    </CreatorShell>
  );
}

/* ------------------------- Resume Photo Resizer ------------------------- */

const RESUME_PRESETS = [
  { id: "1x1", label: "1 × 1 inch · 300 × 300 px", width: 300, height: 300 },
  { id: "35x45", label: "3.5 × 4.5 cm passport · 413 × 531 px", width: 413, height: 531 },
  { id: "us-passport", label: "2 × 2 inch US passport · 600 × 600 px", width: 600, height: 600 },
  { id: "visa", label: "Visa photo · 600 × 600 px", width: 600, height: 600 },
  { id: "signature", label: "Signature strip · 300 × 100 px", width: 300, height: 100 },
];

export function ResumePhotoResizer({ slug }: ToolComponentProps) {
  const [presetId, setPresetId] = useState("1x1");
  const [background, setBackground] = useState("#ffffff");
  const [format, setFormat] = useState<RasterOut>("jpg");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; sig: string } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const { source, busy: decoding, error, acceptFiles, clear } = useDecodedSource(slug);
  const preset = RESUME_PRESETS.find((item) => item.id === presetId) ?? RESUME_PRESETS[0];

  const render = () => {
    if (!source) return null;
    const canvas = document.createElement("canvas");
    canvas.width = preset.width;
    canvas.height = preset.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    drawCover(ctx, rgbaToCanvas(source), source.width, source.height, 0, 0, canvas.width, canvas.height);
    return canvas;
  };

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${presetId}:${background}:${format}:${quality}`;

  useEffect(() => {
    if (!source || !previewRef.current) return;
    try {
      const rendered = render();
      if (!rendered) return;
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces render errors.
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, presetId, background]);

  const exportImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = render();
      if (!canvas) throw new Error("Could not render this photo.");
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-${preset.id}.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(err instanceof Error && err.message ? err.message : "Could not export this photo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <CreatorShell error={error} decoding={decoding} busy={busy} runError={runError}>
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept={IMAGE_ACCEPT}
        title="Drop a photo for your resume or form"
        hint="1×1 in · passport 3.5×4.5 cm · US passport · signature strip"
        compact={Boolean(source) || decoding}
      />
      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{source.file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">{source.width}×{source.height}px · {formatBytes(source.file.size)}</div>
            </div>
            <button type="button" onClick={() => { clear(); setResult(null); setRunError(null); }} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <div className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            <div className="sm:col-span-2">
              <label htmlFor={`${slug}-preset`} className={labelClass}>Photo preset</label>
              <select id={`${slug}-preset`} value={presetId} onChange={(e) => setPresetId(e.target.value)} className={`${selectClass} mt-1.5`}>
                {RESUME_PRESETS.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-bg`} className={labelClass}>Background color</label>
              <input id={`${slug}-bg`} type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="mt-2 h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1" />
            </div>
            <div>
              <label htmlFor={`${slug}-format`} className={labelClass}>Output format</label>
              <select id={`${slug}-format`} value={format} onChange={(e) => setFormat(e.target.value as RasterOut)} className={`${selectClass} mt-1.5`}>
                <option value="jpg">JPG</option>
                <option value="png">PNG</option>
                <option value="webp">WebP</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${slug}-quality`} className={labelClass}>Quality ({Math.round(quality * 100)}%)</label>
              <input id={`${slug}-quality`} type="range" min={0.5} max={1} step={0.05} value={quality} disabled={format === "png"} onChange={(e) => setQuality(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)] disabled:opacity-40" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Live preview · {preset.width}×{preset.height}px</div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <canvas ref={previewRef} aria-label="Resume photo preview" className="max-h-64 max-w-full rounded-lg" />
              </div>
            </div>
            <div className={`${cardClass} flex flex-col justify-between gap-3`}>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                The image is centre-cropped to fill the selected form dimensions
                without stretching. Use a plain background photo for official forms.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void exportImage()} disabled={busy} className={primaryButton}>
                  <ImageDown className="size-3.5" aria-hidden="true" />
                  <span>{busy ? "Exporting…" : "Export photo"}</span>
                </button>
                {result && result.sig === currentSig && (
                  <DownloadResult blob={result.blob} fileName={result.fileName} label={`Download · ${formatBytes(result.blob.size)}`} />
                )}
              </div>
            </div>
          </div>
          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-2`}>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Exported file · {formatBytes(result.blob.size)}</div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Exported photo preview" />
              </div>
            </div>
          )}
        </>
      )}
    </CreatorShell>
  );
}

/* ------------------------- Screenshot Beautifier ------------------------- */

export function ScreenshotBeautifier({ slug }: ToolComponentProps) {
  const [padding, setPadding] = useState(64);
  const [radius, setRadius] = useState(20);
  const [bgFrom, setBgFrom] = useState("#1f6f54");
  const [bgTo, setBgTo] = useState("#0f2a3f");
  const [shadow, setShadow] = useState(true);
  const [caption, setCaption] = useState("");
  const [format, setFormat] = useState<RasterOut>("png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; width: number; height: number; sig: string } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const { source, busy: decoding, error, acceptFiles, clear } = useDecodedSource(slug);

  const render = () => {
    if (!source) return null;
    const cap = caption.trim();
    const fontSize = Math.max(18, Math.round(source.width * 0.025));
    const captionBand = cap ? Math.round(fontSize * 2.2) : 0;
    const width = source.width + padding * 2;
    const height = source.height + padding * 2 + captionBand;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, bgFrom);
    gradient.addColorStop(1, bgTo);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    if (shadow) {
      ctx.shadowColor = hexWithAlpha("#000000", 0.35);
      ctx.shadowBlur = Math.max(18, padding * 0.6);
      ctx.shadowOffsetY = Math.max(10, padding * 0.25);
    }
    roundedRectPath(ctx, padding, padding, source.width, source.height, radius);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundedRectPath(ctx, padding, padding, source.width, source.height, radius);
    ctx.clip();
    const sourceCanvas = rgbaToCanvas(source);
    ctx.drawImage(sourceCanvas, padding, padding);
    ctx.restore();
    if (cap) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cap, width / 2, padding + source.height + captionBand / 2, width - padding * 2);
    }
    return canvas;
  };

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${padding}:${radius}:${bgFrom}:${bgTo}:${shadow}:${caption}:${format}:${quality}`;

  useEffect(() => {
    if (!source || !previewRef.current) return;
    try {
      const rendered = render();
      if (!rendered) return;
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces render errors.
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, padding, radius, bgFrom, bgTo, shadow, caption]);

  const exportImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = render();
      if (!canvas) throw new Error("Could not render this screenshot.");
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-beautified.${STUDIO_FORMATS[format].ext}`,
        width: canvas.width,
        height: canvas.height,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(err instanceof Error && err.message ? err.message : "Could not export this screenshot.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <CreatorShell error={error} decoding={decoding} busy={busy} runError={runError}>
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept={IMAGE_ACCEPT}
        title="Drop a screenshot to add padding and a backdrop"
        hint="PNG · JPG · WebP · gradient backdrop · rounded corners · local only"
        compact={Boolean(source) || decoding}
      />
      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{source.file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">{source.width}×{source.height}px · {formatBytes(source.file.size)}</div>
            </div>
            <button type="button" onClick={() => { clear(); setResult(null); setRunError(null); }} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <div className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            <div>
              <label htmlFor={`${slug}-padding`} className={labelClass}>Outer padding ({padding}px)</label>
              <input id={`${slug}-padding`} type="range" min={16} max={200} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)]" />
            </div>
            <div>
              <label htmlFor={`${slug}-radius`} className={labelClass}>Corner radius ({radius}px)</label>
              <input id={`${slug}-radius`} type="range" min={0} max={80} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)]" />
            </div>
            <div>
              <label htmlFor={`${slug}-from`} className={labelClass}>Backdrop from</label>
              <input id={`${slug}-from`} type="color" value={bgFrom} onChange={(e) => setBgFrom(e.target.value)} className="mt-2 h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1" />
            </div>
            <div>
              <label htmlFor={`${slug}-to`} className={labelClass}>Backdrop to</label>
              <input id={`${slug}-to`} type="color" value={bgTo} onChange={(e) => setBgTo(e.target.value)} className="mt-2 h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1" />
            </div>
            <div>
              <label htmlFor={`${slug}-caption`} className={labelClass}>Caption (optional)</label>
              <input id={`${slug}-caption`} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. New dashboard" className={`${inputClass} mt-1.5`} />
            </div>
            <label className="flex items-center gap-2 self-end text-xs text-[var(--text-secondary)]">
              <input type="checkbox" checked={shadow} onChange={(e) => setShadow(e.target.checked)} className="accent-[var(--accent-primary)]" />
              Add soft shadow
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Live preview</div>
              <div className="flex min-h-40 items-center justify-center overflow-hidden rounded-xl bg-[var(--bg-card)] p-3">
                <canvas ref={previewRef} aria-label="Beautified screenshot preview" className="max-h-72 max-w-full rounded-lg" />
              </div>
            </div>
            <div className={`${cardClass} flex flex-col justify-between gap-3`}>
              <div className="grid gap-3">
                <div>
                  <label htmlFor={`${slug}-format`} className={labelClass}>Output format</label>
                  <select id={`${slug}-format`} value={format} onChange={(e) => setFormat(e.target.value as RasterOut)} className={`${selectClass} mt-1.5`}>
                    <option value="png">PNG</option>
                    <option value="jpg">JPG</option>
                    <option value="webp">WebP</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${slug}-quality`} className={labelClass}>Quality ({Math.round(quality * 100)}%)</label>
                  <input id={`${slug}-quality`} type="range" min={0.5} max={1} step={0.05} value={quality} disabled={format === "png"} onChange={(e) => setQuality(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)] disabled:opacity-40" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void exportImage()} disabled={busy} className={primaryButton}>
                  <ImageDown className="size-3.5" aria-hidden="true" />
                  <span>{busy ? "Exporting…" : "Export screenshot"}</span>
                </button>
                {result && result.sig === currentSig && (
                  <DownloadResult blob={result.blob} fileName={result.fileName} label={`Download · ${formatBytes(result.blob.size)}`} />
                )}
              </div>
            </div>
          </div>
          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-2`}>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Exported file · {result.width}×{result.height}px · {formatBytes(result.blob.size)}
              </div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Exported screenshot preview" />
              </div>
            </div>
          )}
        </>
      )}
    </CreatorShell>
  );
}

/* ------------------------- Thumbnail Maker ------------------------- */

const THUMBNAIL_PRESETS = [
  { id: "yt", label: "YouTube thumbnail · 1280 × 720", width: 1280, height: 720 },
  { id: "square", label: "Square thumbnail · 1080 × 1080", width: 1080, height: 1080 },
  { id: "vertical", label: "Vertical cover · 1080 × 1920", width: 1080, height: 1920 },
];

export function ThumbnailMaker({ slug }: ToolComponentProps) {
  const [presetId, setPresetId] = useState("yt");
  const [title, setTitle] = useState("Read the guide");
  const [subtitle, setSubtitle] = useState("");
  const [overlay, setOverlay] = useState(45);
  const [textColor, setTextColor] = useState("#ffffff");
  const [format, setFormat] = useState<RasterOut>("jpg");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; sig: string } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const { source, busy: decoding, error, acceptFiles, clear } = useDecodedSource(slug);
  const preset = THUMBNAIL_PRESETS.find((item) => item.id === presetId) ?? THUMBNAIL_PRESETS[0];

  const render = () => {
    if (!source) return null;
    const { width, height } = preset;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    drawCover(ctx, rgbaToCanvas(source), source.width, source.height, 0, 0, width, height);
    ctx.fillStyle = hexWithAlpha("#000000", overlay / 100);
    ctx.fillRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, height * 0.35, 0, height);
    gradient.addColorStop(0, hexWithAlpha("#000000", 0));
    gradient.addColorStop(1, hexWithAlpha("#000000", 0.75));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const pad = Math.round(width * 0.06);
    const maxWidth = width - pad * 2;
    const titleSize = Math.round(height / 10);
    const subtitleSize = Math.round(height / 22);
    const heading = title.trim().toUpperCase();
    const sub = subtitle.trim();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = textColor;
    let y = height - pad;
    if (sub) {
      ctx.font = `600 ${subtitleSize}px system-ui, sans-serif`;
      const subLines = wrapLines(ctx, sub, maxWidth).slice(-2);
      for (let i = subLines.length - 1; i >= 0; i -= 1) {
        ctx.fillText(subLines[i], pad, y);
        y -= Math.round(subtitleSize * 1.25);
      }
      y -= Math.round(subtitleSize * 0.35);
    }
    if (heading) {
      ctx.font = `800 ${titleSize}px system-ui, sans-serif`;
      const lines = wrapLines(ctx, heading, maxWidth).slice(-3);
      for (let i = lines.length - 1; i >= 0; i -= 1) {
        ctx.fillText(lines[i], pad, y - titleSize * 0.15);
        y -= Math.round(titleSize * 1.05);
      }
    }
    return canvas;
  };

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${presetId}:${title}:${subtitle}:${overlay}:${textColor}:${format}:${quality}`;

  useEffect(() => {
    if (!source || !previewRef.current) return;
    try {
      const rendered = render();
      if (!rendered) return;
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces render errors.
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, presetId, title, subtitle, overlay, textColor]);

  const exportImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = render();
      if (!canvas) throw new Error("Could not render this thumbnail.");
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-thumbnail.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(err instanceof Error && err.message ? err.message : "Could not export this thumbnail.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <CreatorShell error={error} decoding={decoding} busy={busy} runError={runError}>
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept={IMAGE_ACCEPT}
        title="Drop a photo to design a thumbnail"
        hint="1280×720 · 1080×1080 · 1080×1920 · title overlay · local only"
        compact={Boolean(source) || decoding}
      />
      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">{source.file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">{source.width}×{source.height}px · {formatBytes(source.file.size)}</div>
            </div>
            <button type="button" onClick={() => { clear(); setResult(null); setRunError(null); }} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <div className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            <div className="sm:col-span-2">
              <label htmlFor={`${slug}-preset`} className={labelClass}>Thumbnail size</label>
              <select id={`${slug}-preset`} value={presetId} onChange={(e) => setPresetId(e.target.value)} className={`${selectClass} mt-1.5`}>
                {THUMBNAIL_PRESETS.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${slug}-title`} className={labelClass}>Title</label>
              <input id={`${slug}-title`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short bold headline" className={`${inputClass} mt-1.5`} />
            </div>
            <div>
              <label htmlFor={`${slug}-subtitle`} className={labelClass}>Subtitle (optional)</label>
              <input id={`${slug}-subtitle`} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Supporting line" className={`${inputClass} mt-1.5`} />
            </div>
            <div>
              <label htmlFor={`${slug}-overlay`} className={labelClass}>Dark overlay ({overlay}%)</label>
              <input id={`${slug}-overlay`} type="range" min={0} max={85} value={overlay} onChange={(e) => setOverlay(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)]" />
            </div>
            <div>
              <label htmlFor={`${slug}-text`} className={labelClass}>Text color</label>
              <input id={`${slug}-text`} type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="mt-2 h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1" />
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Live preview · {preset.width}×{preset.height}px</div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <canvas ref={previewRef} aria-label="Thumbnail preview" className="max-h-72 max-w-full rounded-lg" />
              </div>
            </div>
            <div className={`${cardClass} flex flex-col justify-between gap-3`}>
              <div className="grid gap-3">
                <div>
                  <label htmlFor={`${slug}-format`} className={labelClass}>Output format</label>
                  <select id={`${slug}-format`} value={format} onChange={(e) => setFormat(e.target.value as RasterOut)} className={`${selectClass} mt-1.5`}>
                    <option value="jpg">JPG</option>
                    <option value="png">PNG</option>
                    <option value="webp">WebP</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${slug}-quality`} className={labelClass}>Quality ({Math.round(quality * 100)}%)</label>
                  <input id={`${slug}-quality`} type="range" min={0.5} max={1} step={0.05} value={quality} disabled={format === "png"} onChange={(e) => setQuality(Number(e.target.value))} className="mt-3 w-full accent-[var(--accent-primary)] disabled:opacity-40" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => void exportImage()} disabled={busy} className={primaryButton}>
                  <ImageDown className="size-3.5" aria-hidden="true" />
                  <span>{busy ? "Exporting…" : "Export thumbnail"}</span>
                </button>
                {result && result.sig === currentSig && (
                  <DownloadResult blob={result.blob} fileName={result.fileName} label={`Download · ${formatBytes(result.blob.size)}`} />
                )}
              </div>
            </div>
          </div>
          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-2`}>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Exported file · {formatBytes(result.blob.size)}</div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Exported thumbnail preview" />
              </div>
            </div>
          )}
        </>
      )}
    </CreatorShell>
  );
}
