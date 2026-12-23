"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, TimerReset } from "lucide-react";
import {
  formatClock,
  formatDateTimeInZone,
  formatUtcOffset,
  getUtcOffsetMinutes,
  getZonedParts,
  splitCountdown,
  zonedWallTimeToUtc,
} from "@/lib/engines/timeTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

const chipClass =
  "rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40";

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

/* ------------------------------------------------------------------ */
/* Time Zone Converter                                                 */
/* ------------------------------------------------------------------ */

const COMMON_TIMEZONES = [
  { zone: "UTC", label: "UTC — Coordinated Universal Time" },
  { zone: "Pacific/Honolulu", label: "Honolulu, Hawaii (USA)" },
  { zone: "America/Los_Angeles", label: "Los Angeles / San Francisco (USA)" },
  { zone: "America/Denver", label: "Denver (USA)" },
  { zone: "America/Chicago", label: "Chicago (USA)" },
  { zone: "America/New_York", label: "New York / Toronto (Eastern)" },
  { zone: "America/Mexico_City", label: "Mexico City" },
  { zone: "America/Sao_Paulo", label: "São Paulo (Brazil)" },
  { zone: "Europe/London", label: "London (UK)" },
  { zone: "Europe/Paris", label: "Paris / Berlin / Madrid" },
  { zone: "Europe/Istanbul", label: "Istanbul (Türkiye)" },
  { zone: "Africa/Lagos", label: "Lagos (Nigeria)" },
  { zone: "Africa/Johannesburg", label: "Johannesburg (South Africa)" },
  { zone: "Asia/Dubai", label: "Dubai (UAE)" },
  { zone: "Asia/Karachi", label: "Karachi (Pakistan)" },
  { zone: "Asia/Kolkata", label: "Kolkata / Mumbai / Delhi (India)" },
  { zone: "Asia/Dhaka", label: "Dhaka (Bangladesh)" },
  { zone: "Asia/Bangkok", label: "Bangkok (Thailand)" },
  { zone: "Asia/Singapore", label: "Singapore" },
  { zone: "Asia/Hong_Kong", label: "Hong Kong" },
  { zone: "Asia/Shanghai", label: "Shanghai / Beijing (China)" },
  { zone: "Asia/Tokyo", label: "Tokyo (Japan)" },
  { zone: "Asia/Seoul", label: "Seoul (South Korea)" },
  { zone: "Australia/Sydney", label: "Sydney (Australia)" },
  { zone: "Pacific/Auckland", label: "Auckland (New Zealand)" },
];

function buildZoneList(): { zone: string; label: string }[] {
  const list = [...COMMON_TIMEZONES];
  try {
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (local && !list.some((item) => item.zone === local)) {
      list.unshift({ zone: local, label: `${local} — your device time zone` });
    }
  } catch {
    // Intl time zone detection can fail in unusual environments; keep the static list.
  }
  return list;
}

export function TimezoneConverter() {
  const [zones, setZones] = useState(COMMON_TIMEZONES);
  const [sourceZone, setSourceZone] = useState("Asia/Kolkata");
  const [targetZone, setTargetZone] = useState("America/New_York");
  const [dateValue, setDateValue] = useState("");
  const [timeValue, setTimeValue] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const now = new Date();
      const parts = getZonedParts(now, "Asia/Kolkata");
      const pad = (value: number) => String(value).padStart(2, "0");
      setDateValue(`${parts.year}-${pad(parts.month)}-${pad(parts.day)}`);
      setTimeValue(`${pad(parts.hour)}:${pad(parts.minute)}`);
      setZones(buildZoneList());
      setReady(true);
    });
  }, []);

  const outcome = useMemo(() => {
    if (!ready || !dateValue || !timeValue) {
      return { data: null, error: null as string | null };
    }
    try {
      const utc = zonedWallTimeToUtc(dateValue, timeValue, sourceZone);
      const sourceText = formatDateTimeInZone(utc, sourceZone);
      const targetText = formatDateTimeInZone(utc, targetZone);
      const utcText = formatDateTimeInZone(utc, "UTC");
      const sourceOffset = getUtcOffsetMinutes(utc, sourceZone);
      const targetOffset = getUtcOffsetMinutes(utc, targetZone);
      const diffMinutes = targetOffset - sourceOffset;
      const diffHours = diffMinutes / 60;
      return {
        data: {
          utc,
          sourceText,
          targetText,
          utcText,
          sourceOffset,
          targetOffset,
          diffMinutes,
          diffHours,
        },
        error: null as string | null,
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : "Could not convert this time.",
      };
    }
  }, [dateValue, ready, sourceZone, targetZone, timeValue]);

  const useNow = () => {
    const parts = getZonedParts(new Date(), sourceZone);
    const pad = (value: number) => String(value).padStart(2, "0");
    setDateValue(`${parts.year}-${pad(parts.month)}-${pad(parts.day)}`);
    setTimeValue(`${pad(parts.hour)}:${pad(parts.minute)}`);
  };

  const swapZones = () => {
    setSourceZone(targetZone);
    setTargetZone(sourceZone);
  };

  const report = outcome.data
    ? `${outcome.data.sourceText} (${sourceZone}, ${formatUtcOffset(
        outcome.data.sourceOffset
      )})\n= ${outcome.data.targetText} (${targetZone}, ${formatUtcOffset(
        outcome.data.targetOffset
      )})\nUTC: ${outcome.data.utcText}`
    : "";

  const diffLabel = outcome.data
    ? outcome.data.diffMinutes === 0
      ? "Same clock time"
      : `${outcome.data.diffHours > 0 ? "+" : "−"}${Math.abs(
          outcome.data.diffHours
        ).toFixed(
          Number.isInteger(outcome.data.diffHours) ? 0 : 2
        )} hours`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <div className="space-y-1.5">
          <label htmlFor="tz-source" className={labelClass}>
            From time zone
          </label>
          <select
            id="tz-source"
            value={sourceZone}
            onChange={(event) => setSourceZone(event.target.value)}
            className={selectClass}
          >
            {zones.map((item) => (
              <option key={item.zone} value={item.zone}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={swapZones}
          className="mb-0.5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          aria-label="Swap source and target time zones"
        >
          <TimerReset className="h-4 w-4" aria-hidden="true" />
          Swap
        </button>

        <div className="space-y-1.5">
          <label htmlFor="tz-target" className={labelClass}>
            To time zone
          </label>
          <select
            id="tz-target"
            value={targetZone}
            onChange={(event) => setTargetZone(event.target.value)}
            className={selectClass}
          >
            {zones.map((item) => (
              <option key={item.zone} value={item.zone}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="tz-date" className={labelClass}>
            Date in source time zone
          </label>
          <input
            id="tz-date"
            type="date"
            value={dateValue}
            onChange={(event) => setDateValue(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tz-time" className={labelClass}>
            Time in source time zone
          </label>
          <input
            id="tz-time"
            type="time"
            value={timeValue}
            onChange={(event) => setTimeValue(event.target.value)}
            className={inputClass}
          />
        </div>
        <button
          type="button"
          onClick={useNow}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          Use current time
        </button>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {outcome.data && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Source
              </div>
              <div className="mt-1.5 font-mono text-base font-semibold text-[var(--text-primary)]">
                {outcome.data.sourceText}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                {sourceZone} · {formatUtcOffset(outcome.data.sourceOffset)}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent-primary)]">
                Converted
              </div>
              <div className="mt-1.5 font-mono text-base font-semibold text-[var(--text-primary)]">
                {outcome.data.targetText}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                {targetZone} · {formatUtcOffset(outcome.data.targetOffset)}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                UTC reference
              </div>
              <div className="mt-1.5 font-mono text-base font-semibold text-[var(--text-primary)]">
                {outcome.data.utcText}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Difference: {diffLabel}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--text-muted)]">
              Daylight saving rules for these zones are applied automatically by
              your browser&apos;s time zone database.
            </p>
            <ResultActions value={report} fileName="timezone-conversion.txt" />
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Countdown Timer                                                     */
/* ------------------------------------------------------------------ */

const COUNTDOWN_PRESETS = [
  { label: "1 min", hours: 0, minutes: 1, seconds: 0 },
  { label: "5 min", hours: 0, minutes: 5, seconds: 0 },
  { label: "10 min", hours: 0, minutes: 10, seconds: 0 },
  { label: "25 min", hours: 0, minutes: 25, seconds: 0 },
  { label: "1 hour", hours: 1, minutes: 0, seconds: 0 },
];

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function CountdownTimer() {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [remainingMs, setRemainingMs] = useState(5 * 60 * 1000);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  const configuredMs = ((hours * 3600 + minutes * 60 + seconds) * 1000) | 0;

  const applyConfig = (h: number, m: number, s: number) => {
    setRunning(false);
    setFinished(false);
    setHours(h);
    setMinutes(m);
    setSeconds(s);
    setRemainingMs((h * 3600 + m * 60 + s) * 1000);
  };

  useEffect(() => {
    if (!running) return;
    const endAt = Date.now() + remainingMs;
    const id = window.setInterval(() => {
      const left = endAt - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        setRunning(false);
        setFinished(true);
        window.clearInterval(id);
        return;
      }
      setRemainingMs(left);
    }, 100);
    return () => window.clearInterval(id);
    // remainingMs is intentionally read only when the run starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const display = splitCountdown(remainingMs);
  const total = configuredMs > 0 ? configuredMs : 1;
  const progress =
    finished || remainingMs <= 0
      ? 0
      : Math.max(0, Math.min(100, (remainingMs / total) * 100));

  const startOrPause = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (remainingMs <= 0 || finished) {
      if (configuredMs <= 0) return;
      setRemainingMs(configuredMs);
      setFinished(false);
    }
    setRunning(true);
  };

  const reset = () => {
    setRunning(false);
    setFinished(false);
    setRemainingMs(configuredMs);
  };

  const configLocked = running;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {COUNTDOWN_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyConfig(preset.hours, preset.minutes, preset.seconds)}
            disabled={running}
            className={chipClass}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { id: "countdown-hours", label: "Hours", value: hours, set: setHours, max: 99 },
          { id: "countdown-minutes", label: "Minutes", value: minutes, set: setMinutes, max: 59 },
          { id: "countdown-seconds", label: "Seconds", value: seconds, set: setSeconds, max: 59 },
        ].map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label htmlFor={field.id} className={labelClass}>
              {field.label}
            </label>
            <input
              id={field.id}
              type="number"
              min={0}
              max={field.max}
              value={field.value}
              disabled={configLocked}
              onChange={(event) => {
                const next = clampInt(Number(event.target.value), 0, field.max);
                if (field.id === "countdown-hours") applyConfig(next, minutes, seconds);
                else if (field.id === "countdown-minutes") applyConfig(hours, next, seconds);
                else applyConfig(hours, minutes, next);
              }}
              className={`${inputClass} disabled:opacity-50`}
            />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 text-center">
        <div
          role="timer"
          aria-live="off"
          className="font-mono text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-6xl"
        >
          {String(display.days * 24 + display.hours).padStart(2, "0")}:
          {String(display.minutes).padStart(2, "0")}:
          {String(display.seconds).padStart(2, "0")}
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]" role="status" aria-live="polite">
          {finished
            ? "Time is up!"
            : running
              ? "Counting down…"
              : remainingMs <= 0
                ? "Set a duration and press Start."
                : "Ready when you are."}
        </p>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card-hover)]">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={startOrPause}
          disabled={!running && configuredMs <= 0 && remainingMs <= 0}
          className={primaryButton}
        >
          {running ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {running ? "Pause" : remainingMs > 0 && !finished && remainingMs < configuredMs ? "Resume" : "Start"}
        </button>
        <button type="button" onClick={reset} disabled={configuredMs <= 0} className={secondaryButton}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        The timer runs entirely in this browser tab. Keep the tab open while it
        counts down.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stopwatch                                                           */
/* ------------------------------------------------------------------ */

interface Lap {
  index: number;
  split: number;
  total: number;
}

export function Stopwatch() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<Lap[]>([]);
  const baseRef = useRef(0);
  const startRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed(baseRef.current + (performance.now() - startRef.current));
    }, 31);
    return () => window.clearInterval(id);
  }, [running]);

  const start = () => {
    baseRef.current = elapsed;
    startRef.current = performance.now();
    setRunning(true);
  };

  const pause = () => {
    const next = baseRef.current + (performance.now() - startRef.current);
    setElapsed(next);
    setRunning(false);
  };

  const reset = () => {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
    baseRef.current = 0;
  };

  const lap = () => {
    const current = running
      ? baseRef.current + (performance.now() - startRef.current)
      : elapsed;
    if (current <= 0) return;
    setLaps((prev) => {
      const previousTotal = prev.length > 0 ? prev[0].total : 0;
      return [
        {
          index: prev.length + 1,
          split: current - previousTotal,
          total: current,
        },
        ...prev,
      ];
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 text-center">
        <div
          role="timer"
          className="font-mono text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-6xl"
        >
          {formatClock(elapsed)}
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {running ? "Running" : elapsed > 0 ? "Paused" : "Ready"} · hundredths of a second
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {running ? (
          <button type="button" onClick={pause} className={primaryButton}>
            <Pause className="h-4 w-4" aria-hidden="true" />
            Pause
          </button>
        ) : (
          <button type="button" onClick={start} className={primaryButton}>
            <Play className="h-4 w-4" aria-hidden="true" />
            {elapsed > 0 ? "Resume" : "Start"}
          </button>
        )}
        <button
          type="button"
          onClick={lap}
          disabled={!running && elapsed <= 0}
          className={secondaryButton}
        >
          Lap
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={elapsed <= 0 && laps.length === 0 && !running}
          className={secondaryButton}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
      </div>

      {laps.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <div className="grid grid-cols-3 border-b border-[var(--border-subtle)] px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            <span>Lap</span>
            <span className="text-right">Split</span>
            <span className="text-right">Total</span>
          </div>
          <ul className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto">
            {laps.map((item) => (
              <li
                key={item.index}
                className="grid grid-cols-3 px-4 py-2 font-mono text-xs text-[var(--text-primary)]"
              >
                <span className="text-[var(--text-secondary)]">#{item.index}</span>
                <span className="text-right">{formatClock(item.split)}</span>
                <span className="text-right">{formatClock(item.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pomodoro Timer                                                      */
/* ------------------------------------------------------------------ */

type PomodoroMode = "focus" | "short" | "long";

const POMODORO_META: Record<
  PomodoroMode,
  { label: string; shortLabel: string; description: string }
> = {
  focus: {
    label: "Focus",
    shortLabel: "Focus",
    description: "Deep work sprint — stay on one task until the bell.",
  },
  short: {
    label: "Short break",
    shortLabel: "Short break",
    description: "Step away, stretch and refill your water.",
  },
  long: {
    label: "Long break",
    shortLabel: "Long break",
    description: "A longer reset after four focus sessions.",
  },
};

export function PomodoroTimer() {
  const [durations, setDurations] = useState({ focus: 25, short: 5, long: 15 });
  const [mode, setMode] = useState<PomodoroMode>("focus");
  const [remainingMs, setRemainingMs] = useState(25 * 60 * 1000);
  const [running, setRunning] = useState(false);
  const [completedFocus, setCompletedFocus] = useState(0);
  const [task, setTask] = useState("");

  const finishSession = useCallback(() => {
    setRunning(false);
    if (mode === "focus") {
      const nextCount = completedFocus + 1;
      const nextMode: PomodoroMode = nextCount % 4 === 0 ? "long" : "short";
      setCompletedFocus(nextCount);
      setMode(nextMode);
      setRemainingMs(durations[nextMode] * 60 * 1000);
    } else {
      setMode("focus");
      setRemainingMs(durations.focus * 60 * 1000);
    }
  }, [completedFocus, durations, mode]);

  useEffect(() => {
    if (!running) return;
    const endAt = Date.now() + remainingMs;
    const id = window.setInterval(() => {
      const left = endAt - Date.now();
      if (left <= 0) {
        window.clearInterval(id);
        finishSession();
        return;
      }
      setRemainingMs(left);
    }, 100);
    return () => window.clearInterval(id);
    // remainingMs is captured when a run starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, finishSession]);

  const totalMs = durations[mode] * 60 * 1000;
  const display = splitCountdown(remainingMs);
  const progress =
    totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;

  const selectMode = (next: PomodoroMode) => {
    if (next === mode) return;
    setRunning(false);
    setMode(next);
    setRemainingMs(durations[next] * 60 * 1000);
  };

  const startOrPause = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (remainingMs <= 0) {
      setRemainingMs(totalMs);
    }
    setRunning(true);
  };

  const reset = () => {
    setRunning(false);
    setRemainingMs(totalMs);
  };

  const skip = () => {
    setRunning(false);
    if (mode === "focus") {
      const nextCount = completedFocus;
      const nextMode: PomodoroMode =
        (nextCount + 1) % 4 === 0 ? "long" : "short";
      setMode(nextMode);
      setRemainingMs(durations[nextMode] * 60 * 1000);
    } else {
      setMode("focus");
      setRemainingMs(durations.focus * 60 * 1000);
    }
  };

  const updateDuration = (key: PomodoroMode, value: number) => {
    const minutes = clampInt(value, 1, 120);
    const next = { ...durations, [key]: minutes };
    setDurations(next);
    if (key === mode && !running) {
      setRemainingMs(minutes * 60 * 1000);
    }
  };

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Timer mode"
        className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
      >
        {(Object.keys(POMODORO_META) as PomodoroMode[]).map((item) => (
          <button
            key={item}
            type="button"
            disabled={running}
            onClick={() => selectMode(item)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
              mode === item
                ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {POMODORO_META[item].label}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="pomodoro-task" className={labelClass}>
          What are you working on? (optional)
        </label>
        <input
          id="pomodoro-task"
          value={task}
          onChange={(event) => setTask(event.target.value)}
          placeholder="Write the report, study chapter 4, review pull requests…"
          className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
          {POMODORO_META[mode].label}
        </div>
        <div
          role="timer"
          className="mt-2 font-mono text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-6xl"
        >
          {String(display.hours * 60 + display.minutes).padStart(2, "0")}:
          {String(display.seconds).padStart(2, "0")}
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {task.trim() ? task.trim() : POMODORO_META[mode].description}
        </p>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card-hover)]">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          Focus sessions completed: {completedFocus} · Next long break after{" "}
          {4 - (completedFocus % 4) === 4 ? 4 : 4 - (completedFocus % 4)} more focus
          {4 - (completedFocus % 4) === 1 ? " session" : " sessions"}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={startOrPause} className={primaryButton}>
          {running ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {running ? "Pause" : "Start"}
        </button>
        <button type="button" onClick={reset} className={secondaryButton}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
        <button type="button" onClick={skip} className={secondaryButton}>
          <SkipForward className="h-4 w-4" aria-hidden="true" />
          Skip
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(POMODORO_META) as PomodoroMode[]).map((item) => (
          <div key={item} className="space-y-1.5">
            <label htmlFor={`pomodoro-${item}-minutes`} className={labelClass}>
              {POMODORO_META[item].label} minutes
            </label>
            <input
              id={`pomodoro-${item}-minutes`}
              type="number"
              min={1}
              max={120}
              value={durations[item]}
              disabled={running}
              onChange={(event) =>
                updateDuration(item, Number(event.target.value))
              }
              className={`${inputClass} disabled:opacity-50`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
