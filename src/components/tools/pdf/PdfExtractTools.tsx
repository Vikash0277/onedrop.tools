"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  Download,
  FileCheck2,
  Images,
  ScanText,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  combinePdfPagesOnOneSheet,
  extractPdfImages,
  extractPdfText,
  formatExtractedPdfText,
  type CombinePagesOptions,
  type ExtractedPdfImage,
  type PageOrientation,
} from "@/lib/pdfAdvanced";
import { convertPdfToGrayscale } from "@/lib/pdfGrayscale";
import { getPdfPageCount } from "@/lib/pdfTools";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  ErrorBox,
  PdfDropzone,
  downloadBytes,
  formatFileSize,
  outputPdfName,
  pdfCardClass,
  pdfInputClass,
  pdfLabelClass,
  pdfMonoInputClass,
  pdfPrimaryButton,
  pdfSecondaryButton,
  readFileBytes,
} from "@/components/tools/pdf/PdfShared";

interface LoadedPdf {
  file: File;
  bytes: Uint8Array;
  pageCount: number;
}

function usePdfSource(pendingKey: string) {
  const [source, setSource] = useState<LoadedPdf | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const acceptFiles = useCallback(async (files: File[]): Promise<LoadedPdf | null> => {
    const file = files[0];
    if (!file) return null;
    setError(null);
    setLoading(true);
    try {
      if (!file.type.includes("pdf") && !/\.pdf$/i.test(file.name)) {
        throw new Error("Choose a PDF file.");
      }
      const bytes = await readFileBytes(file);
      if (bytes.byteLength === 0) throw new Error("The PDF file is empty.");
      const pageCount = await getPdfPageCount(bytes);
      const loaded = { file, bytes, pageCount };
      setSource(loaded);
      return loaded;
    } catch (err) {
      setSource(null);
      setError(err instanceof Error ? err.message : "Could not read this PDF.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  usePendingInput(pendingKey, (files) => {
    void acceptFiles(files);
  });

  return { source, setSource, error, setError, loading, acceptFiles };
}

function DownloadPdfButton({
  bytes,
  fileName,
  label = "Download PDF",
}: {
  bytes: Uint8Array;
  fileName: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => downloadBytes(bytes, fileName)}
      className={pdfPrimaryButton}
    >
      <Download className="h-3.5 w-3.5" aria-hidden="true" />
      <span>
        {label} · {formatFileSize(bytes.byteLength)}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* PDF to text                                                          */
/* ------------------------------------------------------------------ */

export function PdfToText() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("pdf-to-text");
  const [pages, setPages] = useState("");
  const [markers, setMarkers] = useState(true);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [extracted, setExtracted] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setText("");
    setExtracted(false);
    try {
      const result = await extractPdfText(source.bytes, pages.trim() || undefined);
      const content = formatExtractedPdfText(result, markers);
      setText(content);
      setExtracted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not extract text from this PDF.");
    } finally {
      setBusy(false);
    }
  };

  const copyText = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy to the clipboard. Select the text and copy it manually.");
    }
  };

  const downloadText = () => {
    if (!text || !source) return;
    const bytes = new TextEncoder().encode(text);
    const base = source.file.name.replace(/\.pdf$/i, "") || "document";
    downloadBytes(bytes, `${base}-text.txt`, "text/plain;charset=utf-8");
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setText("");
          setExtracted(false);
          setError(null);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to extract text"}
        hint="PDF in · selectable text extracted locally · copy or download TXT"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pdf-text-pages" className={pdfLabelClass}>
                Pages (blank = all)
              </label>
              <input
                id="pdf-text-pages"
                type="text"
                value={pages}
                onChange={(event) => setPages(event.target.value)}
                placeholder="1-3, 5"
                className={`${pdfMonoInputClass} mt-1`}
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={markers}
                onChange={(event) => setMarkers(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              Add page markers
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <ScanText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Extracting…" : "Extract text"}</span>
            </button>
            {extracted && text && (
              <>
                <button type="button" onClick={() => void copyText()} className={pdfSecondaryButton}>
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copied ? "Copied" : "Copy text"}</span>
                </button>
                <button type="button" onClick={downloadText} className={pdfSecondaryButton}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download .txt</span>
                </button>
              </>
            )}
          </div>
          {extracted && (
            <div className={pdfCardClass}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span>Extracted text</span>
                <span className="font-mono">{text.length.toLocaleString()} characters</span>
              </div>
              {text ? (
                <textarea
                  aria-label="Extracted PDF text"
                  readOnly
                  value={text}
                  rows={12}
                  className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base text-[var(--text-primary)]"
                />
              ) : (
                <p className="text-sm text-[var(--text-secondary)]">
                  No selectable text was found on those pages. Scanned image PDFs need OCR.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PDF to grayscale                                                     */
/* ------------------------------------------------------------------ */

export function PdfToGrayscale() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("pdf-to-grayscale");
  const [scale, setScale] = useState(1.5);
  const [quality, setQuality] = useState(0.88);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const cancelRef = useRef(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setProgress({ done: 0, total: source.pageCount });
    cancelRef.current = false;
    try {
      const gray = await convertPdfToGrayscale(source.bytes, {
        scale,
        quality,
        onProgress: (done, total) => setProgress({ done, total }),
        shouldCancel: () => cancelRef.current,
      });
      setResult(gray);
    } catch (err) {
      if (err instanceof Error && err.message === "Rendering was cancelled.") {
        setError(null);
      } else {
        setError(
          err instanceof Error ? err.message : "Could not convert this PDF to grayscale."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResult(null);
          setProgress(null);
          setError(null);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to convert to grayscale"}
        hint="PDF in · each page rasterized in monochrome · grayscale PDF out"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gray-scale" className={pdfLabelClass}>
                Render quality
              </label>
              <select
                id="gray-scale"
                value={scale}
                onChange={(event) => setScale(Number(event.target.value))}
                className={`${pdfInputClass} mt-1`}
              >
                <option value={1}>1× (72 dpi, smallest)</option>
                <option value={1.5}>1.5× (108 dpi, balanced)</option>
                <option value={2}>2× (144 dpi, sharper)</option>
                <option value={3}>3× (216 dpi, largest)</option>
              </select>
            </div>
            <div>
              <label htmlFor="gray-quality" className={pdfLabelClass}>
                JPEG quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id="gray-quality"
                type="range"
                min={0.5}
                max={1}
                step={0.02}
                value={quality}
                onChange={(event) => setQuality(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
          </div>
          {busy && progress && (
            <div className="space-y-1.5" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  Converting page {Math.min(progress.done + (busy ? 1 : 0), progress.total)} of{" "}
                  {progress.total}…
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Converting…" : "Convert to grayscale"}</span>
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
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "grayscale")}
                label="Download grayscale PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Extract images from PDF                                              */
/* ------------------------------------------------------------------ */

interface ExtractedImageWithUrl extends ExtractedPdfImage {
  url?: string;
}

export function ExtractImagesFromPdf() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("extract-images-from-pdf");
  const [images, setImages] = useState<ExtractedImageWithUrl[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState(false);
  const urlsRef = useRef<string[]>([]);

  const revokeUrls = useCallback(() => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
  }, []);

  useEffect(() => () => revokeUrls(), [revokeUrls]);

  const clearResults = () => {
    revokeUrls();
    setImages([]);
    setScanned(false);
    setError(null);
  };

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    clearResults();
    try {
      const extracted = await extractPdfImages(source.bytes);
      const withUrls: ExtractedImageWithUrl[] = extracted.map((image) => {
        try {
          const blob = new Blob([new Uint8Array(image.bytes)], { type: image.mimeType });
          const url = URL.createObjectURL(blob);
          urlsRef.current.push(url);
          return { ...image, url };
        } catch {
          return image;
        }
      });
      setImages(withUrls);
      setScanned(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not extract images from this PDF.");
    } finally {
      setBusy(false);
    }
  };

  const imageName = (image: ExtractedPdfImage) => {
    const ext = image.mimeType === "image/png" ? "png" : "jpg";
    return `page-${image.page}-image-${image.index}.${ext}`;
  };

  const downloadImage = (image: ExtractedPdfImage) => {
    downloadBytes(image.bytes, imageName(image), image.mimeType);
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          clearResults();
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to extract embedded images"}
        hint="PDF in · embedded JPG and PNG images listed with previews · downloaded locally"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <Images className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Scanning…" : "Extract images"}</span>
            </button>
            {images.length > 0 && (
              <button
                type="button"
                onClick={() => images.forEach(downloadImage)}
                className={pdfSecondaryButton}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download all ({images.length})</span>
              </button>
            )}
            {scanned && (
              <button type="button" onClick={clearResults} className={pdfSecondaryButton}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear results</span>
              </button>
            )}
          </div>
          {scanned && images.length === 0 && (
            <div className={pdfCardClass}>
              <p className="text-sm text-[var(--text-secondary)]">
                No embedded raster images were found in this PDF. Vector graphics and scanned page
                backgrounds stored as forms are not listed; use PDF to JPG to capture whole pages.
              </p>
            </div>
          )}
          {images.length > 0 && (
            <div className={pdfCardClass}>
              <div className="mb-3 text-xs font-medium text-[var(--text-secondary)]">
                {images.length} image{images.length === 1 ? "" : "s"} extracted from{" "}
                {new Set(images.map((image) => image.page)).size} page
                {new Set(images.map((image) => image.page)).size === 1 ? "" : "s"}
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {images.map((image) => (
                  <li
                    key={`${image.page}-${image.index}`}
                    className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                  >
                    <div className="flex h-40 items-center justify-center bg-[var(--bg-card)] p-2">
                      {image.url ? (
                        <Image
                          src={image.url}
                          alt={`Image ${image.index} extracted from page ${image.page}`}
                          width={image.width}
                          height={image.height}
                          unoptimized
                          className="max-h-full w-auto rounded object-contain"
                        />
                      ) : (
                        <span className="font-mono text-xs text-[var(--text-muted)]">Preview unavailable</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-[var(--text-primary)]">
                          Page {image.page} · {image.mimeType === "image/png" ? "PNG" : "JPG"}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          {image.width}×{image.height} · {formatFileSize(image.bytes.byteLength)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadImage(image)}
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

/* ------------------------------------------------------------------ */
/* Combine PDF pages on one sheet                                       */
/* ------------------------------------------------------------------ */

export function CombinePdfPagesOnOneSheet() {
  const { source, error: sourceError, acceptFiles } = usePdfSource(
    "combine-pdf-pages-on-one-sheet"
  );
  const [perSheet, setPerSheet] = useState<2 | 4 | 6 | 9>(4);
  const [pageSize, setPageSize] = useState<"a4" | "letter">("a4");
  const [orientation, setOrientation] = useState<PageOrientation>("auto");
  const [margin, setMargin] = useState("18");
  const [gap, setGap] = useState("8");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; sheets: number } | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const marginValue = Number(margin);
      const gapValue = Number(gap);
      if (!Number.isFinite(marginValue) || !Number.isFinite(gapValue)) {
        throw new Error("Enter numeric values for margin and gap.");
      }
      const options: CombinePagesOptions = {
        perSheet,
        pageSize,
        orientation,
        margin: marginValue,
        gap: gapValue,
      };
      const combined = await combinePdfPagesOnOneSheet(source.bytes, options);
      setResult({ bytes: combined, sheets: Math.ceil(source.pageCount / perSheet) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not combine pages onto one sheet.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResult(null);
          setError(null);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to combine pages on one sheet"}
        hint="PDF in · 2, 4, 6 or 9 pages arranged per sheet · print-friendly N-up PDF out"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="combine-per-sheet" className={pdfLabelClass}>
                Pages per sheet
              </label>
              <select
                id="combine-per-sheet"
                value={perSheet}
                onChange={(event) => setPerSheet(Number(event.target.value) as 2 | 4 | 6 | 9)}
                className={`${pdfInputClass} mt-1`}
              >
                <option value={2}>2 per sheet</option>
                <option value={4}>4 per sheet</option>
                <option value={6}>6 per sheet</option>
                <option value={9}>9 per sheet</option>
              </select>
            </div>
            <div>
              <label htmlFor="combine-page-size" className={pdfLabelClass}>
                Sheet size
              </label>
              <select
                id="combine-page-size"
                value={pageSize}
                onChange={(event) => setPageSize(event.target.value as "a4" | "letter")}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
              </select>
            </div>
            <div>
              <label htmlFor="combine-orientation" className={pdfLabelClass}>
                Sheet orientation
              </label>
              <select
                id="combine-orientation"
                value={orientation}
                onChange={(event) => setOrientation(event.target.value as PageOrientation)}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="auto">Match first page</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label htmlFor="combine-margin" className={pdfLabelClass}>
                Outer margin (pt)
              </label>
              <input
                id="combine-margin"
                type="number"
                min={0}
                max={72}
                value={margin}
                onChange={(event) => setMargin(event.target.value)}
                className={`${pdfMonoInputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="combine-gap" className={pdfLabelClass}>
                Gap between pages (pt)
              </label>
              <input
                id="combine-gap"
                type="number"
                min={0}
                max={36}
                value={gap}
                onChange={(event) => setGap(event.target.value)}
                className={`${pdfMonoInputClass} mt-1`}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Combining…" : "Combine pages"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result.bytes}
                fileName={outputPdfName(source.file.name, "n-up")}
                label="Download combined PDF"
              />
            )}
          </div>
          {result && (
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">Input pages</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {source.pageCount}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">Output sheets</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {result.sheets}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
