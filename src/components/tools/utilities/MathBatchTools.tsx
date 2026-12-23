"use client";

import { useMemo, useState } from "react";
import { Delete, RotateCcw } from "lucide-react";
import {
  evaluateExpression,
  formatScientificNumber,
  type AngleMode,
} from "@/lib/engines/scientific";
import {
  parseRatioInput,
  simplifyRatio,
  solveProportion,
} from "@/lib/engines/mathTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const resultCardClass =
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

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-center">
      <p className="max-w-md text-sm text-[var(--text-secondary)]">{children}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scientific Calculator                                               */
/* ------------------------------------------------------------------ */

const SCIENTIFIC_CHIPS = [
  "sqrt(16) + sin(30)",
  "2^10",
  "log(1000)",
  "pi * 2",
  "5!",
  "cos(60) * 4",
];

const SCIENTIFIC_KEYS = ["(", ")", "^", "!", "%", "sqrt(", "sin(", "cos(", "log(", "pi"];

export function ScientificCalculator() {
  const [expression, setExpression] = useState("");
  const [angleMode, setAngleMode] = useState<AngleMode>("deg");

  const outcome = useMemo(() => {
    if (!expression.trim()) return { value: null, error: null as string | null };
    try {
      return {
        value: evaluateExpression(expression, { angleMode }),
        error: null as string | null,
      };
    } catch (error) {
      return {
        value: null,
        error:
          error instanceof Error ? error.message : "Could not evaluate this expression.",
      };
    }
  }, [expression, angleMode]);

  const formatted =
    outcome.value === null ? "" : formatScientificNumber(outcome.value);

  const report =
    outcome.value === null
      ? ""
      : `Expression: ${expression}\nAngle mode: ${angleMode}\nResult: ${formatted}`;

  const appendToken = (token: string) => {
    setExpression((prev) => `${prev}${token}`);
  };

  const backspace = () => {
    setExpression((prev) => prev.slice(0, -1));
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="scientific-expression" className={labelClass}>
            Mathematical expression
          </label>
          <div
            role="group"
            aria-label="Angle mode"
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          >
            {(["deg", "rad"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={angleMode === mode}
                onClick={() => setAngleMode(mode)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold uppercase transition-colors ${
                  angleMode === mode
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
        <input
          id="scientific-expression"
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          value={expression}
          onChange={(event) => setExpression(event.target.value)}
          placeholder="sqrt(16) + sin(30)"
          className={inputClass}
          aria-describedby="scientific-hint"
        />
        <p id="scientific-hint" className="text-xs text-[var(--text-muted)]">
          Supports + − × ÷ ^ ! %, parentheses, implicit multiplication, constants pi, e, tau and
          functions sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, log, ln, sqrt, cbrt, abs,
          exp, round, floor and ceil.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {SCIENTIFIC_KEYS.map((token) => (
          <button
            key={token}
            type="button"
            onClick={() => appendToken(token)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {token}
          </button>
        ))}
        <button
          type="button"
          onClick={backspace}
          disabled={!expression}
          className={secondaryButton}
        >
          <Delete className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Backspace</span>
        </button>
        <button
          type="button"
          onClick={() => setExpression("")}
          disabled={!expression}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div>
        <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
          Try an example
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SCIENTIFIC_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setExpression(chip)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!expression.trim() && (
        <EmptyState>
          Type or build a mathematical expression to evaluate it locally with scientific functions
          and exact operator precedence.
        </EmptyState>
      )}

      {outcome.value !== null && (
        <>
          <div className={resultCardClass}>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Result
            </div>
            <div className="mt-1 break-all font-mono text-2xl font-semibold text-[var(--accent-primary)]">
              {formatted}
            </div>
            <div className="mt-2 break-all font-mono text-xs text-[var(--text-secondary)]">
              {expression} · {angleMode === "deg" ? "degrees" : "radians"}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Calculations run entirely in your browser; no expression leaves this page.
            </span>
            <ResultActions value={report} fileName="scientific-calculation.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ratio Calculator                                                    */
/* ------------------------------------------------------------------ */

function formatRatioNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 }).format(value);
}

export function RatioCalculator() {
  const [mode, setMode] = useState<"simplify" | "proportion">("simplify");
  const [ratioInput, setRatioInput] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [c, setC] = useState("");

  const simplifyOutcome = useMemo(() => {
    if (!ratioInput.trim()) return { result: null, error: null as string | null };
    try {
      return { result: simplifyRatio(parseRatioInput(ratioInput)), error: null as string | null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not simplify this ratio.",
      };
    }
  }, [ratioInput]);

  const proportionOutcome = useMemo(() => {
    if (!a.trim() || !b.trim() || !c.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: solveProportion(Number(a), Number(b), Number(c)),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not solve this proportion.",
      };
    }
  }, [a, b, c]);

  const simplifyReport = simplifyOutcome.result
    ? [
        "Simplify ratio",
        `Input: ${ratioInput.trim()}`,
        `Simplified ratio: ${simplifyOutcome.result.text}`,
        `Parts: ${simplifyOutcome.result.parts.join(", ")}`,
        simplifyOutcome.result.convertedToIntegers
          ? "Decimal parts were scaled to whole numbers before reducing."
          : "All parts were already whole numbers.",
      ].join("\n")
    : "";

  const proportionReport = proportionOutcome.result
    ? [
        "Solve proportion",
        `Equation: ${proportionOutcome.result.equation}`,
        `x = ${formatRatioNumber(proportionOutcome.result.x)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setRatioInput("");
    setA("");
    setB("");
    setC("");
  };

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Ratio calculator mode"
        className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
      >
        {(
          [
            { id: "simplify", label: "Simplify ratio" },
            { id: "proportion", label: "Solve a : b = c : x" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={mode === tab.id}
            onClick={() => setMode(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === tab.id
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {mode === "simplify" ? (
        <>
          <div className="space-y-1.5">
            <label htmlFor="ratio-input" className={labelClass}>
              Ratio (2 to 4 positive parts, separated by : or /)
            </label>
            <input
              id="ratio-input"
              type="text"
              inputMode="text"
              value={ratioInput}
              onChange={(event) => setRatioInput(event.target.value)}
              placeholder="1920:1080"
              className={inputClass}
            />
            <p className="text-xs text-[var(--text-muted)]">
              Decimals up to six places are supported and scaled to whole numbers before reducing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRatioInput("")}
              disabled={!ratioInput}
              className={secondaryButton}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          {simplifyOutcome.error && <ErrorAlert message={simplifyOutcome.error} />}

          {!simplifyOutcome.result && !simplifyOutcome.error && (
            <EmptyState>
              Enter a ratio such as 1920:1080, 16:9, 4:2:1 or 1.5:2 to reduce it to its simplest
              whole-number form.
            </EmptyState>
          )}

          {simplifyOutcome.result && (
            <>
              <div className={resultCardClass}>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Simplified ratio
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
                  {simplifyOutcome.result.text}
                </div>
                <div className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
                  Parts: {simplifyOutcome.result.parts.join(", ")}
                  {simplifyOutcome.result.convertedToIntegers
                    ? " · decimals scaled to integers first"
                    : ""}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">
                  All parts are divided by their greatest common divisor.
                </span>
                <ResultActions value={simplifyReport} fileName="simplified-ratio.txt" />
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="ratio-a" className={labelClass}>
                First term (a)
              </label>
              <input
                id="ratio-a"
                type="number"
                min={0}
                step="any"
                value={a}
                onChange={(event) => setA(event.target.value)}
                placeholder="2"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ratio-b" className={labelClass}>
                Second term (b)
              </label>
              <input
                id="ratio-b"
                type="number"
                min={0}
                step="any"
                value={b}
                onChange={(event) => setB(event.target.value)}
                placeholder="3"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ratio-c" className={labelClass}>
                Third term (c)
              </label>
              <input
                id="ratio-c"
                type="number"
                min={0}
                step="any"
                value={c}
                onChange={(event) => setC(event.target.value)}
                placeholder="4"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={reset}
              disabled={!a && !b && !c}
              className={secondaryButton}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {proportionOutcome.error && <ErrorAlert message={proportionOutcome.error} />}

          {!proportionOutcome.result && !proportionOutcome.error && (
            <EmptyState>
              Enter three positive terms to solve the missing fourth term in a : b = c : x.
            </EmptyState>
          )}

          {proportionOutcome.result && (
            <>
              <div className={resultCardClass}>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Missing term
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
                  x = {formatRatioNumber(proportionOutcome.result.x)}
                </div>
                <div className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
                  {proportionOutcome.result.equation}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">
                  Cross-multiply: x = (b × c) ÷ a.
                </span>
                <ResultActions value={proportionReport} fileName="proportion-solution.txt" />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
