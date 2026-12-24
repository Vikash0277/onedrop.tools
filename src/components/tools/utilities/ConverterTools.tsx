"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, RotateCcw } from "lucide-react";
import {
  UNIT_CATEGORIES,
  convertUnit,
  decimalToFraction,
  formatConvertedValue,
  fractionToDecimal,
  numberToRoman,
  numberToWords,
  romanToNumber,
  simplifyAspectRatio,
  type UnitCategory,
} from "@/lib/engines/converters";
import { convertColor } from "@/lib/engines/colorTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";

const CATEGORY_DEFAULTS: Record<UnitCategory, { from: string; to: string }> = {
  length: { from: "m", to: "ft" },
  weight: { from: "kg", to: "lb" },
  temperature: { from: "c", to: "f" },
  area: { from: "m2", to: "ft2" },
  volume: { from: "l", to: "gal" },
  data: { from: "mb", to: "gb" },
};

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

function UnitConverterTool({
  defaultCategory,
  defaultFrom,
  defaultTo,
}: {
  defaultCategory?: UnitCategory;
  defaultFrom?: string;
  defaultTo?: string;
}) {
  const initialCategory = defaultCategory ?? "length";
  const [category, setCategory] = useState<UnitCategory>(initialCategory);
  const [value, setValue] = useState("");
  const [fromUnit, setFromUnit] = useState(
    defaultFrom ?? CATEGORY_DEFAULTS[initialCategory].from
  );
  const [toUnit, setToUnit] = useState(
    defaultTo ?? CATEGORY_DEFAULTS[initialCategory].to
  );

  const categoryMeta = UNIT_CATEGORIES[category];

  const changeCategory = (next: UnitCategory) => {
    setCategory(next);
    setFromUnit(CATEGORY_DEFAULTS[next].from);
    setToUnit(CATEGORY_DEFAULTS[next].to);
  };

  const outcome = useMemo(() => {
    if (!value.trim()) return { output: "", error: null as string | null };
    const numeric = Number(value);
    try {
      if (!Number.isFinite(numeric)) throw new Error("Enter a valid number to convert.");
      const converted = convertUnit(category, numeric, fromUnit, toUnit);
      return { output: formatConvertedValue(converted), error: null as string | null };
    } catch (error) {
      return { output: "", error: error instanceof Error ? error.message : "Conversion failed." };
    }
  }, [category, fromUnit, toUnit, value]);

  const fromLabel = categoryMeta.units.find((unit) => unit.id === fromUnit)?.label ?? fromUnit;
  const toLabel = categoryMeta.units.find((unit) => unit.id === toUnit)?.label ?? toUnit;
  const resultLine = outcome.output
    ? `${value} ${fromLabel} = ${outcome.output} ${toLabel}`
    : "";

  return (
    <div className="space-y-5">
      {!defaultCategory && (
        <div className="space-y-1.5">
          <label htmlFor="unit-category" className={labelClass}>
            Conversion category
          </label>
          <select
            id="unit-category"
            value={category}
            onChange={(event) => changeCategory(event.target.value as UnitCategory)}
            className={inputClass}
          >
            {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((key) => (
              <option key={key} value={key}>
                {UNIT_CATEGORIES[key].label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="unit-value" className={labelClass}>
          Value to convert
        </label>
        <input
          id="unit-value"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          inputMode="decimal"
          placeholder="Enter a number"
          className={inputClass}
        />
      </div>

      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-1.5">
          <label htmlFor="unit-from" className={labelClass}>
            From
          </label>
          <select
            id="unit-from"
            value={fromUnit}
            onChange={(event) => setFromUnit(event.target.value)}
            className={inputClass}
          >
            {categoryMeta.units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            const previousFrom = fromUnit;
            setFromUnit(toUnit);
            setToUnit(previousFrom);
          }}
          aria-label="Swap units"
          title="Swap units"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="space-y-1.5">
          <label htmlFor="unit-to" className={labelClass}>
            To
          </label>
          <select
            id="unit-to"
            value={toUnit}
            onChange={(event) => setToUnit(event.target.value)}
            className={inputClass}
          >
            {categoryMeta.units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Converted result</span>
          <ResultActions value={resultLine} fileName="unit-conversion.txt" />
        </div>
        <p className="mt-2 break-words font-mono text-2xl font-semibold text-[var(--text-primary)]">
          {outcome.output ? `${outcome.output} ${toUnit}` : "—"}
        </p>
        {resultLine && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">{resultLine}</p>
        )}
      </div>
    </div>
  );
}

export function UnitConverter({
  preset,
}: Partial<ToolComponentProps> = {}) {
  const unitPreset = preset?.kind === "unit" ? preset : null;
  return (
    <UnitConverterTool
      defaultCategory={unitPreset?.category}
      defaultFrom={unitPreset?.from}
      defaultTo={unitPreset?.to}
    />
  );
}
export function LengthConverter() {
  return <UnitConverterTool defaultCategory="length" />;
}
export function WeightConverter() {
  return <UnitConverterTool defaultCategory="weight" />;
}
export function TemperatureConverter() {
  return <UnitConverterTool defaultCategory="temperature" />;
}
export function AreaConverter() {
  return <UnitConverterTool defaultCategory="area" />;
}
export function VolumeConverter() {
  return <UnitConverterTool defaultCategory="volume" />;
}
export function DataStorageConverter() {
  return <UnitConverterTool defaultCategory="data" />;
}

export function NumberToWordsTool() {
  const [input, setInput] = useState("");
  const outcome = useMemo(() => {
    if (!input.trim()) return { words: "", error: null as string | null };
    try {
      return { words: numberToWords(Number(input)), error: null as string | null };
    } catch (error) {
      return {
        words: "",
        error: error instanceof Error ? error.message : "Could not convert this number.",
      };
    }
  }, [input]);

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="number-to-words-input" className={labelClass}>
          Number
        </label>
        <input
          id="number-to-words-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          inputMode="decimal"
          placeholder="Enter a number such as 12500 or 42.5"
          className={inputClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Words</span>
          <ResultActions value={outcome.words} fileName="number-in-words.txt" />
        </div>
        <p className="mt-2 text-lg font-semibold leading-relaxed text-[var(--text-primary)]">
          {outcome.words || "—"}
        </p>
      </div>
    </div>
  );
}

export function RomanNumeralConverter() {
  const [mode, setMode] = useState<"to-roman" | "to-number">("to-roman");
  const [input, setInput] = useState("");

  const outcome = useMemo(() => {
    if (!input.trim()) return { result: "", error: null as string | null };
    try {
      const result =
        mode === "to-roman" ? numberToRoman(Number(input)) : String(romanToNumber(input));
      return { result, error: null as string | null };
    } catch (error) {
      return {
        result: "",
        error: error instanceof Error ? error.message : "Could not convert this value.",
      };
    }
  }, [input, mode]);

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Conversion direction"
        className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
      >
        {[
          { id: "to-roman", label: "Number to Roman" },
          { id: "to-number", label: "Roman to Number" },
        ].map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => {
              setMode(option.id as "to-roman" | "to-number");
              setInput("");
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === option.id
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="roman-input" className={labelClass}>
          {mode === "to-roman" ? "Number (1–3999)" : "Roman numeral"}
        </label>
        <input
          id="roman-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={mode === "to-roman" ? "2026" : "MMXXVI"}
          className={inputClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Result</span>
          <ResultActions value={outcome.result} fileName="roman-numeral.txt" />
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold tracking-wide text-[var(--text-primary)]">
          {outcome.result || "—"}
        </p>
      </div>
    </div>
  );
}

export function DecimalToFractionTool() {
  const [input, setInput] = useState("");
  const outcome = useMemo(() => {
    if (!input.trim()) return { result: null, error: null as string | null };
    try {
      return { result: decimalToFraction(input), error: null as string | null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not convert this decimal.",
      };
    }
  }, [input]);

  const result = outcome.result;
  const report = result
    ? [
        `Fraction: ${result.numerator}/${result.denominator}`,
        `Mixed: ${result.mixed}`,
        `Decimal: ${result.decimal}`,
      ].join("\n")
    : "";

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="decimal-to-fraction-input" className={labelClass}>
          Decimal number
        </label>
        <input
          id="decimal-to-fraction-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          inputMode="decimal"
          placeholder="0.375"
          className={inputClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Fraction</span>
          <ResultActions value={report} fileName="decimal-to-fraction.txt" />
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
          {result ? `${result.numerator}/${result.denominator}` : "—"}
        </p>
        {result && (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Mixed number: {result.mixed} · Decimal: {result.decimal}
          </p>
        )}
      </div>
    </div>
  );
}

export function FractionToDecimalTool() {
  const [input, setInput] = useState("");
  const outcome = useMemo(() => {
    if (!input.trim()) return { result: null, error: null as string | null };
    try {
      return { result: fractionToDecimal(input), error: null as string | null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not convert this fraction.",
      };
    }
  }, [input]);
  const result = outcome.result;
  const report = result
    ? `Fraction: ${result.numerator}/${result.denominator}\nDecimal: ${result.decimal}\nPercent: ${result.percent}`
    : "";

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="fraction-to-decimal-input" className={labelClass}>
          Fraction
        </label>
        <input
          id="fraction-to-decimal-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="3/4 or 1 1/2"
          className={inputClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Decimal</span>
          <ResultActions value={report} fileName="fraction-to-decimal.txt" />
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
          {result ? result.decimal : "—"}
        </p>
        {result && (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Percent: {result.percent} · Reduced fraction: {result.numerator}/{result.denominator}
          </p>
        )}
      </div>
    </div>
  );
}

export function HexToRgbTool() {
  const [input, setInput] = useState("");
  const validHex = /^#?[0-9a-fA-F]{3}$|^#?[0-9a-fA-F]{6}$/.test(input.trim());
  const outcome = useMemo(() => {
    if (!input.trim()) {
      return { converted: null, error: null as string | null };
    }
    try {
      const converted = convertColor(input);
      return { converted, error: null as string | null };
    } catch (error) {
      return {
        converted: null,
        error: error instanceof Error ? error.message : "Could not convert this colour.",
      };
    }
  }, [input]);
  const converted = outcome.converted;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_5rem]">
        <div className="space-y-1.5">
          <label htmlFor="hex-to-rgb-input" className={labelClass}>
            HEX colour
          </label>
          <input
            id="hex-to-rgb-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="#2563eb"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <span className={labelClass}>Pick</span>
          <input
            type="color"
            aria-label="Pick a HEX colour"
            value={validHex ? input : "#2563eb"}
            onChange={(event) => setInput(event.target.value)}
            className="h-11 w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {converted && (
        <>
          <div
            className="h-20 w-full rounded-2xl border border-[var(--border-subtle)]"
            style={{ backgroundColor: converted.hex }}
          />
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>RGB</span>
              <ResultActions value={converted.rgbText} fileName="rgb.txt" />
            </div>
            <p className="mt-2 font-mono text-xl font-semibold text-[var(--text-primary)]">
              {converted.rgbText}
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
              R {converted.rgb.r} · G {converted.rgb.g} · B {converted.rgb.b}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export function RgbToHexTool() {
  const [red, setRed] = useState("");
  const [green, setGreen] = useState("");
  const [blue, setBlue] = useState("");

  const outcome = useMemo(() => {
    if (!red.trim() || !green.trim() || !blue.trim()) {
      return { converted: null, error: null as string | null };
    }
    try {
      const converted = convertColor(`rgb(${red}, ${green}, ${blue})`);
      return { converted, error: null as string | null };
    } catch (error) {
      return {
        converted: null,
        error: error instanceof Error ? error.message : "Could not convert these values.",
      };
    }
  }, [red, green, blue]);
  const converted = outcome.converted;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { id: "rgb-red", label: "Red (0–255)", value: red, set: setRed, example: "37" },
          { id: "rgb-green", label: "Green (0–255)", value: green, set: setGreen, example: "99" },
          { id: "rgb-blue", label: "Blue (0–255)", value: blue, set: setBlue, example: "235" },
        ].map((channel) => (
          <div key={channel.id} className="space-y-1.5">
            <label htmlFor={channel.id} className={labelClass}>
              {channel.label}
            </label>
            <input
              id={channel.id}
              type="number"
              min={0}
              max={255}
              value={channel.value}
              onChange={(event) => channel.set(event.target.value)}
              placeholder={channel.example}
              className={inputClass}
            />
          </div>
        ))}
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {converted && (
        <>
          <div
            className="h-20 w-full rounded-2xl border border-[var(--border-subtle)]"
            style={{ backgroundColor: converted.hex }}
          />
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>HEX</span>
              <ResultActions value={converted.hex} fileName="hex.txt" />
            </div>
            <p className="mt-2 font-mono text-xl font-semibold uppercase text-[var(--text-primary)]">
              {converted.hex}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export function ColorConverterTool() {
  const [input, setInput] = useState("");
  const outcome = useMemo(() => {
    if (!input.trim()) {
      return { converted: null, error: null as string | null };
    }
    try {
      return { converted: convertColor(input), error: null as string | null };
    } catch (error) {
      return {
        converted: null,
        error: error instanceof Error ? error.message : "Could not convert this colour.",
      };
    }
  }, [input]);
  const converted = outcome.converted;
  const report = converted
    ? [
        `HEX: ${converted.hex.toUpperCase()}`,
        `RGB: ${converted.rgbText}`,
        `HSL: ${converted.hslText}`,
        `CMYK: ${converted.cmykText}`,
      ].join("\n")
    : "";
  const examples = ["#ff5733", "rgb(37, 99, 235)", "hsl(210, 80%, 55%)", "cmyk(0%, 66%, 80%, 0%)"];

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="color-converter-input" className={labelClass}>
          Colour value
        </label>
        <input
          id="color-converter-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="#2563eb, rgb(37, 99, 235), hsl(210, 80%, 55%) or cmyk(...)"
          className={inputClass}
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setInput(example)}
              className={secondaryButton}
            >
              {example}
            </button>
          ))}
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {converted && (
        <>
          <div
            className="h-24 w-full rounded-2xl border border-[var(--border-subtle)]"
            style={{ backgroundColor: converted.hex }}
          />
          <div className="flex justify-end">
            <ResultActions value={report} fileName="color-values.txt" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["HEX", converted.hex.toUpperCase()],
              ["RGB", converted.rgbText],
              ["HSL", converted.hslText],
              ["CMYK", converted.cmykText],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
              >
                <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
                <div className="mt-1 break-all font-mono text-sm text-[var(--text-primary)]">
                  {value}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function AspectRatioCalculatorTool() {
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const outcome = useMemo(() => {
    if (!width.trim() || !height.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      const result = simplifyAspectRatio(Number(width), Number(height));
      return { result, error: null as string | null };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate this ratio.",
      };
    }
  }, [width, height]);
  const result = outcome.result;
  const report = result
    ? `Aspect ratio: ${result.ratio}\nDecimal: ${result.decimal}\nOriginal: ${result.width} × ${result.height}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="aspect-width" className={labelClass}>
            Width
          </label>
          <input
            id="aspect-width"
            type="number"
            min={0}
            value={width}
            onChange={(event) => setWidth(event.target.value)}
            placeholder="1920"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="aspect-height" className={labelClass}>
            Height
          </label>
          <input
            id="aspect-height"
            type="number"
            min={0}
            value={height}
            onChange={(event) => setHeight(event.target.value)}
            placeholder="1080"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={labelClass}>Common presets:</span>
        {[
          ["16:9", 1920, 1080],
          ["4:3", 1024, 768],
          ["1:1", 1080, 1080],
          ["21:9", 2560, 1080],
          ["9:16", 1080, 1920],
        ].map(([label, presetWidth, presetHeight]) => (
          <button
            key={String(label)}
            type="button"
            onClick={() => {
              setWidth(String(presetWidth));
              setHeight(String(presetHeight));
            }}
            className={secondaryButton}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setWidth("");
            setHeight("");
          }}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Simplified aspect ratio</span>
          <ResultActions value={report} fileName="aspect-ratio.txt" />
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
          {result ? result.ratio : "—"}
        </p>
        {result && (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Decimal ratio {result.decimal} · {result.width} ÷ {result.height}
          </p>
        )}
      </div>
    </div>
  );
}
