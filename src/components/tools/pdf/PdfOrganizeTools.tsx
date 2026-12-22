"use client";

import { useCallback, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileOutput,
  Layers,
  RotateCw,
  Trash2,
} from "lucide-react";
import {
  deletePdfPages,
  extractPdfPages,
  getPdfPageCount,
  mergePdfs,
  reorderPdfPages,
  rotatePdf,
  splitPdfByRanges,
  type SplitResult,
} from "@/lib/pdfTools";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  ErrorBox,
  InfoRow,
  PdfDropzone,
  downloadBytes,
  formatFileSize,
  outputPdfName,
  pdfCardClass,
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

function useSinglePdf(pendingKey: string) {
  const [source, setSource] = useState<LoadedPdf | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const acceptFiles = useCallback(async (files: File[]): Promise<LoadedPdf | null> => {
    const file = files[0];
    if (!file) return null;
    setError(null);
    setLoading(true);
    try {
      const bytes = await readFileBytes(file);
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

function PdfActions({
  bytes,
  fileName,
  label,
}: {
  bytes: Uint8Array;
  fileName: string;
  label: string;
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

export function MergePdf() {
  const [items, setItems] = useState<{ id: string; file: File }[]>([]);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback((files: File[]) => {
    const pdfFiles = files.filter(
      (file) => file.type === "application/pdf" || /\.pdf$/i.test(file.name)
    );
    if (pdfFiles.length === 0) {
      setError("Choose one or more PDF files.");
      return;
    }
    setError(null);
    setResult(null);
    setItems((prev) => [
      ...prev,
      ...pdfFiles.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
        file,
      })),
    ]);
  }, []);

  usePendingInput("merge-pdf", (files) => {
    addFiles(files);
  });

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setResult(null);
  };

  const run = async () => {
    if (items.length < 2) {
      setError("Add at least two PDF files to merge.");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const payload = await Promise.all(
        items.map(async (item) => ({
          name: item.file.name,
          bytes: await readFileBytes(item.file),
        }))
      );
      const merged = await mergePdfs(payload);
      const pages = await getPdfPageCount(merged);
      setResult({ bytes: merged, pages });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not merge these PDFs.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={addFiles}
        multiple
        title={items.length ? "Add more PDFs" : "Drop PDFs or click to browse"}
        hint="Select two or more PDFs · reorder before merging"
        compact={items.length > 0}
      />

      {error && <ErrorBox message={error} />}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] font-mono text-xs font-semibold text-[var(--accent-primary)]">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-[var(--text-primary)]">
                {item.file.name}
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                {formatFileSize(item.file.size)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${item.file.name} up`}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label={`Move ${item.file.name} down`}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
                    setResult(null);
                  }}
                  aria-label={`Remove ${item.file.name}`}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy || items.length < 2}
          className={pdfPrimaryButton}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? "Merging…" : `Merge ${items.length || ""} PDFs`}</span>
        </button>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setItems([]);
              setResult(null);
              setError(null);
            }}
            className={pdfSecondaryButton}
          >
            Clear list
          </button>
        )}
      </div>

      {result && (
        <div className={pdfCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Merged PDF ready
              </div>
              <p className="mt-1 text-sm text-[var(--text-primary)]">
                {result.pages} page{result.pages === 1 ? "" : "s"} from {items.length} files
              </p>
            </div>
            <PdfActions
              bytes={result.bytes}
              fileName="merged.pdf"
              label="Download merged PDF"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function SplitPdf() {
  const { source, error, setError, loading, acceptFiles } = useSinglePdf("split-pdf");
  const [mode, setMode] = useState<"each" | "chunks" | "custom">("each");
  const [chunkSize, setChunkSize] = useState("2");
  const [ranges, setRanges] = useState("1-2, 3-4");
  const [results, setResults] = useState<SplitResult[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResults([]);
    try {
      let rangeInput = ranges;
      if (mode === "each") {
        rangeInput = Array.from({ length: source.pageCount }, (_, index) => String(index + 1)).join(",");
      } else if (mode === "chunks") {
        const size = Number.parseInt(chunkSize, 10);
        if (!Number.isFinite(size) || size < 1) {
          throw new Error("Pages per file must be at least 1.");
        }
        const groups: string[] = [];
        for (let start = 1; start <= source.pageCount; start += size) {
          const end = Math.min(source.pageCount, start + size - 1);
          groups.push(start === end ? String(start) : `${start}-${end}`);
        }
        rangeInput = groups.join(",");
      }
      const split = await splitPdfByRanges(source.bytes, rangeInput);
      setResults(split);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not split this PDF.");
    } finally {
      setBusy(false);
    }
  };

  const baseName = source?.file.name.replace(/\.pdf$/i, "") || "document";

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResults([]);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to split"}
        hint="Split by page, fixed chunks or custom ranges"
        compact={Boolean(source)}
      />

      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {source.file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.pageCount} page{source.pageCount === 1 ? "" : "s"} · {formatFileSize(source.file.size)}
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label="Split mode"
            className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          >
            {[
              { id: "each", label: "One file per page" },
              { id: "chunks", label: "Every N pages" },
              { id: "custom", label: "Custom ranges" },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setMode(option.id as typeof mode)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === option.id
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {mode === "chunks" && (
            <div className="max-w-xs space-y-1.5">
              <label htmlFor="split-chunk" className={pdfLabelClass}>
                Pages per output file
              </label>
              <input
                id="split-chunk"
                type="number"
                min={1}
                max={source.pageCount}
                value={chunkSize}
                onChange={(event) => setChunkSize(event.target.value)}
                className={pdfMonoInputClass}
              />
            </div>
          )}

          {mode === "custom" && (
            <div className="space-y-1.5">
              <label htmlFor="split-ranges" className={pdfLabelClass}>
                Comma-separated ranges — each range becomes one PDF
              </label>
              <input
                id="split-ranges"
                value={ranges}
                onChange={(event) => setRanges(event.target.value)}
                placeholder="1-2, 3-4, 5"
                className={pdfMonoInputClass}
              />
              <p className="text-[11px] text-[var(--text-muted)]">
                Example: 1-3,4-6,7 produces three PDF files.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => void run()}
            disabled={busy}
            className={pdfPrimaryButton}
          >
            <FileOutput className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? "Splitting…" : "Split PDF"}</span>
          </button>

          {results.length > 0 && (
            <div className={pdfCardClass}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    Split complete
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-primary)]">
                    {results.length} PDF file{results.length === 1 ? "" : "s"} created
                  </p>
                </div>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      results.forEach((item, index) =>
                        window.setTimeout(
                          () =>
                            downloadBytes(
                              item.bytes,
                              `${baseName}-pages-${item.label}.pdf`
                            ),
                          index * 250
                        )
                      )
                    }
                    className={pdfSecondaryButton}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download all</span>
                  </button>
                )}
              </div>
              <ul className="mt-3 space-y-2">
                {results.map((item) => (
                  <li
                    key={item.label}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-sm text-[var(--text-primary)]">
                        Pages {item.label}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {formatFileSize(item.bytes.byteLength)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadBytes(item.bytes, `${baseName}-pages-${item.label}.pdf`)
                      }
                      className={pdfSecondaryButton}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </button>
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

export function RotatePdf() {
  const { source, error, setError, loading, acceptFiles } = useSinglePdf("rotate-pdf");
  const [rotation, setRotation] = useState<90 | 180 | 270>(90);
  const [pagesInput, setPagesInput] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await rotatePdf(source.bytes, rotation, pagesInput));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rotate this PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResult(null);
          setPagesInput("");
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to rotate pages"}
        hint="Rotate all pages or only selected page numbers"
        compact={Boolean(source)}
      />
      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>

          <div className="space-y-2">
            <span className={pdfLabelClass}>Rotation direction</span>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 90 as const, label: "90° clockwise" },
                { value: 180 as const, label: "180° upside down" },
                { value: 270 as const, label: "90° counter-clockwise" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRotation(option.value)}
                  aria-pressed={rotation === option.value}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                    rotation === option.value
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rotate-pdf-pages" className={pdfLabelClass}>
              Pages to rotate (optional — leave blank for all pages)
            </label>
            <input
              id="rotate-pdf-pages"
              value={pagesInput}
              onChange={(event) => setPagesInput(event.target.value)}
              placeholder="e.g. 1, 3-5"
              className={pdfMonoInputClass}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Rotating…" : "Rotate PDF"}</span>
            </button>
            {result && (
              <PdfActions
                bytes={result}
                fileName={outputPdfName(source.file.name, "rotated")}
                label="Download rotated PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function DeletePdfPages() {
  const { source, error, setError, loading, acceptFiles } = useSinglePdf("delete-pdf-pages");
  const [pagesInput, setPagesInput] = useState("1");
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await deletePdfPages(source.bytes, pagesInput);
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete these pages.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResult(null);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to delete pages"}
        hint="Remove selected pages and download the shortened PDF"
        compact={Boolean(source)}
      />
      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="delete-pages-input" className={pdfLabelClass}>
              Pages to delete
            </label>
            <input
              id="delete-pages-input"
              value={pagesInput}
              onChange={(event) => setPagesInput(event.target.value)}
              placeholder="e.g. 1, 3-5"
              className={pdfMonoInputClass}
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              Use commas and ranges. At least one page must remain in the PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Removing…" : "Delete pages"}</span>
            </button>
            {result && (
              <PdfActions
                bytes={result.bytes}
                fileName={outputPdfName(source.file.name, "pages-removed")}
                label="Download result"
              />
            )}
          </div>
          {result && (
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow label="Original pages" value={String(source.pageCount)} />
              <InfoRow label="Remaining pages" value={String(result.pages)} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function ExtractPdfPages() {
  const { source, error, setError, loading, acceptFiles } = useSinglePdf("extract-pdf-pages");
  const [pagesInput, setPagesInput] = useState("1-2");
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await extractPdfPages(source.bytes, pagesInput);
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not extract these pages.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResult(null);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF" : "Drop a PDF to extract pages"}
        hint="Keep only the pages you choose in a new PDF"
        compact={Boolean(source)}
      />
      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="extract-pages-input" className={pdfLabelClass}>
              Pages to extract
            </label>
            <input
              id="extract-pages-input"
              value={pagesInput}
              onChange={(event) => setPagesInput(event.target.value)}
              placeholder="e.g. 1-3, 7"
              className={pdfMonoInputClass}
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              Pages are included in the order you type them.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <FileOutput className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Extracting…" : "Extract pages"}</span>
            </button>
            {result && (
              <PdfActions
                bytes={result.bytes}
                fileName={outputPdfName(source.file.name, "extracted")}
                label="Download extracted PDF"
              />
            )}
          </div>
          {result && (
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow label="Source pages" value={String(source.pageCount)} />
              <InfoRow label="Extracted pages" value={String(result.pages)} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function ReorderPdfPages() {
  const { source, setSource, error, setError, loading, acceptFiles } = useSinglePdf("reorder-pdf-pages");
  const [orderInput, setOrderInput] = useState("1, 2, 3");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = async (files: File[]) => {
    setResult(null);
    const loaded = await acceptFiles(files);
    if (loaded) {
      setOrderInput(
        Array.from({ length: loaded.pageCount }, (_, index) => index + 1).join(", ")
      );
    }
  };

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await reorderPdfPages(source.bytes, orderInput));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder these pages.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => void handleFiles(files)}
        title={source ? "Choose a different PDF" : "Drop a PDF to reorder pages"}
        hint="Give the new page order using every page number once"
        compact={Boolean(source)}
      />
      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="reorder-pages-input" className={pdfLabelClass}>
              New page order
            </label>
            <input
              id="reorder-pages-input"
              value={orderInput}
              onChange={(event) => setOrderInput(event.target.value)}
              placeholder="3, 1, 2"
              className={pdfMonoInputClass}
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              Example: 3, 1, 2 moves page 3 to the front. Every page from 1 to{" "}
              {source.pageCount} must appear exactly once.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Reordering…" : "Reorder pages"}</span>
            </button>
            {result && (
              <PdfActions
                bytes={result}
                fileName={outputPdfName(source.file.name, "reordered")}
                label="Download reordered PDF"
              />
            )}
            <button
              type="button"
              onClick={() => {
                setSource(null);
                setResult(null);
                setError(null);
              }}
              className={pdfSecondaryButton}
            >
              Start over
            </button>
          </div>
        </>
      )}
    </div>
  );
}
