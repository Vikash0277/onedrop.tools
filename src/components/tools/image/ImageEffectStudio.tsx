"use client";

import { useMemo, useState } from "react";
import { ImageDown, RefreshCw, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
  DownloadResult,
  ErrorAlert,
  RgbaPreview,
  cardClass,
  labelClass,
  primaryButton,
  secondaryButton,
  selectClass,
  useDecodedSource,
} from "@/components/tools/image/ImageStudioKit";
import { STUDIO_FORMATS, type StudioFormat } from "@/lib/engines/imageCodec";
import {
  adjustPixels,
  applyPhotoFilter,
  duotonePixels,
  pixelArtPixels,
  replaceColorPixels,
  sepiaPixels,
  sharpenPixels,
  vignettePixels,
  type PhotoFilterPreset,
} from "@/lib/engines/imageCodec";
import { parseHexColor } from "@/lib/engines/imageStudio";
import { encodeRgbaToBlob } from "@/lib/imageCodecClient";
import { formatBytes, safeBaseName } from "@/lib/image";

type RasterOut = Extract<StudioFormat, "png" | "jpg" | "webp">;

const FILTER_PRESETS: Array<{ id: PhotoFilterPreset; label: string }> = [
  { id: "vivid", label: "Vivid" },
  { id: "warm", label: "Warm" },
  { id: "cool", label: "Cool" },
  { id: "fade", label: "Fade" },
  { id: "vintage", label: "Vintage" },
  { id: "drama", label: "Drama" },
  { id: "mono", label: "Mono" },
  { id: "sepia", label: "Sepia" },
];

export function ImageEffectStudio({ slug }: ToolComponentProps) {
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [targetColor, setTargetColor] = useState("#ffffff");
  const [replacementColor, setReplacementColor] = useState("#2f6f4e");
  const [tolerance, setTolerance] = useState(12);
  const [preserveShading, setPreserveShading] = useState(true);
  const [shadowColor, setShadowColor] = useState("#1b4332");
  const [highlightColor, setHighlightColor] = useState("#f8f4e3");
  const [duotoneContrast, setDuotoneContrast] = useState(0);
  const [sharpenAmount, setSharpenAmount] = useState(50);
  const [filterPreset, setFilterPreset] = useState<PhotoFilterPreset>("vivid");
  const [filterIntensity, setFilterIntensity] = useState(100);
  const [blockSize, setBlockSize] = useState(8);
  const [pixelColors, setPixelColors] = useState(16);
  const [sepiaAmount, setSepiaAmount] = useState(85);
  const [vignetteAmount, setVignetteAmount] = useState(55);
  const [vignetteRadius, setVignetteRadius] = useState(45);
  const [vignetteSoftness, setVignetteSoftness] = useState(65);
  const [format, setFormat] = useState<RasterOut>("png");
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    sig: string;
  } | null>(null);
  const { source, busy: decoding, error, acceptFiles, clear } =
    useDecodedSource(slug);

  const settingsKey = [
    brightness,
    contrast,
    saturation,
    targetColor,
    replacementColor,
    tolerance,
    preserveShading,
    shadowColor,
    highlightColor,
    duotoneContrast,
    sharpenAmount,
    filterPreset,
    filterIntensity,
    blockSize,
    pixelColors,
    sepiaAmount,
    vignetteAmount,
    vignetteRadius,
    vignetteSoftness,
  ].join("|");

  const processed = useMemo(() => {
    if (!source) return null;
    switch (slug) {
      case "black-and-white-photo":
        return {
          width: source.width,
          height: source.height,
          data: adjustPixels(source, {
            saturation: -100,
            brightness,
            contrast,
          }),
        };
      case "brightness-contrast-editor":
        return {
          width: source.width,
          height: source.height,
          data: adjustPixels(source, { brightness, contrast, saturation }),
        };
      case "color-replace-in-image": {
        const target = parseHexColor(targetColor);
        const replacement = parseHexColor(replacementColor);
        if (!target || !replacement) return source;
        return {
          width: source.width,
          height: source.height,
          data: replaceColorPixels(
            source,
            target,
            replacement,
            tolerance,
            preserveShading
          ),
        };
      }
      case "duotone-image-maker": {
        const shadow = parseHexColor(shadowColor) ?? { r: 0, g: 0, b: 0 };
        const highlight = parseHexColor(highlightColor) ?? {
          r: 255,
          g: 255,
          b: 255,
        };
        return {
          width: source.width,
          height: source.height,
          data: duotonePixels(source, shadow, highlight, duotoneContrast),
        };
      }
      case "image-sharpener":
        return {
          width: source.width,
          height: source.height,
          data: sharpenPixels(source, sharpenAmount),
        };
      case "photo-filter-editor":
        return {
          width: source.width,
          height: source.height,
          data: applyPhotoFilter(source, filterPreset, filterIntensity),
        };
      case "image-to-pixel-art":
        return {
          width: source.width,
          height: source.height,
          data: pixelArtPixels(source, blockSize, pixelColors),
        };
      case "sepia-filter":
        return {
          width: source.width,
          height: source.height,
          data: sepiaPixels(source, sepiaAmount / 100),
        };
      case "vignette-effect-editor":
        return {
          width: source.width,
          height: source.height,
          data: vignettePixels(
            source,
            vignetteAmount,
            vignetteRadius,
            vignetteSoftness
          ),
        };
      default:
        return source;
    }
  }, [
    source,
    slug,
    brightness,
    contrast,
    saturation,
    targetColor,
    replacementColor,
    tolerance,
    preserveShading,
    shadowColor,
    highlightColor,
    duotoneContrast,
    sharpenAmount,
    filterPreset,
    filterIntensity,
    blockSize,
    pixelColors,
    sepiaAmount,
    vignetteAmount,
    vignetteRadius,
    vignetteSoftness,
  ]);

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${settingsKey}:${format}:${quality}`;

  const exportImage = async () => {
    if (!processed || !source) return;
    setBusy(true);
    setRunError(null);
    setResult(null);
    try {
      const blob = await encodeRgbaToBlob(processed, format, { quality });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}-${slug}.${STUDIO_FORMATS[format].ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not export this image."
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

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif"
        title="Drop an image to edit"
        hint="PNG · JPG · WebP · AVIF · effects run locally in your browser"
        compact={Boolean(source) || decoding}
      />
      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding image in your browser…
        </div>
      )}

      {source && processed && (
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
            {slug === "black-and-white-photo" && (
              <>
                <div>
                  <label htmlFor={`${slug}-contrast`} className={labelClass}>
                    Contrast ({contrast})
                  </label>
                  <input
                    id={`${slug}-contrast`}
                    type="range"
                    min={-60}
                    max={80}
                    value={contrast}
                    onChange={(event) => setContrast(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-brightness`} className={labelClass}>
                    Brightness ({brightness})
                  </label>
                  <input
                    id={`${slug}-brightness`}
                    type="range"
                    min={-60}
                    max={60}
                    value={brightness}
                    onChange={(event) => setBrightness(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
            )}

            {slug === "brightness-contrast-editor" && (
              <>
                <div>
                  <label htmlFor={`${slug}-brightness`} className={labelClass}>
                    Brightness ({brightness})
                  </label>
                  <input
                    id={`${slug}-brightness`}
                    type="range"
                    min={-100}
                    max={100}
                    value={brightness}
                    onChange={(event) => setBrightness(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-contrast`} className={labelClass}>
                    Contrast ({contrast})
                  </label>
                  <input
                    id={`${slug}-contrast`}
                    type="range"
                    min={-100}
                    max={100}
                    value={contrast}
                    onChange={(event) => setContrast(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`${slug}-saturation`} className={labelClass}>
                    Saturation ({saturation})
                  </label>
                  <input
                    id={`${slug}-saturation`}
                    type="range"
                    min={-100}
                    max={100}
                    value={saturation}
                    onChange={(event) => setSaturation(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
            )}

            {slug === "color-replace-in-image" && (
              <>
                <div className="space-y-2">
                  <label htmlFor={`${slug}-target`} className={labelClass}>
                    Color to replace
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id={`${slug}-target`}
                      type="color"
                      value={targetColor}
                      onChange={(event) => setTargetColor(event.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {targetColor}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label htmlFor={`${slug}-replacement`} className={labelClass}>
                    Replacement color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id={`${slug}-replacement`}
                      type="color"
                      value={replacementColor}
                      onChange={(event) => setReplacementColor(event.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {replacementColor}
                    </span>
                  </div>
                </div>
                <div>
                  <label htmlFor={`${slug}-tolerance`} className={labelClass}>
                    Color tolerance ({tolerance}%)
                  </label>
                  <input
                    id={`${slug}-tolerance`}
                    type="range"
                    min={1}
                    max={45}
                    value={tolerance}
                    onChange={(event) => setTolerance(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <label className="flex items-center gap-2 self-end text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={preserveShading}
                    onChange={(event) => setPreserveShading(event.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  Preserve original light and shading
                </label>
                <div className="sm:col-span-2">
                  <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                    Click the source image to sample a color
                  </div>
                  <div className="flex min-h-32 items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
                    <RgbaPreview
                      image={source}
                      alt="Source image for color sampling"
                      onPick={(hex) => setTargetColor(hex)}
                      className="max-h-56 max-w-full"
                    />
                  </div>
                </div>
              </>
            )}

            {slug === "duotone-image-maker" && (
              <>
                <div>
                  <label htmlFor={`${slug}-shadow`} className={labelClass}>
                    Shadow color
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id={`${slug}-shadow`}
                      type="color"
                      value={shadowColor}
                      onChange={(event) => setShadowColor(event.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {shadowColor}
                    </span>
                  </div>
                </div>
                <div>
                  <label htmlFor={`${slug}-highlight`} className={labelClass}>
                    Highlight color
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      id={`${slug}-highlight`}
                      type="color"
                      value={highlightColor}
                      onChange={(event) => setHighlightColor(event.target.value)}
                      className="h-10 w-14 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
                    />
                    <span className="font-mono text-xs uppercase text-[var(--text-secondary)]">
                      {highlightColor}
                    </span>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`${slug}-contrast`} className={labelClass}>
                    Contrast boost ({duotoneContrast})
                  </label>
                  <input
                    id={`${slug}-contrast`}
                    type="range"
                    min={-40}
                    max={80}
                    value={duotoneContrast}
                    onChange={(event) =>
                      setDuotoneContrast(Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
            )}

            {slug === "image-sharpener" && (
              <div className="sm:col-span-2">
                <label htmlFor={`${slug}-amount`} className={labelClass}>
                  Sharpening amount ({sharpenAmount}%)
                </label>
                <input
                  id={`${slug}-amount`}
                  type="range"
                  min={0}
                  max={100}
                  value={sharpenAmount}
                  onChange={(event) => setSharpenAmount(Number(event.target.value))}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}

            {slug === "photo-filter-editor" && (
              <>
                <div>
                  <label htmlFor={`${slug}-preset`} className={labelClass}>
                    Filter preset
                  </label>
                  <select
                    id={`${slug}-preset`}
                    value={filterPreset}
                    onChange={(event) =>
                      setFilterPreset(event.target.value as PhotoFilterPreset)
                    }
                    className={`${selectClass} mt-1.5`}
                  >
                    {FILTER_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${slug}-intensity`} className={labelClass}>
                    Filter strength ({filterIntensity}%)
                  </label>
                  <input
                    id={`${slug}-intensity`}
                    type="range"
                    min={10}
                    max={100}
                    value={filterIntensity}
                    onChange={(event) =>
                      setFilterIntensity(Number(event.target.value))
                    }
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
            )}

            {slug === "image-to-pixel-art" && (
              <>
                <div>
                  <label htmlFor={`${slug}-block`} className={labelClass}>
                    Pixel block size ({blockSize}px)
                  </label>
                  <input
                    id={`${slug}-block`}
                    type="range"
                    min={2}
                    max={48}
                    value={blockSize}
                    onChange={(event) => setBlockSize(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-colors`} className={labelClass}>
                    Color levels ({pixelColors})
                  </label>
                  <input
                    id={`${slug}-colors`}
                    type="range"
                    min={4}
                    max={64}
                    step={4}
                    value={pixelColors}
                    onChange={(event) => setPixelColors(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
            )}

            {slug === "sepia-filter" && (
              <div className="sm:col-span-2">
                <label htmlFor={`${slug}-sepia`} className={labelClass}>
                  Sepia strength ({sepiaAmount}%)
                </label>
                <input
                  id={`${slug}-sepia`}
                  type="range"
                  min={10}
                  max={100}
                  value={sepiaAmount}
                  onChange={(event) => setSepiaAmount(Number(event.target.value))}
                  className="mt-3 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}

            {slug === "vignette-effect-editor" && (
              <>
                <div>
                  <label htmlFor={`${slug}-amount`} className={labelClass}>
                    Vignette strength ({vignetteAmount}%)
                  </label>
                  <input
                    id={`${slug}-amount`}
                    type="range"
                    min={5}
                    max={95}
                    value={vignetteAmount}
                    onChange={(event) => setVignetteAmount(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`${slug}-radius`} className={labelClass}>
                    Clear centre radius ({vignetteRadius}%)
                  </label>
                  <input
                    id={`${slug}-radius`}
                    type="range"
                    min={0}
                    max={85}
                    value={vignetteRadius}
                    onChange={(event) => setVignetteRadius(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`${slug}-softness`} className={labelClass}>
                    Edge softness ({vignetteSoftness}%)
                  </label>
                  <input
                    id={`${slug}-softness`}
                    type="range"
                    min={10}
                    max={100}
                    value={vignetteSoftness}
                    onChange={(event) => setVignetteSoftness(Number(event.target.value))}
                    className="mt-3 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              </>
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

          <div className="grid gap-4 md:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Original
              </div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <RgbaPreview image={source} alt="Original image preview" />
              </div>
            </div>
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Edited preview
              </div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <RgbaPreview
                  image={processed}
                  alt="Edited image preview"
                  className={
                    slug === "image-to-pixel-art"
                      ? "max-h-72 max-w-full [image-rendering:pixelated]"
                      : "max-h-72 max-w-full"
                  }
                />
              </div>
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
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Exported file · {formatBytes(result.blob.size)}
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
            Pick an image above to start editing. Adjustments preview instantly
            and run entirely in your browser, then export as PNG, JPG or WebP.
          </p>
        </div>
      )}
    </div>
  );
}
