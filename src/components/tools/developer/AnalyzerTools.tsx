"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  CalendarClock,
  Clock,
  Fingerprint,
  Hash,
  Play,
  Ruler,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  buildCronExpression,
  describeCron,
  diffLines,
  generateUuids,
  runRegex,
  summarizeDiff,
  type CronFrequency,
  type CronOptions,
  type DiffRow,
  type RegexRunResult,
} from "@/lib/engines/developer/analyze";
import {
  convertNumberBase,
  dateStringToDetails,
  pxToRem,
  remToPx,
  unixTimestampToDetails,
  type TimestampDetails,
} from "@/lib/engines/developer/converters";
import { ResultActions } from "@/components/tools/developer/ResultActions";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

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

const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]";
const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";

export function RegexTester() {
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("");
  const [result, setResult] = useState<RegexRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    try {
      setResult(runRegex(pattern, flags, text));
      setError(null);
    } catch (err) {
      setResult(null);
      setError(errorMessage(err, "Could not run this regular expression."));
    }
  };

  const loadSample = () => {
    setPattern("(\\w+)=(\\d+)");
    setFlags("g");
    setText("a=1 B=22 timeout=30 retries=3");
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} className={primaryButton}>
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Run regex</span>
        </button>
        <button type="button" onClick={loadSample} className={secondaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sample</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPattern("");
            setFlags("g");
            setText("");
            setResult(null);
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="grid gap-4 md:grid-cols-[1fr_9rem]">
        <div className="space-y-1.5">
          <label htmlFor="regex-pattern" className={labelClass}>
            Pattern
          </label>
          <input
            id="regex-pattern"
            value={pattern}
            onChange={(event) => {
              setPattern(event.target.value);
              setResult(null);
            }}
            placeholder="e.g. (\\w+)=(\\d+)"
            spellCheck={false}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="regex-flags" className={labelClass}>
            Flags
          </label>
          <input
            id="regex-flags"
            value={flags}
            onChange={(event) => {
              setFlags(event.target.value);
              setResult(null);
            }}
            placeholder="gimsuy"
            spellCheck={false}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="regex-text" className={labelClass}>
          Test text
        </label>
        <textarea
          id="regex-text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setResult(null);
          }}
          rows={8}
          spellCheck={false}
          placeholder="Paste the text to test against your pattern…"
          className={`${inputClass} leading-relaxed`}
        />
      </div>

      {result && (
        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {result.matches.length} match
                {result.matches.length === 1 ? "" : "es"}
              </p>
              {result.truncated && (
                <p className="text-xs text-[var(--warning)]">
                  Showing the first 500 matches. Refine the pattern for the full
                  set.
                </p>
              )}
            </div>
            <ResultActions
              value={JSON.stringify(result, null, 2)}
              fileName="regex-matches.json"
              mimeType="application/json"
            />
          </div>

          {result.matches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border-strong)] px-3 py-6 text-center text-sm text-[var(--text-secondary)]">
              No matches found in this text.
            </p>
          ) : (
            <ol className="max-h-96 space-y-2 overflow-auto">
              {result.matches.map((match, index) => (
                <li
                  key={`${match.index}-${index}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base text-[var(--text-primary)]"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-xs text-[var(--text-muted)]">
                      #{index + 1} · index {match.index}
                    </span>
                    <span className="break-all">{match.value || "(empty match)"}</span>
                  </div>
                  {match.groups.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {match.groups.map((group, groupIndex) => (
                        <span
                          key={groupIndex}
                          className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-sm text-[var(--text-primary)]"
                        >
                          ${groupIndex + 1}: {group ?? "(unmatched)"}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

const DIFF_SAMPLE_OLD = `Hello world
This line stays.
Old value: 42
Remove me
Final line`;

const DIFF_SAMPLE_NEW = `Hello world
This line stays.
New value: 43
Final line
Added after`;

export function DiffChecker() {
  const [oldText, setOldText] = useState("");
  const [newText, setNewText] = useState("");
  const [rows, setRows] = useState<DiffRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const compare = () => {
    if (!oldText.trim() && !newText.trim()) {
      setRows(null);
      setError("Add text to both fields before comparing.");
      return;
    }
    try {
      setRows(diffLines(oldText, newText));
      setError(null);
    } catch (err) {
      setRows(null);
      setError(errorMessage(err, "Could not compare these texts."));
    }
  };

  const loadSample = () => {
    setOldText(DIFF_SAMPLE_OLD);
    setNewText(DIFF_SAMPLE_NEW);
    setRows(null);
    setError(null);
  };

  const swap = () => {
    setOldText(newText);
    setNewText(oldText);
    setRows(null);
    setError(null);
  };

  const summary = rows ? summarizeDiff(rows) : null;
  const downloadText = rows
    ? rows
        .map((row) => {
          const prefix =
            row.type === "added" ? "+ " : row.type === "removed" ? "- " : "  ";
          return `${prefix}${row.text}`;
        })
        .join("\n")
    : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={compare} className={primaryButton}>
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Compare texts</span>
        </button>
        <button type="button" onClick={swap} className={secondaryButton}>
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Swap sides</span>
        </button>
        <button type="button" onClick={loadSample} className={secondaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sample</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOldText("");
            setNewText("");
            setRows(null);
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="diff-old" className={labelClass}>
            Original text
          </label>
          <textarea
            id="diff-old"
            value={oldText}
            onChange={(event) => {
              setOldText(event.target.value);
              setRows(null);
            }}
            rows={10}
            spellCheck={false}
            placeholder="Paste the original version…"
            className={`${inputClass} leading-relaxed`}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="diff-new" className={labelClass}>
            Changed text
          </label>
          <textarea
            id="diff-new"
            value={newText}
            onChange={(event) => {
              setNewText(event.target.value);
              setRows(null);
            }}
            rows={10}
            spellCheck={false}
            placeholder="Paste the updated version…"
            className={`${inputClass} leading-relaxed`}
          />
        </div>
      </div>

      {rows && summary && (
        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg bg-[var(--success-soft)] px-2 py-1 font-medium text-[var(--text-primary)]">
                + {summary.added} added
              </span>
              <span className="rounded-lg bg-[var(--danger-soft)] px-2 py-1 font-medium text-[var(--text-primary)]">
                − {summary.removed} removed
              </span>
              <span className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[var(--text-secondary)]">
                {summary.unchanged} unchanged
              </span>
            </div>
            <ResultActions
              value={downloadText}
              fileName="diff.txt"
              mimeType="text/plain"
            />
          </div>

          <div className="max-h-[28rem] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            {rows.map((row, index) => (
              <div
                key={`${row.type}-${index}`}
                className={`grid grid-cols-[3.5rem_3.5rem_1.5rem_1fr] items-start gap-1 px-3 py-1.5 font-mono text-base leading-relaxed ${
                  row.type === "added"
                    ? "bg-[var(--success-soft)] text-[var(--text-primary)]"
                    : row.type === "removed"
                      ? "bg-[var(--danger-soft)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                }`}
              >
                <span className="select-none text-right text-xs text-[var(--text-muted)]">
                  {row.oldLine ?? ""}
                </span>
                <span className="select-none text-right text-xs text-[var(--text-muted)]">
                  {row.newLine ?? ""}
                </span>
                <span className="select-none font-semibold">
                  {row.type === "added" ? "+" : row.type === "removed" ? "−" : " "}
                </span>
                <span className="whitespace-pre-wrap break-words">
                  {row.text || " "}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function UuidGenerator() {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [values, setValues] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setValues(generateUuids(count, uppercase));
      setError(null);
    } catch (err) {
      setValues([]);
      setError(errorMessage(err, "Could not generate UUIDs."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <div className="space-y-1.5">
          <label htmlFor="uuid-count" className={labelClass}>
            How many UUIDs?
          </label>
          <input
            id="uuid-count"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
            className={inputClass}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={uppercase}
              onChange={(event) => setUppercase(event.target.checked)}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            <span>Uppercase letters</span>
          </label>
          <button type="button" onClick={generate} className={primaryButton}>
            <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate UUIDs</span>
          </button>
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {values.length > 0
              ? `${values.length} version 4 UUID${values.length === 1 ? "" : "s"}`
              : "No UUIDs generated yet"}
          </p>
          <ResultActions
            value={values.join("\n")}
            fileName="uuids.txt"
            mimeType="text/plain"
          />
        </div>

        {values.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border-strong)] px-3 py-6 text-center text-sm text-[var(--text-secondary)]">
            Pick a count and press Generate UUIDs. Values use the browser&apos;s
            secure random generator.
          </p>
        ) : (
          <ol className="max-h-96 space-y-1.5 overflow-auto">
            {values.map((value, index) => (
              <li
                key={value}
                className="flex items-baseline gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base"
              >
                <span className="w-6 shrink-0 text-right text-xs text-[var(--text-muted)]">
                  {index + 1}
                </span>
                <span className="break-all text-[var(--text-primary)]">{value}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function TimestampDetailsGrid({ details }: { details: TimestampDetails }) {
  const rows: { label: string; value: string }[] = [
    { label: "ISO 8601", value: details.iso },
    { label: "UTC", value: details.utc },
    { label: "Local time", value: details.local },
    { label: "Unix seconds", value: String(details.unixSeconds) },
    { label: "Unix milliseconds", value: String(details.unixMilliseconds) },
  ];

  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      {rows.map((row) => (
        <div
          key={row.label}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
        >
          <dt className="text-xs font-medium text-[var(--text-muted)]">
            {row.label}
          </dt>
          <dd className="mt-1 break-all font-mono text-base text-[var(--text-primary)]">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function UnixTimestampConverter() {
  const [timestamp, setTimestamp] = useState("");
  const [mode, setMode] = useState<"auto" | "seconds" | "milliseconds">("auto");
  const [timestampDetails, setTimestampDetails] =
    useState<TimestampDetails | null>(null);
  const [timestampError, setTimestampError] = useState<string | null>(null);
  const [dateInput, setDateInput] = useState("");
  const [dateDetails, setDateDetails] = useState<TimestampDetails | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);

  const convertTimestamp = (raw = timestamp, rawMode = mode) => {
    try {
      setTimestampDetails(unixTimestampToDetails(raw, rawMode));
      setTimestampError(null);
    } catch (err) {
      setTimestampDetails(null);
      setTimestampError(errorMessage(err, "Could not convert that timestamp."));
    }
  };

  const convertDate = () => {
    try {
      setDateDetails(dateStringToDetails(dateInput));
      setDateError(null);
    } catch (err) {
      setDateDetails(null);
      setDateError(errorMessage(err, "Could not parse that date."));
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Unix timestamp to date
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <div className="space-y-1.5">
              <label htmlFor="unix-timestamp" className={labelClass}>
                Unix timestamp
              </label>
              <input
                id="unix-timestamp"
                value={timestamp}
                onChange={(event) => setTimestamp(event.target.value)}
                inputMode="numeric"
                spellCheck={false}
                placeholder="1700000000"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="unix-unit" className={labelClass}>
                Unit
              </label>
              <select
                id="unix-unit"
                value={mode}
                onChange={(event) =>
                  setMode(
                    event.target.value as "auto" | "seconds" | "milliseconds"
                  )
                }
                className={inputClass}
              >
                <option value="auto">Auto-detect</option>
                <option value="seconds">Seconds</option>
                <option value="milliseconds">Milliseconds</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => convertTimestamp()}
              className={primaryButton}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Convert timestamp</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const now = String(Math.floor(Date.now() / 1000));
                setTimestamp(now);
                convertTimestamp(now, "seconds");
              }}
              className={secondaryButton}
            >
              <span>Use current time</span>
            </button>
            {timestampDetails && (
              <ResultActions
                value={JSON.stringify(timestampDetails, null, 2)}
                fileName="timestamp.json"
                mimeType="application/json"
              />
            )}
          </div>

          {timestampError && <ErrorAlert message={timestampError} />}
          {timestampDetails && <TimestampDetailsGrid details={timestampDetails} />}
        </section>

        <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex items-center gap-2">
            <CalendarClock
              className="h-4 w-4 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Date to Unix timestamp
            </h2>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="date-input" className={labelClass}>
              Date or ISO 8601 string
            </label>
            <input
              id="date-input"
              value={dateInput}
              onChange={(event) => setDateInput(event.target.value)}
              spellCheck={false}
              placeholder="2026-12-21T10:30:00Z"
              className={inputClass}
            />
            <p className="text-xs text-[var(--text-muted)]">
              Include a timezone (for example Z or +05:30) for predictable results.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={convertDate} className={primaryButton}>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Convert date</span>
            </button>
            {dateDetails && (
              <ResultActions
                value={JSON.stringify(dateDetails, null, 2)}
                fileName="date-timestamp.json"
                mimeType="application/json"
              />
            )}
          </div>

          {dateError && <ErrorAlert message={dateError} />}
          {dateDetails && <TimestampDetailsGrid details={dateDetails} />}
        </section>
      </div>
    </div>
  );
}

const FREQUENCY_OPTIONS: { value: CronFrequency; label: string }[] = [
  { value: "every-minute", label: "Every minute" },
  { value: "every-5-minutes", label: "Every 5 minutes" },
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays (Mon–Fri)" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const WEEKDAY_OPTIONS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function CronExpressionGenerator() {
  const [options, setOptions] = useState<CronOptions>({
    frequency: "weekdays",
    hour: 9,
    minute: 30,
    weekday: 1,
    dayOfMonth: 1,
  });

  let expression = "";
  let description = "";
  let error: string | null = null;
  try {
    expression = buildCronExpression(options);
    description = describeCron(options);
  } catch (err) {
    error = errorMessage(err, "Could not build a cron expression.");
  }

  const update = (patch: Partial<CronOptions>) =>
    setOptions((prev) => ({ ...prev, ...patch }));

  const needsMinute =
    options.frequency !== "every-minute" &&
    options.frequency !== "every-5-minutes";
  const needsHour = [
    "daily",
    "weekdays",
    "weekly",
    "monthly",
  ].includes(options.frequency);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="cron-frequency" className={labelClass}>
            Schedule
          </label>
          <select
            id="cron-frequency"
            value={options.frequency}
            onChange={(event) =>
              update({ frequency: event.target.value as CronFrequency })
            }
            className={inputClass}
          >
            {FREQUENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {needsHour && (
          <div className="space-y-1.5">
            <label htmlFor="cron-hour" className={labelClass}>
              Hour (0–23)
            </label>
            <input
              id="cron-hour"
              type="number"
              min={0}
              max={23}
              value={options.hour}
              onChange={(event) => update({ hour: Number(event.target.value) })}
              className={inputClass}
            />
          </div>
        )}

        {needsMinute && (
          <div className="space-y-1.5">
            <label htmlFor="cron-minute" className={labelClass}>
              Minute (0–59)
            </label>
            <input
              id="cron-minute"
              type="number"
              min={0}
              max={59}
              value={options.minute}
              onChange={(event) => update({ minute: Number(event.target.value) })}
              className={inputClass}
            />
          </div>
        )}

        {options.frequency === "weekly" && (
          <div className="space-y-1.5">
            <label htmlFor="cron-weekday" className={labelClass}>
              Day of week
            </label>
            <select
              id="cron-weekday"
              value={options.weekday}
              onChange={(event) =>
                update({ weekday: Number(event.target.value) })
              }
              className={inputClass}
            >
              {WEEKDAY_OPTIONS.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </div>
        )}

        {options.frequency === "monthly" && (
          <div className="space-y-1.5">
            <label htmlFor="cron-day" className={labelClass}>
              Day of month (1–31)
            </label>
            <input
              id="cron-day"
              type="number"
              min={1}
              max={31}
              value={options.dayOfMonth}
              onChange={(event) =>
                update({ dayOfMonth: Number(event.target.value) })
              }
              className={inputClass}
            />
          </div>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Cron expression
            </p>
            <p className="break-all font-mono text-2xl text-[var(--text-primary)]">
              {expression || "—"}
            </p>
            {description && (
              <p className="text-sm text-[var(--text-secondary)]">{description}</p>
            )}
          </div>
          <ResultActions
            value={expression}
            fileName="cron.txt"
            mimeType="text/plain"
          />
        </div>
        <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-secondary)]">
          minute hour day-of-month month day-of-week
        </p>
      </div>
    </div>
  );
}

export function NumberBaseConverter() {
  const [value, setValue] = useState("");
  const [fromBase, setFromBase] = useState(10);
  const [toBase, setToBase] = useState(16);

  let result = "";
  let error: string | null = null;
  if (value.trim()) {
    try {
      result = convertNumberBase(value, fromBase, toBase);
    } catch (err) {
      error = errorMessage(err, "Could not convert that number.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem_8rem_auto] sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="base-value" className={labelClass}>
            Number
          </label>
          <input
            id="base-value"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            spellCheck={false}
            placeholder="255"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="from-base" className={labelClass}>
            From base
          </label>
          <input
            id="from-base"
            type="number"
            min={2}
            max={36}
            value={fromBase}
            onChange={(event) => setFromBase(Number(event.target.value))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="to-base" className={labelClass}>
            To base
          </label>
          <input
            id="to-base"
            type="number"
            min={2}
            max={36}
            value={toBase}
            onChange={(event) => setToBase(Number(event.target.value))}
            className={inputClass}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setFromBase(toBase);
            setToBase(fromBase);
          }}
          className={`${secondaryButton} h-[42px] justify-center`}
          aria-label="Swap from and to bases"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Swap</span>
        </button>
      </div>

      {error ? (
        <ErrorAlert message={error} />
      ) : value.trim() ? (
        <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Base {toBase} result
              </p>
              <p className="mt-1 break-all font-mono text-2xl text-[var(--text-primary)]">
                {result}
              </p>
            </div>
            <ResultActions
              value={result}
              fileName="number-base-result.txt"
              mimeType="text/plain"
            />
          </div>
          <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
            Digits A–Z represent values 10–35 in bases above 10.
          </p>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">
          Enter a number to convert between bases.
        </p>
      )}
    </div>
  );
}

export function PxToRemConverter() {
  const [mode, setMode] = useState<"px-to-rem" | "rem-to-px">("px-to-rem");
  const [value, setValue] = useState("");
  const [rootSize, setRootSize] = useState("16");

  let result = "";
  let error: string | null = null;
  if (value.trim()) {
    try {
      if (!rootSize.trim()) throw new Error("Enter a root font size.");
      const numericValue = Number(value);
      const numericRoot = Number(rootSize);
      result =
        mode === "px-to-rem"
          ? pxToRem(numericValue, numericRoot)
          : remToPx(numericValue, numericRoot);
    } catch (err) {
      error = errorMessage(err, "Could not convert that value.");
    }
  }

  const inputUnit = mode === "px-to-rem" ? "px" : "rem";
  const outputUnit = mode === "px-to-rem" ? "rem" : "px";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setMode(mode === "px-to-rem" ? "rem-to-px" : "px-to-rem")
          }
          className={secondaryButton}
        >
          <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {mode === "px-to-rem" ? "Switch to REM → PX" : "Switch to PX → REM"}
          </span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="px-rem-value" className={labelClass}>
            Value in {inputUnit}
          </label>
          <input
            id="px-rem-value"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            inputMode="decimal"
            spellCheck={false}
            placeholder={mode === "px-to-rem" ? "24" : "1.5"}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="px-rem-root" className={labelClass}>
            Root font size (px)
          </label>
          <input
            id="px-rem-root"
            value={rootSize}
            onChange={(event) => setRootSize(event.target.value)}
            inputMode="decimal"
            spellCheck={false}
            placeholder="16"
            className={inputClass}
          />
        </div>
      </div>

      {error ? (
        <ErrorAlert message={error} />
      ) : result ? (
        <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Result in {outputUnit}
              </p>
              <p className="mt-1 break-all font-mono text-2xl text-[var(--text-primary)]">
                {result}
              </p>
            </div>
            <ResultActions
              value={result}
              fileName="px-rem-result.txt"
              mimeType="text/plain"
            />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {mode === "px-to-rem"
              ? "Divides the pixel value by the root font size."
              : "Multiplies the REM value by the root font size."}
          </p>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">
          Enter a value to convert between px and rem.
        </p>
      )}
    </div>
  );
}
