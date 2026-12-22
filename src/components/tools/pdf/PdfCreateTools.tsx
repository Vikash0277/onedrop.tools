"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, FileText, Hash, Images, Trash2, Type } from "lucide-react";
import {
  addPageNumbers,
  addWatermark,
  getPdfPageCount,
  imagesToPdf,
  textToPdf,
  type ImageForPdf,
  type PageNumberPosition,
  type PdfOrientation,
  type PdfPageSize,
} from "@/lib/pdfTools";
import { loadImageFile } from "@/lib/image";
import { consumePendingText } from "@/lib/pendingInputStore";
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

async function encodeImageToPng(file: File): Promise<Uint8Array> {
  const loaded = await loadImageFile(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 4000 / Math.max(loaded.width, loaded.height));
    canvas.width = Math.max(1, Math.round(loaded.width * scale));
    canvas.height = Math.max(1, Math.round(loaded.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    ctx.drawImage(loaded.image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("Could not encode this image."));
      }, "image/png");
    });
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(loaded.url);
  }
}

type ImageInputMode = "jpg" | "png" | "any";

interface ImagesToPdfToolProps {
  pendingKey: string;
  mode: ImageInputMode;
  accept: string;
  title: string;
  hint: string;
}

function ImagesToPdfTool({ pendingKey, mode, accept, title, hint }: ImagesToPdfToolProps) {
  const [items, setItems] = useState<{ id: string; file: File }[]>([]);
  const [pageSize, setPageSize] = useState<PdfPageSize>("a4");
  const [orientation, setOrientation] = useState<PdfOrientation>("portrait");
  const [margin, setMargin] = useState("24");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const addFiles = useCallback(
    (files: File[]) => {
      const accepted = files.filter((file) => {
        if (mode === "jpg") {
          return file.type === "image/jpeg" || /\.(jpe?g)$/i.test(file.name);
        }
        if (mode === "png") {
          return file.type === "image/png" || /\.png$/i.test(file.name);
        }
        return file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);
      });

      if (accepted.length === 0) {
        setError(
          mode === "jpg"
            ? "Choose one or more JPG or JPEG images."
            : mode === "png"
              ? "Choose one or more PNG images."
              : "Choose one or more image files."
        );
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
    },
    [mode]
  );

  usePendingInput(pendingKey, (files) => {
    addFiles(files);
  });

  const run = async () => {
    if (items.length === 0) {
      setError("Add at least one image first.");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const images: ImageForPdf[] = [];
      for (const item of items) {
        const file = item.file;
        if (mode === "jpg") {
          images.push({
            name: file.name,
            bytes: await readFileBytes(file),
            mime: "image/jpeg",
          });
        } else if (mode === "png") {
          images.push({
            name: file.name,
            bytes: await readFileBytes(file),
            mime: "image/png",
          });
        } else if (
          file.type === "image/jpeg" ||
          (/\.(jpe?g)$/i.test(file.name) && file.type !== "image/png")
        ) {
          images.push({
            name: file.name,
            bytes: await readFileBytes(file),
            mime: "image/jpeg",
          });
        } else if (file.type === "image/png" || /\.png$/i.test(file.name)) {
          images.push({
            name: file.name,
            bytes: await readFileBytes(file),
            mime: "image/png",
          });
        } else {
          images.push({
            name: file.name,
            bytes: await encodeImageToPng(file),
            mime: "image/png",
          });
        }
      }

      const marginValue = Number.parseFloat(margin);
      const bytes = await imagesToPdf(images, {
        pageSize,
        orientation,
        margin: Number.isFinite(marginValue) ? marginValue : 24,
      });
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the PDF.");
    } finally {
      setBusy(false);
    }
  };

  const baseName =
    items[0]?.file.name.replace(/\.[^.]+$/, "") || pendingKey.replace(/-pdf$/, "");

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={addFiles}
        multiple
        accept={accept}
        title={items.length ? "Add more images" : title}
        hint={hint}
        compact={items.length > 0}
      />

      {error && <ErrorBox message={error} />}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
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
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="img-pdf-size" className={pdfLabelClass}>
            Page size
          </label>
          <select
            id="img-pdf-size"
            value={pageSize}
            onChange={(event) => setPageSize(event.target.value as PdfPageSize)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
            <option value="fit">Fit image size</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="img-pdf-orientation" className={pdfLabelClass}>
            Orientation
          </label>
          <select
            id="img-pdf-orientation"
            value={orientation}
            disabled={pageSize === "fit"}
            onChange={(event) => setOrientation(event.target.value as PdfOrientation)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-50"
          >
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="img-pdf-margin" className={pdfLabelClass}>
            Margin (pt)
          </label>
          <input
            id="img-pdf-margin"
            type="number"
            min={0}
            max={120}
            value={margin}
            onChange={(event) => setMargin(event.target.value)}
            className={pdfMonoInputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy || items.length === 0}
          className={pdfPrimaryButton}
        >
          <Images className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? "Building PDF…" : "Convert to PDF"}</span>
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
            Clear images
          </button>
        )}
      </div>

      {result && (
        <div className={pdfCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                PDF ready
              </div>
              <p className="mt-1 text-sm text-[var(--text-primary)]">
                {result.pages} page{result.pages === 1 ? "" : "s"} ·{" "}
                {formatFileSize(result.bytes.byteLength)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadBytes(result.bytes, `${baseName}-from-images.pdf`)}
              className={pdfPrimaryButton}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function JpgToPdf() {
  return (
    <ImagesToPdfTool
      pendingKey="jpg-to-pdf"
      mode="jpg"
      accept="image/jpeg,.jpg,.jpeg"
      title="Drop JPG images to convert to PDF"
      hint="JPG / JPEG in · one PDF out · reorder by selection"
    />
  );
}

export function PngToPdf() {
  return (
    <ImagesToPdfTool
      pendingKey="png-to-pdf"
      mode="png"
      accept="image/png,.png"
      title="Drop PNG images to convert to PDF"
      hint="PNG in · transparency kept on white page · one PDF out"
    />
  );
}

export function ImageToPdf() {
  return (
    <ImagesToPdfTool
      pendingKey="image-to-pdf"
      mode="any"
      accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.bmp,.svg"
      title="Drop images to combine into a PDF"
      hint="PNG · JPG · WebP · GIF · BMP · SVG · processed locally"
    />
  );
}

export function TextToPdf() {
  const [text, setText] = useState("");
  const [pageSize, setPageSize] = useState<"a4" | "letter">("a4");
  const [fontSize, setFontSize] = useState("12");
  const [margin, setMargin] = useState("50");
  const [lineHeight, setLineHeight] = useState("1.45");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  useEffect(() => {
    const loadPending = () => {
      const pending = consumePendingText("text-to-pdf");
      if (pending !== null) {
        queueMicrotask(() => {
          setText(pending);
          setResult(null);
        });
      }
    };
    loadPending();
    window.addEventListener("onedrop:pending-input", loadPending);
    return () => window.removeEventListener("onedrop:pending-input", loadPending);
  }, []);

  const run = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const bytes = await textToPdf(text, {
        pageSize,
        fontSize: Number.parseFloat(fontSize),
        margin: Number.parseFloat(margin),
        lineHeight: Number.parseFloat(lineHeight),
      });
      setResult({ bytes, pages: await getPdfPageCount(bytes) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="text-to-pdf-input" className={pdfLabelClass}>
            Text content
          </label>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {text.length.toLocaleString()} chars
          </span>
        </div>
        <textarea
          id="text-to-pdf-input"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setResult(null);
          }}
          rows={9}
          placeholder="Type or paste text here. Line breaks and long lines are wrapped automatically across pages."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="text-pdf-size" className={pdfLabelClass}>
            Page size
          </label>
          <select
            id="text-pdf-size"
            value={pageSize}
            onChange={(event) => setPageSize(event.target.value as "a4" | "letter")}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="text-pdf-font" className={pdfLabelClass}>
            Font size (pt)
          </label>
          <input
            id="text-pdf-font"
            type="number"
            min={6}
            max={72}
            value={fontSize}
            onChange={(event) => setFontSize(event.target.value)}
            className={pdfMonoInputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="text-pdf-margin" className={pdfLabelClass}>
            Margin (pt)
          </label>
          <input
            id="text-pdf-margin"
            type="number"
            min={12}
            max={120}
            value={margin}
            onChange={(event) => setMargin(event.target.value)}
            className={pdfMonoInputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="text-pdf-line" className={pdfLabelClass}>
            Line height
          </label>
          <input
            id="text-pdf-line"
            type="number"
            min={1.1}
            max={2.5}
            step={0.05}
            value={lineHeight}
            onChange={(event) => setLineHeight(event.target.value)}
            className={pdfMonoInputClass}
          />
        </div>
      </div>

      {error && <ErrorBox message={error} />}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy || !text.trim()}
          className={pdfPrimaryButton}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? "Creating PDF…" : "Create PDF from text"}</span>
        </button>
        {result && (
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, "text-document.pdf")}
            className={pdfPrimaryButton}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Download PDF · {formatFileSize(result.bytes.byteLength)}
            </span>
          </button>
        )}
      </div>

      {result && (
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoRow label="Pages created" value={String(result.pages)} />
          <InfoRow label="File size" value={formatFileSize(result.bytes.byteLength)} />
        </div>
      )}

      <p className="text-[11px] text-[var(--text-muted)]">
        The PDF uses the built-in Helvetica font, so Latin characters render
        directly. Emoji and non-Latin scripts are replaced with question marks.
      </p>
    </div>
  );
}

function usePdfFile(pendingKey: string) {
  const [source, setSource] = useState<{
    file: File;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const acceptFiles = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const bytes = await readFileBytes(file);
      const pageCount = await getPdfPageCount(bytes);
      setSource({ file, bytes, pageCount });
    } catch (err) {
      setSource(null);
      setError(err instanceof Error ? err.message : "Could not read this PDF.");
    } finally {
      setLoading(false);
    }
  }, []);

  usePendingInput(pendingKey, (files) => {
    void acceptFiles(files);
  });

  return { source, error, setError, loading, acceptFiles };
}

export function AddPageNumbersToPdf() {
  const { source, error, setError, loading, acceptFiles } = usePdfFile("add-page-numbers-to-pdf");
  const [position, setPosition] = useState<PageNumberPosition>("bottom-center");
  const [format, setFormat] = useState<"n" | "n-of-total" | "page-n">("n");
  const [startNumber, setStartNumber] = useState("1");
  const [fontSize, setFontSize] = useState("11");
  const [margin, setMargin] = useState("22");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const start = Number.parseInt(startNumber, 10);
      setResult(
        await addPageNumbers(source.bytes, {
          position,
          format,
          startNumber: Number.isFinite(start) ? start : 1,
          fontSize: Number.parseFloat(fontSize),
          margin: Number.parseFloat(margin),
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add page numbers.");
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
        title={source ? "Choose a different PDF" : "Drop a PDF to add page numbers"}
        hint="Number every page with your chosen position and format"
        compact={Boolean(source)}
      />
      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="page-num-position" className={pdfLabelClass}>
                Position
              </label>
              <select
                id="page-num-position"
                value={position}
                onChange={(event) => setPosition(event.target.value as PageNumberPosition)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="bottom-center">Bottom center</option>
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="top-center">Top center</option>
                <option value="top-right">Top right</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="page-num-format" className={pdfLabelClass}>
                Format
              </label>
              <select
                id="page-num-format"
                value={format}
                onChange={(event) => setFormat(event.target.value as typeof format)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="n">1, 2, 3…</option>
                <option value="n-of-total">1 of N</option>
                <option value="page-n">Page 1</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="page-num-start" className={pdfLabelClass}>
                Start number
              </label>
              <input
                id="page-num-start"
                type="number"
                min={1}
                value={startNumber}
                onChange={(event) => setStartNumber(event.target.value)}
                className={pdfMonoInputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="page-num-size" className={pdfLabelClass}>
                Font size (pt)
              </label>
              <input
                id="page-num-size"
                type="number"
                min={6}
                max={48}
                value={fontSize}
                onChange={(event) => setFontSize(event.target.value)}
                className={pdfMonoInputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="page-num-margin" className={pdfLabelClass}>
                Margin (pt)
              </label>
              <input
                id="page-num-margin"
                type="number"
                min={6}
                max={100}
                value={margin}
                onChange={(event) => setMargin(event.target.value)}
                className={pdfMonoInputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <Hash className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Adding numbers…" : "Add page numbers"}</span>
            </button>
            {result && (
              <button
                type="button"
                onClick={() =>
                  downloadBytes(result, outputPdfName(source.file.name, "numbered"))
                }
                className={pdfPrimaryButton}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download numbered PDF</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function AddWatermarkToPdf() {
  const { source, error, setError, loading, acceptFiles } = usePdfFile("add-watermark-to-pdf");
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.22);
  const [fontSize, setFontSize] = useState("54");
  const [rotation, setRotation] = useState("-45");
  const [color, setColor] = useState<"gray" | "red" | "blue">("gray");
  const [pages, setPages] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(
        await addWatermark(source.bytes, {
          text,
          opacity,
          fontSize: Number.parseFloat(fontSize),
          rotation: Number.parseFloat(rotation),
          color,
          pages,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the watermark.");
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
        title={source ? "Choose a different PDF" : "Drop a PDF to add a watermark"}
        hint="Overlay text on every page or selected pages"
        compact={Boolean(source)}
      />
      {loading && <p className="text-xs text-[var(--text-muted)]">Reading PDF…</p>}
      {error && <ErrorBox message={error} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="watermark-text" className={pdfLabelClass}>
                Watermark text
              </label>
              <input
                id="watermark-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="CONFIDENTIAL"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="watermark-pages" className={pdfLabelClass}>
                Pages (optional — blank for all)
              </label>
              <input
                id="watermark-pages"
                value={pages}
                onChange={(event) => setPages(event.target.value)}
                placeholder="e.g. 1, 3-5"
                className={pdfMonoInputClass}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label htmlFor="watermark-opacity" className={pdfLabelClass}>
                Opacity ({Math.round(opacity * 100)}%)
              </label>
              <input
                id="watermark-opacity"
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={opacity}
                onChange={(event) => setOpacity(Number(event.target.value))}
                className="mt-2 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="watermark-size" className={pdfLabelClass}>
                Font size (pt)
              </label>
              <input
                id="watermark-size"
                type="number"
                min={8}
                max={200}
                value={fontSize}
                onChange={(event) => setFontSize(event.target.value)}
                className={pdfMonoInputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="watermark-rotation" className={pdfLabelClass}>
                Rotation (degrees)
              </label>
              <input
                id="watermark-rotation"
                type="range"
                min={-90}
                max={90}
                step={5}
                value={rotation}
                onChange={(event) => setRotation(event.target.value)}
                className="mt-2 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="watermark-color" className={pdfLabelClass}>
                Colour
              </label>
              <select
                id="watermark-color"
                value={color}
                onChange={(event) => setColor(event.target.value as typeof color)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="gray">Gray</option>
                <option value="red">Red</option>
                <option value="blue">Blue</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy || !text.trim()}
              className={pdfPrimaryButton}
            >
              <Type className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Adding watermark…" : "Add watermark"}</span>
            </button>
            {result && (
              <button
                type="button"
                onClick={() =>
                  downloadBytes(result, outputPdfName(source.file.name, "watermarked"))
                }
                className={pdfPrimaryButton}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download watermarked PDF</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

