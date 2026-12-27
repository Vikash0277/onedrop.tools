"use client";

import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw, Trash2 } from "lucide-react";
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
} from "@/components/tools/image/ImageStudioKit";
import {
  decodeImageFile,
  encodeCanvasToBlob,
  rgbaToCanvas,
} from "@/lib/imageCodecClient";
import { computeCoverRect } from "@/lib/engines/imageStudio";
import { formatBytes, safeBaseName } from "@/lib/image";
import type { RgbaImage } from "@/lib/engines/imageCodec";

interface SliderImage {
  file: File;
  image: RgbaImage;
}

function renderComposite(
  before: RgbaImage,
  after: RgbaImage,
  splitPercent: number
): HTMLCanvasElement {
  const width = Math.max(before.width, after.width);
  const height = Math.max(before.height, after.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  const drawCover = (source: RgbaImage, clipWidth: number, fromRight = false) => {
    const sourceCanvas = rgbaToCanvas(source);
    const rect = computeCoverRect(source.width, source.height, width, height);
    ctx.save();
    if (fromRight) {
      ctx.beginPath();
      ctx.rect(width - clipWidth, 0, clipWidth, height);
    } else {
      ctx.beginPath();
      ctx.rect(0, 0, clipWidth, height);
    }
    ctx.clip();
    ctx.drawImage(sourceCanvas, rect.x, rect.y, rect.width, rect.height);
    ctx.restore();
  };
  const splitX = Math.round((Math.min(100, Math.max(0, splitPercent)) / 100) * width);
  drawCover(before, splitX, false);
  drawCover(after, width - splitX, true);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(Math.max(0, splitX - 1), 0, 2, height);
  return canvas;
}

export function ImageComparisonSlider({ slug }: ToolComponentProps) {
  const [images, setImages] = useState<SliderImage[]>([]);
  const [split, setSplit] = useState(50);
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
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setError(null);
    setRunError(null);
    setResult(null);
    setDecoding(true);
    try {
      const decoded = await Promise.all(
        files.slice(0, 2).map(async (file, index) => ({
          file,
          image: await decodeImageFile(file),
          key: `${file.name}-${file.size}-${Date.now()}-${index}`,
        }))
      );
      setImages((prev) => {
        const next = [...prev, ...decoded.map(({ file, image }) => ({ file, image }))];
        return next.slice(-2);
      });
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

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (!draggingRef.current || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const percent = ((event.clientX - rect.left) / rect.width) * 100;
      setSplit(Math.min(100, Math.max(0, percent)));
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const currentSig = `${images[0]?.file.name ?? ""}:${images[1]?.file.name ?? ""}:${images[0]?.file.size ?? 0}:${images[1]?.file.size ?? 0}:${split.toFixed(1)}`;

  useEffect(() => {
    if (!previewRef.current || images.length < 2) return;
    try {
      const rendered = renderComposite(images[0].image, images[1].image, split);
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces a detailed error.
    }
  }, [images, split]);

  const exportSnapshot = async () => {
    if (images.length < 2) {
      setRunError("Add a before image and an after image first.");
      return;
    }
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = renderComposite(images[0].image, images[1].image, split);
      const blob = await encodeCanvasToBlob(canvas, "png");
      setResult({
        blob,
        fileName: `${safeBaseName(images[0].file.name)}-comparison.png`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not export the comparison."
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
        title="Drop the before and after images"
        hint="First image = before · second image = after · compared locally"
        compact={images.length > 0 || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding images in your browser…
        </div>
      )}

      {images.length > 0 && (
        <>
          <div className={`${cardClass} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {images.length === 1
                  ? "Add a second image to compare"
                  : "Before and after loaded · drag the divider"}
              </div>
              <button
                type="button"
                onClick={() => {
                  setImages([]);
                  setResult(null);
                  setError(null);
                  setRunError(null);
                }}
                className={secondaryButton}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {images.map((item, index) => (
                <li
                  key={`${item.file.name}-${index}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2"
                >
                  <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {index === 0 ? "Before" : "After"} · {item.file.name}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    {item.image.width}×{item.image.height}px ·{" "}
                    {formatBytes(item.file.size)}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {images.length >= 2 && (
            <>
              <div className={`${cardClass} space-y-3`}>
                <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                  <span>Live comparison</span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {Math.round(split)}% before
                  </span>
                </div>
                <div
                  ref={stageRef}
                  className="relative flex min-h-40 cursor-ew-resize touch-none select-none items-center justify-center overflow-hidden rounded-xl bg-[var(--bg-card)] p-3"
                  onPointerDown={(event) => {
                    draggingRef.current = true;
                    if (!stageRef.current) return;
                    const rect = stageRef.current.getBoundingClientRect();
                    if (rect.width > 0) {
                      setSplit(
                        Math.min(
                          100,
                          Math.max(
                            0,
                            ((event.clientX - rect.left) / rect.width) * 100
                          )
                        )
                      );
                    }
                  }}
                >
                  <canvas
                    ref={previewRef}
                    aria-label="Before and after comparison preview"
                    className="pointer-events-none max-h-96 max-w-full rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-split`} className={labelClass}>
                    Divider position ({Math.round(split)}%)
                  </label>
                  <input
                    id={`${slug}-split`}
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(split)}
                    onChange={(event) => setSplit(Number(event.target.value))}
                    className="mt-2 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void exportSnapshot()}
                  disabled={busy}
                  className={primaryButton}
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{busy ? "Exporting…" : "Export comparison PNG"}</span>
                </button>
                {result && result.sig === currentSig && (
                  <DownloadResult
                    blob={result.blob}
                    fileName={result.fileName}
                    label={`Download PNG · ${formatBytes(result.blob.size)}`}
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
                    Exported snapshot · {formatBytes(result.blob.size)}
                  </div>
                  <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                    <BlobImage blob={result.blob} alt="Exported comparison snapshot" />
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {images.length === 0 && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Compare an original photo with an edited version: drop the before
            image first and the after image second, then drag the divider or use
            the slider. Both images are decoded in your browser and never
            uploaded.
          </p>
        </div>
      )}
    </div>
  );
}
