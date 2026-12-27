"use client";

import { useEffect, useRef, useState } from "react";
import { ImageDown, RefreshCw, Trash2 } from "lucide-react";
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
  decodeTiff,
  encodeTiff,
  readImageDpi,
  setJpegDpi,
  setPngDpi,
  type DpiInfo,
  type StudioFormat,
} from "@/lib/engines/imageCodec";
import {
  ASPECT_RATIO_PRESETS,
  clampNumber,
  computeContainRect,
  computeCoverRect,
  computeCropRect,
  hexWithAlpha,
} from "@/lib/engines/imageStudio";
import {
  decodeImageFile,
  encodeCanvasToBlob,
  rgbaToCanvas,
} from "@/lib/imageCodecClient";
import { usePendingInput } from "@/hooks/usePendingInput";
import { formatBytes, safeBaseName } from "@/lib/image";

type RasterOut = Extract<StudioFormat, "png" | "jpg" | "webp">;

interface TransformSettings {
  backgroundColor: string;
  padding: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  shadowOpacity: number;
  circleSize: number;
  circleTransparent: boolean;
  aspectRatioId: string;
  customRatioW: number;
  customRatioH: number;
  aspectTargetWidth: number;
  aspectMode: "cover" | "contain";
  cropRatioId: string;
  cropCustomW: number;
  cropCustomH: number;
  cropFocusX: number;
  cropFocusY: number;
  mirrorMode: "horizontal" | "vertical";
}

function ratioFromSettings(
  id: string,
  customW: number,
  customH: number
): number {
  const preset = ASPECT_RATIO_PRESETS.find((item) => item.id === id);
  if (preset) return preset.ratio;
  const w = clampNumber(customW, 0.01, 100);
  const h = clampNumber(customH, 0.01, 100);
  return w / h;
}

function renderTransform(
  source: { width: number; height: number; data: Uint8ClampedArray },
  slug: string,
  settings: TransformSettings
): HTMLCanvasElement {
  const sourceCanvas = rgbaToCanvas(source);
  const makeCanvas = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    return { canvas, ctx };
  };

  if (slug === "add-background-to-image") {
    const padding = Math.round(clampNumber(settings.padding, 0, 1000));
    const { canvas, ctx } = makeCanvas(
      source.width + padding * 2,
      source.height + padding * 2
    );
    ctx.fillStyle = settings.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sourceCanvas, padding, padding);
    return canvas;
  }

  if (slug === "add-shadow-to-image") {
    const blur = clampNumber(settings.shadowBlur, 0, 120);
    const offsetX = clampNumber(settings.shadowOffsetX, -120, 120);
    const offsetY = clampNumber(settings.shadowOffsetY, -120, 120);
    const padding = Math.ceil(blur * 2 + Math.max(Math.abs(offsetX), Math.abs(offsetY)) + 16);
    const { canvas, ctx } = makeCanvas(
      source.width + padding * 2,
      source.height + padding * 2
    );
    ctx.shadowColor = hexWithAlpha(
      settings.shadowColor,
      clampNumber(settings.shadowOpacity, 0, 100) / 100
    );
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = offsetX;
    ctx.shadowOffsetY = offsetY;
    ctx.drawImage(sourceCanvas, padding, padding);
    return canvas;
  }

  if (slug === "circle-image-cropper") {
    const size = Math.round(clampNumber(settings.circleSize, 32, 4096));
    const { canvas, ctx } = makeCanvas(size, size);
    if (!settings.circleTransparent) {
      ctx.fillStyle = settings.backgroundColor;
      ctx.fillRect(0, 0, size, size);
    }
    const crop = computeCropRect(source.width, source.height, 1, 0.5, 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(
      sourceCanvas,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      size,
      size
    );
    ctx.restore();
    return canvas;
  }

  if (slug === "image-aspect-ratio-changer") {
    const ratio = ratioFromSettings(
      settings.aspectRatioId,
      settings.customRatioW,
      settings.customRatioH
    );
    const width = Math.round(clampNumber(settings.aspectTargetWidth, 32, 8000));
    const height = Math.max(1, Math.round(width / ratio));
    const { canvas, ctx } = makeCanvas(width, height);
    ctx.fillStyle = settings.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    if (settings.aspectMode === "cover") {
      const rect = computeCoverRect(source.width, source.height, width, height);
      ctx.drawImage(sourceCanvas, rect.x, rect.y, rect.width, rect.height);
    } else {
      const rect = computeContainRect(source.width, source.height, width, height);
      ctx.drawImage(sourceCanvas, rect.x, rect.y, rect.width, rect.height);
    }
    return canvas;
  }

  if (slug === "image-cropper-by-ratio") {
    const ratio = ratioFromSettings(
      settings.cropRatioId,
      settings.cropCustomW,
      settings.cropCustomH
    );
    const crop = computeCropRect(
      source.width,
      source.height,
      ratio,
      settings.cropFocusX / 100,
      settings.cropFocusY / 100
    );
    const { canvas, ctx } = makeCanvas(crop.width, crop.height);
    ctx.drawImage(
      sourceCanvas,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      crop.width,
      crop.height
    );
    return canvas;
  }

  if (slug === "image-flip-horizontal") {
    const { canvas, ctx } = makeCanvas(source.width, source.height);
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sourceCanvas, 0, 0);
    return canvas;
  }

  if (slug === "mirror-image") {
    const { canvas, ctx } = makeCanvas(source.width, source.height);
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.save();
    if (settings.mirrorMode === "horizontal") {
      ctx.beginPath();
      ctx.rect(Math.floor(canvas.width / 2), 0, Math.ceil(canvas.width / 2), canvas.height);
      ctx.clip();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.beginPath();
      ctx.rect(0, Math.floor(canvas.height / 2), canvas.width, Math.ceil(canvas.height / 2));
      ctx.clip();
      ctx.translate(0, canvas.height);
      ctx.scale(1, -1);
    }
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.restore();
    return canvas;
  }

  const { canvas, ctx } = makeCanvas(source.width, source.height);
  ctx.drawImage(sourceCanvas, 0, 0);
  return canvas;
}

export function ImageTransformStudio({ slug }: ToolComponentProps) {
  const defaultSettings: TransformSettings = {
    backgroundColor: "#ffffff",
    padding: 40,
    shadowColor: "#1f2937",
    shadowBlur: 28,
    shadowOffsetX: 10,
    shadowOffsetY: 14,
    shadowOpacity: 45,
    circleSize: 512,
    circleTransparent: true,
    aspectRatioId: "1:1",
    customRatioW: 16,
    customRatioH: 10,
    aspectTargetWidth: 1080,
    aspectMode: "cover",
    cropRatioId: "1:1",
    cropCustomW: 4,
    cropCustomH: 5,
    cropFocusX: 50,
    cropFocusY: 50,
    mirrorMode: "horizontal",
  };
  const [settings, setSettings] = useState<TransformSettings>(defaultSettings);
  const [format, setFormat] = useState<RasterOut>(
    slug === "add-shadow-to-image" || slug === "circle-image-cropper"
      ? "png"
      : "png"
  );
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    width: number;
    height: number;
    sig: string;
  } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const { source, busy: decoding, error, acceptFiles, clear } =
    useDecodedSource(slug);

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${JSON.stringify(settings)}:${format}:${quality}`;

  useEffect(() => {
    if (!source || !previewRef.current) return;
    try {
      const rendered = renderTransform(source, slug, settings);
      const canvas = previewRef.current;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(rendered, 0, 0);
    } catch {
      // Export surfaces the error with a message.
    }
  }, [source, slug, settings]);

  const update = <K extends keyof TransformSettings>(
    key: K,
    value: TransformSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const exportImage = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const canvas = renderTransform(source, slug, settings);
      const blob = await encodeCanvasToBlob(canvas, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-${slug}.${STUDIO_FORMATS[format].ext}`,
        width: canvas.width,
        height: canvas.height,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not process this image."
      );
    } finally {
      setBusy(false);
    }
  };

  const clearAll = () => {
    clear();
    setResult(null);
    setRunError(null);
  };

  const aspectRatio = ratioFromSettings(
    settings.aspectRatioId,
    settings.customRatioW,
    settings.customRatioH
  );
  const aspectWidth = Math.round(
    clampNumber(settings.aspectTargetWidth, 32, 8000)
  );
  const aspectHeight = Math.max(1, Math.round(aspectWidth / aspectRatio));
  const cropRatio = ratioFromSettings(
    settings.cropRatioId,
    settings.cropCustomW,
    settings.cropCustomH
  );

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff"
        title="Drop an image to edit"
        hint="PNG · JPG · WebP · AVIF · processed locally in your browser"
        compact={Boolean(source) || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding image in your browser…
        </div>
      )}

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
            <button type="button" onClick={clearAll} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            {slug === "add-background-to-image" && (
              <>
                <div>
                  <label htmlFor={`${slug}-bg`} className={labelClass}>
                    Background color
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id={`${slug}-bg`}
                      type="color"
                      value={settings.backgroundColor}
                      onChange={(event) =>
                        update("backgroundColor", event.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {settings.backgroundColor}
                    </span>
                  </div>
                </div>
                <div>
                  <label htmlFor={`${slug}-padding`} className={labelClass}>
                    Padding around image ({settings.padding}px)
                  </label>
                  <input
                    id={`${slug}-padding`}
                    type="range"
                    min={0}
                    max={400}
                    value={settings.padding}
                    onChange={(event) =>
                      update("padding", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
            )}

            {slug === "add-shadow-to-image" && (
              <>
                <div>
                  <label htmlFor={`${slug}-shadow-color`} className={labelClass}>
                    Shadow color
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id={`${slug}-shadow-color`}
                      type="color"
                      value={settings.shadowColor}
                      onChange={(event) =>
                        update("shadowColor", event.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {settings.shadowColor}
                    </span>
                  </div>
                </div>
                <div>
                  <label htmlFor={`${slug}-shadow-opacity`} className={labelClass}>
                    Shadow opacity ({settings.shadowOpacity}%)
                  </label>
                  <input
                    id={`${slug}-shadow-opacity`}
                    type="range"
                    min={5}
                    max={95}
                    value={settings.shadowOpacity}
                    onChange={(event) =>
                      update("shadowOpacity", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-shadow-blur`} className={labelClass}>
                    Blur ({settings.shadowBlur}px)
                  </label>
                  <input
                    id={`${slug}-shadow-blur`}
                    type="range"
                    min={0}
                    max={100}
                    value={settings.shadowBlur}
                    onChange={(event) =>
                      update("shadowBlur", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-shadow-x`} className={labelClass}>
                    Offset X ({settings.shadowOffsetX}px)
                  </label>
                  <input
                    id={`${slug}-shadow-x`}
                    type="range"
                    min={-80}
                    max={80}
                    value={settings.shadowOffsetX}
                    onChange={(event) =>
                      update("shadowOffsetX", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-shadow-y`} className={labelClass}>
                    Offset Y ({settings.shadowOffsetY}px)
                  </label>
                  <input
                    id={`${slug}-shadow-y`}
                    type="range"
                    min={-80}
                    max={80}
                    value={settings.shadowOffsetY}
                    onChange={(event) =>
                      update("shadowOffsetY", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <p className="self-end text-[11px] text-[var(--text-muted)]">
                  Canvas expands automatically to fit the blurred shadow.
                </p>
              </>
            )}

            {slug === "circle-image-cropper" && (
              <>
                <div>
                  <label htmlFor={`${slug}-size`} className={labelClass}>
                    Output diameter (px)
                  </label>
                  <input
                    id={`${slug}-size`}
                    type="number"
                    min={32}
                    max={4096}
                    value={settings.circleSize}
                    onChange={(event) =>
                      update(
                        "circleSize",
                        Math.round(
                          clampNumber(Number(event.target.value), 32, 4096)
                        )
                      )
                    }
                    className={`${inputClass} mt-1.5`}
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-bg`} className={labelClass}>
                    Fallback background
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id={`${slug}-bg`}
                      type="color"
                      value={settings.backgroundColor}
                      onChange={(event) =>
                        update("backgroundColor", event.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {settings.backgroundColor}
                    </span>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={settings.circleTransparent}
                    onChange={(event) =>
                      update("circleTransparent", event.target.checked)
                    }
                    className="accent-[var(--accent-primary)]"
                  />
                  Keep corners transparent (PNG or WebP; JPG uses the fallback
                  color)
                </label>
              </>
            )}

            {slug === "image-aspect-ratio-changer" && (
              <>
                <div>
                  <label htmlFor={`${slug}-ratio`} className={labelClass}>
                    Aspect ratio
                  </label>
                  <select
                    id={`${slug}-ratio`}
                    value={settings.aspectRatioId}
                    onChange={(event) =>
                      update("aspectRatioId", event.target.value)
                    }
                    className={`${selectClass} mt-1.5`}
                  >
                    {ASPECT_RATIO_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                    <option value="custom">Custom ratio</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${slug}-width`} className={labelClass}>
                    Output width (px)
                  </label>
                  <input
                    id={`${slug}-width`}
                    type="number"
                    min={32}
                    max={8000}
                    value={settings.aspectTargetWidth}
                    onChange={(event) =>
                      update(
                        "aspectTargetWidth",
                        Number(event.target.value) || 1080
                      )
                    }
                    className={`${inputClass} mt-1.5`}
                  />
                </div>
                {settings.aspectRatioId === "custom" && (
                  <>
                    <div>
                      <label htmlFor={`${slug}-custom-w`} className={labelClass}>
                        Custom ratio width
                      </label>
                      <input
                        id={`${slug}-custom-w`}
                        type="number"
                        min={1}
                        max={100}
                        value={settings.customRatioW}
                        onChange={(event) =>
                          update("customRatioW", Number(event.target.value) || 1)
                        }
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${slug}-custom-h`} className={labelClass}>
                        Custom ratio height
                      </label>
                      <input
                        id={`${slug}-custom-h`}
                        type="number"
                        min={1}
                        max={100}
                        value={settings.customRatioH}
                        onChange={(event) =>
                          update("customRatioH", Number(event.target.value) || 1)
                        }
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>
                  </>
                )}
                <div>
                  <label htmlFor={`${slug}-mode`} className={labelClass}>
                    Fit mode
                  </label>
                  <select
                    id={`${slug}-mode`}
                    value={settings.aspectMode}
                    onChange={(event) =>
                      update(
                        "aspectMode",
                        event.target.value as "cover" | "contain"
                      )
                    }
                    className={`${selectClass} mt-1.5`}
                  >
                    <option value="cover">Crop to fill new ratio</option>
                    <option value="contain">Fit inside with background</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${slug}-bg`} className={labelClass}>
                    Padding background
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id={`${slug}-bg`}
                      type="color"
                      value={settings.backgroundColor}
                      onChange={(event) =>
                        update("backgroundColor", event.target.value)
                      }
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {settings.backgroundColor}
                    </span>
                  </div>
                </div>
                <div className="self-end font-mono text-xs text-[var(--text-secondary)]">
                  Output: {aspectWidth}×{aspectHeight}px
                </div>
              </>
            )}

            {slug === "image-cropper-by-ratio" && (
              <>
                <div>
                  <label htmlFor={`${slug}-ratio`} className={labelClass}>
                    Crop ratio
                  </label>
                  <select
                    id={`${slug}-ratio`}
                    value={settings.cropRatioId}
                    onChange={(event) =>
                      update("cropRatioId", event.target.value)
                    }
                    className={`${selectClass} mt-1.5`}
                  >
                    {ASPECT_RATIO_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                    <option value="custom">Custom ratio</option>
                  </select>
                </div>
                {settings.cropRatioId === "custom" && (
                  <>
                    <div>
                      <label htmlFor={`${slug}-custom-w`} className={labelClass}>
                        Custom ratio width
                      </label>
                      <input
                        id={`${slug}-custom-w`}
                        type="number"
                        min={1}
                        max={100}
                        value={settings.cropCustomW}
                        onChange={(event) =>
                          update("cropCustomW", Number(event.target.value) || 1)
                        }
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>
                    <div>
                      <label htmlFor={`${slug}-custom-h`} className={labelClass}>
                        Custom ratio height
                      </label>
                      <input
                        id={`${slug}-custom-h`}
                        type="number"
                        min={1}
                        max={100}
                        value={settings.cropCustomH}
                        onChange={(event) =>
                          update("cropCustomH", Number(event.target.value) || 1)
                        }
                        className={`${inputClass} mt-1.5`}
                      />
                    </div>
                  </>
                )}
                <div>
                  <label htmlFor={`${slug}-focus-x`} className={labelClass}>
                    Horizontal focus ({settings.cropFocusX}%)
                  </label>
                  <input
                    id={`${slug}-focus-x`}
                    type="range"
                    min={0}
                    max={100}
                    value={settings.cropFocusX}
                    onChange={(event) =>
                      update("cropFocusX", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-focus-y`} className={labelClass}>
                    Vertical focus ({settings.cropFocusY}%)
                  </label>
                  <input
                    id={`${slug}-focus-y`}
                    type="range"
                    min={0}
                    max={100}
                    value={settings.cropFocusY}
                    onChange={(event) =>
                      update("cropFocusY", Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <p className="text-[11px] text-[var(--text-muted)] sm:col-span-2">
                  Window:{" "}
                  {computeCropRect(
                    source.width,
                    source.height,
                    cropRatio,
                    settings.cropFocusX / 100,
                    settings.cropFocusY / 100
                  ).width}
                  ×
                  {computeCropRect(
                    source.width,
                    source.height,
                    cropRatio,
                    settings.cropFocusX / 100,
                    settings.cropFocusY / 100
                  ).height}
                  px
                </p>
              </>
            )}

            {slug === "mirror-image" && (
              <div className="sm:col-span-2">
                <label htmlFor={`${slug}-mirror`} className={labelClass}>
                  Mirror axis
                </label>
                <select
                  id={`${slug}-mirror`}
                  value={settings.mirrorMode}
                  onChange={(event) =>
                    update(
                      "mirrorMode",
                      event.target.value as "horizontal" | "vertical"
                    )
                  }
                  className={`${selectClass} mt-1.5 max-w-xs`}
                >
                  <option value="horizontal">Mirror left half to right</option>
                  <option value="vertical">Mirror top half to bottom</option>
                </select>
              </div>
            )}

            {slug === "image-flip-horizontal" && (
              <p className="text-xs text-[var(--text-secondary)] sm:col-span-2">
                Flips the image left to right at full resolution. Pick an output
                format and export when ready.
              </p>
            )}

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
                disabled={format === "png"}
                onChange={(event) => setQuality(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)] disabled:opacity-40"
              />
            </div>
          </div>

          <div className={cardClass}>
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Live preview</span>
              <span className="font-mono text-[var(--text-muted)]">
                {slug === "image-cropper-by-ratio"
                  ? `${computeCropRect(source.width, source.height, cropRatio, settings.cropFocusX / 100, settings.cropFocusY / 100).width}×${computeCropRect(source.width, source.height, cropRatio, settings.cropFocusX / 100, settings.cropFocusY / 100).height}px`
                  : slug === "image-aspect-ratio-changer"
                    ? `${aspectWidth}×${aspectHeight}px`
                    : `${source.width}×${source.height}px`}
              </span>
            </div>
            <div className="flex min-h-40 items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
              <canvas
                ref={previewRef}
                aria-label="Edited image preview"
                className="max-h-80 max-w-full rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void exportImage()}
              disabled={busy}
              className={primaryButton}
            >
              <ImageDown className="size-3.5" aria-hidden="true" />
              <span>
                {busy
                  ? "Exporting…"
                  : `Export ${STUDIO_FORMATS[format].label}`}
              </span>
            </button>
            {result && result.sig === currentSig && (
              <DownloadResult
                blob={result.blob}
                fileName={result.fileName}
                label={`Download ${STUDIO_FORMATS[format].label} · ${formatBytes(result.blob.size)}`}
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
                {result.width}×{result.height}px ·{" "}
                {formatBytes(result.blob.size)}
              </div>
              <div className="flex min-h-36 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage blob={result.blob} alt="Exported image preview" />
              </div>
            </div>
          )}
        </>
      )}

      {!source && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Drop an image above to preview the transformation locally. Your
            original file is never uploaded or modified.
          </p>
        </div>
      )}
    </div>
  );
}

type DpiKind = "png" | "jpg" | "tiff";

function dpiKindForFile(file: File): DpiKind | null {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (name.endsWith(".png") || type === "image/png") return "png";
  if (/\.(jpe?g)$/.test(name) || type === "image/jpeg") return "jpg";
  if (/\.tiff?$/.test(name) || type === "image/tiff") return "tiff";
  return null;
}

function toBlob(bytes: Uint8Array, mime: string): Blob {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mime });
}

export function ChangeImageDpiTool({ slug }: ToolComponentProps) {
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<DpiKind | null>(null);
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(
    null
  );
  const [currentDpi, setCurrentDpi] = useState<DpiInfo | null>(null);
  const [newDpi, setNewDpi] = useState(300);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    dpi: DpiInfo;
  } | null>(null);

  const handleFiles = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setError(null);
    setResult(null);
    const nextKind = dpiKindForFile(next);
    if (!nextKind) {
      setError("Choose a PNG, JPG or TIFF image. DPI metadata can be edited for those formats.");
      return;
    }
    setFile(next);
    setKind(nextKind);
    setLoading(true);
    try {
      const bytes = new Uint8Array(await next.arrayBuffer());
      const decoded = await decodeImageFile(next);
      setOriginalBytes(bytes);
      setDimensions({ width: decoded.width, height: decoded.height });
      setCurrentDpi(readImageDpi(bytes));
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Could not read this image: ${err.message}`
          : "Could not read this image."
      );
      setOriginalBytes(null);
    } finally {
      setLoading(false);
    }
  };

  usePendingInput(slug, (files) => {
    void handleFiles(files);
  });

  const applyDpi = async () => {
    if (!file || !kind || !originalBytes || !dimensions) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const safeDpi = clampNumber(Math.round(newDpi), 1, 1200);
      let outputBytes: Uint8Array;
      let mime: string;
      if (kind === "png") {
        outputBytes = setPngDpi(originalBytes, safeDpi);
        mime = "image/png";
      } else if (kind === "jpg") {
        outputBytes = setJpegDpi(originalBytes, safeDpi);
        mime = "image/jpeg";
      } else {
        const decoded = decodeTiff(originalBytes);
        outputBytes = encodeTiff(
          decoded.width,
          decoded.height,
          decoded.data,
          safeDpi
        );
        mime = "image/tiff";
      }
      const blob = toBlob(outputBytes, mime);
      const ext = kind === "jpg" ? "jpg" : kind;
      setResult({
        blob,
        fileName: `${safeBaseName(file.name)}-${safeDpi}dpi.${ext}`,
        dpi: readImageDpi(outputBytes),
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Could not update DPI metadata."
      );
    } finally {
      setBusy(false);
    }
  };

  const clearAll = () => {
    setFile(null);
    setKind(null);
    setOriginalBytes(null);
    setDimensions(null);
    setCurrentDpi(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void handleFiles(files)}
        accept="image/png,image/jpeg,image/tiff,.png,.jpg,.jpeg,.tif,.tiff"
        title="Drop a PNG, JPG or TIFF to change DPI"
        hint="DPI metadata updated locally · pixels stay unchanged for PNG and JPG"
        compact={Boolean(file) || loading}
      />
      {error && <ErrorAlert message={error} />}
      {loading && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Reading image metadata…
        </div>
      )}

      {file && kind && dimensions && originalBytes && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {dimensions.width}×{dimensions.height}px ·{" "}
                {formatBytes(file.size)} · {kind.toUpperCase()}
              </div>
            </div>
            <button type="button" onClick={clearAll} className={secondaryButton}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            <div>
              <div className={labelClass}>Current embedded DPI</div>
              <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                {currentDpi?.xDpi && currentDpi?.yDpi
                  ? `${currentDpi.xDpi} × ${currentDpi.yDpi} DPI`
                  : "Not set"}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                {currentDpi?.xDpi
                  ? `Source: ${currentDpi.source}`
                  : "Browsers often assume 96 DPI when metadata is missing."}
              </div>
            </div>
            <div>
              <label htmlFor={`${slug}-dpi`} className={labelClass}>
                New DPI value
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <input
                  id={`${slug}-dpi`}
                  type="number"
                  min={1}
                  max={1200}
                  value={newDpi}
                  onChange={(event) =>
                    setNewDpi(
                      Math.round(clampNumber(Number(event.target.value), 1, 1200))
                    )
                  }
                  className={`${inputClass} max-w-32`}
                />
                {[72, 96, 150, 300, 600].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewDpi(preset)}
                    className={
                      newDpi === preset ? primaryButton : secondaryButton
                    }
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:col-span-2">
              Changing DPI updates print-size metadata without resampling pixels
              (PNG and JPG). At {newDpi} DPI this image prints at{" "}
              {(dimensions.width / Math.max(1, newDpi)).toFixed(2)} ×{" "}
              {(dimensions.height / Math.max(1, newDpi)).toFixed(2)} inches.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void applyDpi()}
              disabled={busy}
              className={primaryButton}
            >
              <ImageDown className="size-3.5" aria-hidden="true" />
              <span>{busy ? "Updating…" : `Set DPI to ${newDpi}`}</span>
            </button>
            {result && (
              <DownloadResult
                blob={result.blob}
                fileName={result.fileName}
                label={`Download · ${formatBytes(result.blob.size)}`}
              />
            )}
          </div>

          {result && (
            <div className={cardClass}>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Output DPI metadata
              </div>
              <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                {result.dpi.xDpi && result.dpi.yDpi
                  ? `${result.dpi.xDpi} × ${result.dpi.yDpi} DPI`
                  : "No DPI tag read back"}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                {result.fileName} · {formatBytes(result.blob.size)}
              </div>
            </div>
          )}
        </>
      )}

      {!file && !loading && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            PNG and JPG keep their compressed pixel data intact while the pHYs
            or JFIF density tag is rewritten. TIFF files are re-saved with the
            requested print resolution. Everything happens in your browser.
          </p>
        </div>
      )}
    </div>
  );
}
