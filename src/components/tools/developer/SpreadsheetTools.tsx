"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, RotateCcw, Sparkles } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { htmlTableToCsv, parseDelimited } from "@/lib/engines/dataPhase1";
import { jsonToExcelRows } from "@/lib/engines/phase27";
import { rowsToHtml, rowsToXml, rowsToXlsxBytes, xmlToRows, xlsxBytesToRows } from "@/lib/engines/xlsx";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const textareaClass =
  "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const buttonClass =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
      {message}
    </div>
  );
}

function rowsToObjects(rows: string[][]): Record<string, string>[] {
  if (rows.length < 2) throw new Error("The sheet needs a header row and at least one data row.");
  const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
  return rows.slice(1).map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ""])));
}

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

const FILE_SLUGS = new Set(["excel-to-json", "xlsx-to-html", "xlsx-to-xml"]);

const SAMPLES: Record<string, string> = {
  "json-to-excel": '[\n  {"name":"Asha","city":"Pune","score":92},\n  {"name":"Rohan","city":"Delhi","score":85}\n]',
  "html-to-xlsx": '<table><tr><th>Name</th><th>City</th></tr><tr><td>Asha</td><td>Pune</td></tr><tr><td>Rohan</td><td>Delhi</td></tr></table>',
  "xml-to-xlsx": '<rows><row><name>Asha</name><city>Pune</city></row><row><name>Rohan</name><city>Delhi</city></row></rows>',
};

export function SpreadsheetTool({ slug }: { slug: string }) {
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isFileInput = FILE_SLUGS.has(slug);

  const handleFile = async (file: File) => {
    setError(null);
    setOutput("");
    setBytes(null);
    try {
      const buffer = await file.arrayBuffer();
      const rows = xlsxBytesToRows(new Uint8Array(buffer));
      if (slug === "excel-to-json") setOutput(JSON.stringify(rowsToObjects(rows), null, 2));
      else if (slug === "xlsx-to-html") setOutput(rowsToHtml(rows));
      else if (slug === "xlsx-to-xml") setOutput(rowsToXml(rows));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this spreadsheet.");
    }
  };

  const convert = () => {
    setError(null);
    setOutput("");
    setBytes(null);
    try {
      if (!text.trim() && isFileInput) throw new Error("Choose an XLSX file first.");
      if (!text.trim()) throw new Error("Paste input first.");
      if (slug === "json-to-excel") {
        const rows = jsonToExcelRows(text);
        setBytes(rowsToXlsxBytes(rows, "Sheet1"));
        setOutput(`Ready: ${rows.length - 1} data row(s), ${rows[0].length} column(s).`);
      } else if (slug === "html-to-xlsx") {
        const csv = htmlTableToCsv(text);
        const rows = parseDelimited(csv);
        setBytes(rowsToXlsxBytes(rows, "Sheet1"));
        setOutput(`Ready: ${rows.length - 1} data row(s), ${rows[0].length} column(s).`);
      } else if (slug === "xml-to-xlsx") {
        const rows = xmlToRows(text);
        setBytes(rowsToXlsxBytes(rows, "Sheet1"));
        setOutput(`Ready: ${rows.length - 1} data row(s), ${rows[0].length} column(s).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the spreadsheet.");
    }
  };

  const reset = () => {
    setText("");
    setOutput("");
    setBytes(null);
    setError(null);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--text-secondary)]">
        {isFileInput
          ? "Choose an .xlsx file from your device. The workbook is parsed locally and never uploaded."
          : "Paste your data, then generate a real .xlsx workbook that opens in Excel, Calc and Sheets."}
      </p>
      {isFileInput ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            id={`${slug}-file`}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.target.value = "";
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className={primaryButtonClass}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Choose XLSX file
          </button>
          <button type="button" onClick={reset} className={buttonClass}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${slug}-input`} className={labelClass}>
              {slug === "json-to-excel" ? "JSON data" : slug === "html-to-xlsx" ? "HTML table" : "XML data"}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  setText(SAMPLES[slug] ?? "");
                  setOutput("");
                  setBytes(null);
                  setError(null);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Sample
              </button>
              <button type="button" className={buttonClass} onClick={reset}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>
          <textarea
            id={`${slug}-input`}
            rows={10}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={slug === "json-to-excel" ? '[{"name":"Asha","city":"Pune"}]' : slug === "html-to-xlsx" ? "<table>…</table>" : "<rows><row><name>Asha</name></row></rows>"}
            className={textareaClass}
            spellCheck={false}
          />
          <button type="button" onClick={convert} className={primaryButtonClass}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Generate XLSX
          </button>
        </>
      )}
      {error && <ErrorAlert message={error} />}
      {output && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${slug}-output`} className={labelClass}>
              {bytes ? "Workbook ready" : "Converted output"}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {!bytes && (
                <ResultActions
                  value={output}
                  fileName={slug === "excel-to-json" ? "data.json" : slug === "xlsx-to-html" ? "table.html" : "data.xml"}
                  mimeType={slug === "excel-to-json" ? "application/json" : slug === "xlsx-to-html" ? "text/html" : "application/xml"}
                />
              )}
              {bytes && (
                <button
                  type="button"
                  onClick={() => downloadBytes(bytes, slug === "json-to-excel" ? "data.xlsx" : slug === "html-to-xlsx" ? "table.xlsx" : "data.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
                  className={primaryButtonClass}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download XLSX
                </button>
              )}
            </div>
          </div>
          <textarea id={`${slug}-output`} readOnly rows={bytes ? 3 : 14} value={output} className={textareaClass} spellCheck={false} />
        </div>
      )}
    </div>
  );
}
