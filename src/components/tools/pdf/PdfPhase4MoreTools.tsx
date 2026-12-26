"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Download,
  FileImage,
  FileText,
  Plus,
  ScanSearch,
  Trash2,
} from "lucide-react";
import {
  ErrorBox,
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
import { imageFileToPng } from "@/components/tools/pdf/PdfPhase4Tools";
import { usePendingInput } from "@/hooks/usePendingInput";
import { getPdfPageCount } from "@/lib/pdfTools";
import { detectBlankPdfPages, renderPdfToImages, type PdfBlankPageInfo } from "@/lib/pdfRender";
import {
  createZipStore,
  fillPdfForm,
  getPdfInfo,
  makePdfBooklet,
  mergePdfsAndImages,
  readPdfBookmarks,
  readPdfFormFields,
  redactPdf,
  removePdfPages,
  splitPdfBySize,
  splitPdfEveryNPages,
  writePdfBookmarks,
  type MergeSource,
  type PdfBookmark,
  type PdfFormFieldInfo,
  type PdfPageSizeInfo,
  type RedactionArea,
  type SplitPdfPart,
} from "@/lib/engines/pdfPhase4";

const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

function downloadPartZip(parts: SplitPdfPart[], name: string) {
  const bytes = createZipStore(parts.map((part) => ({ name: `${part.label}.pdf`, bytes: part.bytes })));
  downloadBytes(bytes, `${name}.zip`, "application/zip");
}

function PartsResult({
  parts,
  baseName,
  note,
}: {
  parts: SplitPdfPart[];
  baseName: string;
  note?: string;
}) {
  return (
    <div className={`${pdfCardClass} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--text-primary)]">
            {parts.length} PDF file{parts.length === 1 ? "" : "s"} ready
          </p>
          {note && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{note}</p>}
        </div>
        <button
          type="button"
          onClick={() => downloadPartZip(parts, `${baseName}-split`)}
          className={pdfPrimaryButton}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download ZIP
        </button>
      </div>
      <ul className="space-y-2">
        {parts.map((part) => (
          <li
            key={part.label}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
          >
            <span className="min-w-0 text-sm text-[var(--text-primary)]">
              {part.label}.pdf{" "}
              <span className="text-xs text-[var(--text-muted)]">
                · pages {part.pages.join(", ")} · {formatFileSize(part.bytes.byteLength)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => downloadBytes(part.bytes, `${baseName}-${part.label}.pdf`)}
              className={pdfSecondaryButton}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FillPdfForm() {
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<PdfFormFieldInfo[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [flatten, setFlatten] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const load = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setLoading(true);
    setError(null);
    setResult(null);
    setFields([]);
    setValues({});
    try {
      const bytes = await readFileBytes(f);
      const detected = await readPdfFormFields(bytes);
      setFields(detected);
      const initial: Record<string, string> = {};
      detected.forEach((field) => {
        initial[field.name] = field.value;
      });
      setValues(initial);
      if (detected.length === 0) {
        setError("No fillable form fields were found in this PDF. It may be a flattened or scanned form.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read form fields in this PDF.");
    } finally {
      setLoading(false);
    }
  }, []);

  usePendingInput("fill-pdf-form", (files) => void load(files));

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await fillPdfForm(await readFileBytes(file), values, { flatten });
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not fill this PDF form.");
    } finally {
      setBusy(false);
    }
  };

  const fillable = fields.filter((field) => ["text", "checkbox", "dropdown", "optionList", "radio"].includes(field.kind));
  const unsupported = fields.filter((field) => !["text", "checkbox", "dropdown", "optionList", "radio"].includes(field.kind));

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void load(files)}
        title={file ? file.name : "Drop a fillable PDF form"}
        hint="Reads AcroForm fields locally · no data leaves your device"
        compact={Boolean(file)}
      />
      {loading && <p className="text-sm text-[var(--text-secondary)]">Reading form fields…</p>}
      {error && <ErrorBox message={error} />}
      {file && fields.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {fillable.map((field) => (
              <div key={field.name} className={field.kind === "text" ? "sm:col-span-2" : ""}>
                <label htmlFor={`form-${field.name}`} className={pdfLabelClass}>
                  {field.name}
                  <span className="ml-1.5 text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                    {field.kind}
                  </span>
                </label>
                {field.kind === "text" ? (
                  <input
                    id={`form-${field.name}`}
                    value={values[field.name] ?? ""}
                    onChange={(event) => {
                      setValues((prev) => ({ ...prev, [field.name]: event.target.value }));
                      setResult(null);
                    }}
                    className={pdfMonoInputClass}
                  />
                ) : field.kind === "checkbox" ? (
                  <label className="mt-1 flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-secondary)]">
                    <input
                      id={`form-${field.name}`}
                      type="checkbox"
                      checked={values[field.name] === "true"}
                      onChange={(event) => {
                        setValues((prev) => ({ ...prev, [field.name]: event.target.checked ? "true" : "" }));
                        setResult(null);
                      }}
                      className="accent-[var(--accent-primary)]"
                    />
                    Checked
                  </label>
                ) : (
                  <select
                    id={`form-${field.name}`}
                    value={values[field.name] ?? ""}
                    onChange={(event) => {
                      setValues((prev) => ({ ...prev, [field.name]: event.target.value }));
                      setResult(null);
                    }}
                    className={selectClass}
                  >
                    <option value="">— Leave unchanged —</option>
                    {(field.options ?? []).map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
          {unsupported.length > 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              {unsupported.length} unsupported field{unsupported.length === 1 ? "" : "s"} skipped:{" "}
              {unsupported.map((field) => field.name).join(", ")}
            </p>
          )}
          <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={flatten}
              onChange={(event) => setFlatten(event.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            Flatten form fields into the page (recommended for sharing)
          </label>
          {error && <ErrorBox message={error} />}
          <button type="button" onClick={() => void run()} disabled={busy} className={pdfPrimaryButton}>
            {busy ? "Filling form…" : `Fill ${fillable.length} field${fillable.length === 1 ? "" : "s"}`}
          </button>
        </>
      )}
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            Filled {result.pages} page{result.pages === 1 ? "" : "s"} · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, "filled"))}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download filled PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function RedactPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState("");
  const [areas, setAreas] = useState<RedactionArea[]>([{ x: 10, y: 45, width: 80, height: 10 }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const updateArea = (index: number, key: keyof RedactionArea, value: string) => {
    const parsed = Number.parseFloat(value);
    setAreas((prev) =>
      prev.map((area, areaIndex) =>
        areaIndex === index ? { ...area, [key]: Number.isFinite(parsed) ? parsed : 0 } : area
      )
    );
    setResult(null);
  };

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await redactPdf(await readFileBytes(file), areas, { pages });
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not redact this PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => {
          setFile(files[0] ?? null);
          setError(null);
          setResult(null);
        }}
        title={file ? file.name : "Drop a PDF to redact"}
        hint="Black boxes are drawn over chosen regions · coordinates are % from top-left"
        compact={Boolean(file)}
      />
      <div>
        <label htmlFor="redact-pages" className={pdfLabelClass}>Pages (blank = all, e.g. 1,3-5)</label>
        <input
          id="redact-pages"
          value={pages}
          onChange={(event) => setPages(event.target.value)}
          placeholder="All pages"
          className={pdfMonoInputClass}
        />
      </div>
      <div className="space-y-2">
        {areas.map((area, index) => (
          <div key={index} className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
            {(
              [
                ["x", "X %"],
                ["y", "Y %"],
                ["width", "Width %"],
                ["height", "Height %"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label htmlFor={`redact-${index}-${key}`} className={pdfLabelClass}>{label}</label>
                <input
                  id={`redact-${index}-${key}`}
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={area[key]}
                  onChange={(event) => updateArea(index, key, event.target.value)}
                  className={pdfMonoInputClass}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                setAreas((prev) => prev.filter((_, areaIndex) => areaIndex !== index));
                setResult(null);
              }}
              disabled={areas.length === 1}
              aria-label={`Remove redaction box ${index + 1}`}
              className={`${pdfSecondaryButton} self-end disabled:opacity-30`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setAreas((prev) => [...prev, { x: 10, y: 45, width: 80, height: 10 }])}
          className={pdfSecondaryButton}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add another box
        </button>
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        Redaction draws opaque black boxes and flattens existing form fields. Text under a box may still exist in the PDF data layer, so for legal redaction also use a flattened scan or image-only copy.
      </p>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void run()} disabled={!file || busy} className={pdfPrimaryButton}>
        {busy ? "Applying redactions…" : "Redact PDF"}
      </button>
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {areas.length} box{areas.length === 1 ? "" : "es"} applied · {result.pages} page{result.pages === 1 ? "" : "s"}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, "redacted"))}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download redacted PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function PdfBookletMaker() {
  const [file, setFile] = useState<File | null>(null);
  const [pageSize, setPageSize] = useState<"a4" | "letter">("a4");
  const [margin, setMargin] = useState("18");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; sheets: number } | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const booklet = await makePdfBooklet(await readFileBytes(file), {
        pageSize,
        margin: Number.parseFloat(margin),
      });
      setResult(booklet);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build this booklet.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => {
          setFile(files[0] ?? null);
          setError(null);
          setResult(null);
        }}
        title={file ? file.name : "Drop a PDF to impose as a booklet"}
        hint="Saddle-stitch order · two pages per landscape side · print double-sided and fold"
        compact={Boolean(file)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="booklet-size" className={pdfLabelClass}>Sheet size</label>
          <select id="booklet-size" value={pageSize} onChange={(event) => setPageSize(event.target.value as "a4" | "letter")} className={selectClass}>
            <option value="a4">A4 landscape</option>
            <option value="letter">Letter landscape</option>
          </select>
        </div>
        <div>
          <label htmlFor="booklet-margin" className={pdfLabelClass}>Sheet margin (pt)</label>
          <input id="booklet-margin" type="number" min="0" max="72" value={margin} onChange={(event) => setMargin(event.target.value)} className={pdfMonoInputClass} />
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void run()} disabled={!file || busy} className={pdfPrimaryButton}>
        {busy ? "Imposing pages…" : "Make booklet PDF"}
      </button>
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.sheets} printed side{result.sheets === 1 ? "" : "s"} · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, "booklet"))}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download booklet PDF
          </button>
        </div>
      )}
    </div>
  );
}

function formatPoints(points: number): string {
  const mm = (points / 72) * 25.4;
  return `${points.toFixed(1)} pt · ${mm.toFixed(1)} mm`;
}

export function PdfPageCounter() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<{
    pages: number;
    sizes: PdfPageSizeInfo[];
    title: string;
  } | null>(null);

  const run = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const data = await getPdfInfo(await readFileBytes(f));
      setInfo({ pages: data.pages, sizes: data.sizes, title: data.title });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not count pages in this PDF.");
    } finally {
      setBusy(false);
    }
  }, []);

  usePendingInput("pdf-page-counter", (files) => void run(files));

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void run(files)}
        title={file ? file.name : "Drop a PDF to count pages"}
        hint="Counts pages and shows each page size locally"
        compact={Boolean(file)}
      />
      {busy && <p className="text-sm text-[var(--text-secondary)]">Reading PDF structure…</p>}
      {error && <ErrorBox message={error} />}
      {info && file && (
        <div className={`${pdfCardClass} space-y-3`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">Total pages</div>
              <div className="font-mono text-3xl font-semibold text-[var(--text-primary)]">{info.pages}</div>
            </div>
            <div className="text-right text-xs text-[var(--text-muted)]">
              <div>{file.name}</div>
              <div>{formatFileSize(file.size)}{info.title ? ` · ${info.title}` : ""}</div>
            </div>
          </div>
          <div className="max-h-64 overflow-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2 font-medium">Page</th>
                  <th className="px-3 py-2 font-medium">Width</th>
                  <th className="px-3 py-2 font-medium">Height</th>
                  <th className="px-3 py-2 font-medium">Orientation</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[var(--text-primary)]">
                {info.sizes.map((size) => (
                  <tr key={size.page} className="border-t border-[var(--border-subtle)]">
                    <td className="px-3 py-1.5">{size.page}</td>
                    <td className="px-3 py-1.5">{formatPoints(size.width)}</td>
                    <td className="px-3 py-1.5">{formatPoints(size.height)}</td>
                    <td className="px-3 py-1.5">{size.width > size.height ? "Landscape" : "Portrait"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function PdfReader() {
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState("1.25");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pages, setPages] = useState<{ pageNumber: number; url: string; width: number; height: number }[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!file) return;
    let active = true;
    let urls: string[] = [];
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const rendered = await renderPdfToImages(await readFileBytes(file), {
            mime: "image/webp",
            scale: Number.parseFloat(scale),
            quality: 0.9,
          });
          if (!active) return;
          urls = rendered.map((page) => URL.createObjectURL(page.blob));
          setPages(
            rendered.map((page, index) => ({
              pageNumber: page.pageNumber,
              url: urls[index],
              width: page.width,
              height: page.height,
            }))
          );
        } catch (err) {
          if (active) setError(err instanceof Error ? err.message : "Could not open this PDF.");
        } finally {
          if (active) setBusy(false);
        }
      })();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [file, scale]);

  const selectFile = useCallback((next: File | null) => {
    setFile(next);
    setPages([]);
    setCurrent(0);
    setError(null);
    setBusy(Boolean(next));
  }, []);

  usePendingInput("pdf-reader", (files) => selectFile(files[0] ?? null));

  const activePage = pages[current];

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => selectFile(files[0] ?? null)}
        title={file ? file.name : "Drop a PDF to read in your browser"}
        hint="Page-by-page viewer · rendered locally with pdf.js · nothing uploaded"
        compact={Boolean(file)}
      />
      {file && (
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="reader-scale" className={pdfLabelClass}>Zoom</label>
            <select
              id="reader-scale"
              value={scale}
              onChange={(event) => {
                setScale(event.target.value);
                setPages([]);
                setCurrent(0);
                setError(null);
                setBusy(true);
              }}
              className={selectClass}
            >
              <option value="0.75">75%</option>
              <option value="1">100%</option>
              <option value="1.25">125%</option>
              <option value="1.5">150%</option>
              <option value="2">200%</option>
            </select>
          </div>
          {pages.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 self-end">
              <button type="button" onClick={() => setCurrent((index) => Math.max(0, index - 1))} disabled={current === 0} className={pdfSecondaryButton}>
                Previous
              </button>
              <label htmlFor="reader-page" className="sr-only">Page</label>
              <input
                id="reader-page"
                type="number"
                min="1"
                max={pages.length}
                value={current + 1}
                onChange={(event) => {
                  const next = Number.parseInt(event.target.value, 10) - 1;
                  if (Number.isFinite(next)) setCurrent(Math.min(pages.length - 1, Math.max(0, next)));
                }}
                className="w-16 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-2 text-center font-mono text-sm text-[var(--text-primary)]"
              />
              <span className="text-xs text-[var(--text-muted)]">of {pages.length}</span>
              <button type="button" onClick={() => setCurrent((index) => Math.min(pages.length - 1, index + 1))} disabled={current >= pages.length - 1} className={pdfSecondaryButton}>
                Next
              </button>
            </div>
          )}
        </div>
      )}
      {busy && <p className="text-sm text-[var(--text-secondary)]">Rendering PDF pages…</p>}
      {error && <ErrorBox message={error} />}
      {activePage && (
        <div className={`${pdfCardClass} overflow-auto`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={activePage.url}
            src={activePage.url}
            alt={`Page ${activePage.pageNumber} of ${file?.name ?? "PDF"}`}
            width={activePage.width}
            height={activePage.height}
            className="mx-auto h-auto max-w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
          />
        </div>
      )}
    </div>
  );
}

export function PdfBookmarkEditor() {
  const [file, setFile] = useState<File | null>(null);
  const [bookmarks, setBookmarks] = useState<PdfBookmark[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; count: number } | null>(null);

  const load = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setLoading(true);
    setError(null);
    setResult(null);
    setBookmarks([]);
    try {
      const bytes = await readFileBytes(f);
      const [info, existing] = await Promise.all([getPdfInfo(bytes), readPdfBookmarks(bytes)]);
      setPageCount(info.pages);
      setBookmarks(existing.length > 0 ? existing : [{ title: "Page 1", page: 1 }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read bookmarks in this PDF.");
    } finally {
      setLoading(false);
    }
  }, []);

  usePendingInput("pdf-bookmark-editor", (files) => void load(files));

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const cleaned = bookmarks.filter((bookmark) => bookmark.title.trim());
      const bytes = await writePdfBookmarks(await readFileBytes(file), cleaned);
      setResult({ bytes, count: cleaned.length });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save bookmarks.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void load(files)}
        title={file ? file.name : "Drop a PDF to edit its bookmarks"}
        hint="Read and rewrite the document outline locally"
        compact={Boolean(file)}
      />
      {loading && <p className="text-sm text-[var(--text-secondary)]">Reading outline…</p>}
      {error && <ErrorBox message={error} />}
      {file && !loading && pageCount > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Bookmark className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              {bookmarks.length} bookmark{bookmarks.length === 1 ? "" : "s"} · PDF has {pageCount} page{pageCount === 1 ? "" : "s"}
            </p>
            <button
              type="button"
              onClick={() => {
                setBookmarks((prev) => [...prev, { title: `Page ${Math.min(pageCount, prev.length + 1)}`, page: Math.min(pageCount, prev.length + 1) }]);
                setResult(null);
              }}
              className={pdfSecondaryButton}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add bookmark
            </button>
          </div>
          <div className="space-y-2">
            {bookmarks.map((bookmark, index) => (
              <div key={index} className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-[minmax(0,1fr)_110px_auto]">
                <div>
                  <label htmlFor={`bookmark-title-${index}`} className={pdfLabelClass}>Title</label>
                  <input
                    id={`bookmark-title-${index}`}
                    value={bookmark.title}
                    onChange={(event) => {
                      const value = event.target.value;
                      setBookmarks((prev) => prev.map((entry, i) => (i === index ? { ...entry, title: value } : entry)));
                      setResult(null);
                    }}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor={`bookmark-page-${index}`} className={pdfLabelClass}>Page</label>
                  <input
                    id={`bookmark-page-${index}`}
                    type="number"
                    min="1"
                    max={pageCount}
                    value={bookmark.page}
                    onChange={(event) => {
                      const value = Number.parseInt(event.target.value, 10);
                      setBookmarks((prev) =>
                        prev.map((entry, i) => (i === index ? { ...entry, page: Number.isFinite(value) ? value : 1 } : entry))
                      );
                      setResult(null);
                    }}
                    className={pdfMonoInputClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBookmarks((prev) => prev.filter((_, i) => i !== index));
                    setResult(null);
                  }}
                  aria-label={`Remove bookmark ${index + 1}`}
                  className={`${pdfSecondaryButton} self-end`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          {error && <ErrorBox message={error} />}
          <button type="button" onClick={() => void run()} disabled={busy || bookmarks.length === 0} className={pdfPrimaryButton}>
            {busy ? "Saving bookmarks…" : "Save bookmarks to PDF"}
          </button>
        </>
      )}
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.count} bookmark{result.count === 1 ? "" : "s"} saved · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, "bookmarks"))}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function SplitPdfBySize() {
  const [file, setFile] = useState<File | null>(null);
  const [targetKb, setTargetKb] = useState("500");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parts, setParts] = useState<SplitPdfPart[]>([]);
  const [oversized, setOversized] = useState<number[]>([]);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setParts([]);
    setOversized([]);
    try {
      const result = await splitPdfBySize(await readFileBytes(file), Number.parseFloat(targetKb) * 1024);
      setParts(result.parts);
      setOversized(result.oversizedPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not split this PDF by size.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => {
          setFile(files[0] ?? null);
          setParts([]);
          setError(null);
        }}
        title={file ? file.name : "Drop a PDF to split by file size"}
        hint="Greedy page grouping keeps each output near your target size"
        compact={Boolean(file)}
      />
      <div>
        <label htmlFor="split-size-kb" className={pdfLabelClass}>Target size per PDF (KB)</label>
        <input
          id="split-size-kb"
          type="number"
          min="20"
          step="10"
          value={targetKb}
          onChange={(event) => setTargetKb(event.target.value)}
          className={pdfMonoInputClass}
        />
      </div>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void run()} disabled={!file || busy} className={pdfPrimaryButton}>
        {busy ? "Splitting by size…" : "Split PDF by size"}
      </button>
      {parts.length > 0 && file && (
        <PartsResult
          parts={parts}
          baseName={file.name.replace(/\.pdf$/i, "") || "document"}
          note={
            oversized.length > 0
              ? `Page${oversized.length === 1 ? "" : "s"} ${oversized.join(", ")} exceeded the target alone and could not be split further.`
              : undefined
          }
        />
      )}
    </div>
  );
}

export function SplitPdfEveryNPages() {
  const [file, setFile] = useState<File | null>(null);
  const [chunk, setChunk] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parts, setParts] = useState<SplitPdfPart[]>([]);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setParts([]);
    try {
      setParts(await splitPdfEveryNPages(await readFileBytes(file), Number.parseInt(chunk, 10)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not split this PDF into page groups.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => {
          setFile(files[0] ?? null);
          setParts([]);
          setError(null);
        }}
        title={file ? file.name : "Drop a PDF to split every N pages"}
        hint="Produces one PDF for each consecutive group of pages"
        compact={Boolean(file)}
      />
      <div>
        <label htmlFor="split-every-n" className={pdfLabelClass}>Pages per file</label>
        <input
          id="split-every-n"
          type="number"
          min="1"
          value={chunk}
          onChange={(event) => setChunk(event.target.value)}
          className={pdfMonoInputClass}
        />
      </div>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void run()} disabled={!file || busy} className={pdfPrimaryButton}>
        {busy ? "Splitting PDF…" : "Split every N pages"}
      </button>
      {parts.length > 0 && file && (
        <PartsResult parts={parts} baseName={file.name.replace(/\.pdf$/i, "") || "document"} />
      )}
    </div>
  );
}

export function RemoveBlankPagesFromPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [threshold, setThreshold] = useState("0.2");
  const [pages, setPages] = useState<PdfBlankPageInfo[]>([]);
  const [blank, setBlank] = useState<Set<number>>(new Set());
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; removed: number } | null>(null);

  const scan = useCallback(async (target: File, thresholdPercent: number) => {
    setScanning(true);
    setError(null);
    setResult(null);
    setPages([]);
    try {
      const info = await detectBlankPdfPages(await readFileBytes(target), {
        threshold: Math.max(0.0001, thresholdPercent / 100),
        scale: 0.5,
      });
      setPages(info);
      setBlank(new Set(info.filter((page) => page.blank).map((page) => page.pageNumber)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not scan pages in this PDF.");
    } finally {
      setScanning(false);
    }
  }, []);

  usePendingInput("remove-blank-pages-from-pdf", (files) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    void scan(f, Number.parseFloat(threshold) || 0.2);
  });

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const remove = Array.from(blank).sort((a, b) => a - b);
      const bytes = await removePdfPages(await readFileBytes(file), remove);
      setResult({ bytes, removed: remove.length });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove blank pages.");
    } finally {
      setBusy(false);
    }
  };

  const blankCount = blank.size;

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => {
          const f = files[0];
          if (!f) return;
          setFile(f);
          void scan(f, Number.parseFloat(threshold) || 0.2);
        }}
        title={file ? file.name : "Drop a PDF to find and remove blank pages"}
        hint="Pages are rendered at low resolution to measure ink coverage"
        compact={Boolean(file)}
      />
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="blank-threshold" className={pdfLabelClass}>Blank if ink is below (%)</label>
          <input
            id="blank-threshold"
            type="number"
            min="0.01"
            max="5"
            step="0.05"
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
            className={pdfMonoInputClass}
          />
        </div>
        <button
          type="button"
          onClick={() => file && void scan(file, Number.parseFloat(threshold) || 0.2)}
          disabled={!file || scanning}
          className={pdfSecondaryButton}
        >
          <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
          {scanning ? "Scanning…" : "Rescan"}
        </button>
      </div>
      {error && <ErrorBox message={error} />}
      {pages.length > 0 && (
        <div className={`${pdfCardClass} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[var(--text-primary)]">
              {blankCount} of {pages.length} pages marked blank — tick or untick pages to override
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setBlank(new Set(pages.filter((page) => page.blank).map((page) => page.pageNumber)))} className={pdfSecondaryButton}>
                Reset to scan
              </button>
              <button type="button" onClick={() => setBlank(new Set())} className={pdfSecondaryButton}>
                Clear selection
              </button>
            </div>
          </div>
          <div className="grid max-h-64 gap-2 overflow-auto sm:grid-cols-2">
            {pages.map((page) => (
              <label
                key={page.pageNumber}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={blank.has(page.pageNumber)}
                    onChange={(event) => {
                      setBlank((prev) => {
                        const next = new Set(prev);
                        if (event.target.checked) next.add(page.pageNumber);
                        else next.delete(page.pageNumber);
                        return next;
                      });
                      setResult(null);
                    }}
                    className="accent-[var(--accent-primary)]"
                  />
                  Page {page.pageNumber}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  ink {(page.inkRatio * 100).toFixed(3)}%
                </span>
              </label>
            ))}
          </div>
          <button type="button" onClick={() => void run()} disabled={busy || blankCount === 0} className={pdfPrimaryButton}>
            {busy ? "Removing pages…" : `Remove ${blankCount} blank page${blankCount === 1 ? "" : "s"}`}
          </button>
        </div>
      )}
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            Removed {result.removed} page{result.removed === 1 ? "" : "s"} · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, "no-blank-pages"))}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function MergePdfAndImages() {
  const [items, setItems] = useState<{ id: string; file: File }[]>([]);
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [margin, setMargin] = useState("24");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const addFiles = useCallback((files: File[]) => {
    const accepted = files.filter(
      (file) => /\.pdf$/i.test(file.name) || file.type === "application/pdf" || file.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(file.name)
    );
    if (accepted.length === 0) {
      setError("Choose PDF, PNG, JPG or WebP files.");
      return;
    }
    setError(null);
    setResult(null);
    setItems((prev) => [
      ...prev,
      ...accepted.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
        file,
      })),
    ]);
  }, []);

  usePendingInput("merge-pdf-and-images", addFiles);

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
    if (items.length === 0) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const sources: MergeSource[] = [];
      for (const item of items) {
        const file = item.file;
        if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
          sources.push({ kind: "pdf", name: file.name, bytes: await readFileBytes(file) });
        } else if (file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name)) {
          sources.push({ kind: "image", name: file.name, bytes: await readFileBytes(file), mime: "image/jpeg" });
        } else if (file.type === "image/png" || /\.png$/i.test(file.name)) {
          sources.push({ kind: "image", name: file.name, bytes: await readFileBytes(file), mime: "image/png" });
        } else {
          sources.push({ kind: "image", name: file.name, bytes: await imageFileToPng(file), mime: "image/png" });
        }
      }
      const bytes = await mergePdfsAndImages(sources, {
        pageSize,
        orientation,
        margin: Number.parseFloat(margin),
      });
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not merge these files.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={addFiles}
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
        title={items.length ? "Add more PDFs or images" : "Drop PDFs and images to merge"}
        hint="PDF · PNG · JPG · WebP · reorder before merging"
        compact={items.length > 0}
      />
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item, index) => {
            const isPdf = /\.pdf$/i.test(item.file.name) || item.file.type === "application/pdf";
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] font-mono text-xs font-semibold text-[var(--accent-primary)]">
                  {index + 1}
                </span>
                {isPdf ? (
                  <FileText className="h-4 w-4 shrink-0 text-[var(--danger)]" aria-hidden="true" />
                ) : (
                  <FileImage className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 truncate text-sm text-[var(--text-primary)]">{item.file.name}</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">{formatFileSize(item.file.size)}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${item.file.name} up`} className={`${pdfSecondaryButton} px-1.5 disabled:opacity-30`}>
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} aria-label={`Move ${item.file.name} down`} className={`${pdfSecondaryButton} px-1.5 disabled:opacity-30`}>
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setItems((prev) => prev.filter((entry) => entry.id !== item.id));
                      setResult(null);
                    }}
                    aria-label={`Remove ${item.file.name}`}
                    className={`${pdfSecondaryButton} px-1.5 hover:text-[var(--danger)]`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="merge-mixed-size" className={pdfLabelClass}>Image page size</label>
          <select id="merge-mixed-size" value={pageSize} onChange={(event) => setPageSize(event.target.value as "a4" | "letter" | "fit")} className={selectClass}>
            <option value="a4">A4</option>
            <option value="letter">Letter</option>
            <option value="fit">Fit to image</option>
          </select>
        </div>
        <div>
          <label htmlFor="merge-mixed-orientation" className={pdfLabelClass}>Image orientation</label>
          <select id="merge-mixed-orientation" value={orientation} onChange={(event) => setOrientation(event.target.value as "portrait" | "landscape")} className={selectClass}>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>
        <div>
          <label htmlFor="merge-mixed-margin" className={pdfLabelClass}>Image margin (pt)</label>
          <input id="merge-mixed-margin" type="number" min="0" max="120" value={margin} onChange={(event) => setMargin(event.target.value)} className={pdfMonoInputClass} />
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void run()} disabled={busy || items.length === 0} className={pdfPrimaryButton}>
          {busy ? "Merging files…" : `Merge ${items.length || ""} file${items.length === 1 ? "" : "s"}`}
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
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.pages} page{result.pages === 1 ? "" : "s"} from {items.length} files · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button type="button" onClick={() => downloadBytes(result.bytes, "merged-pdf-and-images.pdf")} className={pdfPrimaryButton}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function PdfFileSizeChecker() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<{ pages: number; sizes: PdfPageSizeInfo[]; title: string; author: string } | null>(null);

  const run = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const data = await getPdfInfo(await readFileBytes(f));
      setInfo({ pages: data.pages, sizes: data.sizes, title: data.title, author: data.author });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not inspect this PDF.");
    } finally {
      setBusy(false);
    }
  }, []);

  usePendingInput("pdf-file-size-checker", (files) => void run(files));

  const summary = useMemo(() => {
    if (!file || !info) return null;
    const avg = info.pages > 0 ? file.size / info.pages : 0;
    const first = info.sizes[0];
    return { avg, first };
  }, [file, info]);

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void run(files)}
        title={file ? file.name : "Drop a PDF to check its file size"}
        hint="Shows total size, average bytes per page, page count and metadata"
        compact={Boolean(file)}
      />
      {busy && <p className="text-sm text-[var(--text-secondary)]">Inspecting PDF…</p>}
      {error && <ErrorBox message={error} />}
      {info && file && summary && (
        <div className={`${pdfCardClass} space-y-3`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "File size", value: formatFileSize(file.size) },
              { label: "Pages", value: String(info.pages) },
              { label: "Average per page", value: formatFileSize(Math.round(summary.avg)) },
              {
                label: "Page size",
                value: summary.first ? `${summary.first.width.toFixed(0)} × ${summary.first.height.toFixed(0)} pt` : "—",
              },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">{item.label}</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[var(--text-primary)]">{item.value}</div>
              </div>
            ))}
          </div>
          {(info.title || info.author) && (
            <p className="text-xs text-[var(--text-secondary)]">
              {info.title && <>Title: {info.title}</>}
              {info.title && info.author && " · "}
              {info.author && <>Author: {info.author}</>}
            </p>
          )}
          <p className="text-xs text-[var(--text-muted)]">
            Tip: if the file is too large for an upload limit, use Compress PDF or Split PDF by Size next.
          </p>
        </div>
      )}
    </div>
  );
}
