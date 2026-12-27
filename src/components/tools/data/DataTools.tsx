"use client";

import { useMemo, useRef, useState } from "react";
import { FileText, RotateCcw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { cleanCsv } from "@/lib/engines/developerPhase4";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  CSV_FILTER_OPERATORS,
  csvChartPoints,
  csvColumnExtractor,
  csvDeduplicator,
  csvDiff,
  csvFilter,
  csvMerge,
  csvSorter,
  csvStatistics,
  csvToHtml,
  csvToMarkdown,
  csvToSql,
  csvToTsv,
  csvToXml,
  csvTransposer,
  csvValidator,
  formatCsv,
  formatCsvValidation,
  formatStatisticsReport,
  formatXmlValidation,
  generateChartSvg,
  htmlTableToCsv,
  markdownToCsv,
  parseDelimited,
  tsvToCsv,
  tsvToJson,
  xmlToCsv,
  xmlToYaml,
  xmlValidator,
  yamlToXml,
} from "@/lib/engines/dataPhase1";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
const textareaClass =
  "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
const buttonClass =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
    </div>
  );
}

function FileLoadButton({
  accept,
  onText,
  label = "Open file",
}: {
  accept: string;
  onText: (text: string) => void;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={buttonClass} onClick={() => ref.current?.click()}>
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          void file.text().then(onText);
          event.target.value = "";
        }}
      />
    </>
  );
}

function ClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={buttonClass} onClick={onClick}>
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      Clear
    </button>
  );
}

function usePendingText(slug: string | undefined, fallback: string, setText: (text: string) => void) {
  usePendingInput(slug ?? fallback, (files) => {
    const file = files[0];
    if (!file) return;
    void file.text().then(setText);
  });
}

function OutputArea({
  id,
  value,
  fileName,
  mimeType = "text/plain",
  rows = 12,
  placeholder = "Output appears here…",
}: {
  id: string;
  value: string;
  fileName: string;
  mimeType?: string;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-output`} className={labelClass}>
          Output
        </label>
        <ResultActions value={value} fileName={fileName} mimeType={mimeType} />
      </div>
      <textarea
        id={`${id}-output`}
        readOnly
        rows={rows}
        value={value}
        placeholder={placeholder}
        className={textareaClass}
        spellCheck={false}
      />
    </div>
  );
}

function InputArea({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 12,
  accept,
  slug,
  fallbackSlug,
  extraButtons,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  accept?: string;
  slug?: string;
  fallbackSlug: string;
  extraButtons?: React.ReactNode;
}) {
  usePendingText(slug, fallbackSlug, onChange);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-input`} className={labelClass}>
          {label}
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {extraButtons}
          {accept && <FileLoadButton accept={accept} onText={onChange} />}
          <ClearButton onClick={() => onChange("")} />
        </div>
      </div>
      <textarea
        id={`${id}-input`}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={textareaClass}
        spellCheck={false}
      />
    </div>
  );
}

function useCompute<T>(fn: () => T, deps: unknown[]): { value: T | null; error: string | null } {
  const key = deps.map((dep) => JSON.stringify(dep)).join("\u0001");
  return useMemo(() => {
    try {
      return { value: fn(), error: null };
    } catch (error) {
      return {
        value: null,
        error: error instanceof Error ? error.message : "Could not process this input.",
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 1. CSV Formatter                                                            */
/* ─────────────────────────────────────────────────────────────────────────── */

const SAMPLE_CSV = `name,city,note\n"Ada, Lovelace",London,"wrote ""first"" program"\nLinus,"New York",kernel`;

export function CsvFormatter({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [inputDelimiter, setInputDelimiter] = useState(",");
  const [outputDelimiter, setOutputDelimiter] = useState(",");
  const [quoteAll, setQuoteAll] = useState(false);
  const [trimCells, setTrimCells] = useState(true);
  const [lineEnding, setLineEnding] = useState<"\n" | "\r\n">("\n");

  const result = useCompute(
    () => {
      if (!input.trim()) return "";
      return formatCsv(input, {
        inputDelimiter,
        outputDelimiter,
        quoteAll,
        trimCells,
        lineEnding,
      });
    },
    [input, inputDelimiter, outputDelimiter, quoteAll, trimCells, lineEnding]
  );
  const stats = useCompute(() => {
    if (!input.trim()) return null;
    const rows = parseDelimited(input, inputDelimiter).filter((r) => r.some((c) => c !== ""));
    return { rows: Math.max(0, rows.length - 1), columns: rows[0]?.length ?? 0 };
  }, [input, inputDelimiter]);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field id="csv-formatter-in-delim" label="Input delimiter">
          <select id="csv-formatter-in-delim" value={inputDelimiter} onChange={(e) => setInputDelimiter(e.target.value)} className={selectClass}>
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value="|">Pipe (|)</option>
          </select>
        </Field>
        <Field id="csv-formatter-out-delim" label="Output delimiter">
          <select id="csv-formatter-out-delim" value={outputDelimiter} onChange={(e) => setOutputDelimiter(e.target.value)} className={selectClass}>
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value="|">Pipe (|)</option>
            <option value="\t">Tab</option>
          </select>
        </Field>
        <Field id="csv-formatter-line-ending" label="Line endings">
          <select id="csv-formatter-line-ending" value={lineEnding} onChange={(e) => setLineEnding(e.target.value as "\n" | "\r\n")} className={selectClass}>
            <option value="\n">LF (Unix)</option>
            <option value="\r\n">CRLF (Windows)</option>
          </select>
        </Field>
        <div className="space-y-2 pt-5">
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input type="checkbox" checked={quoteAll} onChange={(e) => setQuoteAll(e.target.checked)} />
            Quote every field
          </label>
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input type="checkbox" checked={trimCells} onChange={(e) => setTrimCells(e.target.checked)} />
            Trim cells
          </label>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea
          id="csv-formatter"
          label="CSV input"
          value={input}
          onChange={setInput}
          placeholder={SAMPLE_CSV}
          accept=".csv,.tsv,.txt,text/csv,text/plain"
          slug={slug}
          fallbackSlug="csv-formatter"
          extraButtons={
            <button type="button" className={buttonClass} onClick={() => setInput(SAMPLE_CSV)}>
              Load sample
            </button>
          }
        />
        <OutputArea id="csv-formatter" value={result.value ?? ""} fileName="formatted.csv" mimeType="text/csv" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {stats.value && (
        <p className="text-xs text-[var(--text-muted)]">
          {stats.value.rows} data rows · {stats.value.columns} columns · normalized CSV is generated locally.
        </p>
      )}
    </div>
  );
}

export function CsvCleaner({ slug }: { slug?: string }) {
  return (
    <TextTransformStudio
      pendingKey={slug ?? "csv-cleaner"}
      actions={[{ id: "clean", label: "Clean CSV", primary: true, run: cleanCsv }]}
      sample={` name , city \n Ada , London \n\nLinus,"New York"`}
      placeholder="Paste CSV data to trim cells and remove blank rows…"
      inputLabel="CSV input"
      outputLabel="Cleaned CSV"
      downloadFileName="cleaned.csv"
      downloadMime="text/csv"
      accept=".csv,.txt,text/csv,text/plain"
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 2. CSV to TSV                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

export function CsvToTsv({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const result = useCompute(() => (input.trim() ? csvToTsv(input, delimiter) : ""), [input, delimiter]);
  return (
    <div className="space-y-4">
      <Field id="csv-to-tsv-delimiter" label="Input delimiter">
        <select id="csv-to-tsv-delimiter" value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className={selectClass}>
          <option value=",">Comma (,)</option>
          <option value=";">Semicolon (;)</option>
          <option value="|">Pipe (|)</option>
        </select>
      </Field>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-to-tsv" label="CSV input" value={input} onChange={setInput} placeholder="name,city&#10;Ada,London" accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-to-tsv" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(SAMPLE_CSV)}>Load sample</button>} />
        <OutputArea id="csv-to-tsv" value={result.value ?? ""} fileName="data.tsv" mimeType="text/tab-separated-values" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 3. TSV to CSV                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

const SAMPLE_TSV = "name\tcity\tscore\nAda\tLondon\t98\nLinus\tNew York\t91";

export function TsvToCsv({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const result = useCompute(() => (input.trim() ? tsvToCsv(input, delimiter) : ""), [input, delimiter]);
  return (
    <div className="space-y-4">
      <Field id="tsv-to-csv-delimiter" label="Output delimiter">
        <select id="tsv-to-csv-delimiter" value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className={selectClass}>
          <option value=",">Comma (,)</option>
          <option value=";">Semicolon (;)</option>
          <option value="|">Pipe (|)</option>
        </select>
      </Field>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="tsv-to-csv" label="TSV input" value={input} onChange={setInput} placeholder="name&#9;city&#10;Ada&#9;London" accept=".tsv,.txt,text/tab-separated-values" slug={slug} fallbackSlug="tsv-to-csv" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(SAMPLE_TSV)}>Load sample</button>} />
        <OutputArea id="tsv-to-csv" value={result.value ?? ""} fileName="data.csv" mimeType="text/csv" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 4. CSV to SQL                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

const SQL_SAMPLE = `id,name,price,in_stock\n1,Notebook,4.5,true\n2,Backpack,29.99,false\n3,Pen,1.25,true`;

export function CsvToSql({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [tableName, setTableName] = useState("my_table");
  const [inferTypes, setInferTypes] = useState(true);
  const [includeCreate, setIncludeCreate] = useState(true);
  const result = useCompute(
    () => (input.trim() ? csvToSql(input, tableName, { inferTypes, includeCreate }) : null),
    [input, tableName, inferTypes, includeCreate]
  );
  const output = result.value?.sql ?? "";
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field id="csv-to-sql-table" label="Table name">
          <input id="csv-to-sql-table" value={tableName} onChange={(e) => setTableName(e.target.value)} placeholder="my_table" className={inputClass} />
        </Field>
        <div className="flex flex-wrap gap-4 pb-2">
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input type="checkbox" checked={inferTypes} onChange={(e) => setInferTypes(e.target.checked)} />
            Infer column types
          </label>
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input type="checkbox" checked={includeCreate} onChange={(e) => setIncludeCreate(e.target.checked)} />
            Include CREATE TABLE
          </label>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-to-sql" label="CSV input" value={input} onChange={setInput} placeholder={SQL_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-to-sql" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(SQL_SAMPLE)}>Load sample</button>} />
        <OutputArea id="csv-to-sql" value={output} fileName={`${tableName || "table"}.sql`} mimeType="application/sql" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && !result.error && (
        <p className="text-xs text-[var(--text-muted)]">
          {result.value.rowCount} INSERT rows · columns: {result.value.columns.map((c) => `${c.name} ${c.type}`).join(", ")}
        </p>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 5. CSV to XML                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

const XML_SAMPLE = `name,city\nAda,London\nLinus,New York`;

export function CsvToXml({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [rootName, setRootName] = useState("rows");
  const [rowName, setRowName] = useState("row");
  const result = useCompute(
    () => (input.trim() ? csvToXml(input, rootName, rowName) : ""),
    [input, rootName, rowName]
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="csv-to-xml-root" label="Root element">
          <input id="csv-to-xml-root" value={rootName} onChange={(e) => setRootName(e.target.value)} className={inputClass} />
        </Field>
        <Field id="csv-to-xml-row" label="Row element">
          <input id="csv-to-xml-row" value={rowName} onChange={(e) => setRowName(e.target.value)} className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-to-xml" label="CSV input" value={input} onChange={setInput} placeholder={XML_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-to-xml" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(XML_SAMPLE)}>Load sample</button>} />
        <OutputArea id="csv-to-xml" value={result.value ?? ""} fileName="data.xml" mimeType="application/xml" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 6. XML to CSV                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

const XML_ROWS_SAMPLE = `<users>\n  <user><name>Ada</name><city>London</city></user>\n  <user><name>Linus</name><city>New York</city></user>\n</users>`;

export function XmlToCsv({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? xmlToCsv(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="xml-to-csv" label="XML input" value={input} onChange={setInput} placeholder={XML_ROWS_SAMPLE} accept=".xml,.txt,application/xml,text/xml" slug={slug} fallbackSlug="xml-to-csv" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(XML_ROWS_SAMPLE)}>Load sample</button>} />
      <OutputArea id="xml-to-csv" value={result.value ?? ""} fileName="data.csv" mimeType="text/csv" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 7. CSV to Markdown                                                          */
/* ─────────────────────────────────────────────────────────────────────────── */

export function CsvToMarkdown({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? csvToMarkdown(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="csv-to-markdown" label="CSV input" value={input} onChange={setInput} placeholder={"name,score\nAda,98\nLinus,91"} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-to-markdown" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput("name,score\nAda,98\nLinus,91")}>Load sample</button>} />
      <OutputArea id="csv-to-markdown" value={result.value ?? ""} fileName="table.md" mimeType="text/markdown" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 8. Markdown to CSV                                                          */
/* ─────────────────────────────────────────────────────────────────────────── */

const MARKDOWN_SAMPLE = `| name | score |\n| --- | --- |\n| Ada | 98 |\n| Linus | 91 |`;

export function MarkdownToCsv({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? markdownToCsv(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="markdown-to-csv" label="Markdown input" value={input} onChange={setInput} placeholder={MARKDOWN_SAMPLE} accept=".md,.markdown,.txt,text/markdown" slug={slug} fallbackSlug="markdown-to-csv" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(MARKDOWN_SAMPLE)}>Load sample</button>} />
      <OutputArea id="markdown-to-csv" value={result.value ?? ""} fileName="table.csv" mimeType="text/csv" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 9. CSV to HTML                                                              */
/* ─────────────────────────────────────────────────────────────────────────── */

export function CsvToHtml({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? csvToHtml(input) : ""), [input]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-to-html" label="CSV input" value={input} onChange={setInput} placeholder={XML_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-to-html" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(XML_SAMPLE)}>Load sample</button>} />
        <OutputArea id="csv-to-html" value={result.value ?? ""} fileName="table.html" mimeType="text/html" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && (
        <div className={cardClass}>
          <span className={labelClass}>Preview</span>
          <div className="mt-2 overflow-x-auto text-sm text-[var(--text-primary)]" dangerouslySetInnerHTML={{ __html: result.value }} />
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 10. HTML Table to CSV                                                       */
/* ─────────────────────────────────────────────────────────────────────────── */

const HTML_SAMPLE = `<table>\n  <thead><tr><th>Name</th><th>Score</th></tr></thead>\n  <tbody><tr><td>Ada</td><td>98</td></tr><tr><td>Linus</td><td>91</td></tr></tbody>\n</table>`;

export function HtmlTableToCsv({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? htmlTableToCsv(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="html-table-to-csv" label="HTML input" value={input} onChange={setInput} placeholder={HTML_SAMPLE} accept=".html,.htm,.txt,text/html" slug={slug} fallbackSlug="html-table-to-csv" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(HTML_SAMPLE)}>Load sample</button>} />
      <OutputArea id="html-table-to-csv" value={result.value ?? ""} fileName="table.csv" mimeType="text/csv" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 11. CSV Column Extractor                                                    */
/* ─────────────────────────────────────────────────────────────────────────── */

const EXTRACT_SAMPLE = `name,email,city,score\nAda,ada@example.com,London,98\nLinus,linus@example.com,New York,91`;

export function CsvColumnExtractor({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [columns, setColumns] = useState("name,email");
  const result = useCompute(() => (input.trim() ? csvColumnExtractor(input, columns) : null), [input, columns]);
  return (
    <div className="space-y-4">
      <Field id="csv-column-extractor-columns" label="Columns (header names or 1-based indexes, comma separated)">
        <input id="csv-column-extractor-columns" value={columns} onChange={(e) => setColumns(e.target.value)} placeholder="name,email or 1,3" className={inputClass} />
      </Field>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-column-extractor" label="CSV input" value={input} onChange={setInput} placeholder={EXTRACT_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-column-extractor" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(EXTRACT_SAMPLE)}>Load sample</button>} />
        <OutputArea id="csv-column-extractor" value={result.value?.csv ?? ""} fileName="columns.csv" mimeType="text/csv" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && <p className="text-xs text-[var(--text-muted)]">Keeping {result.value.columns.join(", ")} across {result.value.rowCount} rows.</p>}
    </div>
  );
}

function useCsvHeaders(input: string, delimiter = ","): string[] {
  return useMemo(() => {
    if (!input.trim()) return [];
    try {
      const rows = parseDelimited(input, delimiter);
      return rows[0] ?? [];
    } catch {
      return [];
    }
  }, [input, delimiter]);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 12. CSV Sorter                                                              */
/* ─────────────────────────────────────────────────────────────────────────── */

const SORT_SAMPLE = `name,score,age\nAda,91,36\nLinus,98,54\nGrace,91,28`;

export function CsvSorter({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [columns, setColumns] = useState<string[]>(["name"]);
  const [column, setColumn] = useState("score");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [mode, setMode] = useState<"auto" | "text" | "number">("auto");
  const headers = useCsvHeaders(input);
  const activeColumn = headers.includes(column) ? column : headers[0] ?? "";
  const result = useCompute(
    () => (input.trim() && activeColumn ? csvSorter(input, { column: activeColumn, direction, mode }) : ""),
    [input, activeColumn, direction, mode]
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id="csv-sorter-column" label="Sort by column">
          <select id="csv-sorter-column" value={activeColumn} onChange={(e) => setColumn(e.target.value)} className={selectClass}>
            {headers.length === 0 && <option value="">Paste CSV to list columns</option>}
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
        <Field id="csv-sorter-direction" label="Direction">
          <select id="csv-sorter-direction" value={direction} onChange={(e) => setDirection(e.target.value as "asc" | "desc")} className={selectClass}>
            <option value="asc">Ascending (A → Z)</option>
            <option value="desc">Descending (Z → A)</option>
          </select>
        </Field>
        <Field id="csv-sorter-mode" label="Compare as">
          <select id="csv-sorter-mode" value={mode} onChange={(e) => setMode(e.target.value as "auto" | "text" | "number")} className={selectClass}>
            <option value="auto">Auto (numbers when possible)</option>
            <option value="text">Text</option>
            <option value="number">Number</option>
          </select>
        </Field>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-sorter" label="CSV input" value={input} onChange={(value) => { setInput(value); if (value.trim()) { try { const h = parseDelimited(value)[0] ?? []; if (!h.includes(column)) setColumn(h[0] ?? ""); setColumns(h); } catch { /* ignore */ } } }} placeholder={SORT_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-sorter" extraButtons={<button type="button" className={buttonClass} onClick={() => { setInput(SORT_SAMPLE); setColumns(["name", "score", "age"]); setColumn("score"); }}>Load sample</button>} />
        <OutputArea id="csv-sorter" value={result.value ?? ""} fileName="sorted.csv" mimeType="text/csv" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {columns.length > 0 && <p className="text-xs text-[var(--text-muted)]">Columns: {columns.join(", ")}</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 13. CSV Filter                                                              */
/* ─────────────────────────────────────────────────────────────────────────── */

const FILTER_SAMPLE = `name,department,salary\nAda,Engineering,120000\nLinus,Engineering,130000\nGrace,Research,115000\nAlan,Research,105000`;

export function CsvFilterTool({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [column, setColumn] = useState("department");
  const [operator, setOperator] = useState<(typeof CSV_FILTER_OPERATORS)[number]["value"]>("equals");
  const [value, setValue] = useState("Engineering");
  const headers = useCsvHeaders(input);
  const activeColumn = headers.includes(column) ? column : headers[0] ?? "";
  const result = useCompute(
    () => (input.trim() && activeColumn ? csvFilter(input, { column: activeColumn, operator, value }) : null),
    [input, activeColumn, operator, value]
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field id="csv-filter-column" label="Filter column">
          <select id="csv-filter-column" value={activeColumn} onChange={(e) => setColumn(e.target.value)} className={selectClass}>
            {headers.length === 0 && <option value="">Paste CSV to list columns</option>}
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
        <Field id="csv-filter-operator" label="Condition">
          <select id="csv-filter-operator" value={operator} onChange={(e) => setOperator(e.target.value as (typeof CSV_FILTER_OPERATORS)[number]["value"])} className={selectClass}>
            {CSV_FILTER_OPERATORS.map((op) => <option key={op.value} value={op.value}>{op.label}</option>)}
          </select>
        </Field>
        <Field id="csv-filter-value" label="Value">
          <input id="csv-filter-value" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Engineering" className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-filter" label="CSV input" value={input} onChange={(next) => { setInput(next); if (next.trim()) { try { const h = parseDelimited(next)[0] ?? []; if (!h.includes(column)) setColumn(h[0] ?? ""); } catch { /* ignore */ } } }} placeholder={FILTER_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-filter" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(FILTER_SAMPLE)}>Load sample</button>} />
        <OutputArea id="csv-filter" value={result.value?.csv ?? ""} fileName="filtered.csv" mimeType="text/csv" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && <p className="text-xs text-[var(--text-muted)]">Matched {result.value.matched} of {result.value.total} rows.</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 14. CSV Deduplicator                                                        */
/* ─────────────────────────────────────────────────────────────────────────── */

const DEDUPE_SAMPLE = `name,email,city\nAda,ada@example.com,London\nLinus,linus@example.com,New York\nAda,ada@example.com,London\nGrace,grace@example.com,Arlington`;

export function CsvDeduplicator({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [keyColumns, setKeyColumns] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const result = useCompute(
    () => (input.trim() ? csvDeduplicator(input, keyColumns, { caseSensitive }) : null),
    [input, keyColumns, caseSensitive]
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <Field id="csv-deduplicator-keys" label="Key columns (leave empty to compare every column)">
          <input id="csv-deduplicator-keys" value={keyColumns} onChange={(e) => setKeyColumns(e.target.value)} placeholder="email or name,email" className={inputClass} />
        </Field>
        <label className="flex items-center gap-2 pb-2 text-sm text-[var(--text-primary)]">
          <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} />
          Case-sensitive
        </label>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-deduplicator" label="CSV input" value={input} onChange={setInput} placeholder={DEDUPE_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-deduplicator" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(DEDUPE_SAMPLE)}>Load sample</button>} />
        <OutputArea id="csv-deduplicator" value={result.value?.csv ?? ""} fileName="deduplicated.csv" mimeType="text/csv" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && <p className="text-xs text-[var(--text-muted)]">Kept {result.value.kept} unique rows, removed {result.value.removed} duplicates out of {result.value.total}.</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 15. CSV Transposer                                                          */
/* ─────────────────────────────────────────────────────────────────────────── */

const TRANSPOSE_SAMPLE = `name,score,age\nAda,98,36\nLinus,91,54`;

export function CsvTransposer({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? csvTransposer(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="csv-transposer" label="CSV input" value={input} onChange={setInput} placeholder={TRANSPOSE_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-transposer" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(TRANSPOSE_SAMPLE)}>Load sample</button>} />
      <OutputArea id="csv-transposer" value={result.value ?? ""} fileName="transposed.csv" mimeType="text/csv" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 16. CSV Statistics Calculator                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

const STATS_SAMPLE = `name,age,score,salary\nAda,36,98,120000\nLinus,54,91,130000\nGrace,28,95,115000\nAlan,41,,105000`;

export function CsvStatisticsCalculator({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? csvStatistics(input) : []), [input]);
  const stats = result.value ?? [];
  const report = formatStatisticsReport(stats);
  return (
    <div className="space-y-4">
      <InputArea id="csv-statistics-calculator" label="CSV input" value={input} onChange={setInput} placeholder={STATS_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-statistics-calculator" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(STATS_SAMPLE)}>Load sample</button>} />
      {result.error && <ErrorAlert message={result.error} />}
      {!result.error && input.trim() && stats.length === 0 && (
        <p className="text-sm text-[var(--text-muted)]">No numeric columns found in this CSV.</p>
      )}
      {stats.length > 0 && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Column statistics</span>
            <ResultActions value={report} fileName="csv-statistics.txt" />
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Column</th>
                  <th className="py-2 pr-3">Count</th>
                  <th className="py-2 pr-3">Min</th>
                  <th className="py-2 pr-3">Max</th>
                  <th className="py-2 pr-3">Mean</th>
                  <th className="py-2 pr-3">Median</th>
                  <th className="py-2 pr-3">Std dev</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.column} className="border-b border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)]">
                    <td className="py-2 pr-3 font-sans font-medium">{s.column}</td>
                    <td className="py-2 pr-3">{s.numericCount}</td>
                    <td className="py-2 pr-3">{s.min}</td>
                    <td className="py-2 pr-3">{s.max}</td>
                    <td className="py-2 pr-3">{s.mean.toFixed(2)}</td>
                    <td className="py-2 pr-3">{s.median}</td>
                    <td className="py-2 pr-3">{s.stdDev.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <pre id="csv-statistics-calculator-output" className="mt-3 whitespace-pre-wrap font-mono text-sm text-[var(--text-primary)]">{report}</pre>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 17. CSV Chart Generator                                                     */
/* ─────────────────────────────────────────────────────────────────────────── */

const CHART_SAMPLE = `month,revenue,orders\nJan,12000,120\nFeb,15500,145\nMar,13200,130\nApr,18900,180\nMay,22400,210`;

export function CsvChartGenerator({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [xColumn, setXColumn] = useState("month");
  const [yColumn, setYColumn] = useState("revenue");
  const [type, setType] = useState<"bar" | "line">("bar");
  const [title, setTitle] = useState("Revenue by Month");
  const headers = useCsvHeaders(input);
  const activeX = headers.includes(xColumn) ? xColumn : headers[0] ?? "";
  const activeY = headers.includes(yColumn) ? yColumn : headers[1] ?? headers[0] ?? "";
  const result = useCompute(() => {
    if (!input.trim() || !activeX || !activeY) return null;
    const points = csvChartPoints(input, activeX, activeY);
    return { points, svg: generateChartSvg(points, { type, title }) };
  }, [input, activeX, activeY, type, title]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field id="csv-chart-x" label="Label column (X)">
          <select id="csv-chart-x" value={activeX} onChange={(e) => setXColumn(e.target.value)} className={selectClass}>
            {headers.length === 0 && <option value="">Paste CSV first</option>}
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
        <Field id="csv-chart-y" label="Value column (Y)">
          <select id="csv-chart-y" value={activeY} onChange={(e) => setYColumn(e.target.value)} className={selectClass}>
            {headers.length === 0 && <option value="">Paste CSV first</option>}
            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </Field>
        <Field id="csv-chart-type" label="Chart type">
          <select id="csv-chart-type" value={type} onChange={(e) => setType(e.target.value as "bar" | "line")} className={selectClass}>
            <option value="bar">Bar chart</option>
            <option value="line">Line chart</option>
          </select>
        </Field>
        <Field id="csv-chart-title" label="Chart title">
          <input id="csv-chart-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-chart-generator" label="CSV input" value={input} onChange={(next) => { setInput(next); if (next.trim()) { try { const h = parseDelimited(next)[0] ?? []; if (!h.includes(xColumn)) setXColumn(h[0] ?? ""); if (!h.includes(yColumn)) setYColumn(h[1] ?? h[0] ?? ""); } catch { /* ignore */ } } }} placeholder={CHART_SAMPLE} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-chart-generator" extraButtons={<button type="button" className={buttonClass} onClick={() => { setInput(CHART_SAMPLE); setXColumn("month"); setYColumn("revenue"); }}>Load sample</button>} />
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Chart preview</span>
            <ResultActions value={result.value?.svg ?? ""} fileName="chart.svg" mimeType="image/svg+xml" />
          </div>
          {result.value ? (
            <div id="csv-chart-generator-output" className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2" dangerouslySetInnerHTML={{ __html: result.value.svg }} />
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-10 text-center text-sm text-[var(--text-muted)]">
              Paste CSV and choose label and value columns to preview a chart.
            </div>
          )}
          {result.value && <p className="text-xs text-[var(--text-muted)]">{result.value.points.length} data points · SVG can be copied or downloaded.</p>}
        </div>
      </div>
      {result.error && <ErrorAlert message={result.error} />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 18. CSV Validator                                                           */
/* ─────────────────────────────────────────────────────────────────────────── */

const INVALID_CSV = `name,name\nAda,London,extra\n"unclosed,Linus`;

export function CsvValidatorTool({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? csvValidator(input) : null), [input]);
  const report = result.value ? formatCsvValidation(result.value) : "";
  return (
    <div className="space-y-4">
      <InputArea id="csv-validator" label="CSV input" value={input} onChange={setInput} placeholder={"name,score\nAda,98\nLinus,91"} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-validator" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(SAMPLE_CSV)}>Load valid sample</button>} />
      {result.value && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${result.value.valid ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--danger-soft)] text-[var(--danger)]"}`}>
              {result.value.valid ? "Valid CSV" : "Invalid CSV"}
            </span>
            <ResultActions value={report} fileName="csv-validation.txt" />
          </div>
          <pre id="csv-validator-output" className="mt-3 whitespace-pre-wrap font-mono text-sm text-[var(--text-primary)]">{report}</pre>
          <button type="button" className={`${buttonClass} mt-3`} onClick={() => setInput(INVALID_CSV)}>
            Load invalid sample
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 19. TSV to JSON                                                             */
/* ─────────────────────────────────────────────────────────────────────────── */

export function TsvToJson({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? tsvToJson(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="tsv-to-json" label="TSV input" value={input} onChange={setInput} placeholder={SAMPLE_TSV} accept=".tsv,.txt,text/tab-separated-values" slug={slug} fallbackSlug="tsv-to-json" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(SAMPLE_TSV)}>Load sample</button>} />
      <OutputArea id="tsv-to-json" value={result.value ?? ""} fileName="data.json" mimeType="application/json" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 20. XML to YAML                                                             */
/* ─────────────────────────────────────────────────────────────────────────── */

export function XmlToYaml({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? xmlToYaml(input) : ""), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <InputArea id="xml-to-yaml" label="XML input" value={input} onChange={setInput} placeholder={XML_ROWS_SAMPLE} accept=".xml,.txt,application/xml,text/xml" slug={slug} fallbackSlug="xml-to-yaml" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(XML_ROWS_SAMPLE)}>Load sample</button>} />
      <OutputArea id="xml-to-yaml" value={result.value ?? ""} fileName="data.yaml" mimeType="text/yaml" />
      {result.error && <div className="lg:col-span-2"><ErrorAlert message={result.error} /></div>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 21. YAML to XML                                                             */
/* ─────────────────────────────────────────────────────────────────────────── */

const YAML_SAMPLE = `users:\n  - name: Ada\n    city: London\n  - name: Linus\n    city: New York`;

export function YamlToXml({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const [rootName, setRootName] = useState("root");
  const result = useCompute(() => (input.trim() ? yamlToXml(input, rootName) : ""), [input, rootName]);
  return (
    <div className="space-y-4">
      <Field id="yaml-to-xml-root" label="Root element name">
        <input id="yaml-to-xml-root" value={rootName} onChange={(e) => setRootName(e.target.value)} className={inputClass} />
      </Field>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="yaml-to-xml" label="YAML input" value={input} onChange={setInput} placeholder={YAML_SAMPLE} accept=".yaml,.yml,.txt,text/yaml" slug={slug} fallbackSlug="yaml-to-xml" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(YAML_SAMPLE)}>Load sample</button>} />
        <OutputArea id="yaml-to-xml" value={result.value ?? ""} fileName="data.xml" mimeType="application/xml" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 22. XML Validator                                                           */
/* ─────────────────────────────────────────────────────────────────────────── */

const MALFORMED_XML = `<catalog>\n  <book><title>First</title></book>\n  <book><title>Second</book>\n</catalog>`;

export function XmlValidator({ slug }: { slug?: string }) {
  const [input, setInput] = useState("");
  const result = useCompute(() => (input.trim() ? xmlValidator(input) : null), [input]);
  const report = result.value ? formatXmlValidation(result.value) : "";
  return (
    <div className="space-y-4">
      <InputArea id="xml-validator" label="XML input" value={input} onChange={setInput} placeholder={XML_ROWS_SAMPLE} accept=".xml,.txt,application/xml,text/xml" slug={slug} fallbackSlug="xml-validator" extraButtons={<button type="button" className={buttonClass} onClick={() => setInput(XML_ROWS_SAMPLE)}>Load valid sample</button>} />
      {result.value && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${result.value.valid ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--danger-soft)] text-[var(--danger)]"}`}>
              {result.value.valid ? "Well-formed XML" : "Malformed XML"}
            </span>
            <ResultActions value={report} fileName="xml-validation.txt" />
          </div>
          <pre id="xml-validator-output" className="mt-3 whitespace-pre-wrap font-mono text-sm text-[var(--text-primary)]">{report}</pre>
          <button type="button" className={`${buttonClass} mt-3`} onClick={() => setInput(MALFORMED_XML)}>
            Load malformed sample
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 23. CSV Diff Checker                                                        */
/* ─────────────────────────────────────────────────────────────────────────── */

const DIFF_A = `name,score\nAda,98\nLinus,91\nGrace,95`;
const DIFF_B = `name,score\nAda,99\nLinus,91\nAlan,88`;

export function CsvDiffChecker({ slug }: { slug?: string }) {
  const [inputA, setInputA] = useState("");
  const [inputB, setInputB] = useState("");
  const result = useCompute(
    () => (inputA.trim() && inputB.trim() ? csvDiff(inputA, inputB) : null),
    [inputA, inputB]
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} onClick={() => { setInputA(DIFF_A); setInputB(DIFF_B); }}>
          Load sample
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-diff-checker-a" label="CSV A" value={inputA} onChange={setInputA} placeholder={DIFF_A} rows={8} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-diff-checker" />
        <InputArea id="csv-diff-checker-b" label="CSV B" value={inputB} onChange={setInputB} placeholder={DIFF_B} rows={8} accept=".csv,.txt,text/csv" fallbackSlug="csv-diff-checker" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${result.value.identical ? "bg-[var(--success-soft)] text-[var(--success)]" : "bg-[var(--accent-soft)] text-[var(--accent-primary)]"}`}>
              {result.value.identical ? "Identical" : `${result.value.differenceCount} difference${result.value.differenceCount === 1 ? "" : "s"}`}
            </span>
            <ResultActions value={result.value.report} fileName="csv-diff.txt" />
          </div>
          <pre id="csv-diff-checker-output" className="mt-3 whitespace-pre-wrap font-mono text-sm text-[var(--text-primary)]">{result.value.report}</pre>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 24. CSV Merge                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

const MERGE_A = `name,city\nAda,London\nLinus,New York`;
const MERGE_B = `name,score,email\nGrace,95,grace@example.com\nAlan,88,alan@example.com`;

export function CsvMerge({ slug }: { slug?: string }) {
  const [inputA, setInputA] = useState("");
  const [inputB, setInputB] = useState("");
  const result = useCompute(
    () => (inputA.trim() && inputB.trim() ? csvMerge(inputA, inputB) : null),
    [inputA, inputB]
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} onClick={() => { setInputA(MERGE_A); setInputB(MERGE_B); }}>
          Load sample
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <InputArea id="csv-merge-a" label="CSV A" value={inputA} onChange={setInputA} placeholder={MERGE_A} rows={8} accept=".csv,.txt,text/csv" slug={slug} fallbackSlug="csv-merge" />
        <InputArea id="csv-merge-b" label="CSV B" value={inputB} onChange={setInputB} placeholder={MERGE_B} rows={8} accept=".csv,.txt,text/csv" fallbackSlug="csv-merge" />
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      {result.value && (
        <>
          <OutputArea id="csv-merge" value={result.value.csv} fileName="merged.csv" mimeType="text/csv" rows={10} />
          <p className="text-xs text-[var(--text-muted)]">
            {result.value.rowsA} rows from A + {result.value.rowsB} rows from B = {result.value.total} rows · columns: {result.value.columns.join(", ")}
          </p>
        </>
      )}
    </div>
  );
}
