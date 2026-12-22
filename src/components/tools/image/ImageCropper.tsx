"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Crop, Download, RotateCcw } from "lucide-react";
import {
  CropRect,
  ImageMime,
  LoadedImage,
  formatBytes,
  isImageMime,
  loadImageFile,
  outputFileName,
  downloadBlob,
  processImageFile,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

type AspectPreset = "free" | "1:1" | "4:3" | "16:9" | "3:2";
type HandleMode = "move" | "new" | "nw" | "ne" | "sw" | "se";

const ASPECTS: { id: AspectPreset; label: string; ratio: number | null }[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
];

interface DragState {
  mode: HandleMode;
  startX: number;
  startY: number;
  startCrop: CropRect;
}

const MIN_CROP = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function centeredCrop(
  width: number,
  height: number,
  ratio: number | null
): CropRect {
  let cropWidth = width * 0.8;
  let cropHeight = height * 0.8;

  if (ratio) {
    if (cropWidth / cropHeight > ratio) {
      cropWidth = cropHeight * ratio;
    } else {
      cropHeight = cropWidth / ratio;
    }
  }

  return {
    x: Math.round((width - cropWidth) / 2),
    y: Math.round((height - cropHeight) / 2),
    width: Math.round(cropWidth),
    height: Math.round(cropHeight),
  };
}

function constrainCrop(rect: CropRect, width: number, height: number): CropRect {
  const cropWidth = clamp(Math.round(rect.width), MIN_CROP, width);
  const cropHeight = clamp(Math.round(rect.height), MIN_CROP, height);

  return {
    x: clamp(Math.round(rect.x), 0, width - cropWidth),
    y: clamp(Math.round(rect.y), 0, height - cropHeight),
    width: cropWidth,
    height: cropHeight,
  };
}

export function ImageCropper({ pendingKey = "image-cropper" }: { pendingKey?: string } = {}) {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 0, height: 0 });
  const [aspect, setAspect] = useState<AspectPreset>("free");
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [background, setBackground] = useState("#ffffff");
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    mime: ImageMime;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const resultUrl = useRef<string | null>(null);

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
      revokeResult();
      setResult(null);

      try {
        const loaded = await loadImageFile(nextFile);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(nextFile);
        setFormat(isImageMime(nextFile.type) ? nextFile.type : "image/png");
        const ratio = ASPECTS.find((item) => item.id === aspect)?.ratio ?? null;
        setCrop(centeredCrop(loaded.width, loaded.height, ratio));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load image.");
      }
    },
    [aspect, revokeResult]
  );

  usePendingInput(pendingKey, (files) => {
    void acceptFile(files);
  });

  const applyAspect = (next: AspectPreset) => {
    setAspect(next);
    if (!source) return;
    const ratio = ASPECTS.find((item) => item.id === next)?.ratio ?? null;

    if (!ratio) return;

    const centerX = crop.x + crop.width / 2;
    const centerY = crop.y + crop.height / 2;
    let cropWidth = Math.min(source.width, crop.width);
    let cropHeight = cropWidth / ratio;

    if (cropHeight > source.height) {
      cropHeight = source.height;
      cropWidth = cropHeight * ratio;
    }

    setCrop(
      constrainCrop(
        {
          x: centerX - cropWidth / 2,
          y: centerY - cropHeight / 2,
          width: cropWidth,
          height: cropHeight,
        },
        source.width,
        source.height
      )
    );
  };

  const resetSelection = () => {
    if (!source) return;
    const ratio = ASPECTS.find((item) => item.id === aspect)?.ratio ?? null;
    setCrop(centeredCrop(source.width, source.height, ratio));
  };

  const pointFromEvent = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || !source) return { x: 0, y: 0 };

    return {
      x: clamp(((clientX - rect.left) / rect.width) * source.width, 0, source.width),
      y: clamp(((clientY - rect.top) / rect.height) * source.height, 0, source.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!source) return;
    const target = e.target as HTMLElement;
    const handle = target.dataset.handle as HandleMode | undefined;
    const point = pointFromEvent(e.clientX, e.clientY);

    const inside =
      point.x >= crop.x &&
      point.x <= crop.x + crop.width &&
      point.y >= crop.y &&
      point.y <= crop.y + crop.height;

    const mode: HandleMode = handle ?? (inside ? "move" : "new");

    dragRef.current = {
      mode,
      startX: point.x,
      startY: point.y,
      startCrop:
        mode === "new"
          ? { x: point.x, y: point.y, width: 0, height: 0 }
          : crop,
    };

    setDragging(true);
    overlayRef.current?.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !source) return;

    const point = pointFromEvent(e.clientX, e.clientY);
    const ratio = ASPECTS.find((item) => item.id === aspect)?.ratio ?? null;
    let next: CropRect;

    if (drag.mode === "move") {
      next = {
        x: clamp(
          drag.startCrop.x + (point.x - drag.startX),
          0,
          source.width - drag.startCrop.width
        ),
        y: clamp(
          drag.startCrop.y + (point.y - drag.startY),
          0,
          source.height - drag.startCrop.height
        ),
        width: drag.startCrop.width,
        height: drag.startCrop.height,
      };
    } else if (drag.mode === "new") {
      const x0 = Math.min(drag.startX, point.x);
      const y0 = Math.min(drag.startY, point.y);
      let width = Math.abs(point.x - drag.startX);
      let height = Math.abs(point.y - drag.startY);

      if (ratio) {
        if (width / Math.max(height, 1) > ratio) {
          width = height * ratio;
        } else {
          height = width / ratio;
        }
        width = Math.min(width, source.width - x0);
        height = width / ratio;
        if (y0 + height > source.height) {
          height = source.height - y0;
          width = height * ratio;
        }
      }

      next = { x: x0, y: y0, width, height };
    } else {
      let left = drag.startCrop.x;
      let top = drag.startCrop.y;
      let right = drag.startCrop.x + drag.startCrop.width;
      let bottom = drag.startCrop.y + drag.startCrop.height;

      if (drag.mode.includes("w")) {
        left = Math.min(point.x, right - MIN_CROP);
      } else {
        right = Math.max(point.x, left + MIN_CROP);
      }

      if (drag.mode.includes("n")) {
        top = Math.min(point.y, bottom - MIN_CROP);
      } else {
        bottom = Math.max(point.y, top + MIN_CROP);
      }

      let width = right - left;
      let height = bottom - top;

      if (ratio) {
        if (drag.mode.includes("w") || drag.mode.includes("e")) {
          height = width / ratio;
          if (drag.mode.includes("n")) {
            top = bottom - height;
          } else {
            bottom = top + height;
          }
        } else {
          width = height * ratio;
          if (drag.mode.includes("w")) {
            left = right - width;
          } else {
            right = left + width;
          }
        }
      }

      next = { x: left, y: top, width, height };
    }

    setCrop(constrainCrop(next, source.width, source.height));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    if (overlayRef.current?.hasPointerCapture(e.pointerId)) {
      overlayRef.current.releasePointerCapture(e.pointerId);
    }
  };

  const exportCrop = async () => {
    if (!file || !source) return;

    const rect = constrainCrop(crop, source.width, source.height);
    if (rect.width < MIN_CROP || rect.height < MIN_CROP) {
      setError("Draw a larger crop area first.");
      return;
    }

    setBusy(true);
    setError(null);
    revokeResult();

    try {
      const processed = await processImageFile(file, {
        mime: format,
        quality,
        crop: rect,
        background: format === "image/jpeg" ? background : undefined,
      });
      const url = URL.createObjectURL(processed.blob);
      resultUrl.current = url;
      setResult({
        blob: processed.blob,
        url,
        width: processed.width,
        height: processed.height,
        mime: format,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not crop image.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    if (source) URL.revokeObjectURL(source.url);
    revokeResult();
    setSource(null);
    setFile(null);
    setResult(null);
    setError(null);
  };

  const pct = (value: number, total: number) =>
    total > 0 ? `${(value / total) * 100}%` : "0%";

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different image" : "Drop an image to crop"}
        hint="PNG · JPG · WebP · drag a region or use a preset"
        compact={Boolean(source)}
      />

      {error && (
        <p className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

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

            <div className="flex flex-wrap items-center gap-1.5">
              {ASPECTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={aspect === preset.id}
                  onClick={() => applyAspect(preset.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    aspect === preset.id
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <div
              ref={overlayRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="relative inline-block max-w-full touch-none select-none"
              style={{ cursor: dragging ? "grabbing" : "crosshair" }}
            >
              <Image
                src={source.url}
                alt="Crop preview"
                draggable={false}
                width={source.width}
                height={source.height}
                sizes="(max-width: 768px) 100vw, 80vw"
                unoptimized
                className="block h-auto max-h-[28rem] w-auto max-w-full rounded-lg"
              />

              {/* Dim everything outside the selection */}
              <div
                className="pointer-events-none absolute bg-[var(--bg-overlay)]"
                style={{
                  left: 0,
                  top: 0,
                  right: 0,
                  height: pct(crop.y, source.height),
                }}
              />
              <div
                className="pointer-events-none absolute bg-[var(--bg-overlay)]"
                style={{
                  left: 0,
                  top: pct(crop.y, source.height),
                  width: pct(crop.x, source.width),
                  height: pct(crop.height, source.height),
                }}
              />
              <div
                className="pointer-events-none absolute bg-[var(--bg-overlay)]"
                style={{
                  left: pct(crop.x + crop.width, source.width),
                  top: pct(crop.y, source.height),
                  right: 0,
                  height: pct(crop.height, source.height),
                }}
              />
              <div
                className="pointer-events-none absolute bg-[var(--bg-overlay)]"
                style={{
                  left: 0,
                  top: pct(crop.y + crop.height, source.height),
                  right: 0,
                  bottom: 0,
                }}
              />

              {/* Selection outline + rule-of-thirds guides */}
              <div
                className="pointer-events-none absolute border-2 border-[var(--output-paper)] ring-1 ring-[var(--output-ink)]"
                style={{
                  left: pct(crop.x, source.width),
                  top: pct(crop.y, source.height),
                  width: pct(crop.width, source.width),
                  height: pct(crop.height, source.height),
                }}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-[var(--output-paper)]/35" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-[var(--output-paper)]/35" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-[var(--output-paper)]/35" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-[var(--output-paper)]/35" />
              </div>

              {(["nw", "ne", "sw", "se"] as const).map((handle) => {
                const isWest = handle.includes("w");
                const isNorth = handle.includes("n");
                return (
                  <div
                    key={handle}
                    data-handle={handle}
                    className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-[var(--output-ink)] bg-[var(--output-paper)] shadow"
                    style={{
                      left: pct(
                        crop.x + (isWest ? 0 : crop.width),
                        source.width
                      ),
                      top: pct(
                        crop.y + (isNorth ? 0 : crop.height),
                        source.height
                      ),
                      cursor: `${handle}-resize`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span className="font-mono">
              x {crop.x} · y {crop.y} · {crop.width}×{crop.height}px
            </span>
            <button
              type="button"
              onClick={resetSelection}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset selection</span>
            </button>
            <button
              type="button"
              onClick={clear}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--danger)]"
            >
              Remove image
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="crop-format"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Output format
              </label>
              <select
                id="crop-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ImageMime)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="crop-quality"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id="crop-quality"
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={quality}
                disabled={format === "image/png"}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)] disabled:opacity-40"
              />
            </div>

            {format === "image/jpeg" && (
              <div>
                <label
                  htmlFor="crop-background"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  JPG background
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="crop-background"
                    type="color"
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    className="h-9 w-14 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                  />
                  <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                    {background}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void exportCrop()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <Crop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Cropping…" : "Crop & preview"}</span>
            </button>

            {result && file && (
              <button
                type="button"
                onClick={() =>
                  downloadBlob(result.blob, outputFileName(file.name, result.mime))
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Download {result.width}×{result.height} ·{" "}
                  {formatBytes(result.blob.size)}
                </span>
              </button>
            )}
          </div>

          {result && (
            <figure className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <figcaption className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Cropped result
              </figcaption>
              <Image
                src={result.url}
                alt="Cropped preview"
                width={result.width}
                height={result.height}
                sizes="(max-width: 768px) 100vw, 80vw"
                unoptimized
                className="mx-auto max-h-72 rounded-lg object-contain"
              />
            </figure>
          )}
        </>
      )}

      {!source && (
        <p className="text-[11px] text-[var(--text-muted)]">
          Drag anywhere on the image to draw a crop, then drag inside the
          selection to reposition it. Resize from any corner.
        </p>
      )}
    </div>
  );
}
