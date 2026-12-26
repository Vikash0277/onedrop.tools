"use client";

import { useCallback, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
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
import { usePendingInput } from "@/hooks/usePendingInput";
import { loadImageFile } from "@/lib/image";
import { getPdfPageCount } from "@/lib/pdfTools";
import { renderPdfToImages, type PdfRenderMime } from "@/lib/pdfRender";
import {
  addHeaderFooterToPdf,
  addImageToPdf,
  addMarginsToPdf,
  addTextToPdf,
  base64ToPdfBytes,
  bytesToBase64,
  createZipStore,
  interleavePdfs,
  reversePdfPages,
  type TextPosition,
} from "@/lib/engines/pdfPhase4";

const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

const POSITIONS: { value: TextPosition; label: string }[] = [
  { value: "top-left", label: "Top left" },
  { value: "top-center", label: "Top center" },
  { value: "top-right", label: "Top right" },
  { value: "middle-left", label: "Middle left" },
  { value: "middle-center", label: "Middle center" },
  { value: "middle-right", label: "Middle right" },
  { value: "bottom-left", label: "Bottom left" },
  { value: "bottom-center", label: "Bottom center" },
  { value: "bottom-right", label: "Bottom right" },
];

export async function imageFileToPng(file: File): Promise<Uint8Array> {
  const loaded = await loadImageFile(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 4000 / Math.max(loaded.width, loaded.height));
    canvas.width = Math.max(1, Math.round(loaded.width * scale));
    canvas.height = Math.max(1, Math.round(loaded.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is unavailable in this browser.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(loaded.image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("Could not encode this WebP image."));
      }, "image/png");
    });
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(loaded.url);
  }
}

export function ReversePdfPages() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const run = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await reversePdfPages(await readFileBytes(f));
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reverse this PDF.");
    } finally {
      setBusy(false);
    }
  }, []);

  usePendingInput("reverse-pdf-pages", (files) => void run(files));

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void run(files)}
        title={file ? file.name : "Drop a PDF to reverse its page order"}
        hint="Last page becomes page 1 · processed locally"
        compact={Boolean(file)}
      />
      {error && <ErrorBox message={error} />}
      {busy && <p className="text-sm text-[var(--text-secondary)]">Reversing pages…</p>}
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.pages} page{result.pages === 1 ? "" : "s"} reversed · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, "reversed"))}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download reversed PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function InterleavePdfPages() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const run = async () => {
    if (!fileA || !fileB) {
      setError("Add both PDFs to interleave.");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await interleavePdfs(await readFileBytes(fileA), await readFileBytes(fileB));
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not interleave these PDFs.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <PdfDropzone
          onFiles={(files) => {
            setFileA(files[0] ?? null);
            setResult(null);
            setError(null);
          }}
          title={fileA ? `First: ${fileA.name}` : "Drop First PDF (A)"}
          hint="A1, A2, A3…"
          compact={Boolean(fileA)}
        />
        <PdfDropzone
          onFiles={(files) => {
            setFileB(files[0] ?? null);
            setResult(null);
            setError(null);
          }}
          title={fileB ? `Second: ${fileB.name}` : "Drop Second PDF (B)"}
          hint="B1, B2, B3…"
          compact={Boolean(fileB)}
        />
      </div>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void run()} disabled={!fileA || !fileB || busy} className={pdfPrimaryButton}>
        {busy ? "Interleaving…" : "Interleave PDF pages"}
      </button>
      {result && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.pages} pages · A1, B1, A2, B2… · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, "interleaved.pdf")}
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

export function WebpToPdf() {
  const [items, setItems] = useState<{ id: string; file: File }[]>([]);
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const addFiles = useCallback((files: File[]) => {
    const accepted = files.filter(
      (file) => file.type === "image/webp" || /\.webp$/i.test(file.name)
    );
    if (accepted.length === 0) {
      setError("Choose one or more WebP images.");
      return;
    }
    setError(null);
    setResult(null);
    setItems((prev) => [
      ...prev,
      ...accepted.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}`,
        file,
      })),
    ]);
  }, []);

  usePendingInput("webp-to-pdf", addFiles);

  const run = async () => {
    if (items.length === 0) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const { imagesToPdf } = await import("@/lib/pdfTools");
      const images = [];
      for (const item of items) {
        images.push({
          name: item.file.name,
          bytes: await imageFileToPng(item.file),
          mime: "image/png" as const,
        });
      }
      const bytes = await imagesToPdf(images, { pageSize, orientation: "portrait", margin: 24 });
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert these WebP images.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={addFiles}
        multiple
        accept=".webp,image/webp"
        title={items.length ? "Add more WebP images" : "Drop WebP images to convert to PDF"}
        hint="WebP in · one PDF out · each image gets its own page"
        compact={items.length > 0}
      />
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
            >
              <span className="min-w-0 flex-1 truncate text-sm text-[var(--text-primary)]">{item.file.name}</span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">{formatFileSize(item.file.size)}</span>
              <button
                type="button"
                onClick={() => {
                  setItems((prev) => prev.filter((entry) => entry.id !== item.id));
                  setResult(null);
                }}
                aria-label={`Remove ${item.file.name}`}
                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="webp-pdf-size" className={pdfLabelClass}>Page size</label>
          <select
            id="webp-pdf-size"
            value={pageSize}
            onChange={(event) => setPageSize(event.target.value as "a4" | "letter" | "fit")}
            className={selectClass}
          >
            <option value="a4">A4</option>
            <option value="letter">Letter</option>
            <option value="fit">Fit to image</option>
          </select>
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void run()} disabled={busy || items.length === 0} className={pdfPrimaryButton}>
        {busy ? "Creating PDF…" : "Convert WebP to PDF"}
      </button>
      {result && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.pages} page{result.pages === 1 ? "" : "s"} · {formatFileSize(result.bytes.byteLength)}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, "webp-images.pdf")}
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

function PdfRasterTool({ mime }: { mime: PdfRenderMime }) {
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState("1.5");
  const [quality, setQuality] = useState("0.92");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pages, setPages] = useState<{ name: string; blob: Blob }[]>([]);

  const ext = mime === "image/webp" ? "webp" : "bmp";
  const label = ext.toUpperCase();

  const run = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setBusy(true);
    setError(null);
    setPages([]);
    try {
      const numericScale = Number.parseFloat(scale);
      const numericQuality = Number.parseFloat(quality);
      const rendered = await renderPdfToImages(await readFileBytes(f), {
        mime,
        scale: Number.isFinite(numericScale) ? numericScale : 1.5,
        quality: Number.isFinite(numericQuality) ? numericQuality : 0.92,
      });
      const base = f.name.replace(/\.pdf$/i, "") || "document";
      const width = Math.max(2, String(rendered.length).length);
      setPages(
        rendered.map((page) => ({
          name: `${base}-page-${String(page.pageNumber).padStart(width, "0")}.${ext}`,
          blob: page.blob,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not convert this PDF to ${label}.`);
    } finally {
      setBusy(false);
    }
  }, [ext, label, mime, quality, scale]);

  usePendingInput(`pdf-to-${ext}`, (files) => void run(files));

  const downloadZip = async () => {
    try {
      const files = [];
      for (const page of pages) {
        files.push({ name: page.name, bytes: new Uint8Array(await page.blob.arrayBuffer()) });
      }
      downloadBytes(createZipStore(files), `pdf-to-${ext}.zip`, "application/zip");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build the ZIP file.");
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void run(files)}
        title={file ? file.name : `Drop a PDF to convert to ${label} images`}
        hint={`Each page becomes a ${label} image · runs in your browser`}
        compact={Boolean(file)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${ext}-scale`} className={pdfLabelClass}>Render scale</label>
          <select id={`${ext}-scale`} value={scale} onChange={(event) => setScale(event.target.value)} className={selectClass}>
            <option value="1">1× (screen)</option>
            <option value="1.5">1.5× (balanced)</option>
            <option value="2">2× (high quality)</option>
            <option value="3">3× (large print)</option>
          </select>
        </div>
        {mime === "image/webp" && (
          <div>
            <label htmlFor="webp-quality" className={pdfLabelClass}>WebP quality ({Math.round(Number(quality) * 100)}%)</label>
            <input
              id="webp-quality"
              type="range"
              min="0.4"
              max="1"
              step="0.02"
              value={quality}
              onChange={(event) => setQuality(event.target.value)}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        )}
      </div>
      {error && <ErrorBox message={error} />}
      {busy && <p className="text-sm text-[var(--text-secondary)]">Rendering pages to {label}…</p>}
      {pages.length > 0 && (
        <div className={`${pdfCardClass} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-primary)]">
              {pages.length} {label} page{pages.length === 1 ? "" : "s"} ready
            </p>
            <button type="button" onClick={() => void downloadZip()} className={pdfPrimaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download ZIP
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {pages.map((page) => (
              <button
                key={page.name}
                type="button"
                onClick={() => void page.blob.arrayBuffer().then((buffer) => downloadBytes(new Uint8Array(buffer), page.name, mime))}
                className={`${pdfSecondaryButton} justify-between`}
              >
                <span className="truncate">{page.name}</span>
                <span className="font-mono text-[11px]">{formatFileSize(page.blob.size)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PdfToWebp() {
  return <PdfRasterTool mime="image/webp" />;
}

export function PdfToBmp() {
  return <PdfRasterTool mime="image/bmp" />;
}

export function PdfToBase64() {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState("");
  const [withPrefix, setWithPrefix] = useState(false);

  const run = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setError(null);
    setOutput("");
    try {
      const bytes = await readFileBytes(f);
      const encoded = bytesToBase64(bytes);
      setOutput(withPrefix ? `data:application/pdf;base64,${encoded}` : encoded);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not encode this PDF.");
    }
  }, [withPrefix]);

  usePendingInput("pdf-to-base64", (files) => void run(files));

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void run(files)}
        title={file ? file.name : "Drop a PDF to encode as Base64"}
        hint="PDF bytes become a Base64 text string locally"
        compact={Boolean(file)}
      />
      <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
        <input
          type="checkbox"
          checked={withPrefix}
          onChange={(event) => {
            setWithPrefix(event.target.checked);
            if (file) void run([file]);
          }}
          className="accent-[var(--accent-primary)]"
        />
        Include data URL prefix
      </label>
      {error && <ErrorBox message={error} />}
      {output && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {output.length.toLocaleString()} characters{file ? ` · ${formatFileSize(file.size)}` : ""}
            </span>
            <ResultActions value={output} fileName={`${(file?.name ?? "document.pdf").replace(/\.pdf$/i, "")}.base64.txt`} />
          </div>
          <textarea
            readOnly
            value={output}
            aria-label="Base64 encoded PDF"
            className="min-h-56 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-sm text-[var(--text-primary)]"
          />
        </>
      )}
    </div>
  );
}

export function Base64ToPdf() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const decode = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = base64ToPdfBytes(input);
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decode this Base64 PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="base64-pdf-input" className={pdfLabelClass}>
          Base64 PDF data
        </label>
        <textarea
          id="base64-pdf-input"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setResult(null);
            setError(null);
          }}
          placeholder="Paste Base64 here, or a full data:application/pdf;base64,… string"
          className="min-h-56 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
      </div>
      {error && <ErrorBox message={error} />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void decode()} disabled={busy || !input.trim()} className={pdfPrimaryButton}>
          {busy ? "Decoding…" : "Decode Base64 to PDF"}
        </button>
        {result && (
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, "decoded.pdf")}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </button>
        )}
      </div>
      {result && (
        <p className="text-sm text-[var(--text-primary)]">
          Valid PDF · {result.pages} page{result.pages === 1 ? "" : "s"} · {formatFileSize(result.bytes.byteLength)}
        </p>
      )}
    </div>
  );
}

function SinglePdfAction({
  pendingKey,
  title,
  hint,
  buttonLabel,
  outputSuffix,
  run,
}: {
  pendingKey: string;
  title: string;
  hint: string;
  buttonLabel: string;
  outputSuffix: string;
  run: (bytes: Uint8Array) => Promise<Uint8Array>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const process = useCallback(async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await run(await readFileBytes(f));
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process this PDF.");
    } finally {
      setBusy(false);
    }
  }, [run]);

  usePendingInput(pendingKey, (files) => void process(files));

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(files) => void process(files)}
        title={file ? file.name : title}
        hint={hint}
        compact={Boolean(file)}
      />
      {error && <ErrorBox message={error} />}
      {busy && <p className="text-sm text-[var(--text-secondary)]">Applying changes…</p>}
      {result && file && (
        <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-[var(--text-primary)]">
            {result.pages} page{result.pages === 1 ? "" : "s"} · {formatFileSize(result.bytes.byteLength)} · {buttonLabel}
          </p>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, outputPdfName(file.name, outputSuffix))}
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

export function AddHeaderFooterToPdf() {
  const [header, setHeader] = useState("Confidential");
  const [footer, setFooter] = useState("");
  const [headerAlign, setHeaderAlign] = useState<"left" | "center" | "right">("center");
  const [footerAlign, setFooterAlign] = useState<"left" | "center" | "right">("center");
  const [fontSize, setFontSize] = useState("10");
  const [margin, setMargin] = useState("24");
  const [pages, setPages] = useState("");
  const [pageNumbers, setPageNumbers] = useState(true);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="pdf-header-text" className={pdfLabelClass}>Header text</label>
          <input
            id="pdf-header-text"
            value={header}
            onChange={(event) => setHeader(event.target.value)}
            placeholder="Leave empty for no header"
            className={pdfInputClass}
          />
        </div>
        <div>
          <label htmlFor="pdf-footer-text" className={pdfLabelClass}>Footer text</label>
          <input
            id="pdf-footer-text"
            value={footer}
            onChange={(event) => setFooter(event.target.value)}
            placeholder="Optional footer text"
            className={pdfInputClass}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="pdf-header-align" className={pdfLabelClass}>Header align</label>
          <select id="pdf-header-align" value={headerAlign} onChange={(e) => setHeaderAlign(e.target.value as "left" | "center" | "right")} className={selectClass}>
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
        <div>
          <label htmlFor="pdf-footer-align" className={pdfLabelClass}>Footer align</label>
          <select id="pdf-footer-align" value={footerAlign} onChange={(e) => setFooterAlign(e.target.value as "left" | "center" | "right")} className={selectClass}>
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </div>
        <div>
          <label htmlFor="pdf-hf-size" className={pdfLabelClass}>Font size</label>
          <input id="pdf-hf-size" type="number" min="6" max="36" value={fontSize} onChange={(e) => setFontSize(e.target.value)} className={pdfMonoInputClass} />
        </div>
        <div>
          <label htmlFor="pdf-hf-margin" className={pdfLabelClass}>Margin (pt)</label>
          <input id="pdf-hf-margin" type="number" min="8" max="96" value={margin} onChange={(e) => setMargin(e.target.value)} className={pdfMonoInputClass} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="pdf-hf-pages" className={pdfLabelClass}>Pages (blank = all, e.g. 1,3-5)</label>
          <input id="pdf-hf-pages" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" className={pdfMonoInputClass} />
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm text-[var(--text-secondary)]">
          <input type="checkbox" checked={pageNumbers} onChange={(e) => setPageNumbers(e.target.checked)} className="accent-[var(--accent-primary)]" />
          Add page numbers
        </label>
      </div>
      <SinglePdfAction
        pendingKey="add-header-footer-to-pdf"
        title="Drop a PDF to add headers and footers"
        hint="Text and page numbers are drawn on top of the PDF locally"
        buttonLabel="Header/footer added"
        outputSuffix="header-footer"
        run={(bytes) =>
          addHeaderFooterToPdf(bytes, {
            header,
            footer,
            headerAlign,
            footerAlign,
            fontSize: Number.parseFloat(fontSize),
            margin: Number.parseFloat(margin),
            pages,
            pageNumbers,
          })
        }
      />
    </div>
  );
}

export function AddTextToPdf() {
  const [text, setText] = useState("CONFIDENTIAL");
  const [position, setPosition] = useState<TextPosition>("middle-center");
  const [fontSize, setFontSize] = useState("28");
  const [color, setColor] = useState("#dc2626");
  const [opacity, setOpacity] = useState("0.85");
  const [margin, setMargin] = useState("32");
  const [pages, setPages] = useState("");

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="add-text-pdf-text" className={pdfLabelClass}>Text to add (line breaks supported)</label>
        <textarea
          id="add-text-pdf-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-24 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="add-text-position" className={pdfLabelClass}>Position</label>
          <select id="add-text-position" value={position} onChange={(e) => setPosition(e.target.value as TextPosition)} className={selectClass}>
            {POSITIONS.map((entry) => (
              <option key={entry.value} value={entry.value}>{entry.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="add-text-size" className={pdfLabelClass}>Font size</label>
          <input id="add-text-size" type="number" min="6" max="96" value={fontSize} onChange={(e) => setFontSize(e.target.value)} className={pdfMonoInputClass} />
        </div>
        <div>
          <label htmlFor="add-text-color" className={pdfLabelClass}>Color (hex)</label>
          <input id="add-text-color" value={color} onChange={(e) => setColor(e.target.value)} className={pdfMonoInputClass} />
        </div>
        <div>
          <label htmlFor="add-text-opacity" className={pdfLabelClass}>Opacity (0.05–1)</label>
          <input id="add-text-opacity" type="number" min="0.05" max="1" step="0.05" value={opacity} onChange={(e) => setOpacity(e.target.value)} className={pdfMonoInputClass} />
        </div>
        <div>
          <label htmlFor="add-text-margin" className={pdfLabelClass}>Margin (pt)</label>
          <input id="add-text-margin" type="number" min="8" max="120" value={margin} onChange={(e) => setMargin(e.target.value)} className={pdfMonoInputClass} />
        </div>
        <div>
          <label htmlFor="add-text-pages" className={pdfLabelClass}>Pages (blank = all)</label>
          <input id="add-text-pages" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" className={pdfMonoInputClass} />
        </div>
      </div>
      <SinglePdfAction
        pendingKey="add-text-to-pdf"
        title="Drop a PDF to add text"
        hint="Overlay a stamp, notice or label on chosen pages"
        buttonLabel="Text added"
        outputSuffix="with-text"
        run={(bytes) =>
          addTextToPdf(bytes, {
            text,
            position,
            fontSize: Number.parseFloat(fontSize),
            color,
            opacity: Number.parseFloat(opacity),
            margin: Number.parseFloat(margin),
            pages,
          })
        }
      />
    </div>
  );
}

export function AddImageToPdf() {
  const [image, setImage] = useState<File | null>(null);
  const [position, setPosition] = useState<TextPosition>("bottom-right");
  const [widthPercent, setWidthPercent] = useState("28");
  const [opacity, setOpacity] = useState("1");
  const [margin, setMargin] = useState("24");
  const [pages, setPages] = useState("");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <PdfDropzone
          onFiles={(files) => setImage(files[0] ?? null)}
          accept=".png,.jpg,.jpeg,image/png,image/jpeg"
          title={image ? `Image: ${image.name}` : "Drop a PNG or JPG image"}
          hint="Logo, signature or stamp · PNG with transparency supported"
          compact={Boolean(image)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="add-image-position" className={pdfLabelClass}>Position</label>
            <select id="add-image-position" value={position} onChange={(e) => setPosition(e.target.value as TextPosition)} className={selectClass}>
              {POSITIONS.map((entry) => (
                <option key={entry.value} value={entry.value}>{entry.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="add-image-width" className={pdfLabelClass}>Width (% of page)</label>
            <input id="add-image-width" type="number" min="5" max="100" value={widthPercent} onChange={(e) => setWidthPercent(e.target.value)} className={pdfMonoInputClass} />
          </div>
          <div>
            <label htmlFor="add-image-opacity" className={pdfLabelClass}>Opacity (0.05–1)</label>
            <input id="add-image-opacity" type="number" min="0.05" max="1" step="0.05" value={opacity} onChange={(e) => setOpacity(e.target.value)} className={pdfMonoInputClass} />
          </div>
          <div>
            <label htmlFor="add-image-margin" className={pdfLabelClass}>Margin (pt)</label>
            <input id="add-image-margin" type="number" min="0" max="120" value={margin} onChange={(e) => setMargin(e.target.value)} className={pdfMonoInputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="add-image-pages" className={pdfLabelClass}>Pages (blank = all, e.g. 1,3-5)</label>
            <input id="add-image-pages" value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" className={pdfMonoInputClass} />
          </div>
        </div>
      </div>
      <SinglePdfAction
        pendingKey="add-image-to-pdf"
        title="Drop the PDF to place the image on"
        hint={image ? "Image ready — add the PDF now" : "Add an image above, then choose the PDF"}
        buttonLabel="Image added"
        outputSuffix="with-image"
        run={async (bytes) => {
          if (!image) throw new Error("Add a PNG or JPG image to place on the PDF.");
          const mime: "image/png" | "image/jpeg" =
            image.type === "image/png" || /\.png$/i.test(image.name) ? "image/png" : "image/jpeg";
          return addImageToPdf(bytes, {
            imageBytes: await readFileBytes(image),
            mime,
            position,
            widthPercent: Number.parseFloat(widthPercent),
            opacity: Number.parseFloat(opacity),
            margin: Number.parseFloat(margin),
            pages,
          });
        }}
      />
    </div>
  );
}

export function AddMarginsToPdf() {
  const [top, setTop] = useState("24");
  const [right, setRight] = useState("24");
  const [bottom, setBottom] = useState("24");
  const [left, setLeft] = useState("24");

  const setAll = (value: string) => {
    setTop(value);
    setRight(value);
    setBottom(value);
    setLeft(value);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="margin-all" className={pdfLabelClass}>Set all sides (pt)</label>
          <input id="margin-all" type="number" min="0" max="300" defaultValue="24" onChange={(e) => setAll(e.target.value)} className={pdfMonoInputClass} />
        </div>
        <span className="pb-2 text-xs text-[var(--text-muted)]">or set each side below</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { id: "margin-top", label: "Top", value: top, set: setTop },
          { id: "margin-right", label: "Right", value: right, set: setRight },
          { id: "margin-bottom", label: "Bottom", value: bottom, set: setBottom },
          { id: "margin-left", label: "Left", value: left, set: setLeft },
        ].map((entry) => (
          <div key={entry.id}>
            <label htmlFor={entry.id} className={pdfLabelClass}>{entry.label} (pt)</label>
            <input
              id={entry.id}
              type="number"
              min="0"
              max="300"
              value={entry.value}
              onChange={(event) => entry.set(event.target.value)}
              className={pdfMonoInputClass}
            />
          </div>
        ))}
      </div>
      <SinglePdfAction
        pendingKey="add-margins-to-pdf"
        title="Drop a PDF to add white margins"
        hint="Enlarges each page by the margin you choose · content is not scaled"
        buttonLabel="Margins added"
        outputSuffix="with-margins"
        run={(bytes) =>
          addMarginsToPdf(bytes, {
            top: Number.parseFloat(top),
            right: Number.parseFloat(right),
            bottom: Number.parseFloat(bottom),
            left: Number.parseFloat(left),
          })
        }
      />
    </div>
  );
}
