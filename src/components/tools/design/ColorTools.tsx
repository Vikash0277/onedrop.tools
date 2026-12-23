"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  contrastRatio,
  generatePalette,
  type PaletteMode,
} from "@/lib/engines/colorTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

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

function isHexInput(value: string): boolean {
  return /^#?[0-9a-fA-F]{3}$|^#?[0-9a-fA-F]{6}$/.test(value.trim());
}

export function ColorPaletteGenerator() {
  const [color, setColor] = useState("");
  const [mode, setMode] = useState<PaletteMode>("analogous");

  const outcome = useMemo(() => {
    if (!color.trim()) {
      return { palette: [], error: null as string | null };
    }
    try {
      return { palette: generatePalette(color, mode), error: null as string | null };
    } catch (error) {
      return {
        palette: [],
        error: error instanceof Error ? error.message : "Could not generate a palette.",
      };
    }
  }, [color, mode]);

  const report = outcome.palette.map((swatch) => swatch.hex).join("\n");
  const modes: { id: PaletteMode; label: string }[] = [
    { id: "analogous", label: "Analogous" },
    { id: "complementary", label: "Complementary" },
    { id: "triadic", label: "Triadic" },
    { id: "monochrome", label: "Monochrome" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_5rem]">
        <div className="space-y-1.5">
          <label htmlFor="palette-base-color" className={labelClass}>
            Base colour (HEX)
          </label>
          <input
            id="palette-base-color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            placeholder="#2563eb"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <span className={labelClass}>Pick</span>
          <input
            type="color"
            aria-label="Pick a base colour"
            value={isHexInput(color) ? color : "#2563eb"}
            onChange={(event) => setColor(event.target.value)}
            className="h-11 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          />
        </div>
      </div>

      <div
        role="group"
        aria-label="Palette harmony"
        className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
      >
        {modes.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setMode(option.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === option.id
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {outcome.palette.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Generated palette</span>
            <ResultActions value={report} fileName="color-palette.txt" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {outcome.palette.map((swatch) => (
              <div
                key={swatch.label}
                className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
              >
                <div
                  className="h-24 w-full"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
                <div className="p-2.5">
                  <div className="font-mono text-xs font-semibold uppercase text-[var(--text-primary)]">
                    {swatch.hex}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] capitalize text-[var(--text-muted)]">
                    {swatch.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ContrastBadge({ label, passed }: { label: string; passed: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        passed
          ? "bg-[var(--success-soft)] text-[var(--success)]"
          : "bg-[var(--danger-soft)] text-[var(--danger)]"
      }`}
    >
      <span aria-hidden="true">{passed ? "✓" : "✕"}</span>
      <span>{label}</span>
    </span>
  );
}

export function ColorContrastChecker() {
  const [foreground, setForeground] = useState("");
  const [background, setBackground] = useState("");

  const outcome = useMemo(() => {
    if (!foreground.trim() || !background.trim()) {
      return { report: null, error: null as string | null };
    }
    try {
      return { report: contrastRatio(foreground, background), error: null as string | null };
    } catch (error) {
      return {
        report: null,
        error: error instanceof Error ? error.message : "Could not calculate contrast.",
      };
    }
  }, [foreground, background]);

  const report = outcome.report;
  const summary = report
    ? `Contrast ratio: ${report.ratio}:1\nAA normal text: ${report.aaNormal ? "Pass" : "Fail"}\nAA large text: ${report.aaLarge ? "Pass" : "Fail"}\nAAA normal text: ${report.aaaNormal ? "Pass" : "Fail"}\nAAA large text: ${report.aaaLarge ? "Pass" : "Fail"}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contrast-foreground" className={labelClass}>
            Text colour
          </label>
          <div className="grid grid-cols-[1fr_4rem] gap-2">
            <input
              id="contrast-foreground"
              value={foreground}
              onChange={(event) => setForeground(event.target.value)}
              placeholder="#17231c"
              className={inputClass}
            />
            <input
              type="color"
              aria-label="Pick text colour"
              value={isHexInput(foreground) ? foreground : "#17231c"}
              onChange={(event) => setForeground(event.target.value)}
              className="h-11 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="contrast-background" className={labelClass}>
            Background colour
          </label>
          <div className="grid grid-cols-[1fr_4rem] gap-2">
            <input
              id="contrast-background"
              value={background}
              onChange={(event) => setBackground(event.target.value)}
              placeholder="#ffffff"
              className={inputClass}
            />
            <input
              type="color"
              aria-label="Pick background colour"
              value={isHexInput(background) ? background : "#ffffff"}
              onChange={(event) => setBackground(event.target.value)}
              className="h-11 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const previous = foreground;
            setForeground(background);
            setBackground(previous);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Swap colours</span>
        </button>
        {[
          ["#000000", "#ffffff"],
          ["#ffffff", "#17231c"],
          ["#1d4ed8", "#dbeafe"],
        ].map(([text, bg]) => (
          <button
            key={`${text}-${bg}`}
            type="button"
            onClick={() => {
              setForeground(text);
              setBackground(bg);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <span
              className="h-3 w-3 rounded-full border border-[var(--border-subtle)]"
              style={{ backgroundColor: text }}
              aria-hidden="true"
            />
            <span
              className="h-3 w-3 rounded-full border border-[var(--border-subtle)]"
              style={{ backgroundColor: bg }}
              aria-hidden="true"
            />
            <span>Preset</span>
          </button>
        ))}
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {report && (
        <>
          <div
            className="rounded-2xl border border-[var(--border-subtle)] p-6"
            style={{ backgroundColor: background, color: foreground }}
          >
            <p className="text-lg font-semibold">Sample heading text</p>
            <p className="mt-1 text-sm">
              Normal body copy shown in the selected foreground colour against the background.
            </p>
            <p className="mt-1 font-mono text-xs">
              Large text example at 24px to preview accessibility contrast.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className={labelClass}>Contrast ratio</span>
                <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                  {report.ratio}:1
                </p>
              </div>
              <ResultActions value={summary} fileName="contrast-report.txt" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <ContrastBadge label="AA normal · 4.5:1" passed={report.aaNormal} />
              <ContrastBadge label="AA large · 3:1" passed={report.aaLarge} />
              <ContrastBadge label="AAA normal · 7:1" passed={report.aaaNormal} />
              <ContrastBadge label="AAA large · 4.5:1" passed={report.aaaLarge} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
