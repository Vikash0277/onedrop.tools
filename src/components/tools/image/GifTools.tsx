"use client";

import { useState } from "react";
import { Film, RefreshCw, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
  BusyLabel,
  DownloadResult,
  ErrorAlert,
  cardClass,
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

function useGifSource() {
  const [file, setFile] = useState<File | null>(null);
  const [animation, setAnimation] = useState<GifAnimation | null>(null);
  const [decoding, setDecoding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setError(null);
    setAnimation(null);
    const isGif =
      next.type === "image/gif" || next.name.toLowerCase().endsWith(".gif");
    if (!isGif) {
      setError("Choose an animated or static GIF file (.gif).");
      return;
    }
    setFile(next);
    setDecoding(true);
    try {
      const bytes = new Uint8Array(await next.arrayBuffer());
      setAnimation(decodeGifAnimation(bytes, 240));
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

  const reset = () => {
    setFile(null);
    setAnimation(null);
    setError(null);
  };

  return { file, animation, decoding, error, handleFiles, reset };
}

export function ReverseGifTool() {
  const { file, animation, decoding, error, handleFiles, reset } =
    useGifSource();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    frames: number;
  } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const reverse = async () => {
    if (!animation || !file) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      if (animation.frames.length < 2) {
        throw new Error("This GIF has only one frame, so there is nothing to reverse.");
      }
      const frames = [...animation.frames].reverse();
      const bytes = encodeGifAnimation({
        width: animation.width,
        height: animation.height,
        frames,
      });
      const copy = new Uint8Array(bytes.length);
      copy.set(bytes);
      setResult({
        blob: new Blob([copy.buffer], { type: "image/gif" }),
        fileName: `${safeBaseName(file.name)}-reversed.gif`,
        frames: frames.length,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not reverse this GIF."
      );
    } finally {
      setBusy(false);
    }
  };

  const activeError = error ?? runError;

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => {
          setResult(null);
          setRunError(null);
          void handleFiles(files);
        }}
        accept="image/gif,.gif"
        title="Drop a GIF to reverse its frames"
        hint="GIF in · reversed GIF out · frame delays preserved · local only"
        compact={Boolean(file) || decoding}
      />
      {activeError && <ErrorAlert message={activeError} />}
      {decoding && <BusyLabel text="Decoding GIF frames in your browser…" />}

      {animation && file && (
        <>
          <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {animation.width}×{animation.height}px · {animation.frames.length} frames ·{" "}
                {formatBytes(file.size)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                reset();
                setResult(null);
                setRunError(null);
              }}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Original
              </div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={file} alt="Original GIF preview" />
              </div>
            </div>
            <div className={`${cardClass} flex flex-col justify-between gap-3`}>
              <label className={labelClass}>What reversal does</label>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Frames are written in reverse order while keeping each frame&apos;s
                original delay, so the animation plays backwards at the same speed.
              </p>
              <button
                type="button"
                onClick={() => void reverse()}
                disabled={busy}
                className={primaryButton}
              >
                <Film className="size-3.5" aria-hidden="true" />
                <span>{busy ? "Reversing…" : "Reverse GIF"}</span>
              </button>
            </div>
          </div>

          {result && (
            <div className={`${cardClass} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs text-[var(--text-secondary)]">
                  Reversed GIF · {result.frames} frames · {formatBytes(result.blob.size)}
                </div>
                <div className="flex flex-wrap gap-2">
                  <DownloadResult blob={result.blob} fileName={result.fileName} />
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className={secondaryButton}
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Reversed GIF preview" />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function SpeedUpGifTool(props: ToolComponentProps) {
  const { file, animation, decoding, error, handleFiles, reset } =
    useGifSource();
  const [factor, setFactor] = useState(2);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    frames: number;
    factor: number;
  } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const speedUp = async () => {
    if (!animation || !file) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const safeFactor = Math.max(1.1, Math.min(20, factor));
      const frames = animation.frames.map((frame) => ({
        data: frame.data,
        delayCs: Math.max(2, Math.round(frame.delayCs / safeFactor)),
      }));
      const bytes = encodeGifAnimation({
        width: animation.width,
        height: animation.height,
        frames,
      });
      const copy = new Uint8Array(bytes.length);
      copy.set(bytes);
      setResult({
        blob: new Blob([copy.buffer], { type: "image/gif" }),
        fileName: `${safeBaseName(file.name)}-${safeFactor}x.gif`,
        frames: frames.length,
        factor: safeFactor,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not speed up this GIF."
      );
    } finally {
      setBusy(false);
    }
  };

  const activeError = error ?? runError;

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => {
          setResult(null);
          setRunError(null);
          void handleFiles(files);
        }}
        accept="image/gif,.gif"
        title="Drop a GIF to speed up playback"
        hint="GIF in · faster GIF out · local only"
        compact={Boolean(file) || decoding}
      />
      {activeError && <ErrorAlert message={activeError} />}
      {decoding && <BusyLabel text="Decoding GIF frames in your browser…" />}

      {animation && file && (
        <>
          <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {animation.width}×{animation.height}px · {animation.frames.length} frames ·{" "}
                {formatBytes(file.size)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                reset();
                setResult(null);
                setRunError(null);
              }}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Original
              </div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={file} alt="Original GIF preview" />
              </div>
            </div>
            <div className={`${cardClass} space-y-3`}>
              <div>
                <label htmlFor={`${props.slug}-factor`} className={labelClass}>
                  Speed multiplier ({factor}x)
                </label>
                <input
                  id={`${props.slug}-factor`}
                  type="range"
                  min={1.5}
                  max={8}
                  step={0.5}
                  value={factor}
                  onChange={(event) => {
                    setFactor(Number(event.target.value));
                    setResult(null);
                  }}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Each frame delay is divided by the multiplier. The shortest
                supported GIF delay is 0.02 seconds.
              </p>
              <button
                type="button"
                onClick={() => void speedUp()}
                disabled={busy}
                className={primaryButton}
              >
                <Film className="size-3.5" aria-hidden="true" />
                <span>{busy ? "Encoding…" : `Speed up ${factor}x`}</span>
              </button>
            </div>
          </div>

          {result && (
            <div className={`${cardClass} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs text-[var(--text-secondary)]">
                  {result.factor}x GIF · {result.frames} frames · {formatBytes(result.blob.size)}
                </div>
                <div className="flex flex-wrap gap-2">
                  <DownloadResult blob={result.blob} fileName={result.fileName} />
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className={secondaryButton}
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Sped-up GIF preview" />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
