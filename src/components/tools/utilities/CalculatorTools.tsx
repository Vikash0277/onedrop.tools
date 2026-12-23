"use client";

import { useMemo, useState } from "react";
import {
  calculateAge,
  calculateBmi,
  calculateDiscount,
  calculatePercentage,
  calculateStatistics,
  calculateTip,
  dateDifference,
  formatResult,
  parseNumberList,
  percentageChange,
  type PercentageMode,
} from "@/lib/engines/calculators";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const chipClass =
  "rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";
const resultCardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4";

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

function parseInputNumber(value: string): number {
  if (value.trim() === "") return Number.NaN;
  return Number(value);
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-words font-mono text-base font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}

export function PercentageCalculator() {
  const [mode, setMode] = useState<PercentageMode>("of");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");

  const outcome = useMemo(() => {
    if (!first.trim() || !second.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: calculatePercentage(mode, parseInputNumber(first), parseInputNumber(second)),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate this percentage.",
      };
    }
  }, [first, mode, second]);

  const config: Record<
    PercentageMode,
    { tab: string; firstLabel: string; secondLabel: string; question: string }
  > = {
    of: {
      tab: "X% of Y",
      firstLabel: "Percentage (%)",
      secondLabel: "Value",
      question: `What is ${first || "X"}% of ${second || "Y"}?`,
    },
    ratio: {
      tab: "X is what % of Y",
      firstLabel: "Part (X)",
      secondLabel: "Whole (Y)",
      question: `${first || "X"} is what percent of ${second || "Y"}?`,
    },
    change: {
      tab: "Increase / decrease Y by X%",
      firstLabel: "Change (%) — negative to decrease",
      secondLabel: "Value (Y)",
      question: `${second || "Y"} after a ${first || "X"}% change`,
    },
  };

  const active = config[mode];
  const report = outcome.result
    ? `${active.question}\n${outcome.result.formula} = ${formatResult(
        outcome.result.value
      )}\n${outcome.result.explanation}`
    : "";

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Percentage question type"
        className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
      >
        {(Object.keys(config) as PercentageMode[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setMode(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === key
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {config[key].tab}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="percentage-first" className={labelClass}>
            {active.firstLabel}
          </label>
          <input
            id="percentage-first"
            type="number"
            step="any"
            value={first}
            onChange={(event) => setFirst(event.target.value)}
            placeholder="20"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="percentage-second" className={labelClass}>
            {active.secondLabel}
          </label>
          <input
            id="percentage-second"
            type="number"
            step="any"
            value={second}
            onChange={(event) => setSecond(event.target.value)}
            placeholder="450"
            className={inputClass}
          />
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {outcome.result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Result</span>
            <ResultActions value={report} fileName="percentage-result.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {mode === "of" || mode === "ratio"
              ? `${formatResult(outcome.result.value)}${mode === "ratio" ? "%" : ""}`
              : formatResult(outcome.result.value)}
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {outcome.result.formula} · {outcome.result.explanation}
          </p>
        </div>
      )}
    </div>
  );
}

export function PercentageChangeCalculator() {
  const [oldValue, setOldValue] = useState("");
  const [newValue, setNewValue] = useState("");

  const outcome = useMemo(() => {
    if (!oldValue.trim() || !newValue.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: percentageChange(parseInputNumber(oldValue), parseInputNumber(newValue)),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the change.",
      };
    }
  }, [newValue, oldValue]);

  const result = outcome.result;
  const report = result
    ? `Original: ${oldValue}\nNew: ${newValue}\nChange: ${formatResult(
        result.change
      )}\nPercentage change: ${formatResult(result.percent)}% (${result.direction})`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="change-old" className={labelClass}>
            Original value
          </label>
          <input
            id="change-old"
            type="number"
            step="any"
            value={oldValue}
            onChange={(event) => setOldValue(event.target.value)}
            placeholder="80"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="change-new" className={labelClass}>
            New value
          </label>
          <input
            id="change-new"
            type="number"
            step="any"
            value={newValue}
            onChange={(event) => setNewValue(event.target.value)}
            placeholder="100"
            className={inputClass}
          />
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Percentage change</span>
            <ResultActions value={report} fileName="percentage-change.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.percent > 0 ? "+" : ""}
            {formatResult(result.percent)}%
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <StatBox label="Absolute change" value={formatResult(result.change)} />
            <StatBox
              label="Direction"
              value={
                result.direction === "none"
                  ? "No change"
                  : result.direction === "increase"
                    ? "Increase"
                    : "Decrease"
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function AverageCalculator() {
  const [input, setInput] = useState("");

  const outcome = useMemo(() => {
    if (!input.trim()) {
      return { values: [], stats: null, error: null as string | null };
    }
    try {
      const values = parseNumberList(input);
      return { values, stats: calculateStatistics(values), error: null as string | null };
    } catch (error) {
      return {
        values: [],
        stats: null,
        error: error instanceof Error ? error.message : "Could not process these numbers.",
      };
    }
  }, [input]);

  const stats = outcome.stats;
  const report = stats
    ? [
        `Count: ${stats.count}`,
        `Sum: ${formatResult(stats.sum)}`,
        `Mean (average): ${formatResult(stats.mean)}`,
        `Median: ${formatResult(stats.median)}`,
        `Mode: ${stats.mode.length ? stats.mode.map((value) => formatResult(value)).join(", ") : "No repeated value"}`,
        `Minimum: ${formatResult(stats.min)}`,
        `Maximum: ${formatResult(stats.max)}`,
        `Range: ${formatResult(stats.range)}`,
      ].join("\n")
    : "";

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="average-input" className={labelClass}>
            Numbers (separated by commas, spaces or new lines)
          </label>
          <button
            type="button"
            onClick={() => setInput("12, 18, 25, 18, 30")}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            Reset sample
          </button>
        </div>
        <textarea
          id="average-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={5}
          spellCheck={false}
          placeholder="12, 18, 25, 18, 30"
          className={inputClass}
        />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {stats && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Summary</span>
            <ResultActions value={report} fileName="average-report.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            Mean: {formatResult(stats.mean)}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatBox label="Count" value={String(stats.count)} />
            <StatBox label="Sum" value={formatResult(stats.sum)} />
            <StatBox label="Median" value={formatResult(stats.median)} />
            <StatBox
              label="Mode"
              value={
                stats.mode.length
                  ? stats.mode.map((value) => formatResult(value)).join(", ")
                  : "No repeats"
              }
            />
            <StatBox label="Minimum" value={formatResult(stats.min)} />
            <StatBox label="Maximum" value={formatResult(stats.max)} />
            <StatBox label="Range" value={formatResult(stats.range)} />
            <StatBox label="Values" value={String(outcome.values.length)} />
          </div>
        </div>
      )}
    </div>
  );
}

export function DiscountCalculator() {
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");

  const outcome = useMemo(() => {
    if (!price.trim() || !discount.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: calculateDiscount(parseInputNumber(price), parseInputNumber(discount)),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate this discount.",
      };
    }
  }, [discount, price]);

  const result = outcome.result;
  const report = result
    ? `Original price: ${formatResult(result.originalPrice)}\nDiscount: ${formatResult(
        result.discountPercent
      )}%\nYou save: ${formatResult(result.savings)}\nFinal price: ${formatResult(result.finalPrice)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="discount-price" className={labelClass}>
            Original price
          </label>
          <input
            id="discount-price"
            type="number"
            min={0}
            step="any"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="1200"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="discount-percent" className={labelClass}>
            Discount (%)
          </label>
          <input
            id="discount-percent"
            type="number"
            min={0}
            max={100}
            step="any"
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
            placeholder="25"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[10, 15, 20, 25, 30, 40, 50, 70].map((percent) => (
          <button
            key={percent}
            type="button"
            onClick={() => setDiscount(String(percent))}
            className={chipClass}
          >
            {percent}% off
          </button>
        ))}
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Final price</span>
            <ResultActions value={report} fileName="discount-result.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {formatResult(result.finalPrice)}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <StatBox label="You save" value={formatResult(result.savings)} />
            <StatBox
              label="Discount applied"
              value={`${formatResult(result.discountPercent)}%`}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function TipCalculator() {
  const [bill, setBill] = useState("");
  const [tipPercent, setTipPercent] = useState("");
  const [people, setPeople] = useState("");

  const outcome = useMemo(() => {
    if (!bill.trim() || !tipPercent.trim() || !people.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: calculateTip(
          parseInputNumber(bill),
          parseInputNumber(tipPercent),
          parseInputNumber(people)
        ),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate this tip.",
      };
    }
  }, [bill, people, tipPercent]);

  const result = outcome.result;
  const report = result
    ? `Bill: ${formatResult(result.bill)}\nTip (${formatResult(
        result.tipPercent
      )}%): ${formatResult(result.tip)}\nTotal: ${formatResult(
        result.total
      )}\nPer person (${result.people}): ${formatResult(result.perPerson)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="tip-bill" className={labelClass}>
            Bill amount
          </label>
          <input
            id="tip-bill"
            type="number"
            min={0}
            step="any"
            value={bill}
            onChange={(event) => setBill(event.target.value)}
            placeholder="2000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tip-percent" className={labelClass}>
            Tip (%)
          </label>
          <input
            id="tip-percent"
            type="number"
            min={0}
            step="any"
            value={tipPercent}
            onChange={(event) => setTipPercent(event.target.value)}
            placeholder="10"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tip-people" className={labelClass}>
            Split between
          </label>
          <input
            id="tip-people"
            type="number"
            min={1}
            step={1}
            value={people}
            onChange={(event) => setPeople(event.target.value)}
            placeholder="4"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[5, 10, 12, 15, 18, 20, 25].map((percent) => (
          <button
            key={percent}
            type="button"
            onClick={() => setTipPercent(String(percent))}
            className={chipClass}
          >
            {percent}%
          </button>
        ))}
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Total to pay</span>
            <ResultActions value={report} fileName="tip-result.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {formatResult(result.total)}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <StatBox label="Tip amount" value={formatResult(result.tip)} />
            <StatBox label="Per person" value={formatResult(result.perPerson)} />
            <StatBox label="People" value={String(result.people)} />
          </div>
        </div>
      )}
    </div>
  );
}

export function BmiCalculator() {
  const [unit, setUnit] = useState<"metric" | "imperial">("metric");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");

  const outcome = useMemo(() => {
    if (!weight.trim() || !height.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      const weightValue = parseInputNumber(weight);
      const heightValue = parseInputNumber(height);
      const weightKg = unit === "metric" ? weightValue : weightValue * 0.45359237;
      const heightCm = unit === "metric" ? heightValue : heightValue * 2.54;
      return {
        result: calculateBmi(weightKg, heightCm),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate BMI.",
      };
    }
  }, [height, unit, weight]);

  const result = outcome.result;
  const report = result
    ? `BMI: ${result.bmi}\nCategory: ${result.category}`
    : "";

  const switchUnit = (next: "metric" | "imperial") => {
    setUnit(next);
    setWeight("");
    setHeight("");
  };

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Unit system"
        className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
      >
        {[
          { id: "metric", label: "Metric (kg, cm)" },
          { id: "imperial", label: "Imperial (lb, in)" },
        ].map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => switchUnit(option.id as "metric" | "imperial")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              unit === option.id
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="bmi-weight" className={labelClass}>
            Weight ({unit === "metric" ? "kg" : "lb"})
          </label>
          <input
            id="bmi-weight"
            type="number"
            min={0}
            step="any"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder={unit === "metric" ? "60" : "132"}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="bmi-height" className={labelClass}>
            Height ({unit === "metric" ? "cm" : "in"})
          </label>
          <input
            id="bmi-height"
            type="number"
            min={0}
            step="any"
            value={height}
            onChange={(event) => setHeight(event.target.value)}
            placeholder={unit === "metric" ? "170" : "67"}
            className={inputClass}
          />
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Body Mass Index</span>
            <ResultActions value={report} fileName="bmi-result.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.bmi}
          </p>
          <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
            Category: {result.category}
          </p>
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            BMI is a screening measure, not a diagnosis. Healthy range is 18.5–24.9 for most
            adults.
          </p>
        </div>
      )}
    </div>
  );
}

export function AgeCalculator() {
  const [dob, setDob] = useState("");
  const [asOf, setAsOf] = useState("");

  const outcome = useMemo(() => {
    if (!dob.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: calculateAge(dob, asOf || undefined),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate this age.",
      };
    }
  }, [asOf, dob]);

  const result = outcome.result;
  const report = result
    ? `Age: ${result.years} years, ${result.months} months, ${result.days} days\nTotal days: ${result.totalDays}\nDays until next birthday: ${result.nextBirthdayDays}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="age-dob" className={labelClass}>
            Date of birth
          </label>
          <input
            id="age-dob"
            type="date"
            value={dob}
            onChange={(event) => setDob(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="age-as-of" className={labelClass}>
            As of date (leave empty for today)
          </label>
          <input
            id="age-as-of"
            type="date"
            value={asOf}
            onChange={(event) => setAsOf(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Age</span>
            <ResultActions value={report} fileName="age-result.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.years} years, {result.months} months, {result.days} days
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <StatBox label="Total days lived" value={result.totalDays.toLocaleString()} />
            <StatBox
              label="Days until next birthday"
              value={String(result.nextBirthdayDays)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function DateDifferenceCalculator() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const outcome = useMemo(() => {
    if (!start.trim() || !end.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: dateDifference(start, end),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate this difference.",
      };
    }
  }, [end, start]);

  const result = outcome.result;
  const report = result
    ? [
        `Start: ${start}`,
        `End: ${end}`,
        `Total days: ${result.totalDays}`,
        `Calendar difference: ${result.years} years, ${result.months} months, ${result.days} days`,
        `Weeks: ${result.weeks}`,
        `Business days (Mon–Fri): ${result.businessDays}`,
      ].join("\n")
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="date-diff-start" className={labelClass}>
            Start date
          </label>
          <input
            id="date-diff-start"
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="date-diff-end" className={labelClass}>
            End date
          </label>
          <input
            id="date-diff-end"
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>Difference</span>
            <ResultActions value={report} fileName="date-difference.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.totalDays.toLocaleString()} days
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {result.years} years, {result.months} months, {result.days} days
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <StatBox label="Weeks" value={String(result.weeks)} />
            <StatBox label="Business days" value={String(result.businessDays)} />
            <StatBox label="Months" value={`${result.years * 12 + result.months}`} />
          </div>
        </div>
      )}
    </div>
  );
}
