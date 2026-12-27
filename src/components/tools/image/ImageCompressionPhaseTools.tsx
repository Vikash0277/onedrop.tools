"use client";

import { useState } from "react";
import { Film, RefreshCw, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import { ImageCompressor } from "@/components/tools/image/ImageCompressor";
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
} from "@/components/tools/image/ImageStudioKit";
import {
  decodeGifAnimation,
  encodeGifAnimation,
  type GifAnimation,
} from "@/lib/engines/imageCodec";
import { formatBytes, safeBaseName } from "@/lib/image";
import { clampNumber } from "@/lib/engines/imageStudio";

export function ImageCompressionPhaseTool({ slug }: ToolComponentProps) {
  if (slug === "compress-jpg-to-50kb") {
    return (
      <ImageCompressor
        pendingKey={slug}
        defaultFormat="image/jpeg"
        formats={["image/jpeg"]}
        accept="image/jpeg,.jpg,.jpeg"
        title="Drop JPG photos to compress under 50 KB"
        hint="JPG / JPEG in · under 50 KB out · quality and size stepped automatically"
        initialQuality={0.8}
        targetKb={50}
      />
    );
  }
  if (slug === "compress-jpg-to-200kb") {
    return (
      <ImageCompressor
        pendingKey={slug}
        defaultFormat="image/jpeg"
        formats={["image/jpeg"]}
        accept="image/jpeg,.jpg,.jpeg"
        title="Drop JPG photos to compress under 200 KB"
        hint="JPG / JPEG in · under 200 KB out · processed locally"
        initialQuality={0.86}
        targetKb={200}
      />
    );
  }
  if (slug === "compress-png-to-200kb") {
    return (
      <ImageCompressor
        pendingKey={slug}
        defaultFormat="image/png"
        formats={["image/png"]}
        accept="image/png,.png"
        title="Drop PNG images to compress under 200 KB"
        hint="PNG in · under 200 KB out · transparency kept"
        initialQuality={0.85}
        targetKb={200}
      />
    );
  }
  if (slug === "compress-webp") {
    return (
      <ImageCompressor
        pendingKey={slug}
        defaultFormat="image/webp"
        formats={["image/webp"]}
        accept="image/webp,.webp"
        title="Drop WebP images to compress"
        hint="WebP in · smaller WebP out · batch supported"
        initialQuality={0.72}
      />
    );
  }
  if (slug === "compress-gif") {
    return <CompressGifTool slug={slug} />;
  }
  return null;
}

function resizeFrame(
  frame: Uint8ClampedArray,
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): Uint8ClampedArray {
  const source = document.createElement("canvas");
  source.width = srcWidth;
  source.height = srcHeight;
  const sourceCtx = source.getContext("2d");
  if (!sourceCtx) throw new Error("Canvas 2D is unavailable in this browser.");
  const sourceData = sourceCtx.createImageData(srcWidth, srcHeight);
  sourceData.data.set(frame);
  sourceCtx.putImageData(sourceData, 0, 0);

  const target = document.createElement("canvas");
  target.width = dstWidth;
  target.height = dstHeight;
  const targetCtx = target.getContext("2d");
  if (!targetCtx) throw new Error("Canvas 2D is unavailable in this browser.");
  targetCtx.imageSmoothingEnabled = true;
  targetCtx.imageSmoothingQuality = "high";
  targetCtx.drawImage(source, 0, 0, dstWidth, dstHeight);
  return targetCtx.getImageData(0, 0, dstWidth, dstHeight).data;
}

export function CompressGifTool({ slug }: ToolComponentProps) {
  const [file, setFile] = useState<File | null>(null);
  const [animation, setAnimation] = useState<GifAnimation | null>(null);
  const [maxWidth, setMaxWidth] = useState(480);
  const [frameStep, setFrameStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [decoding, setDecoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    width: number;
    height: number;
    frames: number;
  } | null>(null);

  const handleFiles = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setError(null);
    setResult(null);
    setAnimation(null);
    setFile(next);
    const isGif =
      next.type === "image/gif" || next.name.toLowerCase().endsWith(".gif");
    if (!isGif) {
      setError("Choose an animated or static GIF file (.gif).");
      return;
    }
    setDecoding(true);
    try {
      const bytes = new Uint8Array(await next.arrayBuffer());
      setAnimation(decodeGifAnimation(bytes, 120));
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Could not decode this GIF: ${err.message}`
          : "Could not decode this GIF file."
      );
    } finally {
      setDecoding(false);
    }
  };

  const compress = async () => {
    if (!animation || !file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const targetWidth = Math.max(
        16,
        Math.min(animation.width, Math.round(maxWidth))
      );
      const scale = targetWidth / animation.width;
      const targetHeight = Math.max(1, Math.round(animation.height * scale));
      const step = Math.max(1, Math.round(frameStep));
      const selected = animation.frames.filter(
        (_, index) => index % step === 0
      );
      if (selected.length === 0) throw new Error("No frames selected.");
      const frames = selected.map((frame) => ({
        data: resizeFrame(
          frame.data,
          animation.width,
          animation.height,
          targetWidth,
          targetHeight
        ),
        delayCs: Math.max(2, Math.round(frame.delayCs * step)),
      }));
      const bytes = encodeGifAnimation({
        width: targetWidth,
        height: targetHeight,
        frames,
      });
      const copy = new Uint8Array(bytes.length);
      copy.set(bytes);
      setResult({
        blob: new Blob([copy.buffer], { type: "image/gif" }),
        fileName: `${safeBaseName(file.name)}-compressed.gif`,
        width: targetWidth,
        height: targetHeight,
        frames: frames.length,
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Could not compress this GIF: ${err.message}`
          : "Could not compress this GIF."
      );
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setFile(null);
    setAnimation(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void handleFiles(files)}
        accept="image/gif,.gif"
        title="Drop a GIF to compress"
        hint="GIF in · smaller GIF out · dimensions and frames reduced locally"
        compact={Boolean(file) || decoding}
      />
      {error && <ErrorAlert message={error} />}
      {decoding && <BusyLabel text="Decoding GIF frames in your browser…" />}

      {file && animation && (
        <div className={`${cardClass} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {animation.width}×{animation.height}px ·{" "}
                {animation.frames.length} frame
                {animation.frames.length === 1 ? "" : "s"} ·{" "}
                {formatBytes(file.size)}
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${slug}-width`} className={labelClass}>
                Maximum width (px)
              </label>
              <input
                id={`${slug}-width`}
                type="number"
                min={16}
                max={1920}
                value={maxWidth}
                onChange={(event) =>
                  setMaxWidth(
                    Math.round(clampNumber(Number(event.target.value), 16, 1920))
                  )
                }
                className={`${inputClass} mt-1.5`}
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Original width: {animation.width}px. Smaller widths reduce size
                fastest.
              </p>
            </div>
            <div>
              <label htmlFor={`${slug}-step`} className={labelClass}>
                Keep every Nth frame (currently every {frameStep})
              </label>
              <input
                id={`${slug}-step`}
                type="range"
                min={1}
                max={4}
                step={1}
                value={frameStep}
                onChange={(event) => setFrameStep(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Frame delays are scaled so the animation keeps its original
                playback duration.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void compress()}
              disabled={busy}
              className={primaryButton}
            >
              <Film className="size-3.5" aria-hidden="true" />
              <span>{busy ? "Compressing…" : "Compress GIF"}</span>
            </button>
            {result && (
              <DownloadResult
                blob={result.blob}
                fileName={result.fileName}
                label={`Download GIF · ${formatBytes(result.blob.size)}`}
              />
            )}
            <button
              type="button"
              onClick={() => {
                setResult(null);
              }}
              className={secondaryButton}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Reset settings</span>
            </button>
          </div>

          {result && (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {formatBytes(file.size)} → {formatBytes(result.blob.size)} ·{" "}
                {result.width}×{result.height}px · {result.frames} frame
                {result.frames === 1 ? "" : "s"}
              </div>
              <div className="flex min-h-40 items-center justify-center">
                <BlobImage
                  blob={result.blob}
                  alt="Compressed GIF preview"
                  className="max-h-80 max-w-full rounded-lg"
                />
              </div>
            </div>
          )}

          {result && result.blob.size >= file.size && (
            <p className="text-xs text-[var(--text-muted)]">
              The re-encoded GIF is not smaller at these settings. Try a lower
              maximum width or keep every 2nd or 3rd frame.
            </p>
          )}
        </div>
      )}

      {!file && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Compress GIFs without uploading them: frame dimensions, frame count
            and palette size are reduced in your browser. The first 120 frames
            are processed, which covers most web animations.
          </p>
        </div>
      )}
    </div>
  );
}
