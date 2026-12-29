"use client";

import { useRef, useState } from "react";
import { Download, FileText } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ErrorAlert } from "@/components/tools/Phase5Ui";
import { parseDelimited } from "@/lib/engines/dataPhase1";
import { rowsToXlsxBytes, xlsxBytesToRows } from "@/lib/engines/xlsx";
import { docxBytesToText, markdownToDocxBytes, markdownToPlainText, txtToDocxBytes } from "@/lib/engines/phase35";
import { textToPdf } from "@/lib/pdfTools";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass = "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton = "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const secondaryButton = "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

function downloadBytes(bytes: Uint8Array, fileName: string, mime: string) {
  const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([copy], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadText(text: string, fileName: string, mime = "text/plain") {
  downloadBytes(new TextEncoder().encode(text), fileName, mime);
}

function rowsToCsv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => {
    const text = cell ?? "";
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(",")).join("\r\n");
}

const MIME = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};

export function DocumentsTool({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const baseName = (file?.name ?? "document").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9-_]+/g, "-") || "document";

  const run = async () => {
    setError(null);
    setOutput("");
    setStatus("");
    setBusy(true);
    try {
      if (slug === "csv-to-xlsx") {
        if (!input.trim()) throw new Error("Paste CSV data first.");
        const rows = parseDelimited(input);
        if (rows.length === 0) throw new Error("No CSV rows were found.");
        const bytes = rowsToXlsxBytes(rows, "Sheet1");
        downloadBytes(bytes, "converted.xlsx", MIME.xlsx);
        setStatus(`Created converted.xlsx with ${rows.length - 1} data row(s) and ${Math.max(...rows.map((row) => row.length))} column(s).`);
      } else if (slug === "xlsx-to-csv") {
        if (!file) throw new Error("Choose an .xlsx file first.");
        if (file.size > 30 * 1024 * 1024) throw new Error("This file is larger than 30 MB. Split the workbook before converting in the browser.");
        const rows = xlsxBytesToRows(new Uint8Array(await file.arrayBuffer()));
        if (rows.length === 0) throw new Error("The first sheet is empty.");
        const csv = rowsToCsv(rows);
        setOutput(csv);
        setStatus(`Converted ${rows.length - 1} data row(s) from the first worksheet.`);
      } else if (slug === "docx-to-txt") {
        if (!file) throw new Error("Choose a .docx file first.");
        if (file.size > 30 * 1024 * 1024) throw new Error("This file is larger than 30 MB. Split the document before converting in the browser.");
        const text = docxBytesToText(new Uint8Array(await file.arrayBuffer()));
        setOutput(text);
        setStatus(`Extracted ${text.length.toLocaleString()} characters of text. Headers, footers and embedded images are not included.`);
      } else if (slug === "txt-to-docx") {
        if (!input.trim()) throw new Error("Enter or paste some text first.");
        downloadBytes(txtToDocxBytes(input), "text-to-docx.docx", MIME.docx);
        setStatus("Created text-to-docx.docx with your text split into paragraphs.");
      } else if (slug === "markdown-to-docx") {
        if (!input.trim()) throw new Error("Enter Markdown first.");
        const bytes = markdownToDocxBytes(input);
        downloadBytes(bytes, "markdown-to-docx.docx", MIME.docx);
        setStatus("Created markdown-to-docx.docx with headings, lists, bold text and code blocks.");
      } else if (slug === "markdown-to-pdf") {
        if (!input.trim()) throw new Error("Enter Markdown first.");
        const plain = markdownToPlainText(input);
        const bytes = await textToPdf(plain, { pageSize: "a4", fontSize: 12, margin: 50, lineHeight: 1.45 });
        downloadBytes(bytes, "markdown-to-pdf.pdf", MIME.pdf);
        setStatus("Created markdown-to-pdf.pdf. Basic Latin text is embedded; complex scripts and emoji may be replaced.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert the file.");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setInput(""); setOutput(""); setStatus(""); setError(null); setFile(null); if (fileRef.current) fileRef.current.value = ""; };

  const isFileOnly = slug === "xlsx-to-csv" || slug === "docx-to-txt";
  const hasTextarea = slug === "csv-to-xlsx" || slug === "txt-to-docx" || slug === "markdown-to-docx" || slug === "markdown-to-pdf";

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">
        {slug === "csv-to-xlsx" && "Paste comma-separated rows and download a real .xlsx workbook. Delimiters inside quotes are handled locally."}
        {slug === "xlsx-to-csv" && "Choose an .xlsx workbook and convert its first worksheet to CSV. The file stays on your device."}
        {slug === "docx-to-txt" && "Extract readable paragraph text from a .docx file. Everything runs locally without uploading the document."}
        {slug === "txt-to-docx" && "Paste plain text and download a standards-compliant .docx file with clean paragraphs."}
        {slug === "markdown-to-docx" && "Convert Markdown headings, lists and emphasis into a Word-compatible .docx document."}
        {slug === "markdown-to-pdf" && "Convert Markdown into a simple, multi-page A4 PDF with wrapped paragraphs. This creates a plain document, not a styled report."}
      </p>
      {isFileOnly && (
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-file`} className={labelClass}>Choose {slug === "xlsx-to-csv" ? "an .xlsx file" : "a .docx file"}</label>
          <input ref={fileRef} id={`${slug}-file`} type="file" accept={slug === "xlsx-to-csv" ? ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"} onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(null); }} className={inputClass} />
          {file && <p className="text-xs text-[var(--text-muted)]">{file.name} · {(file.size / 1024).toFixed(1)} KB</p>}
        </div>
      )}
      {hasTextarea && (
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-input`} className={labelClass}>
            {slug === "csv-to-xlsx" ? "CSV data" : slug === "txt-to-docx" ? "Plain text" : "Markdown"}
          </label>
          <textarea
            id={`${slug}-input`}
            rows={9}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={slug === "csv-to-xlsx" ? "name,city,score\nAsha,Pune,92\nRohan,Delhi,85" : slug === "txt-to-docx" ? "First paragraph...\n\nSecond paragraph..." : "# Title\n\nSome **bold** text.\n\n- First item\n- Second item"}
            className={textareaClass}
            spellCheck={false}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}><FileText className="h-4 w-4" />{busy ? "Working…" : slug === "xlsx-to-csv" || slug === "docx-to-txt" ? "Convert file" : slug === "csv-to-xlsx" ? "Create XLSX" : slug === "markdown-to-pdf" ? "Create PDF" : "Create DOCX"}</button>
        <button type="button" onClick={reset} className={secondaryButton}>Reset</button>
      </div>
      {error && <ErrorAlert message={error} />}
      {status && <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]">{status}</p>}
      {output && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${slug}-output`} className={labelClass}>Converted text</label>
            <div className="flex gap-2">
              <ResultActions value={output} fileName={`${baseName}.txt`} />
              <button type="button" onClick={() => downloadText(output, `${baseName}.csv`, "text/csv")} className={secondaryButton}><Download className="h-4 w-4" />CSV</button>
            </div>
          </div>
          <textarea id={`${slug}-output`} readOnly value={output} rows={10} className={textareaClass} />
        </div>
      )}
      <p className="text-xs text-[var(--text-muted)]">No uploads and no server processing. Document converters create clean working files and never generate official certificates, signatures or stamps.</p>
    </div>
  );
}
