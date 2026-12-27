"use client";

import { useState } from "react";
import { Check, Copy, Download, RefreshCw, Trash2 } from "lucide-react";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  BlobImage,
  ErrorAlert,
  cardClass,
  labelClass,
  primaryButton,
  secondaryButton,
  useDecodedSource,
} from "@/components/tools/image/ImageStudioKit";
import { FAVICON_SIZES } from "@/lib/engines/imageStudio";
import { buildIcoFromPngEntries } from "@/lib/engines/phase2Batch4";
import { rgbaToCanvas } from "@/lib/imageCodecClient";
import { canvasToBlob, downloadBlob, formatBytes } from "@/lib/image";

interface GeneratedIcon {
  size: number;
  fileName: string;
  blob: Blob;
}

function fileNameForSize(size: number): string {
  if (size === 180) return "apple-touch-icon.png";
  if (size === 192) return "android-chrome-192x192.png";
  if (size === 512) return "android-chrome-512x512.png";
  return `favicon-${size}x${size}.png`;
}

const ICO_SIZES = [16, 32, 48, 64, 128, 256];

export function FaviconSizesTool({ slug }: ToolComponentProps) {
  const [fillWhite, setFillWhite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [icons, setIcons] = useState<GeneratedIcon[]>([]);
  const [icoBlob, setIcoBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const { source, busy: decoding, error, acceptFiles, clear } =
    useDecodedSource(slug);

  const generate = async () => {
    if (!source) return;
    setBusy(true);
    setRunError(null);
    setIcons([]);
    setIcoBlob(null);
    try {
      const background = fillWhite ? "#ffffff" : undefined;
      const sourceCanvas = rgbaToCanvas(source);
      const generated: GeneratedIcon[] = [];
      const icoEntries: Array<{ size: number; pngBytes: Uint8Array }> = [];

      for (const size of FAVICON_SIZES) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
        if (background) {
          ctx.fillStyle = background;
          ctx.fillRect(0, 0, size, size);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        // Center-crop a square from the source so icons never stretch.
        const side = Math.min(source.width, source.height);
        const sx = Math.floor((source.width - side) / 2);
        const sy = Math.floor((source.height - side) / 2);
        ctx.drawImage(sourceCanvas, sx, sy, side, side, 0, 0, size, size);
        const blob = await canvasToBlob(canvas, "image/png");
        generated.push({ size, fileName: fileNameForSize(size), blob });
        if (ICO_SIZES.includes(size)) {
          icoEntries.push({
            size,
            pngBytes: new Uint8Array(await blob.arrayBuffer()),
          });
        }
      }
      setIcons(generated);
      const icoBytes = buildIcoFromPngEntries(icoEntries);
      const copy = new Uint8Array(icoBytes.length);
      copy.set(icoBytes);
      setIcoBlob(new Blob([copy.buffer], { type: "image/x-icon" }));
    } catch (err) {
      setRunError(
        err instanceof Error && err.message
          ? err.message
          : "Could not generate favicon sizes."
      );
    } finally {
      setBusy(false);
    }
  };

  const htmlSnippet = `<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="icon" type="image/png" sizes="192x192" href="/android-chrome-192x192.png" />
<link rel="icon" type="image/png" sizes="512x512" href="/android-chrome-512x512.png" />`;

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(htmlSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setRunError("Clipboard access is unavailable. Select and copy the snippet manually.");
    }
  };

  const downloadAll = () => {
    icons.forEach((icon, index) => {
      window.setTimeout(() => downloadBlob(icon.blob, icon.fileName), index * 180);
    });
    if (icoBlob) {
      window.setTimeout(() => downloadBlob(icoBlob, "favicon.ico"), icons.length * 180);
    }
  };

  const clearAll = () => {
    clear();
    setIcons([]);
    setIcoBlob(null);
    setRunError(null);
    setCopied(false);
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,image/tiff,.png,.jpg,.jpeg,.webp,.avif,.bmp,.tif,.tiff"
        title="Drop a square logo or image to generate every favicon size"
        hint="16–512 px PNG icons + multi-size favicon.ico · generated locally"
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

          <div className={`${cardClass} space-y-3`}>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={fillWhite}
                onChange={(event) => setFillWhite(event.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              Fill transparent areas with white (useful for dark logos)
            </label>
            <p className={labelClass}>
              Sizes: {FAVICON_SIZES.join(", ")} px PNG plus a favicon.ico with{" "}
              {ICO_SIZES.join(", ")} px entries. Artwork is center-cropped to a
              square.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void generate()}
                disabled={busy}
                className={primaryButton}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>{busy ? "Generating…" : "Generate favicon set"}</span>
              </button>
              {icons.length > 0 && (
                <button type="button" onClick={downloadAll} className={secondaryButton}>
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>Download all {icons.length + (icoBlob ? 1 : 0)} files</span>
                </button>
              )}
            </div>
          </div>

          {icons.length > 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {icons.map((icon) => (
                  <div key={icon.size} className={`${cardClass} space-y-2`}>
                    <div className="flex items-center gap-3">
                      <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
                        <BlobImage
                          blob={icon.blob}
                          alt={`${icon.size} pixel favicon`}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-mono text-xs text-[var(--text-primary)]">
                          {icon.fileName}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {icon.size}×{icon.size} · {formatBytes(icon.blob.size)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(icon.blob, icon.fileName)}
                      className={secondaryButton}
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      <span>Download {icon.size}px</span>
                    </button>
                  </div>
                ))}
                {icoBlob && (
                  <div className={`${cardClass} space-y-2`}>
                    <div className="text-xs font-medium text-[var(--text-primary)]">
                      favicon.ico
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {ICO_SIZES.join(" / ")} px · {formatBytes(icoBlob.size)}
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(icoBlob, "favicon.ico")}
                      className={primaryButton}
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      <span>Download favicon.ico</span>
                    </button>
                  </div>
                )}
              </div>

              <div className={`${cardClass} space-y-2`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={labelClass}>HTML head snippet</span>
                  <button
                    type="button"
                    onClick={() => void copySnippet()}
                    className={secondaryButton}
                  >
                    {copied ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <textarea
                  readOnly
                  aria-label="Favicon HTML snippet"
                  value={htmlSnippet}
                  rows={6}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]"
                />
              </div>
            </>
          )}
        </>
      )}

      {!source && !decoding && (
        <div className={cardClass}>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Generate a full favicon bundle from one square logo: favicon.ico plus
            16, 24, 32, 48, 64, 96, 128, 180, 192, 256 and 512 px PNG icons with
            Apple and Android filenames. Everything is rendered locally in your
            browser.
          </p>
        </div>
      )}
    </div>
  );
}
