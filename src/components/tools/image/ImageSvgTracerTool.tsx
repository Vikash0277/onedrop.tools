"use client";

import { useMemo, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
  ErrorAlert,
  RgbaPreview,
  cardClass,
  labelClass,
  primaryButton,
  secondaryButton,
  useDecodedSource,
} from "@/components/tools/image/ImageStudioKit";
import { traceRgbaToSvg } from "@/lib/engines/imageCodec";
import { downloadBlob, formatBytes, safeBaseName } from "@/lib/image";

export function ImageSvgTracerTool({ slug }: ToolComponentProps) {
  const [colors, setColors] = useState(8);
  const [maxDimension, setMaxDimension] = useState(96);
  const [alphaThreshold, setAlphaThreshold] = useState(128);
  const { source, busy: decoding, error, acceptFiles, clear } =
    useDecodedSource(slug);

  const svg = useMemo(() => {
    if (!source) return "";
    return traceRgbaToSvg(source, { colors, maxDimension, alphaThreshold });
  }, [source, colors, maxDimension, alphaThreshold]);

  const blob = useMemo(() => {
    if (!svg) return null;
    return new Blob([svg], { type: "image/svg+xml" });
  }, [svg]);

  const download = () => {
    if (!blob || !source) return;
    downloadBlob(blob, `${safeBaseName(source.file.name)}-traced.svg`);
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif"
        title="Drop an image to trace into SVG"
        hint="PNG · JPG · WebP · AVIF · vector output generated locally"
        compact={Boolean(source) || decoding}
      />
      {error && <ErrorAlert message={error} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding image in your browser…
        </div>
      )}

      {source && blob && (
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
              onClick={() => clear()}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className={`${cardClass} grid gap-4 sm:grid-cols-3`}>
            <div>
              <label htmlFor={`${slug}-colors`} className={labelClass}>
                Color groups ({colors})
              </label>
              <input
                id={`${slug}-colors`}
                type="range"
                min={2}
                max={64}
                value={colors}
                onChange={(event) => setColors(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-detail`} className={labelClass}>
                Trace detail ({maxDimension}px grid)
              </label>
              <input
                id={`${slug}-detail`}
                type="range"
                min={16}
                max={256}
                step={8}
                value={maxDimension}
                onChange={(event) =>
                  setMaxDimension(Number(event.target.value))
                }
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor={`${slug}-alpha`} className={labelClass}>
                Ignore alpha below ({alphaThreshold})
              </label>
              <input
                id={`${slug}-alpha`}
                type="range"
                min={0}
                max={255}
                value={alphaThreshold}
                onChange={(event) =>
                  setAlphaThreshold(Number(event.target.value))
                }
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Raster source
              </div>
              <div className="flex min-h-40 items-center justify-center rounded-xl bg-[var(--bg-card)] p-3">
                <RgbaPreview image={source} alt="Raster image to trace" />
              </div>
            </div>
            <div className={cardClass}>
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>SVG vector preview</span>
                <span className="font-mono">{formatBytes(blob.size)}</span>
              </div>
              <div className="flex min-h-40 items-center justify-center overflow-auto rounded-xl bg-[var(--bg-card)] p-3">
                <BlobImage
                  blob={blob}
                  alt="Traced SVG preview"
                  className="max-h-72 max-w-full rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={download} className={primaryButton}>
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download SVG · {formatBytes(blob.size)}</span>
            </button>
          </div>

          <div className={cardClass}>
            <label htmlFor={`${slug}-code`} className={labelClass}>
              SVG markup preview
            </label>
            <textarea
              id={`${slug}-code`}
              readOnly
              value={svg.length > 4000 ? `${svg.slice(0, 4000)}…` : svg}
              rows={6}
              className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        </>
      )}
    </div>
  );
}
