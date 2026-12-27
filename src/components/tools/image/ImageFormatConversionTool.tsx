"use client";

import { useMemo, useState } from "react";
import { ImageDown, RotateCcw, Trash2 } from "lucide-react";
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
import { STUDIO_FORMATS } from "@/lib/engines/imageCodec";
import { CONVERSION_MATRIX } from "@/lib/engines/imageStudio";
import {
  detectSourceFormat,
  encodeRgbaToBlob,
  type SourceImageFormat,
} from "@/lib/imageCodecClient";
import { formatBytes, safeBaseName } from "@/lib/image";

const SOURCE_ACCEPT: Record<string, string> = {
  avif: ".avif,image/avif",
  bmp: ".bmp,image/bmp",
  gif: ".gif,image/gif",
  heic: ".heic,.heif,image/heic,image/heif",
  jpg: ".jpg,.jpeg,image/jpeg",
  png: ".png,image/png",
  tiff: ".tif,.tiff,image/tiff",
  webp: ".webp,image/webp",
  svg: ".svg,image/svg+xml",
};

function matchesSource(file: File, from: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (from === "jpg") {
    return /\.(jpe?g)$/.test(name) || type === "image/jpeg";
  }
  if (from === "png") {
    return name.endsWith(".png") || type === "image/png";
  }
  if (from === "webp") {
    return name.endsWith(".webp") || type === "image/webp";
  }
  if (from === "svg") {
    return name.endsWith(".svg") || type === "image/svg+xml";
  }
  return detectSourceFormat(file) === (from as SourceImageFormat);
}

export function ImageFormatConversionTool({ slug }: ToolComponentProps) {
  const spec = CONVERSION_MATRIX[slug];
  const [quality, setQuality] = useState(0.9);
  const [tiffDpi, setTiffDpi] = useState(300);
  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    sig: string;
  } | null>(null);
  const [converting, setConverting] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const { source, busy, error, setError, acceptFiles, clear } =
    useDecodedSource(slug);

  const target = spec ? STUDIO_FORMATS[spec.to] : null;
  const accepts = useMemo(() => (spec ? SOURCE_ACCEPT[spec.from] : ""), [spec]);

  if (!spec || !target) {
    return <ErrorAlert message="This converter configuration is unavailable." />;
  }

  const currentSig = `${source?.file.name ?? ""}:${source?.file.size ?? 0}:${quality}:${tiffDpi}`;

  const handleFiles = (files: File[]) => {
    setRunError(null);
    const file = files[0];
    if (!file) return;
    if (!matchesSource(file, spec.from)) {
      setError(
        `Choose a ${spec.from.toUpperCase()} file for this converter.`
      );
      return;
    }
    void acceptFiles([file]);
  };

  const convert = async () => {
    if (!source) return;
    setConverting(true);
    setRunError(null);
    setResult(null);
    try {
      const blob = await encodeRgbaToBlob(source, spec.to, {
        quality,
        tiffDpi,
      });
      setResult({
        blob,
        fileName: `${safeBaseName(source.file.name)}.${target.ext}`,
        sig: currentSig,
      });
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? `Could not convert this image: ${err.message}`
          : "Could not convert this image in your browser."
      );
    } finally {
      setConverting(false);
    }
  };

  const clearAll = () => {
    clear();
    setResult(null);
    setRunError(null);
  };

  const sourceFormat = spec.from.toUpperCase();

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={handleFiles}
        accept={accepts}
        title={`Drop a ${sourceFormat} image to convert to ${target.label}`}
        hint={`${sourceFormat} in · ${target.label} out · processed locally in your browser`}
        compact={Boolean(source) || busy}
      />

      {(error || runError) && <ErrorAlert message={(error ?? runError) as string} />}

      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {source.file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px ·{" "}
                {formatBytes(source.file.size)} · {sourceFormat}
              </div>
            </div>
            <button type="button" onClick={clearAll} className={secondaryButton}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Source preview
              </div>
              <div className="flex min-h-40 items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
                <RgbaPreview
                  image={source}
                  alt={`${sourceFormat} source preview`}
                />
              </div>
            </div>

            <div className={`${cardClass} space-y-3`}>
              {target.lossy && (
                <div>
                  <label htmlFor={`${slug}-quality`} className={labelClass}>
                    {target.label} quality ({Math.round(quality * 100)}%)
                  </label>
                  <input
                    id={`${slug}-quality`}
                    type="range"
                    min={0.4}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(event) => {
                      setQuality(Number(event.target.value));
                      setResult(null);
                    }}
                    className="mt-2 w-full accent-[var(--accent-primary)]"
                  />
                </div>
              )}
              {spec.to === "tiff" && (
                <div>
                  <label htmlFor={`${slug}-dpi`} className={labelClass}>
                    TIFF resolution (DPI)
                  </label>
                  <select
                    id={`${slug}-dpi`}
                    value={tiffDpi}
                    onChange={(event) => {
                      setTiffDpi(Number(event.target.value));
                      setResult(null);
                    }}
                    className={`${selectClass} mt-1.5`}
                  >
                    {[72, 150, 300, 600].map((dpi) => (
                      <option key={dpi} value={dpi}>
                        {dpi} DPI
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {spec.to === "ico" && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Builds a multi-resolution ICO containing 16, 32, 48, 64, 128
                  and 256 px PNG frames. Square artwork works best.
                </p>
              )}
              {spec.to === "gif" && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Writes a single-frame GIF with a compact 256-color palette.
                  Animated or photographic gradients may band slightly.
                </p>
              )}
              {spec.from === "gif" && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  GIF input is converted from the first frame at the original
                  dimensions.
                </p>
              )}
              {spec.to === "bmp" && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  BMP is saved uncompressed at 24-bit color, so the output file
                  can be larger than the source.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void convert()}
                  disabled={converting}
                  className={primaryButton}
                >
                  <ImageDown className="size-3.5" aria-hidden="true" />
                  <span>
                    {converting
                      ? "Converting…"
                      : `Convert to ${target.label}`}
                  </span>
                </button>
                <button type="button" onClick={clearAll} className={secondaryButton}>
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          </div>

          {result && result.sig === currentSig && (
            <div className={`${cardClass} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {result.fileName}
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)]">
                    {target.label} · {formatBytes(result.blob.size)} ·{" "}
                    {source.width}×{source.height}px
                  </div>
                </div>
                <DownloadResult
                  blob={result.blob}
                  fileName={result.fileName}
                  label={`Download ${target.label} · ${formatBytes(result.blob.size)}`}
                />
              </div>
              <div className="flex h-56 items-center justify-center rounded-xl bg-[var(--bg-card)] p-2">
                <BlobImage
                  blob={result.blob}
                  alt={`Converted ${target.label} preview`}
                />
              </div>
            </div>
          )}
        </>
      )}

      {busy && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding {sourceFormat} in your browser…
        </div>
      )}

      {!source && !busy && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {sourceFormat} files are decoded locally and written as{" "}
            {target.label}. Nothing is uploaded, and the converted file never
            leaves this browser tab.
          </p>
        </div>
      )}
    </div>
  );
}
