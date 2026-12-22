"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, Images, RefreshCw, Trash2, XCircle } from "lucide-react";
import { downloadBlob, formatBytes } from "@/lib/image";
import { renderPdfToImages, type RenderedPdfPage } from "@/lib/pdfRender";
import { getPdfPageCount } from "@/lib/pdfTools";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  ErrorBox,
  PdfDropzone,
  pdfCardClass,
  pdfLabelClass,
  pdfPrimaryButton,
  pdfSecondaryButton,
  readFileBytes,
} from "@/components/tools/pdf/PdfShared";

interface RenderedPage extends RenderedPdfPage {
  url: string;
}

interface PdfToImagesToolProps {
  pendingKey: string;
  mime: "image/jpeg" | "image/png";
  formatLabel: string;
  ext: "jpg" | "png";
}

function PdfToImagesTool({ pendingKey, mime, formatLabel, ext }: PdfToImagesToolProps) {
  const [source, setSource] = useState<{ file: File; bytes: Uint8Array; pageCount: number } | null>(null);
  const [scale, setScale] = useState(1.5);
  const [quality, setQuality] = useState(0.9);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<RenderedPage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const urlsRef = useRef<string[]>([]);
  const cancelRef = useRef(false);

  const revokeUrls = useCallback(() => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
  }, []);

  useEffect(() => () => revokeUrls(), [revokeUrls]);

  const acceptFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      revokeUrls();
      setResults([]);
      setProgress(null);
      try {
        const bytes = await readFileBytes(file);
        const pageCount = await getPdfPageCount(bytes);
        setSource({ file, bytes, pageCount });
      } catch (err) {
        setSource(null);
        setError(err instanceof Error ? err.message : "Could not read this PDF.");
      }
    },
    [revokeUrls]
  );

  usePendingInput(pendingKey, (files) => {
    void acceptFiles(files);
  });

  const render = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setProgress({ done: 0, total: source.pageCount });
    cancelRef.current = false;
    revokeUrls();
    setResults([]);
    try {
      const pages = await renderPdfToImages(source.bytes, {
        mime,
        scale,
        quality,
        onProgress: (done, total) => setProgress({ done, total }),
        shouldCancel: () => cancelRef.current,
      });
      const withUrls = pages.map((page) => {
        const url = URL.createObjectURL(page.blob);
        urlsRef.current.push(url);
        return { ...page, url };
      });
      setResults(withUrls);
    } catch (err) {
      if (err instanceof Error && err.message === "Rendering was cancelled.") {
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : "Could not render this PDF.");
      }
    } finally {
      setBusy(false);
    }
  };

  const baseName = source?.file.name.replace(/\.pdf$/i, "") || "document";

  const downloadPage = (page: RenderedPage) => {
    downloadBlob(page.blob, `${baseName}-page-${page.pageNumber}.${ext}`);
  };

  const downloadAll = () => {
    results.forEach((page, index) => {
      window.setTimeout(() => downloadPage(page), index * 250);
    });
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => void acceptFiles(files)}
        title={source ? "Choose a different PDF" : `Drop a PDF to convert to ${formatLabel}`}
        hint={`PDF in · ${formatLabel} pages out · rendered locally`}
        compact={Boolean(source)}
      />

      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor={`pdf-render-scale-${pendingKey}`} className={pdfLabelClass}>
                Render scale
              </label>
              <select
                id={`pdf-render-scale-${pendingKey}`}
                value={scale}
                onChange={(event) => setScale(Number(event.target.value))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value={1}>1× (72 dpi)</option>
                <option value={1.5}>1.5× (108 dpi)</option>
                <option value={2}>2× (144 dpi)</option>
                <option value={3}>3× (216 dpi)</option>
              </select>
            </div>
            {mime === "image/jpeg" && (
              <div className="space-y-1.5">
                <label htmlFor={`pdf-render-quality-${pendingKey}`} className={pdfLabelClass}>
                  JPG quality ({Math.round(quality * 100)}%)
                </label>
                <input
                  id={`pdf-render-quality-${pendingKey}`}
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="mt-2 w-full accent-[var(--accent-primary)]"
                />
              </div>
            )}
          </div>

          {busy && progress && (
            <div className="space-y-1.5" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  Rendering page {progress.done} of {progress.total}…
                </span>
                <span className="font-mono">
                  {progress.total > 0
                    ? Math.round((progress.done / progress.total) * 100)
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-200"
                  style={{
                    width: `${
                      progress.total > 0 ? (progress.done / progress.total) * 100 : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void render()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              {busy ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {busy
                  ? "Rendering pages…"
                  : `Convert to ${formatLabel} (${source.pageCount} page${
                      source.pageCount === 1 ? "" : "s"
                    })`}
              </span>
            </button>
            {busy && (
              <button
                type="button"
                onClick={() => {
                  cancelRef.current = true;
                }}
                className={pdfSecondaryButton}
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            )}
            {results.length > 0 && (
              <>
                <button type="button" onClick={downloadAll} className={pdfSecondaryButton}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download all ({results.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    revokeUrls();
                    setResults([]);
                    setProgress(null);
                  }}
                  className={pdfSecondaryButton}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear results</span>
                </button>
              </>
            )}
          </div>

          {results.length > 0 && (
            <div className={pdfCardClass}>
              <div className="mb-3 text-xs font-medium text-[var(--text-secondary)]">
                {results.length} image{results.length === 1 ? "" : "s"} rendered
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((page) => (
                  <li
                    key={page.pageNumber}
                    className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                  >
                    <div className="flex h-40 items-center justify-center bg-[var(--bg-card)] p-2">
                      <Image
                        src={page.url}
                        alt={`Page ${page.pageNumber} of ${source.file.name}`}
                        width={page.width}
                        height={page.height}
                        unoptimized
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="max-h-full w-auto rounded object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-[var(--text-primary)]">
                          Page {page.pageNumber}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          {page.width}×{page.height} · {formatBytes(page.blob.size)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadPage(page)}
                        className={pdfSecondaryButton}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PdfToJpg() {
  return (
    <PdfToImagesTool
      pendingKey="pdf-to-jpg"
      mime="image/jpeg"
      formatLabel="JPG"
      ext="jpg"
    />
  );
}

export function PdfToPng() {
  return (
    <PdfToImagesTool
      pendingKey="pdf-to-png"
      mime="image/png"
      formatLabel="PNG"
      ext="png"
    />
  );
}
