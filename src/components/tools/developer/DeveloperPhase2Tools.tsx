"use client";

import { useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  GITIGNORE_TEMPLATES,
  HTTP_STATUS_CODES,
  buildGitignore,
  chmodToStrings,
  curlToFetch,
  decodeHtmlEntities,
  diffJsonStrings,
  encodeHtmlEntities,
  escapeJsonString,
  evaluateJsonPath,
  explainCronExpression,
  generateUlid,
  jsonToXml,
  minifyHtml,
  octalToChmod,
  optimizeSvg,
  parseQueryString,
  parseUrlDetails,
  parseUserAgent,
  unescapeJsonString,
  xmlToJson,
  type ChmodMatrix,
} from "@/lib/engines/developerPhase2";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-44 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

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

export function JsonToXmlTool() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "json-to-xml",
          label: "Convert to XML",
          run: (input) => jsonToXml(input),
          primary: true,
        },
      ]}
      sample={'{\n  "order": {\n    "id": 1042,\n    "currency": "INR",\n    "paid": true\n  }\n}'}
      placeholder="Paste JSON object or array to convert to XML…"
      inputLabel="JSON input"
      outputLabel="XML output"
      downloadFileName="converted.xml"
      accept=".json,.txt,application/json,text/plain"
    />
  );
}

export function XmlToJsonTool() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "xml-to-json",
          label: "Convert to JSON",
          run: (input) => xmlToJson(input),
          primary: true,
        },
      ]}
      sample={'<order id="1042">\n  <currency>INR</currency>\n  <paid>true</paid>\n</order>'}
      placeholder="Paste XML markup to convert into formatted JSON…"
      inputLabel="XML input"
      outputLabel="JSON output"
      downloadFileName="converted.json"
      accept=".xml,.txt,application/xml,text/xml,text/plain"
    />
  );
}

export function JsonDiffTool() {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");

  const { entries, error } = useMemo(() => {
    if (!left.trim() && !right.trim()) {
      return { entries: [], error: null };
    }
    try {
      return { entries: diffJsonStrings(left, right), error: null };
    } catch (err) {
      return {
        entries: [],
        error: err instanceof Error ? err.message : "Could not compare JSON.",
      };
    }
  }, [left, right]);

  const report = useMemo(() => {
    if (!entries.length) return "";
    return entries
      .map(
        (e) =>
          `[${e.kind.toUpperCase()}] ${e.path}` +
          (e.before !== undefined ? ` | before: ${JSON.stringify(e.before)}` : "") +
          (e.after !== undefined ? ` | after: ${JSON.stringify(e.after)}` : "")
      )
      .join("\n");
  }, [entries]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="json-diff-left" className={labelClass}>
            Original JSON (Left)
          </label>
          <textarea
            id="json-diff-left"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder='{"version": 1, "active": true}'
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="json-diff-right" className={labelClass}>
            Updated JSON (Right)
          </label>
          <textarea
            id="json-diff-right"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder='{"version": 2, "active": true, "env": "prod"}'
            className={textareaClass}
          />
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>
            {left.trim() && right.trim() && !error
              ? `${entries.length} structural difference${entries.length === 1 ? "" : "s"}`
              : "Diff results"}
          </span>
          <ResultActions value={report} fileName="json-diff.txt" mimeType="text/plain" />
        </div>
        {entries.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {left.trim() && right.trim() && !error
              ? "Both JSON documents are structurally identical."
              : "Paste JSON into both panels to compare keys, arrays and values."}
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {entries.map((entry, idx) => (
              <div
                key={`${entry.path}-${idx}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-mono text-xs"
              >
                <span className="font-semibold uppercase text-[var(--accent-primary)]">
                  {entry.kind}
                </span>{" "}
                <span className="text-[var(--text-primary)]">{entry.path}</span>
                {entry.before !== undefined && (
                  <p className="mt-1 text-[var(--danger)]">
                    - {JSON.stringify(entry.before)}
                  </p>
                )}
                {entry.after !== undefined && (
                  <p className="mt-0.5 text-[var(--accent-primary)]">
                    + {JSON.stringify(entry.after)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function JsonPathTester() {
  const [json, setJson] = useState(
    '{\n  "store": {\n    "books": [\n      { "title": "Clean Code", "price": 32 },\n      { "title": "Refactoring", "price": 40 }\n    ]\n  }\n}'
  );
  const [path, setPath] = useState("$.store.books[*].title");

  const { output, matchCount, error } = useMemo(() => {
    if (!json.trim()) return { output: "", matchCount: 0, error: null };
    try {
      const matches = evaluateJsonPath(json, path);
      return {
        output: JSON.stringify(matches, null, 2),
        matchCount: matches.length,
        error: null,
      };
    } catch (err) {
      return {
        output: "",
        matchCount: 0,
        error: err instanceof Error ? err.message : "Invalid JSONPath expression.",
      };
    }
  }, [json, path]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <label htmlFor="jsonpath-expr" className={labelClass}>
          JSONPath expression (supports $, .key, [0], [*], ..key)
        </label>
        <input
          id="jsonpath-expr"
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="$.store.books[*].title"
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="jsonpath-data" className={labelClass}>
            JSON document
          </label>
          <textarea
            id="jsonpath-data"
            value={json}
            onChange={(e) => setJson(e.target.value)}
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="jsonpath-out" className={labelClass}>
              Matches ({matchCount})
            </label>
            <ResultActions value={output} fileName="jsonpath-matches.json" mimeType="application/json" />
          </div>
          <textarea
            id="jsonpath-out"
            readOnly
            value={output}
            className={textareaClass}
          />
        </div>
      </div>
    </div>
  );
}

export function HtmlMinifier() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "minify-html",
          label: "Minify HTML",
          run: minifyHtml,
          primary: true,
        },
      ]}
      sample={'<div class="card">\n  <!-- header -->\n  <h1>Hello World</h1>\n  <p>Compact HTML output</p>\n</div>'}
      placeholder="Paste HTML markup to strip comments and collapse whitespace…"
      inputLabel="HTML input"
      outputLabel="Minified HTML"
      downloadFileName="minified.html"
      accept=".html,.htm,.txt,text/html,text/plain"
    />
  );
}

export function HtmlEntityEncoderDecoder() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "encode",
          label: "Encode entities",
          run: encodeHtmlEntities,
          primary: true,
        },
        {
          id: "decode",
          label: "Decode entities",
          run: decodeHtmlEntities,
        },
      ]}
      sample={'<a href="https://tooldrop.online">Fast &amp; Free</a>'}
      placeholder="Paste HTML or encoded entities like &lt;div&gt;…"
      inputLabel="Input text"
      outputLabel="Encoded / decoded output"
      downloadFileName="html-entities.txt"
      accept=".html,.txt,text/html,text/plain"
    />
  );
}

export function UlidGenerator() {
  const [count, setCount] = useState(5);
  const [ulids, setUlids] = useState<string[]>([]);

  const generate = () => {
    const safe = Math.max(1, Math.min(100, count));
    const now = Date.now();
    setUlids(Array.from({ length: safe }, () => generateUlid(now)));
  };

  const output = ulids.join("\n");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40 space-y-1.5">
          <label htmlFor="ulid-count" className={labelClass}>
            Count (1–100)
          </label>
          <input
            id="ulid-count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
            className={inputClass}
          />
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Generate ULIDs
        </button>
        <div className="ml-auto">
          <ResultActions value={output} fileName="ulids.txt" mimeType="text/plain" />
        </div>
      </div>

      <textarea
        readOnly
        value={output}
        placeholder="Click Generate ULIDs to create 26-character sortable identifiers…"
        className={textareaClass}
        aria-label="Generated ULIDs"
      />
    </div>
  );
}

export function CronExpressionExplainer() {
  const [expr, setExpr] = useState("*/15 * * * 1-5");

  const { result, error } = useMemo(() => {
    if (!expr.trim()) return { result: null, error: null };
    try {
      return { result: explainCronExpression(expr), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : "Invalid cron expression.",
      };
    }
  }, [expr]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <label htmlFor="cron-explain-input" className={labelClass}>
          5-field cron expression (minute hour day-of-month month day-of-week)
        </label>
        <input
          id="cron-explain-input"
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          placeholder="*/15 * * * 1-5"
          className={inputClass}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {["*/5 * * * *", "0 9 * * 1-5", "30 2 1 * *", "0 0 * * 0"].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setExpr(preset)}
            className={secondaryButton}
          >
            {preset}
          </button>
        ))}
      </div>

      {result && (
        <div className="space-y-3">
          <div className={cardClass}>
            <p className="text-xs text-[var(--text-muted)]">Plain-English schedule</p>
            <p className="mt-1 text-base font-medium text-[var(--text-primary)]">
              {result.summary}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-5">
            {result.fields.map((field) => (
              <div key={field.label} className={cardClass}>
                <p className="text-xs text-[var(--text-muted)]">{field.label}</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">
                  {field.value}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {field.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function UserAgentParser() {
  const [ua, setUa] = useState("");

  const { parsed, error } = useMemo(() => {
    if (!ua.trim()) return { parsed: null, error: null };
    try {
      return { parsed: parseUserAgent(ua), error: null };
    } catch (err) {
      return {
        parsed: null,
        error: err instanceof Error ? err.message : "Could not parse User-Agent.",
      };
    }
  }, [ua]);

  const useBrowserUa = () => {
    if (typeof navigator !== "undefined") {
      setUa(navigator.userAgent);
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="ua-input" className={labelClass}>
          User-Agent string
        </label>
        <button type="button" onClick={useBrowserUa} className={secondaryButton}>
          Use my browser User-Agent
        </button>
      </div>
      <textarea
        id="ua-input"
        value={ua}
        onChange={(e) => setUa(e.target.value)}
        placeholder="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)..."
        className={textareaClass}
      />

      {parsed && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className={cardClass}>
            <p className="text-xs text-[var(--text-muted)]">Browser</p>
            <p className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
              {parsed.browser}
            </p>
          </div>
          <div className={cardClass}>
            <p className="text-xs text-[var(--text-muted)]">Operating System</p>
            <p className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
              {parsed.os}
            </p>
          </div>
          <div className={cardClass}>
            <p className="text-xs text-[var(--text-muted)]">Device Type</p>
            <p className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
              {parsed.deviceType}
            </p>
          </div>
          <div className={cardClass}>
            <p className="text-xs text-[var(--text-muted)]">Rendering Engine</p>
            <p className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
              {parsed.engine}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function HttpStatusCodesReference() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HTTP_STATUS_CODES.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        String(item.code).includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="http-search" className={labelClass}>
            Search code or meaning
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              id="http-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 404, 429, gateway, redirect…"
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="http-cat" className={labelClass}>
            Class
          </label>
          <select
            id="http-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={selectClass}
          >
            <option value="all">All status codes</option>
            <option value="1xx">1xx Informational</option>
            <option value="2xx">2xx Success</option>
            <option value="3xx">3xx Redirection</option>
            <option value="4xx">4xx Client Error</option>
            <option value="5xx">5xx Server Error</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((item) => (
          <div key={item.code} className={cardClass}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-lg font-bold text-[var(--accent-primary)]">
                {item.code}
              </span>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {item.category}
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
              {item.title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChmodCalculator() {
  const [matrix, setMatrix] = useState<ChmodMatrix>(() => octalToChmod("755"));
  const [octalInput, setOctalInput] = useState("755");
  const [error, setError] = useState<string | null>(null);

  const info = useMemo(() => chmodToStrings(matrix), [matrix]);

  const toggle = (
    role: keyof ChmodMatrix,
    perm: "read" | "write" | "execute"
  ) => {
    const next: ChmodMatrix = {
      ...matrix,
      [role]: { ...matrix[role], [perm]: !matrix[role][perm] },
    };
    setMatrix(next);
    setOctalInput(chmodToStrings(next).octal);
    setError(null);
  };

  const applyOctal = (value: string) => {
    setOctalInput(value);
    if (!value.trim()) {
      setError(null);
      return;
    }
    try {
      setMatrix(octalToChmod(value));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid octal permission.");
    }
  };

  const roles: Array<{ key: keyof ChmodMatrix; label: string }> = [
    { key: "owner", label: "Owner (u)" },
    { key: "group", label: "Group (g)" },
    { key: "others", label: "Others (o)" },
  ];

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="chmod-octal" className={labelClass}>
            Octal value
          </label>
          <input
            id="chmod-octal"
            type="text"
            maxLength={3}
            value={octalInput}
            onChange={(e) => applyOctal(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className={cardClass}>
          <p className="text-xs text-[var(--text-muted)]">Symbolic</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">
            {info.symbolic}
          </p>
        </div>
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">Command</span>
            <ResultActions value={info.command} fileName="chmod.txt" mimeType="text/plain" />
          </div>
          <p className="mt-1 font-mono text-sm text-[var(--text-primary)]">
            {info.command}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {roles.map((role) => (
          <div key={role.key} className={`${cardClass} space-y-2.5`}>
            <p className="text-sm font-semibold text-[var(--text-primary)]">{role.label}</p>
            {(["read", "write", "execute"] as const).map((perm) => (
              <label
                key={perm}
                className="flex items-center gap-2 text-xs font-medium capitalize text-[var(--text-secondary)]"
              >
                <input
                  type="checkbox"
                  checked={matrix[role.key][perm]}
                  onChange={() => toggle(role.key, perm)}
                />
                <span>
                  {perm} ({perm === "read" ? 4 : perm === "write" ? 2 : 1})
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GitignoreGenerator() {
  const [selected, setSelected] = useState<string[]>(["node", "nextjs", "macos", "vscode"]);
  const output = useMemo(() => buildGitignore(selected), [selected]);

  const toggleKey = (key: string) => {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.keys(GITIGNORE_TEMPLATES).map((key) => {
          const active = selected.includes(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleKey(key)}
              className={active ? primaryButton : secondaryButton}
            >
              {key}
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="gitignore-out" className={labelClass}>
            Generated .gitignore
          </label>
          <ResultActions value={output} fileName=".gitignore" mimeType="text/plain" />
        </div>
        <textarea
          id="gitignore-out"
          readOnly
          value={output}
          placeholder="Select one or more stack presets above…"
          className={textareaClass}
        />
      </div>
    </div>
  );
}

export function CurlToFetchConverter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert-curl",
          label: "Convert to fetch()",
          run: curlToFetch,
          primary: true,
        },
      ]}
      sample={'curl -X POST "https://api.example.com/v1/items" -H "Content-Type: application/json" -d \'{"name":"tooldrop"}\''}
      placeholder="Paste a cURL command to convert into JavaScript fetch() code…"
      inputLabel="cURL command"
      outputLabel="JavaScript fetch()"
      downloadFileName="fetch-request.js"
      accept=".sh,.txt,text/plain"
    />
  );
}

export function QueryStringParser() {
  const [input, setInput] = useState("?utm_source=newsletter&page=2&sort=asc");
  const rows = useMemo(() => {
    try {
      return parseQueryString(input);
    } catch {
      return [];
    }
  }, [input]);
  const jsonOutput = useMemo(
    () =>
      JSON.stringify(
        Object.fromEntries(rows.map((r) => [r.key, r.value])),
        null,
        2
      ),
    [rows]
  );

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="qs-input" className={labelClass}>
          Query string or full URL
        </label>
        <input
          id="qs-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="https://example.com/?a=1&b=two"
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`${cardClass} overflow-x-auto`}>
          <p className={`${labelClass} mb-2`}>Decoded parameters ({rows.length})</p>
          {rows.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No query parameters found.</p>
          ) : (
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-1.5 pr-3">Key</th>
                  <th className="py-1.5">Value</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={`${row.key}-${idx}`} className="border-b border-[var(--border-subtle)] last:border-none">
                    <td className="py-1.5 pr-3 text-[var(--text-primary)]">{row.key}</td>
                    <td className="py-1.5 text-[var(--text-secondary)]">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="qs-json" className={labelClass}>
              JSON object
            </label>
            <ResultActions value={jsonOutput} fileName="query-params.json" mimeType="application/json" />
          </div>
          <textarea id="qs-json" readOnly value={jsonOutput} className={textareaClass} />
        </div>
      </div>
    </div>
  );
}

export function UrlParser() {
  const [input, setInput] = useState("https://tooldrop.online/json-formatter?mode=pretty#output");

  const { parsed, error } = useMemo(() => {
    if (!input.trim()) return { parsed: null, error: null };
    try {
      return { parsed: parseUrlDetails(input), error: null };
    } catch (err) {
      return {
        parsed: null,
        error: err instanceof Error ? err.message : "Invalid URL.",
      };
    }
  }, [input]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <label htmlFor="url-parse-input" className={labelClass}>
          Full URL
        </label>
        <input
          id="url-parse-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="https://example.com:8443/path?key=value#hash"
          className={inputClass}
        />
      </div>

      {parsed && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Protocol", parsed.protocol || "—"],
            ["Hostname", parsed.hostname || "—"],
            ["Port", parsed.port || "(default)"],
            ["Pathname", parsed.pathname || "/"],
            ["Query", parsed.search || "—"],
            ["Hash", parsed.hash || "—"],
          ].map(([label, value]) => (
            <div key={label} className={cardClass}>
              <p className="text-xs text-[var(--text-muted)]">{label}</p>
              <p className="mt-1 break-all font-mono text-sm font-semibold text-[var(--text-primary)]">
                {value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonEscapeUnescape() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "escape",
          label: "Escape for JSON",
          run: escapeJsonString,
          primary: true,
        },
        {
          id: "unescape",
          label: "Unescape JSON string",
          run: unescapeJsonString,
        },
      ]}
      sample={'Line 1\n"Quoted value" with \\ backslash'}
      placeholder="Paste raw text to escape, or an escaped JSON string to unescape…"
      inputLabel="Input string"
      outputLabel="Result"
      downloadFileName="json-string.txt"
      accept=".txt,.json,text/plain,application/json"
    />
  );
}

export function SvgOptimizer() {
  const [input, setInput] = useState("");

  const { result, error } = useMemo(() => {
    if (!input.trim()) return { result: null, error: null };
    try {
      return { result: optimizeSvg(input), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : "Could not optimize SVG.",
      };
    }
  }, [input]);

  const savedPercent =
    result && result.beforeBytes > 0
      ? Math.max(0, Math.round(((result.beforeBytes - result.afterBytes) / result.beforeBytes) * 100))
      : 0;

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="svg-opt-in" className={labelClass}>
            Raw SVG markup
          </label>
          <textarea
            id="svg-opt-in"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">...</svg>'
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="svg-opt-out" className={labelClass}>
              {result
                ? `Optimized SVG (${result.afterBytes} B, -${savedPercent}%)`
                : "Optimized SVG"}
            </label>
            <ResultActions
              value={result?.output ?? ""}
              fileName="optimized.svg"
              mimeType="image/svg+xml"
            />
          </div>
          <textarea
            id="svg-opt-out"
            readOnly
            value={result?.output ?? ""}
            placeholder="Minified SVG markup appears here…"
            className={textareaClass}
          />
        </div>
      </div>
    </div>
  );
}
