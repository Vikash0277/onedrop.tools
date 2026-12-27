"use client";

import { useState } from "react";
import { Ruler, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BusyLabel,
  ErrorAlert,
  cardClass,
  secondaryButton,
} from "@/components/tools/image/ImageStudioKit";
import { readImageDpi, type DpiInfo } from "@/lib/engines/imageCodec";
import { aspectRatioLabel, formatPrintSize } from "@/lib/engines/imageCodec";
import { decodeImageFile } from "@/lib/imageCodecClient";
import { formatBytes } from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";

interface CheckerFile {
  name: string;
  type: string;
  size: number;
  width: number;
  height: number;
  dpi: DpiInfo;
}

export function ImageCheckerTool({ slug }: ToolComponentProps) {
  const [info, setInfo] = useState<CheckerFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const decoded = await decodeImageFile(file);
      setInfo({
        name: file.name,
        type: file.type || "unknown",
        size: file.size,
        width: decoded.width,
        height: decoded.height,
        dpi: readImageDpi(bytes),
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Could not inspect this file: ${err.message}`
          : "Could not inspect this image."
      );
    } finally {
      setBusy(false);
    }
  };

  usePendingInput(slug, (files) => {
    void handleFiles(files);
  });

  const isDpiTool = slug === "image-dpi-checker";
  const detectedDpi = info?.dpi.xDpi && info?.dpi.yDpi ? info.dpi.xDpi : null;
  const megapixels = info ? (info.width * info.height) / 1_000_000 : 0;
  const orientation = !info
    ? ""
    : info.width === info.height
      ? "Square"
      : info.width > info.height
        ? "Landscape"
        : "Portrait";

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void handleFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,image/gif,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff,.gif,.heic,.heif"
        title={
          isDpiTool
            ? "Drop an image to check its DPI metadata"
            : "Drop an image to check its dimensions and file size"
        }
        hint="PNG · JPG · WebP · AVIF · BMP · TIFF · GIF · inspected locally"
        compact={Boolean(info) || busy}
      />
      {error && <ErrorAlert message={error} />}
      {busy && <BusyLabel text="Reading image metadata in your browser…" />}

      {info && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {info.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {formatBytes(info.size)} · {info.type || "unknown type"}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setInfo(null);
                setError(null);
              }}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          {isDpiTool ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className={`${cardClass} sm:col-span-2 lg:col-span-1`}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Embedded DPI
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                  {info.dpi.xDpi && info.dpi.yDpi
                    ? `${info.dpi.xDpi} × ${info.dpi.yDpi}`
                    : "Not found"}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {info.dpi.xDpi
                    ? `Detected from ${info.dpi.source} metadata`
                    : "No PNG pHYs or JPEG JFIF/EXIF density tag is present"}
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Print size at embedded DPI
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {formatPrintSize(info.width, info.height, detectedDpi ?? 96)}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {detectedDpi
                    ? "Using the detected DPI value"
                    : "Assumes 96 DPI because no tag is present"}
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Print size at 300 DPI
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {formatPrintSize(info.width, info.height, 300)}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Standard photo-lab reference
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Pixel dimensions
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {info.width} × {info.height} px
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {megapixels.toFixed(2)} MP · {aspectRatioLabel(info.width, info.height)} ·{" "}
                  {orientation}
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  File size
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {formatBytes(info.size)}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {info.size.toLocaleString()} bytes
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className={`${cardClass} sm:col-span-2`}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Dimensions
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                  {info.width} × {info.height} px
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {megapixels.toFixed(2)} megapixels ·{" "}
                  {aspectRatioLabel(info.width, info.height)} aspect ratio ·{" "}
                  {orientation}
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  File size
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {formatBytes(info.size)}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {info.size.toLocaleString()} bytes
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Embedded DPI
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {info.dpi.xDpi && info.dpi.yDpi
                    ? `${info.dpi.xDpi} × ${info.dpi.yDpi}`
                    : "Not set on this format"}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  PNG, JPG and TIFF can store density metadata
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Print size at 300 DPI
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {formatPrintSize(info.width, info.height, 300)}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Useful for posters, prints and photo books
                </div>
              </div>
              <div className={cardClass}>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Total pixels
                </div>
                <div className="mt-1 font-mono text-sm text-[var(--text-primary)]">
                  {(info.width * info.height).toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Width × height pixels
                </div>
              </div>
            </div>
          )}

          <div className={cardClass}>
            <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              <Ruler className="mt-0.5 size-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
              <p>
                {isDpiTool
                  ? "DPI controls print size, not screen sharpness. To change the embedded value without resampling pixels, use the Change Image DPI tool."
                  : "Dimensions describe the pixel grid while DPI describes intended print density. Resize, crop or compress this image if you need a specific upload target."}
              </p>
            </div>
          </div>
        </>
      )}

      {!info && !busy && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {isDpiTool
              ? "Drop a PNG, JPG or TIFF to read its stored DPI tags and see the physical print size at that resolution. Files are inspected locally and never uploaded."
              : "Drop an image to see its pixel dimensions, file size, aspect ratio, megapixel count and print size at 300 DPI. Inspection runs entirely in your browser."}
          </p>
        </div>
      )}
    </div>
  );
}
