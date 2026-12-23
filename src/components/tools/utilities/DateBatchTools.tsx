"use client";

import { useMemo, useState } from "react";
import { CalendarDays, RotateCcw } from "lucide-react";
import {
  addDaysToDate,
  calculateDaysBetween,
} from "@/lib/engines/dateTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const statGridClass = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4";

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

function StatBox({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-words font-mono text-base font-semibold text-[var(--text-primary)]">
        {value}
      </div>
      {hint && <div className="mt-1 text-[11px] text-[var(--text-muted)]">{hint}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Days Between Dates Calculator                                       */
/* ------------------------------------------------------------------ */

export function DaysBetweenDatesCalculator() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [includeEnd, setIncludeEnd] = useState(false);

  const outcome = useMemo(() => {
    if (!start || !end) return { result: null, error: null as string | null };
    try {
      return {
        result: calculateDaysBetween(start, end, includeEnd),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not count days between these dates.",
      };
    }
  }, [start, end, includeEnd]);

  const result = outcome.result;
  const report = result
    ? [
        "Days between dates",
        `Start: ${result.start} (${result.startFormatted})`,
        `End: ${result.end} (${result.endFormatted})`,
        `End date included: ${result.includeEndDate ? "Yes" : "No"}`,
        `Calendar difference: ${result.calendarDays} days`,
        `Total counted days: ${result.totalDays} days`,
        `Weeks and days: ${result.weeks} weeks, ${result.extraDays} days`,
        `Weekdays: ${result.weekdays}`,
        `Weekend days: ${result.weekendDays}`,
      ].join("\n")
    : "";

  const setToday = () => {
    const today = new Date().toISOString().slice(0, 10);
    setStart(today);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="days-start" className={labelClass}>
            Start date
          </label>
          <input
            id="days-start"
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="days-end" className={labelClass}>
            End date
          </label>
          <input
            id="days-end"
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input
            id="days-include-end"
            type="checkbox"
            checked={includeEnd}
            onChange={(event) => setIncludeEnd(event.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          <span>Include the end date in the count</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={setToday} className={secondaryButton}>
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start today</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStart("");
              setEnd("");
              setIncludeEnd(false);
            }}
            disabled={!start && !end}
            className={secondaryButton}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Pick a start date and an end date to count calendar days, weeks, weekdays and weekend days
          between them.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox
              label={result.includeEndDate ? "Total days (inclusive)" : "Total days"}
              value={`${result.totalDays.toLocaleString("en-IN")} days`}
            />
            <StatBox label="Calendar difference" value={`${result.calendarDays.toLocaleString("en-IN")} days`} />
            <StatBox
              label="Weeks and days"
              value={`${result.weeks}w ${result.extraDays}d`}
            />
            <StatBox
              label="Weekdays / weekend days"
              value={`${result.weekdays} / ${result.weekendDays}`}
              hint="Saturday and Sunday count as weekend"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              {result.startFormatted} → {result.endFormatted} · dates are compared as calendar
              dates in UTC so daylight saving does not shift the count.
            </span>
            <ResultActions value={report} fileName="days-between-dates.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add Days to Date Calculator                                         */
/* ------------------------------------------------------------------ */

export function AddDaysToDateCalculator() {
  const [startDate, setStartDate] = useState("");
  const [days, setDays] = useState("");

  const outcome = useMemo(() => {
    if (!startDate || !days.trim()) {
      return { result: null, error: null as string | null };
    }
    try {
      return {
        result: addDaysToDate(startDate, Number(days)),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error ? error.message : "Could not add days to this date.",
      };
    }
  }, [startDate, days]);

  const result = outcome.result;
  const report = result
    ? [
        "Date after adding days",
        `Start date: ${result.startDate}`,
        `Days added: ${result.days}`,
        `Result date: ${result.resultDate}`,
        `Weekday: ${result.weekday}`,
        `Formatted: ${result.formatted}`,
        `Falls on weekend: ${result.isWeekend ? "Yes" : "No"}`,
      ].join("\n")
    : "";

  const reset = () => {
    setStartDate("");
    setDays("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="add-days-start" className={labelClass}>
            Start date
          </label>
          <input
            id="add-days-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="add-days-count" className={labelClass}>
            Days to add (use a negative number to subtract)
          </label>
          <input
            id="add-days-count"
            type="number"
            step={1}
            value={days}
            onChange={(event) => setDays(event.target.value)}
            placeholder="30"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[7, 15, 30, 90].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setDays(String(preset))}
            className={secondaryButton}
          >
            +{preset} days
          </button>
        ))}
        <button
          type="button"
          onClick={reset}
          disabled={!startDate && !days}
          className={secondaryButton}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Choose a start date and enter how many days to add or subtract to find the resulting
          date and weekday.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 sm:col-span-2">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">Result date</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
                {result.resultDate}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">{result.formatted}</div>
            </div>
            <StatBox label="Weekday" value={result.weekday} />
            <StatBox
              label="Day type"
              value={result.isWeekend ? "Weekend" : "Weekday"}
              hint={`${result.days > 0 ? "+" : ""}${result.days} days from ${result.startDate}`}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Add or subtract up to 1,000,000 days using UTC calendar arithmetic.
            </span>
            <ResultActions value={report} fileName="date-after-days.txt" />
          </div>
        </>
      )}
    </div>
  );
}
