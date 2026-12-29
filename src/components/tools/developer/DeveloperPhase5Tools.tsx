"use client";

import { useEffect, useMemo, useState } from "react";
import { Keyboard, Play, RefreshCw } from "lucide-react";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { GeneratorTool } from "@/components/tools/phaseTools/GeneratorTool";
import { csvToHtml, csvToMarkdown, htmlTableToCsv, parseDelimited } from "@/lib/engines/dataPhase1";
import {
  csvSplit,
  csvToYaml,
  curlToPython,
  decimalToHex,
  epochToDates,
  fakeAddressIndia,
  fakeName,
  filterHtmlColors,
  filterHttpHeaders,
  generateDateFormats,
  hexToDecimal,
  htmlToJson,
  jsonToGo,
  jsonToHtml,
  jsonToJavaClass,
  jsonToKotlinClass,
  jsonToPythonClass,
  octalToDecimal,
} from "@/lib/engines/phase26";
import {
  filterMimeTypes,
  formatBrokerage,
  generateKsuid,
  generateMockData,
  generateNanoId,
  generateNginxConfig,
  jsonToSql,
  jsonToTsv,
  REGEX_CHEAT_SHEET,
  signJwt,
  sqlToCsv,
  sqlToJson,
  svgToCssBackground,
  svgToJsx,
  textCompare,
  xpathTester,
  yamlToCsv,
} from "@/lib/engines/phase27";
import { hashBcrypt } from "@/lib/engines/securityPhase2";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass =
  "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
      {message}
    </div>
  );
}

function TextTool({
  slug,
  sample,
  placeholder,
  run,
  outputLabel,
  fileName,
  mimeType = "text/plain",
  inputLabel,
  accept,
}: {
  slug: string;
  sample: string;
  placeholder: string;
  run: (input: string) => string;
  outputLabel: string;
  fileName: string;
  mimeType?: string;
  inputLabel?: string;
  accept?: string;
}) {
  return (
    <TextTransformStudio
      pendingKey={slug}
      actions={[{ id: "run", label: "Convert", run, primary: true }]}
      sample={sample}
      placeholder={placeholder}
      inputLabel={inputLabel}
      outputLabel={outputLabel}
      downloadFileName={fileName}
      downloadMime={mimeType}
      accept={accept}
    />
  );
}

function configTool(slug: string, config: FormToolConfig) {
  return <ConfigFormTool slug={slug} config={config} />;
}

/* ── Phase 26 ────────────────────────────────────────────────────────────── */

export function CsvSplit() {
  return configTool("csv-split", {
    fields: [
      { id: "csv", label: "CSV input", type: "textarea", defaultValue: "name,city\nAsha,Pune\nRohan,Delhi\nMeera,Mumbai\nKabir,Chennai", rows: 8, wide: true },
      { id: "rows", label: "Rows per part", type: "number", defaultValue: "2", min: 1, step: 1 },
    ],
    run: (v) => csvSplit(v.csv, Number(v.rows)),
    outputLabel: "Split CSV parts",
    fileName: "csv-parts.txt",
  });
}

export function CsvToHtmlTable() {
  return <TextTool slug="csv-to-html-table" sample={"name,city\nAsha,Pune\nRohan,Delhi"} placeholder="Paste CSV to turn into an HTML table…" run={csvToHtml} outputLabel="HTML table" fileName="table.html" mimeType="text/html" />;
}

export function CsvToMarkdownTable() {
  return <TextTool slug="csv-to-markdown-table" sample={"name,city\nAsha,Pune\nRohan,Delhi"} placeholder="Paste CSV to convert into a Markdown table…" run={csvToMarkdown} outputLabel="Markdown table" fileName="table.md" mimeType="text/markdown" />;
}

export function CsvToYaml() {
  return <TextTool slug="csv-to-yaml" sample={"name,city\nAsha,Pune\nRohan,Delhi"} placeholder="Paste CSV with a header row…" run={csvToYaml} outputLabel="YAML output" fileName="data.yaml" mimeType="text/yaml" />;
}

export function CsvViewer({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const parsed = useMemo(() => {
    if (!input.trim()) return { rows: [] as string[][], error: null as string | null };
    try {
      return { rows: parseDelimited(input), error: null as string | null };
    } catch (err) {
      return { rows: [] as string[][], error: err instanceof Error ? err.message : "Could not parse CSV." };
    }
  }, [input]);
  const rows = parsed.rows;
  const error = parsed.error;
  const [head, ...body] = rows;
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${slug}-input`} className={labelClass}>CSV input</label>
          <button
            type="button"
            onClick={() => setInput("name,city,score\nAsha,Pune,92\nRohan,Delhi,85\nMeera,Mumbai,78")}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Load sample
          </button>
        </div>
        <textarea
          id={`${slug}-input`}
          rows={7}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Paste CSV to inspect it as a table…"
          className={textareaClass}
          spellCheck={false}
        />
      </div>
      {error && <ErrorAlert message={error} />}
      {head && (
        <div className="space-y-2">
          <p className="text-xs text-[var(--text-secondary)]">{body.length} data row{body.length === 1 ? "" : "s"} · {head.length} column{head.length === 1 ? "" : "s"}</p>
          <div className="max-h-96 overflow-auto rounded-2xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-[var(--bg-canvas)]">
                <tr className="border-b border-[var(--border-subtle)]">
                  {head.map((cell, i) => (
                    <th key={i} scope="col" className="px-3 py-2 font-mono text-xs font-semibold text-[var(--text-secondary)]">{cell || `column_${i + 1}`}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.slice(0, 200).map((row, r) => (
                  <tr key={r} className="border-b border-[var(--border-subtle)] last:border-0">
                    {head.map((_, c) => (
                      <td key={c} className="px-3 py-2 font-mono text-xs text-[var(--text-primary)]">{row[c] ?? ""}</td>
                    ))}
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

export function CurlToPython() {
  return (
    <TextTool
      slug="curl-to-python"
      sample={"curl -X POST 'https://api.example.com/items' -H 'Content-Type: application/json' -H 'Authorization: Bearer token' -d '{\"name\":\"demo\"}'"}
      placeholder="Paste a curl command to convert it into Python requests code…"
      run={curlToPython}
      outputLabel="Python requests code"
      fileName="request.py"
      inputLabel="curl command"
    />
  );
}

export function DateFormatGenerator() {
  return configTool("date-format-generator", {
    fields: [
      { id: "date", label: "Date or timestamp", type: "text", defaultValue: "2026-01-31T14:30:00Z", placeholder: "2026-01-31 or epoch" },
    ],
    run: (v) => generateDateFormats(v.date),
    outputLabel: "Common date formats (UTC)",
    fileName: "date-formats.txt",
    submitLabel: "Generate formats",
  });
}

export function DecimalToHex() {
  return <TextTool slug="decimal-to-hex" sample="255" placeholder="Enter a decimal whole number…" run={decimalToHex} outputLabel="Hexadecimal" fileName="hex.txt" inputLabel="Decimal number" />;
}

export function EpochConverter() {
  return <TextTool slug="epoch-converter" sample="1700000000" placeholder="Enter a Unix timestamp in seconds or milliseconds…" run={epochToDates} outputLabel="Converted dates" fileName="epoch.txt" inputLabel="Epoch timestamp" />;
}

export function FakeAddressGeneratorIndia() {
  return (
    <GeneratorTool
      slug="fake-address-generator-india"
      generate={() => Array.from({ length: 3 }, () => fakeAddressIndia()).join("\n\n")}
      buttonLabel="Generate sample addresses"
      fileName="sample-indian-addresses.txt"
    >
      <p className="text-sm text-[var(--text-secondary)]">
        Generate clearly fictional Indian addresses for forms, demos and UI mockups. Every street number, phone number and locality is synthetic.
      </p>
    </GeneratorTool>
  );
}

export function FakeNameGenerator() {
  return (
    <GeneratorTool
      slug="fake-name-generator"
      generate={() => Array.from({ length: 10 }, () => fakeName()).join("\n")}
      buttonLabel="Generate sample names"
      fileName="sample-names.txt"
    >
      <p className="text-sm text-[var(--text-secondary)]">
        Generate fictional names for test data and placeholders. Names are drawn from small local lists and do not describe real people.
      </p>
    </GeneratorTool>
  );
}

export function HexToDecimal() {
  return <TextTool slug="hex-to-decimal" sample="FF" placeholder="Enter a hexadecimal value such as 1A2B…" run={hexToDecimal} outputLabel="Decimal value" fileName="decimal.txt" inputLabel="Hexadecimal number" />;
}

export function HtmlColorCodes() {
  return configTool("html-color-codes", {
    fields: [
      { id: "query", label: "Search color names or hex values", type: "text", defaultValue: "", placeholder: "e.g. blue or 00ff" },
    ],
    run: (v) => filterHtmlColors(v.query).map((c) => `#${c.hex.padEnd(6)}  ${c.name}`).join("\n"),
    outputLabel: "HTML color names",
    fileName:"html-colors.txt",
    submitLabel: "Show color codes",
  });
}

export function HtmlToCsv() {
  return <TextTool slug="html-to-csv" sample={'<table><tr><th>Name</th><th>City</th></tr><tr><td>Asha</td><td>Pune</td></tr></table>'} placeholder="Paste HTML containing a table…" run={htmlTableToCsv} outputLabel="CSV output" fileName="table.csv" mimeType="text/csv" />;
}

export function HtmlToJson() {
  return <TextTool slug="html-to-json" sample={'<table><tr><th>Name</th><th>City</th></tr><tr><td>Asha</td><td>Pune</td></tr></table>'} placeholder="Paste HTML with a table, list or headings…" run={htmlToJson} outputLabel="JSON output" fileName="data.json" mimeType="application/json" />;
}

export function HtpasswdGenerator({ slug }: { slug: string }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [rounds, setRounds] = useState(10);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const generate = async () => {
    setError(null);
    setBusy(true);
    try {
      if (!/^[A-Za-z0-9._-]+$/.test(username)) throw new Error("Username can use letters, numbers, dots, dashes and underscores.");
      if (!password) throw new Error("Enter a password to hash.");
      const hash = await hashBcrypt(password, rounds);
      setOutput(`${username}:${hash}`);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not generate the htpasswd entry.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Create an Apache htpasswd entry using a locally computed bcrypt hash. Nothing leaves your browser.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-user`} className={labelClass}>Username</label>
          <input id={`${slug}-user`} value={username} onChange={(e) => setUsername(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-pass`} className={labelClass}>Password</label>
          <input id={`${slug}-pass`} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-rounds`} className={labelClass}>Bcrypt cost (4–14)</label>
          <input id={`${slug}-rounds`} type="number" min={4} max={14} value={rounds} onChange={(e) => setRounds(Number(e.target.value))} className={inputClass} />
        </div>
      </div>
      <button type="button" onClick={() => void generate()} disabled={busy} className={primaryButton}>
        {busy ? "Hashing…" : "Generate htpasswd entry"}
      </button>
      {error && <ErrorAlert message={error} />}
      {output && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`${slug}-output`} className={labelClass}>htpasswd line</label>
            <ResultActions value={output} fileName="htpasswd.txt" />
          </div>
          <pre id={`${slug}-output`} className="overflow-auto whitespace-pre-wrap break-all rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-base text-[var(--text-primary)]">{output}</pre>
        </div>
      )}
    </div>
  );
}

export function HttpHeadersReference() {
  return configTool("http-headers-reference", {
    fields: [{ id: "query", label: "Search headers", type: "text", defaultValue: "", placeholder: "e.g. cache, auth, cors" }],
    run: (v) => filterHttpHeaders(v.query).map((h) => `${h.name} (${h.group})\n  ${h.description}\n  Example: ${h.example}`).join("\n\n"),
    outputLabel: "HTTP headers",
    fileName:"http-headers.txt",
    submitLabel: "Show headers",
  });
}

export function JavascriptObfuscator({ slug }: { slug: string }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!input.trim()) {
      setError("Paste JavaScript first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const terser = await import("terser");
      const result = await terser.minify(input, {
        compress: true,
        mangle: { toplevel: true },
        format: { comments: false },
      });
      if (!result.code) throw new Error("Could not minify this JavaScript.");
      setOutput(result.code);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not obfuscate this JavaScript.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Minify and mangle local variables with Terser to make JavaScript harder to read. This is a readability deterrent, not encryption.</p>
      <textarea id={`${slug}-input`} rows={10} value={input} onChange={(e) => setInput(e.target.value)} placeholder="function greet(name) { return 'Hello ' + name; }" className={textareaClass} spellCheck={false} />
      <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}>
        <Play className="h-4 w-4" aria-hidden="true" />
        {busy ? "Obfuscating…" : "Obfuscate JavaScript"}
      </button>
      {error && <ErrorAlert message={error} />}
      {output && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`${slug}-output`} className={labelClass}>Obfuscated code</label>
            <ResultActions value={output} fileName="obfuscated.js" mimeType="text/javascript" />
          </div>
          <textarea id={`${slug}-output`} readOnly rows={10} value={output} className={textareaClass} spellCheck={false} />
        </div>
      )}
    </div>
  );
}

export function JsonToGo() {
  return <TextTool slug="json-to-go" sample={'{"id":1,"name":"Asha","tags":["admin"],"active":true}'} placeholder="Paste a JSON object to generate Go structs…" run={jsonToGo} outputLabel="Go structs" fileName="types.go" />;
}

export function JsonToHtml() {
  return <TextTool slug="json-to-html" sample={'[{"name":"Asha","city":"Pune"},{"name":"Rohan","city":"Delhi"}]'} placeholder="Paste a JSON object or array of objects…" run={jsonToHtml} outputLabel="HTML table" fileName="table.html" mimeType="text/html" />;
}

export function JsonToJavaClass() {
  return <TextTool slug="json-to-java-class" sample={'{"id":1,"name":"Asha","tags":["admin"],"address":{"city":"Pune"}}'} placeholder="Paste a JSON object to generate Java classes…" run={jsonToJavaClass} outputLabel="Java classes" fileName="Root.java" />;
}

export function JsonToKotlinClass() {
  return <TextTool slug="json-to-kotlin-class" sample={'{"id":1,"name":"Asha","tags":["admin"],"address":{"city":"Pune"}}'} placeholder="Paste a JSON object to generate Kotlin data classes…" run={jsonToKotlinClass} outputLabel="Kotlin data classes" fileName="Types.kt" />;
}

export function JsonToPythonClass() {
  return <TextTool slug="json-to-python-class" sample={'{"id":1,"name":"Asha","tags":["admin"],"address":{"city":"Pune"}}'} placeholder="Paste a JSON object to generate Python dataclasses…" run={jsonToPythonClass} outputLabel="Python dataclasses" fileName="models.py" />;
}

export function JsonToSql() {
  return configTool("json-to-sql", {
    fields: [
      { id: "json", label: "JSON array", type: "textarea", defaultValue: '[{"id":1,"name":"Asha","score":92},{"id":2,"name":"Rohan","score":85}]', rows: 8, wide: true },
      { id: "table", label: "Table name", type: "text", defaultValue: "items" },
    ],
    run: (v) => jsonToSql(v.json, v.table),
    outputLabel: "SQL statements",
    fileName: "data.sql",
    submitLabel: "Generate SQL",
  });
}

export function JsonToTsv() {
  return <TextTool slug="json-to-tsv" sample={'[{"name":"Asha","city":"Pune"},{"name":"Rohan","city":"Delhi"}]'} placeholder="Paste a JSON array of objects…" run={jsonToTsv} outputLabel="TSV output" fileName="data.tsv" mimeType="text/tab-separated-values" />;
}

export function YamlToCsv() {
  return <TextTool slug="yaml-to-csv" sample={"- name: Asha\n  city: Pune\n- name: Rohan\n  city: Delhi"} placeholder="Paste YAML mapping or list of mappings…" run={yamlToCsv} outputLabel="CSV output" fileName="data.csv" mimeType="text/csv" />;
}

/* ── Phase 27 ────────────────────────────────────────────────────────────── */

export function JwtGenerator() {
  return configTool("jwt-generator", {
    fields: [
      { id: "payload", label: "Payload (JSON)", type: "textarea", defaultValue: '{\n  "sub": "user_123",\n  "name": "Asha",\n  "iat": 1700000000\n}', rows: 7, wide: true },
      { id: "header", label: "Header (JSON, optional)", type: "textarea", defaultValue: '{"alg":"HS256","typ":"JWT"}', rows: 3, wide: true },
      { id: "secret", label: "Signing secret", type: "text", defaultValue: "replace-with-a-long-secret" },
    ],
    run: (v) => signJwt(v.payload, v.secret, v.header),
    outputLabel: "Signed JWT",
    fileName: "token.txt",
    submitLabel: "Sign JWT",
  });
}

export function KeyboardEventTester({ slug }: { slug: string }) {
  const [last, setLast] = useState<{ key: string; code: string; keyCode: number; location: number; alt: boolean; ctrl: boolean; meta: boolean; shift: boolean } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Click the test area and press any key to inspect the browser KeyboardEvent values. Nothing is sent anywhere.</p>
      <div
        id={slug}
        tabIndex={0}
        role="application"
        aria-label="Keyboard event test area"
        onKeyDown={(event) => {
          event.preventDefault();
          const info = {
            key: event.key,
            code: event.code,
            keyCode: event.keyCode,
            location: event.location,
            alt: event.altKey,
            ctrl: event.ctrlKey,
            meta: event.metaKey,
            shift: event.shiftKey,
          };
          setLast(info);
          setHistory((prev) => [`${event.key} · ${event.code} · keyCode ${event.keyCode}`, ...prev].slice(0, 12));
        }}
        className="grid min-h-40 place-items-center rounded-2xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center text-sm text-[var(--text-secondary)] focus-visible:border-[var(--accent-primary)] focus-visible:outline-none"
      >
        <div>
          <Keyboard className="mx-auto mb-2 h-7 w-7 text-[var(--accent-primary)]" aria-hidden="true" />
          Click here, then press any key
        </div>
      </div>
      {last && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["key", last.key], ["code", last.code], ["keyCode", String(last.keyCode)], ["location", String(last.location)],
            ["altKey", String(last.alt)], ["ctrlKey", String(last.ctrl)], ["metaKey", String(last.meta)], ["shiftKey", String(last.shift)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <div className="text-xs text-[var(--text-muted)]">{k}</div>
              <div className="mt-0.5 break-all font-mono text-base text-[var(--text-primary)]">{v}</div>
            </div>
          ))}
        </div>
      )}
      {history.length > 0 && (
        <div>
          <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">Recent key presses</div>
          <div className="flex flex-wrap gap-1.5">
            {history.map((item, i) => (
              <span key={i} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">{item}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function KsuidGenerator() {
  return (
    <GeneratorTool slug="ksuid-generator" generate={() => Array.from({ length: 5 }, () => generateKsuid()).join("\n")} buttonLabel="Generate KSUIDs" fileName="ksuids.txt">
      <p className="text-sm text-[var(--text-secondary)]">Generate 27-character, time-sortable KSUIDs using the current timestamp and local random bytes.</p>
    </GeneratorTool>
  );
}

export function MimeTypesReference() {
  return configTool("mime-types-reference", {
    fields: [{ id: "query", label: "Search MIME types or extensions", type: "text", defaultValue: "", placeholder: "e.g. json, png, .pdf" }],
    run: (v) => filterMimeTypes(v.query).map((m) => `${m.type}\n  Extension: ${m.ext} · ${m.description}`).join("\n\n"),
    outputLabel: "MIME types",
    fileName:"mime-types.txt",
    submitLabel: "Show MIME types",
  });
}

export function MockDataGenerator() {
  return configTool("mock-data-generator", {
    fields: [
      { id: "rows", label: "Number of rows (1–500)", type: "number", defaultValue: "8", min: 1, max: 500 },
      { id: "format", label: "Output format", type: "select", defaultValue: "json", options: [{ value: "json", label: "JSON" }, { value: "csv", label: "CSV" }, { value: "sql", label: "SQL inserts" }] },
      { id: "seed", label: "Seed", type: "number", defaultValue: "42" },
    ],
    run: (v) => generateMockData({ rows: Number(v.rows), format: v.format as "json" | "csv" | "sql", seed: Number(v.seed) }),
    outputLabel: "Mock data",
    fileName: "mock-data.txt",
    submitLabel: "Generate mock data",
  });
}

export function NanoidGenerator() {
  return configTool("nanoid-generator", {
    fields: [
      { id: "size", label: "Length", type: "number", defaultValue: "21", min: 1, max: 255 },
      { id: "alphabet", label: "Alphabet", type: "text", defaultValue: "_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ" },
    ],
    run: (v) => Array.from({ length: 5 }, () => generateNanoId(Number(v.size), v.alphabet)).join("\n"),
    outputLabel: "Nano IDs",
    fileName: "nanoids.txt",
    submitLabel: "Generate IDs",
  });
}

function mixColor(hex: string, target: number, ratio: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (c: number) => Math.round(c + (target - c) * ratio).toString(16).padStart(2, "0");
  return `#${mix(r)}${mix(g)}${mix(b)}`;
}

export function NeumorphismGenerator() {
  return configTool("neumorphism-generator", {
    fields: [
      { id: "bg", label: "Surface color", type: "color", defaultValue: "#e0e5ec" },
      { id: "radius", label: "Border radius (px)", type: "number", defaultValue: "24", min: 0, max: 200 },
      { id: "distance", label: "Distance (px)", type: "number", defaultValue: "12", min: 1, max: 60 },
      { id: "blur", label: "Blur (px)", type: "number", defaultValue: "24", min: 0, max: 120 },
      { id: "intensity", label: "Shadow intensity (0–100)", type: "number", defaultValue: "55", min: 0, max: 100 },
    ],
    run: (v) => {
      if (!/^#[0-9a-fA-F]{6}$/.test(v.bg)) throw new Error("Enter a 6-digit hex surface color.");
      const intensity = Math.max(0, Math.min(100, Number(v.intensity))) / 100;
      const light = mixColor(v.bg, 255, intensity);
      const dark = mixColor(v.bg, 0, Math.min(0.35, intensity * 0.55));
      const d = Math.max(1, Number(v.distance));
      return `.neumorphic {\n  border-radius: ${Number(v.radius)}px;\n  background: ${v.bg};\n  box-shadow: ${d}px ${d}px ${Number(v.blur)}px ${light},\n              -${d}px -${d}px ${Number(v.blur)}px ${dark};\n}`;
    },
    outputLabel: "Neumorphism CSS",
    fileName: "neumorphism.css",
    mimeType: "text/css",
    live: true,
  });
}

export function NginxConfigGenerator() {
  return configTool("nginx-config-generator", {
    fields: [
      { id: "domain", label: "Domain", type: "text", defaultValue: "example.com" },
      { id: "root", label: "Document root", type: "text", defaultValue: "/var/www/html" },
      { id: "proxy", label: "Reverse proxy target (optional)", type: "text", defaultValue: "", placeholder: "http://127.0.0.1:3000" },
      { id: "port", label: "Port", type: "text", defaultValue: "80" },
      { id: "ssl", label: "Enable HTTPS listener", type: "checkbox", defaultValue: "false" },
      { id: "spa", label: "Single-page app fallback", type: "checkbox", defaultValue: "true" },
    ],
    run: (v) => generateNginxConfig({ domain: v.domain, root: v.root, proxyTarget: v.proxy, port: v.port, ssl: v.ssl === "true", spa: v.spa === "true" }),
    outputLabel: "Nginx server block",
    fileName: "nginx.conf",
    submitLabel: "Generate config",
  });
}

export function OctalToDecimal() {
  return <TextTool slug="octal-to-decimal" sample="755" placeholder="Enter an octal number using digits 0–7…" run={octalToDecimal} outputLabel="Decimal value" fileName="decimal.txt" inputLabel="Octal number" />;
}

export function RegexCheatSheet() {
  return configTool("regex-cheat-sheet", {
    fields: [{ id: "query", label: "Search tokens or meanings", type: "text", defaultValue: "", placeholder: "e.g. lookahead, \\d, group" }],
    run: (v) => {
      const q = v.query.trim().toLowerCase();
      const rows = q ? REGEX_CHEAT_SHEET.filter((r) => `${r.token} ${r.meaning} ${r.example}`.toLowerCase().includes(q)) : REGEX_CHEAT_SHEET;
      return rows.map((r) => `${r.token.padEnd(10)} ${r.example}\n  ${r.meaning}`).join("\n\n");
    },
    outputLabel: "Regex cheat sheet",
    fileName:"regex-cheat-sheet.txt",
    submitLabel: "Show cheat sheet",
  });
}

export function ScreenResolutionChecker({ slug }: { slug: string }) {
  const [info, setInfo] = useState<{
    screen: string;
    viewport: string;
    dpr: number;
    aspect: string;
    colorDepth: number;
    orientation: string;
    touch: boolean;
  } | null>(null);
  useEffect(() => {
    const update = () => {
      const w = window.screen.width;
      const h = window.screen.height;
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const g = gcd(w, h) || 1;
      setInfo({
        screen: `${w} × ${h}`,
        viewport: `${window.innerWidth} × ${window.innerHeight}`,
        dpr: window.devicePixelRatio || 1,
        aspect: `${w / g}:${h / g}`,
        colorDepth: window.screen.colorDepth,
        orientation: window.screen.orientation?.type ?? (w >= h ? "landscape" : "portrait"),
        touch: navigator.maxTouchPoints > 0,
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);
  const summary = info
    ? `Screen: ${info.screen}\nViewport: ${info.viewport}\nDevice pixel ratio: ${info.dpr}\nAspect ratio: ${info.aspect}\nColor depth: ${info.colorDepth}-bit\nOrientation: ${info.orientation}\nTouch points: ${info.touch ? "yes" : "no"}`
    : "";
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Inspect your current display and browser viewport values. Resize the window to update live.</p>
      {!info ? (
        <p className="text-sm text-[var(--text-muted)]">Reading display information…</p>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Screen", info.screen], ["Viewport", info.viewport], ["Device pixel ratio", String(info.dpr)],
              ["Aspect ratio", info.aspect], ["Color depth", `${info.colorDepth}-bit`], ["Orientation", info.orientation],
              ["Touch points", info.touch ? "Available" : "None"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="text-xs text-[var(--text-muted)]">{k}</div>
                <div className="mt-0.5 font-mono text-base text-[var(--text-primary)]">{v}</div>
              </div>
            ))}
          </div>
          <div id={`${slug}-output`} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className={labelClass}>Summary</label>
              <ResultActions value={summary} fileName="screen-resolution.txt" />
            </div>
            <pre className="whitespace-pre-wrap rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-sm text-[var(--text-primary)]">{summary}</pre>
          </div>
        </>
      )}
    </div>
  );
}

export function SqlToCsv() {
  return <TextTool slug="sql-to-csv" sample={"INSERT INTO users (id, name) VALUES (1, 'Asha'), (2, 'Rohan');"} placeholder="Paste SQL INSERT statements…" run={sqlToCsv} outputLabel="CSV output" fileName="data.csv" mimeType="text/csv" />;
}

export function SqlToJson() {
  return <TextTool slug="sql-to-json" sample={"INSERT INTO users (id, name) VALUES (1, 'Asha'), (2, 'Rohan');"} placeholder="Paste SQL INSERT statements…" run={sqlToJson} outputLabel="JSON output" fileName="data.json" mimeType="application/json" />;
}

export function SvgToCssBackground() {
  return <TextTool slug="svg-to-css-background" sample={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#22c55e"/></svg>'} placeholder="Paste SVG markup to embed as a CSS background…" run={svgToCssBackground} outputLabel="CSS background rule" fileName="svg-background.css" mimeType="text/css" inputLabel="SVG markup" />;
}

export function SvgToJsx() {
  return <TextTool slug="svg-to-jsx" sample={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="2" class="icon"><circle cx="12" cy="12" r="8" fill="none"/></svg>'} placeholder="Paste SVG markup to convert into a React JSX element…" run={svgToJsx} outputLabel="JSX component markup" fileName="icon.jsx" inputLabel="SVG markup" />;
}

export function TextCompare() {
  return configTool("text-compare", {
    fields: [
      { id: "left", label: "Original text", type: "textarea", defaultValue: "Line one\nLine two\nLine three", rows: 8 },
      { id: "right", label: "Changed text", type: "textarea", defaultValue: "Line one\nLine 2 changed\nLine three", rows: 8 },
    ],
    run: (v) => textCompare(v.left, v.right),
    outputLabel: "Line diff (+ added, - removed)",
    fileName:"diff.txt",
    submitLabel: "Compare text",
  });
}

export function XpathTester() {
  return configTool("xpath-tester", {
    fields: [
      { id: "xml", label: "XML input", type: "textarea", defaultValue: '<books><book id="1"><title>Dune</title></book><book id="2"><title>Foundation</title></book></books>', rows: 7, wide: true },
      { id: "xpath", label: "XPath expression", type: "text", defaultValue: "//book[@id='1']" },
    ],
    run: (v) => xpathTester(v.xml, v.xpath),
    outputLabel: "Matching nodes",
    fileName:"xpath-result.txt",
    submitLabel: "Test XPath",
  });
}

export function BrokerageCalculator() {
  return configTool("brokerage-calculator", {
    fields: [
      { id: "buy", label: "Buy price (₹)", type: "number", defaultValue: "100", min: 0, step: 0.05 },
      { id: "sell", label: "Sell price (₹)", type: "number", defaultValue: "110", min: 0, step: 0.05 },
      { id: "qty", label: "Quantity", type: "number", defaultValue: "50", min: 1, step: 1 },
      { id: "segment", label: "Segment", type: "select", defaultValue: "delivery", options: [{ value: "delivery", label: "Delivery" }, { value: "intraday", label: "Intraday" }] },
      { id: "exchange", label: "Exchange", type: "select", defaultValue: "NSE", options: [{ value: "NSE", label: "NSE" }, { value: "BSE", label: "BSE" }] },
    ],
    run: (v) => formatBrokerage({ buyPrice: Number(v.buy), sellPrice: Number(v.sell), quantity: Number(v.qty), segment: v.segment as "delivery" | "intraday", exchange: v.exchange as "NSE" | "BSE" }),
    outputLabel: "Brokerage and net P&L",
    fileName: "brokerage.txt",
    submitLabel: "Calculate charges",
  });
}

export { primaryButton, inputClass, textareaClass };
export const refreshIcon = RefreshCw;
