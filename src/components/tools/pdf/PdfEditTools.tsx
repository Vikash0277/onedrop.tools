"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Download,
  Eraser,
  FileCheck2,
  Lock,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Unlock,
  Upload,
} from "lucide-react";
import {
  cropPdfPages,
  editPdfMetadata,
  flattenPdf,
  protectPdf,
  readPdfMetadata,
  removePdfMetadata,
  resizePdfPages,
  signPdf,
  unlockPdf,
  type PageOrientation,
  type PdfMetadata,
  type ResizePageSize,
  type SignPosition,
} from "@/lib/pdfAdvanced";
import { getPdfPageCount } from "@/lib/pdfTools";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  ErrorBox,
  InfoRow,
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

function usePdfSource(
  pendingKey: string,
  options: { requirePageCount?: boolean } = {}
) {
  const [source, setSource] = useState<LoadedPdf | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const requirePageCount = options.requirePageCount ?? true;

  const acceptFiles = useCallback(
    async (files: File[]): Promise<LoadedPdf | null> => {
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
        const pageCount = requirePageCount ? await getPdfPageCount(bytes) : 0;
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
    },
    [requirePageCount]
  );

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
/* Sign PDF                                                             */
/* ------------------------------------------------------------------ */

type SignatureMode = "type" | "draw" | "upload";

export function SignPdf() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("sign-pdf");
  const [mode, setMode] = useState<SignatureMode>("type");
  const [typedSignature, setTypedSignature] = useState("");
  const [, setHasDrawing] = useState(false);
  const [signatureFile, setSignatureFile] = useState<{
    name: string;
    bytes: Uint8Array;
    mime: "image/png" | "image/jpeg";
  } | null>(null);
  const [pageTarget, setPageTarget] = useState("last");
  const [customPages, setCustomPages] = useState("");
  const [position, setPosition] = useState<SignPosition>("bottom-right");
  const [widthPercent, setWidthPercent] = useState(30);
  const [signerName, setSignerName] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const clearCanvas = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasInkRef.current = false;
    setHasDrawing(false);
  }, []);

  useEffect(() => {
    if (mode === "draw") clearCanvas();
  }, [mode, clearCanvas]);

  const pointerPos = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const point = pointerPos(event);
    ctx.strokeStyle = "#111827";
    ctx.fillStyle = "#111827";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x + 0.1, point.y + 0.1);
    ctx.stroke();
    hasInkRef.current = true;
    setHasDrawing(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = event.currentTarget;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const point = pointerPos(event);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  };

  const endDrawing = () => {
    drawingRef.current = false;
  };

  const acceptSignatureFile = async (files: File[] | FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    if (
      file.type !== "image/png" &&
      file.type !== "image/jpeg" &&
      !/\.(png|jpe?g)$/i.test(file.name)
    ) {
      setError("Upload a PNG or JPG signature image.");
      return;
    }
    try {
      const bytes = await readFileBytes(file);
      const mime: "image/png" | "image/jpeg" =
        file.type === "image/png" || /\.png$/i.test(file.name)
          ? "image/png"
          : "image/jpeg";
      setSignatureFile({ name: file.name, bytes, mime });
    } catch {
      setError("Could not read this signature image.");
    }
  };

  const handleSource = async (files: File[]) => {
    setResult(null);
    await acceptFiles(files);
  };

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      let signature: Parameters<typeof signPdf>[1]["signature"];
      if (mode === "type") {
        if (!typedSignature.trim()) throw new Error("Type your signature first.");
        signature = { kind: "text", text: typedSignature.trim() };
      } else if (mode === "draw") {
        const canvas = drawCanvasRef.current;
        if (!canvas || !hasInkRef.current) {
          throw new Error("Draw your signature on the pad first.");
        }
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((value) => {
            if (value) resolve(value);
            else reject(new Error("Could not capture the drawn signature."));
          }, "image/png");
        });
        signature = {
          kind: "image",
          bytes: new Uint8Array(await blob.arrayBuffer()),
          mimeType: "image/png",
        };
      } else {
        if (!signatureFile) throw new Error("Upload a signature image first.");
        signature = {
          kind: "image",
          bytes: signatureFile.bytes,
          mimeType: signatureFile.mime,
        };
      }

      const page = pageTarget === "custom" ? customPages.trim() : pageTarget;
      if (pageTarget === "custom" && !page) {
        throw new Error("Enter page numbers such as 1 or 2-3.");
      }
      const signed = await signPdf(source.bytes, {
        signature,
        pageTarget: page,
        position,
        widthPercent,
        signerName: signerName.trim() || undefined,
        date: date.trim() || undefined,
      });
      setResult(signed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign this PDF.");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => void handleSource(files)}
        title={source ? "Choose a different PDF to sign" : "Drop a PDF to sign"}
        hint="PDF in · typed, drawn or image signature added locally"
        compact={Boolean(source)}
      />

      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}

      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>

          <div className={`${pdfCardClass} space-y-4`}>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "type", label: "Type signature" },
                  { id: "draw", label: "Draw signature" },
                  { id: "upload", label: "Upload image" },
                ] as { id: SignatureMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMode(item.id);
                    setError(null);
                    setResult(null);
                  }}
                  aria-pressed={mode === item.id}
                  className={
                    mode === item.id
                      ? "rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)]"
                      : pdfSecondaryButton
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>

            {mode === "type" && (
              <div>
                <label htmlFor="sign-typed" className={pdfLabelClass}>
                  Typed signature
                </label>
                <input
                  id="sign-typed"
                  type="text"
                  maxLength={80}
                  value={typedSignature}
                  onChange={(event) => {
                    setTypedSignature(event.target.value);
                    setResult(null);
                  }}
                  placeholder="e.g. Ravi Kumar"
                  className={`${pdfInputClass} mt-1`}
                />
              </div>
            )}

            {mode === "draw" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={pdfLabelClass}>Draw your signature in the box</span>
                  <button type="button" onClick={clearCanvas} className={pdfSecondaryButton}>
                    <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear pad</span>
                  </button>
                </div>
                <canvas
                  ref={drawCanvasRef}
                  width={600}
                  height={160}
                  aria-label="Signature drawing pad"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrawing}
                  onPointerCancel={endDrawing}
                  onPointerLeave={() => {
                    drawingRef.current = false;
                  }}
                  className="h-36 w-full cursor-crosshair touch-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                />
                <p className="text-xs text-[var(--text-muted)]">
                  Draw with a mouse, stylus or finger. The drawing is placed as a transparent image.
                </p>
              </div>
            )}

            {mode === "upload" && (
              <div className="space-y-2">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  className="hidden"
                  aria-label="Upload signature image"
                  onChange={(event) => {
                    void acceptSignatureFile(event.target.files);
                    if (uploadInputRef.current) uploadInputRef.current.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className={pdfSecondaryButton}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{signatureFile ? "Choose a different image" : "Choose signature image"}</span>
                </button>
                {signatureFile && (
                  <div className="font-mono text-xs text-[var(--text-secondary)]">
                    {signatureFile.name} · {formatFileSize(signatureFile.bytes.byteLength)}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="sign-page-target" className={pdfLabelClass}>
                Pages to sign
              </label>
              <select
                id="sign-page-target"
                value={pageTarget}
                onChange={(event) => setPageTarget(event.target.value)}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="last">Last page</option>
                <option value="first">First page</option>
                <option value="all">All pages</option>
                <option value="custom">Custom pages</option>
              </select>
            </div>
            {pageTarget === "custom" && (
              <div>
                <label htmlFor="sign-custom-pages" className={pdfLabelClass}>
                  Page numbers or ranges
                </label>
                <input
                  id="sign-custom-pages"
                  type="text"
                  value={customPages}
                  onChange={(event) => setCustomPages(event.target.value)}
                  placeholder="1, 3-4"
                  className={`${pdfMonoInputClass} mt-1`}
                />
              </div>
            )}
            <div>
              <label htmlFor="sign-position" className={pdfLabelClass}>
                Signature position
              </label>
              <select
                id="sign-position"
                value={position}
                onChange={(event) => setPosition(event.target.value as SignPosition)}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="top-right">Top right</option>
                <option value="top-left">Top left</option>
                <option value="center">Center</option>
              </select>
            </div>
            <div>
              <label htmlFor="sign-width" className={pdfLabelClass}>
                Signature width ({widthPercent}% of page)
              </label>
              <input
                id="sign-width"
                type="range"
                min={10}
                max={70}
                step={5}
                value={widthPercent}
                onChange={(event) => setWidthPercent(Number(event.target.value))}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="sign-name" className={pdfLabelClass}>
                Printed name (optional)
              </label>
              <input
                id="sign-name"
                type="text"
                value={signerName}
                onChange={(event) => setSignerName(event.target.value)}
                placeholder="e.g. Ravi Kumar"
                className={`${pdfInputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="sign-date" className={pdfLabelClass}>
                Date caption (optional)
              </label>
              <input
                id="sign-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className={`${pdfInputClass} mt-1`}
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
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Signing…" : "Sign PDF"}</span>
            </button>
            <button type="button" onClick={reset} className={pdfSecondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset result</span>
            </button>
          </div>

          {result && (
            <div className={`${pdfCardClass} flex flex-wrap items-center justify-between gap-3`}>
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <FileCheck2 className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>Signed PDF ready</span>
              </div>
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "signed")}
                label="Download signed PDF"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Crop PDF                                                             */
/* ------------------------------------------------------------------ */

export function CropPdf() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("crop-pdf");
  const [top, setTop] = useState("20");
  const [right, setRight] = useState("20");
  const [bottom, setBottom] = useState("20");
  const [left, setLeft] = useState("20");
  const [pages, setPages] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const margins = {
        top: Number(top),
        right: Number(right),
        bottom: Number(bottom),
        left: Number(left),
      };
      if (Object.values(margins).some((value) => !Number.isFinite(value))) {
        throw new Error("Enter numeric crop margins in points.");
      }
      const cropped = await cropPdfPages(source.bytes, margins, pages.trim() || undefined);
      setResult(cropped);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not crop this PDF.");
    } finally {
      setBusy(false);
    }
  };

  const fields: { id: string; label: string; value: string; set: (v: string) => void }[] = [
    { id: "crop-top", label: "Top margin (pt)", value: top, set: setTop },
    { id: "crop-right", label: "Right margin (pt)", value: right, set: setRight },
    { id: "crop-bottom", label: "Bottom margin (pt)", value: bottom, set: setBottom },
    { id: "crop-left", label: "Left margin (pt)", value: left, set: setLeft },
  ];

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => {
          setResult(null);
          setError(null);
          void acceptFiles(files);
        }}
        title={source ? "Choose a different PDF to crop" : "Drop a PDF to crop"}
        hint="PDF in · trim margins from selected pages · 72 pt = 1 inch"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {fields.map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className={pdfLabelClass}>
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="number"
                  min={0}
                  step={1}
                  value={field.value}
                  onChange={(event) => {
                    field.set(event.target.value);
                    setResult(null);
                  }}
                  className={`${pdfMonoInputClass} mt-1`}
                />
              </div>
            ))}
            <div>
              <label htmlFor="crop-pages" className={pdfLabelClass}>
                Pages (blank = all)
              </label>
              <input
                id="crop-pages"
                type="text"
                value={pages}
                onChange={(event) => setPages(event.target.value)}
                placeholder="1-3, 5"
                className={`${pdfMonoInputClass} mt-1`}
              />
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Crop boxes are measured from the page edge. Content outside the new box is hidden, not deleted.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Cropping…" : "Crop PDF"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "cropped")}
                label="Download cropped PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Resize PDF pages                                                     */
/* ------------------------------------------------------------------ */

export function ResizePdfPages() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("resize-pdf-pages");
  const [pageSize, setPageSize] = useState<ResizePageSize>("a4");
  const [orientation, setOrientation] = useState<PageOrientation>("auto");
  const [fit, setFit] = useState<"contain" | "stretch">("contain");
  const [margin, setMargin] = useState("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const parsedMargin = Number(margin);
      if (!Number.isFinite(parsedMargin)) throw new Error("Enter a numeric margin in points.");
      const resized = await resizePdfPages(source.bytes, {
        pageSize,
        orientation,
        fit,
        margin: parsedMargin,
      });
      setResult(resized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resize these PDF pages.");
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
        title={source ? "Choose a different PDF to resize" : "Drop a PDF to resize pages"}
        hint="PDF in · A4, Letter, Legal or A3 page sizes · content scaled to fit"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="resize-page-size" className={pdfLabelClass}>
                Target page size
              </label>
              <select
                id="resize-page-size"
                value={pageSize}
                onChange={(event) => setPageSize(event.target.value as ResizePageSize)}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="legal">US Legal (8.5 × 14 in)</option>
                <option value="a3">A3 (297 × 420 mm)</option>
              </select>
            </div>
            <div>
              <label htmlFor="resize-orientation" className={pdfLabelClass}>
                Orientation
              </label>
              <select
                id="resize-orientation"
                value={orientation}
                onChange={(event) => setOrientation(event.target.value as PageOrientation)}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="auto">Match each page</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label htmlFor="resize-fit" className={pdfLabelClass}>
                Scaling method
              </label>
              <select
                id="resize-fit"
                value={fit}
                onChange={(event) => setFit(event.target.value as "contain" | "stretch")}
                className={`${pdfInputClass} mt-1`}
              >
                <option value="contain">Keep proportions</option>
                <option value="stretch">Stretch to fill</option>
              </select>
            </div>
            <div>
              <label htmlFor="resize-margin" className={pdfLabelClass}>
                Margin (pt)
              </label>
              <input
                id="resize-margin"
                type="number"
                min={0}
                max={100}
                value={margin}
                onChange={(event) => setMargin(event.target.value)}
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
              <span>{busy ? "Resizing…" : "Resize PDF pages"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "resized")}
                label="Download resized PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Flatten PDF                                                          */
/* ------------------------------------------------------------------ */

export function FlattenPdf() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("flatten-pdf");
  const [removeAnnotations, setRemoveAnnotations] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; formFields: number } | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const flattened = await flattenPdf(source.bytes, { removeAnnotations });
      setResult(flattened);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not flatten this PDF.");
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
        title={source ? "Choose a different PDF to flatten" : "Drop a PDF to flatten"}
        hint="PDF in · form fields baked into page content · annotations optionally removed"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={removeAnnotations}
              onChange={(event) => setRemoveAnnotations(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent-primary)]"
            />
            <span>
              Remove annotations and comments
              <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                Useful when you want only the visible page content kept.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Flattening…" : "Flatten PDF"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result.bytes}
                fileName={outputPdfName(source.file.name, "flattened")}
                label="Download flattened PDF"
              />
            )}
          </div>
          {result && (
            <div className="grid gap-2 sm:grid-cols-2">
              <InfoRow label="Pages" value={String(source.pageCount)} />
              <InfoRow
                label="Form fields flattened"
                value={
                  result.formFields > 0
                    ? String(result.formFields)
                    : "None found (page content still normalized)"
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Edit PDF metadata                                                    */
/* ------------------------------------------------------------------ */

const EMPTY_METADATA: PdfMetadata = {
  title: "",
  author: "",
  subject: "",
  keywords: "",
  creator: "",
  producer: "",
  creationDate: "",
  modificationDate: "",
};

export function EditPdfMetadata() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("edit-pdf-metadata");
  const [metadata, setMetadata] = useState<PdfMetadata>(EMPTY_METADATA);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);

  const accept = async (files: File[]) => {
    setResult(null);
    setError(null);
    const loaded = await acceptFiles(files);
    if (!loaded) return;
    try {
      const parsed = await readPdfMetadata(loaded.bytes);
      setMetadata(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read metadata from this PDF.");
    }
  };

  const update = (key: keyof PdfMetadata, value: string) => {
    setMetadata((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  };

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const edited = await editPdfMetadata(source.bytes, metadata);
      setResult(edited);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this metadata.");
    } finally {
      setBusy(false);
    }
  };

  const textFields: { key: keyof PdfMetadata; label: string; placeholder: string }[] = [
    { key: "title", label: "Title", placeholder: "Document title" },
    { key: "author", label: "Author", placeholder: "Author or organisation" },
    { key: "subject", label: "Subject", placeholder: "Short summary" },
    { key: "keywords", label: "Keywords", placeholder: "Comma-separated keywords" },
    { key: "creator", label: "Creator", placeholder: "Application that created it" },
    { key: "producer", label: "Producer", placeholder: "PDF producer" },
  ];

  return (
    <div className="space-y-5">
      <PdfDropzone
        onFiles={(files) => void accept(files)}
        title={source ? "Choose a different PDF" : "Drop a PDF to inspect and edit metadata"}
        hint="PDF in · title, author, subject, keywords and dates edited locally"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {textFields.map((field) => (
              <div key={field.key}>
                <label htmlFor={`meta-${field.key}`} className={pdfLabelClass}>
                  {field.label}
                </label>
                <input
                  id={`meta-${field.key}`}
                  type="text"
                  value={metadata[field.key]}
                  placeholder={field.placeholder}
                  onChange={(event) => update(field.key, event.target.value)}
                  className={`${pdfInputClass} mt-1`}
                />
              </div>
            ))}
            <div>
              <label htmlFor="meta-creationDate" className={pdfLabelClass}>
                Creation date
              </label>
              <input
                id="meta-creationDate"
                type="date"
                value={metadata.creationDate}
                onChange={(event) => update("creationDate", event.target.value)}
                className={`${pdfInputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="meta-modificationDate" className={pdfLabelClass}>
                Modification date
              </label>
              <input
                id="meta-modificationDate"
                type="date"
                value={metadata.modificationDate}
                onChange={(event) => update("modificationDate", event.target.value)}
                className={`${pdfInputClass} mt-1`}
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
              <span>{busy ? "Saving…" : "Save metadata"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "metadata")}
                label="Download edited PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Remove PDF metadata                                                  */
/* ------------------------------------------------------------------ */

export function RemovePdfMetadata() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("remove-pdf-metadata");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await removePdfMetadata(source.bytes));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove metadata from this PDF.");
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
        title={source ? "Choose a different PDF" : "Drop a PDF to remove its metadata"}
        hint="PDF in · title, author, keywords and dates stripped locally"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {source.pageCount} page{source.pageCount === 1 ? "" : "s"}
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            This creates a fresh PDF from the existing pages. Document properties such as title, author,
            subject, keywords and dates are removed; page content is kept.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Removing…" : "Remove metadata"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "clean")}
                label="Download clean PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Protect PDF with password                                            */
/* ------------------------------------------------------------------ */

export function ProtectPdfWithPassword() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("protect-pdf-with-password");
  const [userPassword, setUserPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      if (userPassword.length < 4) {
        throw new Error("Use an open password of at least 4 characters.");
      }
      if (userPassword !== confirmPassword) {
        throw new Error("The two open passwords do not match.");
      }
      const protectedBytes = await protectPdf(source.bytes, {
        userPassword,
        ownerPassword: ownerPassword.trim() || undefined,
        allowPrinting,
        allowCopying,
      });
      setResult(protectedBytes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not protect this PDF.");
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
        title={source ? "Choose a different PDF to protect" : "Drop a PDF to add a password"}
        hint="PDF in · AES-256 encryption applied in your browser · nothing uploaded"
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
              <label htmlFor="protect-user-password" className={pdfLabelClass}>
                Open password
              </label>
              <input
                id="protect-user-password"
                type="password"
                autoComplete="new-password"
                value={userPassword}
                onChange={(event) => setUserPassword(event.target.value)}
                placeholder="At least 4 characters"
                className={`${pdfInputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="protect-confirm-password" className={pdfLabelClass}>
                Confirm open password
              </label>
              <input
                id="protect-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat the password"
                className={`${pdfInputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="protect-owner-password" className={pdfLabelClass}>
                Owner password (optional)
              </label>
              <input
                id="protect-owner-password"
                type="password"
                autoComplete="new-password"
                value={ownerPassword}
                onChange={(event) => setOwnerPassword(event.target.value)}
                placeholder="Defaults to the open password"
                className={`${pdfInputClass} mt-1`}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={allowPrinting}
                onChange={(event) => setAllowPrinting(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              Allow printing
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={allowCopying}
                onChange={(event) => setAllowCopying(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              Allow copying text
            </label>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Remember this password — there is no recovery backdoor. Editing and form filling are disabled in the
            protected copy.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Encrypting…" : "Protect PDF"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "protected")}
                label="Download protected PDF"
              />
            )}
          </div>
          {result && (
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>AES-256 encrypted copy created. Keep your password safe.</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Unlock PDF                                                           */
/* ------------------------------------------------------------------ */

export function UnlockPdf() {
  const { source, error: sourceError, acceptFiles } = usePdfSource("unlock-pdf", {
    requirePageCount: false,
  });
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);

  const run = async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      if (!password) throw new Error("Enter the open password for this PDF.");
      const unlocked = await unlockPdf(source.bytes, password);
      setResult(unlocked);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unlock this PDF.");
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
          setPassword("");
          void acceptFiles(files);
        }}
        title={source ? "Choose a different protected PDF" : "Drop a password-protected PDF"}
        hint="Encrypted PDF in · enter its open password · unencrypted copy out"
        compact={Boolean(source)}
      />
      {(sourceError || error) && <ErrorBox message={(error ?? sourceError) as string} />}
      {source && (
        <>
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {source.file.name} · {formatFileSize(source.bytes.byteLength)}
          </div>
          <div className="max-w-sm">
            <label htmlFor="unlock-password" className={pdfLabelClass}>
              Open password
            </label>
            <input
              id="unlock-password"
              type="password"
              autoComplete="off"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
                setResult(null);
              }}
              placeholder="Password used to open this PDF"
              className={`${pdfInputClass} mt-1`}
            />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Decryption happens locally in your browser. Only use this on PDFs you are authorised to open.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={pdfPrimaryButton}
            >
              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Unlocking…" : "Unlock PDF"}</span>
            </button>
            {result && (
              <DownloadPdfButton
                bytes={result}
                fileName={outputPdfName(source.file.name, "unlocked")}
                label="Download unlocked PDF"
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
