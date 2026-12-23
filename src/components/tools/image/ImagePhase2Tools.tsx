"use client";

import { useMemo, useState } from "react";
import { Download, Film, RefreshCw, Trash2 } from "lucide-react";
import { GifReader, GifWriter } from "omggif";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageFile,
  safeBaseName,
} from "@/lib/image";
import {
  SOCIAL_IMAGE_PRESETS,
  buildIcoFromPngEntries,
  buildRgb332Palette,
  pixelsToAsciiArt,
  quantizeRgbaRgb332,
} from "@/lib/engines/phase2Batch4";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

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

export function GifMaker() {
  const [files, setFiles] = useState<File[]>([]);
  const [delayMs, setDelayMs] = useState(500);
  const [maxWidth, setMaxWidth] = useState(480);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const acceptFiles = (incoming: File[]) => {
    setError(null);
    setFiles((prev) => [...prev, ...incoming]);
  };

  const buildGif = async () => {
    if (files.length < 2) {
      setError("Add at least 2 images to build an animated GIF.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const loaded = await Promise.all(files.map((f) => loadImageFile(f)));
      const first = loaded[0];
      const w = Math.min(maxWidth, first.width);
      const h = Math.max(1, Math.round((first.height / first.width) * w));
      const palette = buildRgb332Palette();
      const bytes = new Uint8Array(w * h * loaded.length + 4096);
      const writer = new GifWriter(bytes, w, h, { loop: 0, palette });
      const delayCs = Math.max(2, Math.round(delayMs / 10));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D unavailable.");

      for (const item of loaded) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(item.image, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const indexed = quantizeRgbaRgb332(imgData.data, w * h);
        writer.addFrame(0, 0, w, h, Array.from(indexed), { delay: delayCs });
        URL.revokeObjectURL(item.url);
      }

      const outSize = writer.end();
      const blob = new Blob([bytes.slice(0, outSize)], { type: "image/gif" });
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResultBlob(blob);
      setResultUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create GIF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        multiple
        onFiles={acceptFiles}
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        title="Drop 2 or more images to animate as a GIF"
        hint="PNG · JPG · WebP · rendered locally in your browser"
        compact={files.length > 0}
      />
      {error && <ErrorAlert message={error} />}

      {files.length > 0 && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
            <div className="space-y-1.5">
              <label htmlFor="gif-delay" className={labelClass}>Frame delay: {delayMs} ms</label>
              <input id="gif-delay" type="range" min={100} max={2000} step={50} value={delayMs} onChange={(e) => setDelayMs(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="gif-width" className={labelClass}>Max width (px)</label>
              <input id="gif-width" type="number" min={120} max={1000} value={maxWidth} onChange={(e) => setMaxWidth(Math.max(120, Math.min(1000, Number(e.target.value) || 480)))} className={inputClass} />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => void buildGif()} disabled={busy} className={primaryButton}>
                <Film className="size-3.5" aria-hidden="true" />
                {busy ? "Encoding…" : `Create GIF (${files.length})`}
              </button>
              <button type="button" onClick={() => { setFiles([]); setResultBlob(null); setResultUrl(null); }} className={secondaryButton}>
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          {resultUrl && resultBlob && (
            <div className={`${cardClass} space-y-3`}>
              <div className="flex items-center justify-between">
                <span className={labelClass}>Animated GIF ({formatBytes(resultBlob.size)})</span>
                <button type="button" onClick={() => downloadBlob(resultBlob, "animated.gif")} className={primaryButton}>
                  <Download className="size-3.5" aria-hidden="true" />
                  Download GIF
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resultUrl} alt="Generated animated GIF" className="max-h-72 rounded-lg" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SplitGifFrames() {
  const [frames, setFrames] = useState<Array<{ index: number; blob: Blob; url: string }>>([]);
  const [fileName, setFileName] = useState("animation");
  const [error, setError] = useState<string | null>(null);

  const acceptFiles = async (incoming: File[]) => {
    const file = incoming[0];
    if (!file) return;
    setError(null);
    setFileName(safeBaseName(file.name));
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const reader = new GifReader(buf);
      const count = reader.numFrames();
      if (count === 0) throw new Error("No frames found in this GIF.");

      const canvas = document.createElement("canvas");
      canvas.width = reader.width;
      canvas.height = reader.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D unavailable.");
      const rgba = new Uint8ClampedArray(reader.width * reader.height * 4);

      const nextFrames: Array<{ index: number; blob: Blob; url: string }> = [];
      for (let i = 0; i < Math.min(count, 60); i += 1) {
        reader.decodeAndBlitFrameRGBA(i, rgba);
        ctx.putImageData(new ImageData(rgba, reader.width, reader.height), 0, 0);
        const blob = await canvasToBlob(canvas, "image/png");
        nextFrames.push({ index: i + 1, blob, url: URL.createObjectURL(blob) });
      }
      setFrames(nextFrames);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decode this GIF file.");
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => void acceptFiles(f)}
        accept="image/gif,.gif"
        title="Drop an animated GIF to extract every frame as PNG"
        hint="GIF · up to 60 frames decoded locally in your browser"
        compact={frames.length > 0}
      />
      {error && <ErrorAlert message={error} />}
      {frames.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {frames.map((frame) => (
            <div key={frame.index} className={`${cardClass} space-y-2`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={frame.url} alt={`Frame ${frame.index}`} className="h-32 w-full rounded-lg object-contain" />
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--text-muted)]">#{frame.index}</span>
                <button
                  type="button"
                  onClick={() => downloadBlob(frame.blob, `${fileName}-frame-${frame.index}.png`)}
                  className={secondaryButton}
                >
                  <Download className="size-3" aria-hidden="true" />
                  PNG
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ImageToAsciiArt() {
  const [cols, setCols] = useState(80);
  const [invert, setInvert] = useState(false);
  const [ascii, setAscii] = useState("");
  const [error, setError] = useState<string | null>(null);

  const acceptFiles = async (incoming: File[]) => {
    const file = incoming[0];
    if (!file) return;
    setError(null);
    try {
      const loaded = await loadImageFile(file);
      const w = cols;
      const h = Math.max(1, Math.round((loaded.height / loaded.width) * w * 0.5));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D unavailable.");
      ctx.drawImage(loaded.image, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      setAscii(pixelsToAsciiArt(data.data, w, h, invert));
      URL.revokeObjectURL(loaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read image.");
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => void acceptFiles(f)}
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        title="Drop an image to convert to ASCII art"
        hint="PNG · JPG · WebP · mapped locally to monochrome characters"
        compact={Boolean(ascii)}
      />
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium text-[var(--text-secondary)]">
          Width: {cols} chars
          <input type="range" min={40} max={140} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="ml-2 accent-[var(--accent-primary)]" />
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input type="checkbox" checked={invert} onChange={(e) => setInvert(e.target.checked)} />
          <span>Invert brightness</span>
        </label>
        <div className="ml-auto">
          <ResultActions value={ascii} fileName="ascii-art.txt" mimeType="text/plain" />
        </div>
      </div>
      <pre className={`${cardClass} max-h-96 overflow-auto font-mono text-[10px] leading-[1.05] text-[var(--text-primary)]`}>
        {ascii || "Drop an image above to generate ASCII art."}
      </pre>
    </div>
  );
}

export function SocialMediaImageResizer() {
  const [presetId, setPresetId] = useState<string>(SOCIAL_IMAGE_PRESETS[0].id);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const preset = useMemo(
    () => SOCIAL_IMAGE_PRESETS.find((p) => p.id === presetId) ?? SOCIAL_IMAGE_PRESETS[0],
    [presetId]
  );

  const exportResized = async () => {
    if (!file) return;
    setError(null);
    try {
      const loaded = await loadImageFile(file);
      const canvas = document.createElement("canvas");
      canvas.width = preset.width;
      canvas.height = preset.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D unavailable.");
      const scale = Math.max(preset.width / loaded.width, preset.height / loaded.height);
      const dw = loaded.width * scale;
      const dh = loaded.height * scale;
      ctx.drawImage(loaded.image, (preset.width - dw) / 2, (preset.height - dh) / 2, dw, dh);
      const blob = await canvasToBlob(canvas, "image/jpeg", 0.92);
      downloadBlob(blob, `${safeBaseName(file.name)}-${preset.id}.jpg`);
      URL.revokeObjectURL(loaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resize image.");
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => { setFile(f[0] ?? null); setError(null); }}
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        title={file ? `Selected: ${file.name}` : "Drop an image to resize for social media"}
        hint="Center-cropped to exact platform dimensions locally"
        compact={Boolean(file)}
      />
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="soc-preset" className={labelClass}>Platform preset</label>
          <select id="soc-preset" value={presetId} onChange={(e) => setPresetId(e.target.value)} className={selectClass}>
            {SOCIAL_IMAGE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </div>
        <button type="button" onClick={() => void exportResized()} disabled={!file} className={primaryButton}>
          <Download className="size-3.5" aria-hidden="true" />
          Download {preset.width}×{preset.height} JPG
        </button>
      </div>
    </div>
  );
}

export function IcoConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [sizes, setSizes] = useState<number[]>([16, 32, 48, 64]);
  const [error, setError] = useState<string | null>(null);

  const toggleSize = (s: number) => {
    setSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s].sort((a, b) => a - b)));
  };

  const convert = async () => {
    if (!file) return;
    if (sizes.length === 0) {
      setError("Select at least one icon size.");
      return;
    }
    setError(null);
    try {
      const loaded = await loadImageFile(file);
      const entries: Array<{ size: number; pngBytes: Uint8Array }> = [];
      for (const size of sizes) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D unavailable.");
        ctx.drawImage(loaded.image, 0, 0, size, size);
        const blob = await canvasToBlob(canvas, "image/png");
        entries.push({ size, pngBytes: new Uint8Array(await blob.arrayBuffer()) });
      }
      const icoBytes = buildIcoFromPngEntries(entries);
      downloadBlob(new Blob([new Uint8Array(icoBytes)], { type: "image/x-icon" }), `${safeBaseName(file.name)}.ico`);
      URL.revokeObjectURL(loaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create ICO file.");
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => { setFile(f[0] ?? null); setError(null); }}
        accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
        title={file ? `Selected: ${file.name}` : "Drop a square logo or image to convert to .ICO"}
        hint="PNG · JPG · WebP · SVG · bundles multi-resolution PNGs inside .ico"
        compact={Boolean(file)}
      />
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap items-center gap-2">
        {[16, 32, 48, 64, 128, 256].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => toggleSize(s)}
            className={sizes.includes(s) ? primaryButton : secondaryButton}
          >
            <RefreshCw className="hidden" aria-hidden="true" />
            {s}×{s}
          </button>
        ))}
        <button type="button" onClick={() => void convert()} disabled={!file} className={`${primaryButton} ml-auto`}>
          <Download className="size-3.5" aria-hidden="true" />
          Download .ICO
        </button>
      </div>
    </div>
  );
}
