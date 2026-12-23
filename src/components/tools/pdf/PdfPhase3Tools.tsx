"use client";

import { useState } from "react";
import { Download, FileCheck2, Printer, ScanText, Wrench } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ErrorBox, PdfDropzone, pdfPrimaryButton as primaryButton } from "@/components/tools/pdf/PdfShared";
import { formatBytes as formatFileSize } from "@/lib/image";
import { renderPdfToImages } from "@/lib/pdfRender";
import { extractPdfText, formatExtractedPdfText } from "@/lib/pdfAdvanced";
import { repairPdfBytes } from "@/lib/engines/phase3Batch1";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const textareaClass =
  "min-h-48 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 font-mono text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function downloadUint8(bytes: Uint8Array, name: string) {
  const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function RepairPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pages: number } | null>(null);

  const run = async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      const res = await repairPdfBytes(buf);
      setResult({ bytes: res.repaired, pages: res.pageCount });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not repair this PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PdfDropzone
        onFiles={(f) => void run(f)}
        title={file ? file.name : "Drop a damaged or non-standard PDF to rebuild"}
        hint="Re-parses pages and writes a clean cross-reference table locally"
        compact={Boolean(file)}
      />
      {error && <ErrorBox message={error} />}
      {busy && <p className="text-sm text-[var(--text-secondary)]">Rebuilding PDF structure…</p>}
      {result && file && (
        <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
          <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <FileCheck2 className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>
              Rebuilt {result.pages} page{result.pages === 1 ? "" : "s"} ({formatFileSize(result.bytes.length)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => downloadUint8(result.bytes, file.name.replace(/\.pdf$/i, "") + "-repaired.pdf")}
            className={primaryButton}
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download Repaired PDF
          </button>
        </div>
      )}
    </div>
  );
}

export function ComparePdfs() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diffLines, setDiffLines] = useState<Array<{ kind: "same" | "add" | "del"; text: string }>>([]);

  const compare = async () => {
    if (!fileA || !fileB) {
      setError("Upload both PDF files to compare.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const [bytesA, bytesB] = await Promise.all([
        fileA.arrayBuffer().then((b) => new Uint8Array(b)),
        fileB.arrayBuffer().then((b) => new Uint8Array(b)),
      ]);
      const [pagesA, pagesB] = await Promise.all([
        extractPdfText(bytesA),
        extractPdfText(bytesB),
      ]);
      const textA = formatExtractedPdfText(pagesA, false);
      const textB = formatExtractedPdfText(pagesB, false);
      const linesA = textA.split("\n");
      const linesB = textB.split("\n");
      const setA = new Set(linesA);
      const setB = new Set(linesB);
      const out: Array<{ kind: "same" | "add" | "del"; text: string }> = [];
      for (const line of linesA) {
        if (!line.trim()) continue;
        if (setB.has(line)) out.push({ kind: "same", text: line });
        else out.push({ kind: "del", text: line });
      }
      for (const line of linesB) {
        if (!line.trim()) continue;
        if (!setA.has(line)) out.push({ kind: "add", text: line });
      }
      setDiffLines(out);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not compare PDFs.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <PdfDropzone
          onFiles={(f) => { setFileA(f[0] ?? null); setError(null); }}
          title={fileA ? `Original: ${fileA.name}` : "Drop Original PDF (A)"}
          hint="Text-based PDF"
          compact={Boolean(fileA)}
        />
        <PdfDropzone
          onFiles={(f) => { setFileB(f[0] ?? null); setError(null); }}
          title={fileB ? `Updated: ${fileB.name}` : "Drop Updated PDF (B)"}
          hint="Text-based PDF"
          compact={Boolean(fileB)}
        />
      </div>
      {error && <ErrorBox message={error} />}
      <button type="button" onClick={() => void compare()} disabled={!fileA || !fileB || busy} className={primaryButton}>
        <Wrench className="size-3.5" aria-hidden="true" />
        {busy ? "Comparing…" : "Compare PDFs"}
      </button>
      {diffLines.length > 0 && (
        <div className={`${cardClass} max-h-96 space-y-1 overflow-auto font-mono text-xs`}>
          {diffLines.map((row, idx) => (
            <div
              key={idx}
              className={
                row.kind === "add"
                  ? "text-[var(--accent-primary)]"
                  : row.kind === "del"
                    ? "text-[var(--danger)]"
                    : "text-[var(--text-secondary)]"
              }
            >
              {row.kind === "add" ? "+ " : row.kind === "del" ? "- " : "  "}
              {row.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function OcrPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const runOcr = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setOutput("");
    setStatus("Loading Tesseract OCR engine (~12 MB on first run)…");
    try {
      const [{ createWorker }, bytes] = await Promise.all([
        import("tesseract.js"),
        file.arrayBuffer().then((b) => new Uint8Array(b)),
      ]);
      const pages = await renderPdfToImages(bytes, { mime: "image/png", scale: 2 });
      const worker = await createWorker("eng");
      const chunks: string[] = [];
      for (let i = 0; i < pages.length; i += 1) {
        setStatus(`Running OCR on page ${i + 1} of ${pages.length}…`);
        const res = await worker.recognize(pages[i].blob);
        chunks.push(`--- Page ${i + 1} ---\n${res.data.text.trim()}`);
      }
      await worker.terminate();
      setOutput(chunks.join("\n\n"));
      setStatus("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OCR failed for this PDF.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
        Note: OCR downloads the English Tesseract WASM/language model (~12 MB) on demand inside your browser. Your PDF stays on your device.
      </div>
      <PdfDropzone
        onFiles={(f) => { setFile(f[0] ?? null); setError(null); }}
        title={file ? `Selected: ${file.name}` : "Drop a scanned PDF to extract text via OCR"}
        hint="Runs client-side with Tesseract.js when you click Start OCR"
        compact={Boolean(file)}
      />
      {error && <ErrorBox message={error} />}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void runOcr()} disabled={!file || busy} className={primaryButton}>
          <ScanText className="size-3.5" aria-hidden="true" />
          {busy ? "Running OCR…" : "Start OCR"}
        </button>
        {status && <span className="text-xs text-[var(--text-secondary)]">{status}</span>}
        <div className="ml-auto">
          <ResultActions value={output} fileName="ocr-text.txt" mimeType="text/plain" />
        </div>
      </div>
      <textarea
        readOnly
        value={output}
        placeholder="Recognized text appears here after OCR finishes…"
        className={textareaClass}
        aria-label="OCR extracted text"
      />
    </div>
  );
}

export function HtmlToPdf() {
  const [html, setHtml] = useState(
    "<h1>Project Proposal</h1>\n<p>Prepared locally in the browser with <strong>tooldrop</strong>.</p>\n<ul><li>100% client-side</li><li>No server uploads</li></ul>"
  );

  const printHtml = () => {
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>HTML to PDF</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;line-height:1.6;color:#111;padding:0 20px;}</style></head><body>${html}</body></html>`
    );
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className={labelClass}>HTML markup & live preview</span>
        <button type="button" onClick={printHtml} className={primaryButton}>
          <Printer className="size-3.5" aria-hidden="true" />
          Print / Save as PDF
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          aria-label="HTML input"
          className="min-h-72 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
        <div
          className={`${cardClass} min-h-72 overflow-auto text-sm text-[var(--text-primary)]`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}
