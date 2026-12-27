"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";
import {
  BITWISE_CALCULATOR,
  asciiTableReference,
  cssToolDefinition,
  generateBasicAuthHeader,
  generateCssTool,
  sanitizeHtmlForSelectorTesting,
  simulateColorVision,
  type ColorVisionType,
} from "@/lib/engines/developerPhase4";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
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

export function AsciiTableReference({ slug }: ToolComponentProps) {
  return (
    <TextTransformStudio
      pendingKey={slug}
      actions={[{ id: "reference", label: "Show ASCII codes", primary: true, run: asciiTableReference }]}
      sample="32-126"
      placeholder="Enter one ASCII code or a range, such as 32-126…"
      inputLabel="ASCII code or range"
      outputLabel="ASCII reference"
      downloadFileName="ascii-table.txt"
    />
  );
}

export function BasicAuthGenerator({ slug }: ToolComponentProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    setError(null);
    try {
      setOutput(generateBasicAuthHeader(username, password));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not generate the header.");
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--text-secondary)]">Credentials are encoded locally in your browser and are never uploaded or stored.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-username`} className={labelClass}>Username</label>
          <input id={`${slug}-username`} autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-password`} className={labelClass}>Password</label>
          <input id={`${slug}-password`} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
        </div>
      </div>
      <button type="button" onClick={generate} className={primaryButtonClass}>Generate Authorization header</button>
      {error && <ErrorAlert message={error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${slug}-output`} className={labelClass}>Header</label>
          <ResultActions value={output} fileName="authorization-header.txt" />
        </div>
        <pre id={`${slug}-output`} className="mt-2 min-h-14 overflow-auto whitespace-pre-wrap break-all font-mono text-base leading-relaxed text-[var(--text-primary)]">{output || "Your Authorization header appears here."}</pre>
      </div>
    </div>
  );
}

export function BitwiseCalculator({ slug }: ToolComponentProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Enter decimal, hexadecimal (0x) or binary (0b) integers. Results use 32-bit two&apos;s-complement semantics.</p>
      <CalculatorFields slug={slug} />
    </div>
  );
}

function CalculatorFields({ slug }: { slug: string }) {
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...BITWISE_CALCULATOR.sample }));
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const calculate = (next = values) => {
    setError(null);
    try {
      setOutput(BITWISE_CALCULATOR.compute(next));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not calculate the result.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => calculate()} className={primaryButtonClass}>Calculate</button>
        <button type="button" onClick={() => { const sample = { ...BITWISE_CALCULATOR.sample }; setValues(sample); calculate(sample); }} className={buttonClass}><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Sample</button>
        <button type="button" onClick={() => { setValues({ left: "", operation: "and", right: "" }); setOutput(""); setError(null); }} className={buttonClass}><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Clear</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {BITWISE_CALCULATOR.fields
          .filter((field) => field.id !== "right" || values.operation !== "not")
          .map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label htmlFor={`${slug}-${field.id}`} className={labelClass}>{field.label}</label>
            {field.options ? (
              <select id={`${slug}-${field.id}`} value={values[field.id]} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} className={inputClass}>
                {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input id={`${slug}-${field.id}`} value={values[field.id]} placeholder={field.placeholder} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} className={inputClass} />
            )}
          </div>
        ))}
      </div>
      {error && <ErrorAlert message={error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${slug}-output`} className={labelClass}>Result</label>
          <ResultActions value={output} fileName="bitwise-result.txt" />
        </div>
        <pre id={`${slug}-output`} className="mt-2 min-h-20 overflow-auto whitespace-pre-wrap break-words font-mono text-base leading-relaxed text-[var(--text-primary)]">{output || "Enter values and press Calculate."}</pre>
      </div>
    </div>
  );
}

export function ColorBlindnessSimulator({ slug }: ToolComponentProps) {
  const [color, setColor] = useState("#e34a72");
  const [type, setType] = useState<ColorVisionType>("deuteranopia");
  const simulation = useMemo(() => {
    try {
      return { value: simulateColorVision(color, type), error: null };
    } catch (err) {
      return { value: "", error: err instanceof Error ? err.message : "Could not simulate this colour." };
    }
  }, [color, type]);

  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--text-secondary)]">Preview how a colour may appear under common colour-vision deficiencies. This is an approximation, not a medical or accessibility assessment.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-color`} className={labelClass}>Hex colour</label>
          <input id={`${slug}-color`} value={color} onChange={(event) => setColor(event.target.value)} placeholder="#e34a72" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-type`} className={labelClass}>Simulation</label>
          <select
            id={`${slug}-type`}
            value={type}
            onChange={(event) => {
              switch (event.target.value) {
                case "protanopia":
                case "deuteranopia":
                case "tritanopia":
                case "achromatopsia":
                  setType(event.target.value);
                  break;
              }
            }}
            className={inputClass}
          >
            <option value="protanopia">Protanopia (red-blind)</option>
            <option value="deuteranopia">Deuteranopia (green-blind)</option>
            <option value="tritanopia">Tritanopia (blue-yellow)</option>
            <option value="achromatopsia">Achromatopsia (no colour)</option>
          </select>
        </div>
      </div>
      {simulation.error && <ErrorAlert message={simulation.error} />}
      {simulation.value && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {[{ label: "Original", value: color }, { label: "Simulated", value: simulation.value }].map((swatch) => (
              <div key={swatch.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <div className="h-24 rounded-xl border border-[var(--border-subtle)]" style={{ backgroundColor: swatch.value }} />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-sm text-[var(--text-primary)]">{swatch.label}</span>
                  <code className="font-mono text-base text-[var(--text-secondary)]">{swatch.value}</code>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Colour values</span>
            <ResultActions value={`Original: ${color}\n${type}: ${simulation.value}`} fileName="color-vision-simulation.txt" />
          </div>
        </div>
      )}
    </div>
  );
}

export function CssGenerator({ slug }: ToolComponentProps) {
  const definition = cssToolDefinition(slug);
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...definition.sample }));
  const result = useMemo(() => {
    try {
      return { output: generateCssTool(slug, values), error: null };
    } catch (err) {
      return { output: "", error: err instanceof Error ? err.message : "Could not generate CSS." };
    }
  }, [slug, values]);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {definition.fields.filter((field) => field.id !== "inset" || values.shape === "inset").map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label htmlFor={`${slug}-${field.id}`} className={labelClass}>{field.label}</label>
            {field.options ? (
              <select id={`${slug}-${field.id}`} value={values[field.id] ?? field.options[0]?.value ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} className={inputClass}>
                {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input id={`${slug}-${field.id}`} type={field.type === "number" ? "number" : "text"} value={values[field.id] ?? ""} placeholder={field.placeholder} onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))} className={inputClass} />
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setValues({ ...definition.sample })} className={buttonClass}><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Reset sample</button>
      </div>
      {result.error && <ErrorAlert message={result.error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${slug}-output`} className={labelClass}>Generated CSS</label>
          <ResultActions value={result.output} fileName={`${slug}.css`} mimeType="text/css" />
        </div>
        <pre id={`${slug}-output`} className="mt-2 max-h-96 min-h-24 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)]">{result.output || "Generated CSS appears here."}</pre>
      </div>
    </div>
  );
}

const SELECTOR_SAMPLE = `<main class="page">
  <h1 id="title">Sample page</h1>
  <ul>
    <li class="item active">First</li>
    <li class="item">Second</li>
  </ul>
</main>`;

export function CssSelectorTester({ slug }: ToolComponentProps) {
  const [markup, setMarkup] = useState(SELECTOR_SAMPLE);
  const [selector, setSelector] = useState(".item");
  const [matches, setMatches] = useState<string[]>([]);
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const [testedSelector, setTestedSelector] = useState("");
  const [error, setError] = useState<string | null>(null);

  const testSelector = () => {
    setError(null);
    setMatches([]);
    setMatchCount(null);
    if (markup.length > 100_000) {
      setError("Keep the HTML sample under 100,000 characters.");
      return;
    }
    if (!selector.trim() || selector.length > 512) {
      setError("Enter a CSS selector up to 512 characters long.");
      return;
    }
    try {
      const safeMarkup = sanitizeHtmlForSelectorTesting(markup);
      const document = new DOMParser().parseFromString(safeMarkup, "text/html");
      const elements = Array.from(document.querySelectorAll(selector));
      setMatchCount(elements.length);
      setTestedSelector(selector);
      setMatches(elements.slice(0, 200).map((element) => {
        const classes = Array.from(element.classList).map((name) => `.${name}`).join("");
        const id = element.id ? `#${element.id}` : "";
        const text = element.textContent?.trim().replace(/\s+/g, " ").slice(0, 80) ?? "";
        return `${element.tagName.toLowerCase()}${id}${classes}${text ? ` — ${text}` : ""}`;
      }));
    } catch (err) {
      setError(err instanceof Error ? `Invalid selector: ${err.message}` : "Could not test this selector.");
    }
  };
  const report = matchCount === null
    ? ""
    : [
        `Selector: ${testedSelector}`,
        `Matches: ${matchCount}`,
        ...matches,
        ...(matchCount > matches.length ? [`Only the first ${matches.length} matches are shown.`] : []),
      ].join("\n");

  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--text-secondary)]">Test a CSS selector against inert, locally parsed HTML. Scripts are not executed and resource-loading attributes are removed before parsing.</p>
      <div className="space-y-1.5">
        <label htmlFor={`${slug}-selector`} className={labelClass}>CSS selector</label>
        <input id={`${slug}-selector`} value={selector} onChange={(event) => { setSelector(event.target.value); setMatchCount(null); setMatches([]); setError(null); }} placeholder=".item.active" className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${slug}-markup`} className={labelClass}>HTML sample</label>
        <textarea id={`${slug}-markup`} value={markup} onChange={(event) => { setMarkup(event.target.value); setMatchCount(null); setMatches([]); setError(null); }} rows={10} spellCheck={false} className={`${inputClass} resize-y leading-relaxed`} />
      </div>
      <button type="button" onClick={testSelector} className={primaryButtonClass}>Test selector</button>
      {error && <ErrorAlert message={error} />}
      {matchCount !== null && (
        <div aria-live="polite" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-[var(--text-primary)]">{matchCount} {matchCount === 1 ? "match" : "matches"}</p>
            <ResultActions value={report} fileName="css-selector-results.txt" />
          </div>
          {matches.length > 0 && <pre className="mt-3 overflow-auto whitespace-pre-wrap break-words font-mono text-base leading-relaxed text-[var(--text-secondary)]">{matches.join("\n")}{matchCount > matches.length ? `\nOnly the first ${matches.length} matches are shown.` : ""}</pre>}
          {matchCount === 0 && <p className="mt-2 text-sm text-[var(--text-muted)]">No elements match this selector.</p>}
        </div>
      )}
    </div>
  );
}
