"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Pause, Play, RotateCcw } from "lucide-react";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  anniversaryInfo,
  birthdayCountdown,
  calculateHoursBetween,
  dateToDayInfo,
  gregorianToHijri,
  gregorianToJulianCalendar,
  hijriToGregorian,
  isLeapYear,
  julianCalendarToGregorian,
  militaryToTwelveHour,
  twelveHourToMilitary,
} from "@/lib/engines/phase30";
import {
  moonPhase,
  retirementDate,
  subtractDaysFromDate,
  sunriseSunset,
  timeCardTotals,
  timeDurationBetween,
  zodiacSign,
} from "@/lib/engines/phase31";
import { addDaysIso } from "@/lib/engines/phase32";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function tool(slug: string, config: FormToolConfig) {
  return <ConfigFormTool slug={slug} config={config} />;
}

function playBeep(times = 1) {
  try {
    const AudioCtor = window.AudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    for (let index = 0; index < times; index += 1) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + index * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + index * 0.45 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + index * 0.45 + 0.35);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(ctx.currentTime + index * 0.45);
      oscillator.stop(ctx.currentTime + index * 0.45 + 0.38);
    }
    window.setTimeout(() => void ctx.close(), times * 500 + 300);
  } catch {
    // Audio playback can be blocked until the user interacts; the visual alert still works.
  }
}

/* ── Phase 30 date and time tools ───────────────────────────────────────── */

export function AlarmClockOnline() {
  const [alarmTime, setAlarmTime] = useState("07:00");
  const [enabled, setEnabled] = useState(false);
  const [now, setNow] = useState<string>("");
  const [ringing, setRinging] = useState(false);
  const [lastTriggered, setLastTriggered] = useState("");

  useEffect(() => {
    const update = () => {
      const date = new Date();
      setNow(`${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!enabled || ringing || !now || now.slice(0, 5) !== alarmTime || lastTriggered === `${new Date().toDateString()}-${alarmTime}`) return;
    queueMicrotask(() => {
      setRinging(true);
      setLastTriggered(`${new Date().toDateString()}-${alarmTime}`);
      playBeep(3);
    });
  }, [alarmTime, enabled, lastTriggered, now, ringing]);

  return (
    <div className="space-y-4">
      <div className={`${cardClass} text-center`}>
        <p className={labelClass}>Current time</p>
        <p className="mt-1 font-mono text-4xl font-semibold text-[var(--text-primary)]">{now || "--:--:--"}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="alarm-time" className={labelClass}>Alarm time (24-hour)</label>
          <input id="alarm-time" type="time" value={alarmTime} onChange={(e) => setAlarmTime(e.target.value)} className={inputClass} />
        </div>
        <button type="button" onClick={() => { setEnabled((value) => !value); setRinging(false); }} className={enabled ? secondaryButton : primaryButton}>
          <Bell className="size-4" aria-hidden="true" /> {enabled ? "Disable alarm" : "Set alarm"}
        </button>
        <button type="button" onClick={() => { setRinging(false); setEnabled(false); }} className={secondaryButton}>
          <RotateCcw className="size-4" aria-hidden="true" /> Reset
        </button>
      </div>
      {enabled && <p className="text-sm text-[var(--text-secondary)]">Alarm is active for {alarmTime}. Keep this tab open; the alert runs entirely on this device.</p>}
      {ringing && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-4 py-3 text-sm font-medium text-[var(--text-primary)]">
          <span>Alarm ringing for {alarmTime}.</span>
          <button type="button" onClick={() => setRinging(false)} className={primaryButton}>Stop alarm</button>
        </div>
      )}
    </div>
  );
}

export function AnniversaryCalculator() {
  return tool("anniversary-calculator", {
    fields: [
      { id: "start", label: "Start date", type: "date", defaultValue: "2020-02-14" },
      { id: "reference", label: "Reference date", type: "date", defaultValue: "2026-01-01" },
    ],
    live: true,
    outputLabel: "Anniversary summary",
    fileName: "anniversary.txt",
    run: (v) => {
      const result = anniversaryInfo(v.start, v.reference);
      return [
        `Start date: ${result.start}`,
        `Reference date: ${result.reference}`,
        `Elapsed: ${result.years} years, ${result.months} months, ${result.days} days`,
        `Total days: ${result.totalDays}`,
        `Next anniversary: ${result.nextAnniversary} (${result.nextMilestone} years)`,
        `Days until next anniversary: ${result.daysUntilNext}`,
      ].join("\n");
    },
  });
}

export function BirthdayCountdownTimer() {
  const [birth, setBirth] = useState("2000-01-01");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    queueMicrotask(() => setNow(new Date()));
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const outcome = useMemo(() => {
    if (!now) return { data: null, error: null as string | null };
    try {
      return { data: birthdayCountdown(birth, now), error: null as string | null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : "Enter a valid birth date." };
    }
  }, [birth, now]);

  const targetMs = outcome.data
    ? (() => {
        const [y, m, d] = outcome.data.nextBirthday.split("-").map(Number);
        return Date.UTC(y, m - 1, d, 0, 0, 0) - (now?.getTime() ?? 0);
      })()
    : 0;
  const days = Math.max(0, Math.floor(targetMs / 86400000));
  const hours = Math.max(0, Math.floor((targetMs % 86400000) / 3600000));
  const minutes = Math.max(0, Math.floor((targetMs % 3600000) / 60000));
  const seconds = Math.max(0, Math.floor((targetMs % 60000) / 1000));

  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-1.5">
        <label htmlFor="birthday-date" className={labelClass}>Birth date</label>
        <input id="birthday-date" type="date" value={birth} onChange={(e) => setBirth(e.target.value)} className={inputClass} />
      </div>
      {outcome.error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">{outcome.error}</div>}
      {outcome.data && (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[["Days", days], ["Hours", hours], ["Minutes", minutes], ["Seconds", seconds]].map(([label, value]) => (
              <div key={label} className={cardClass}>
                <div className="text-xs text-[var(--text-muted)]">{label}</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{String(value).padStart(2, "0")}</div>
              </div>
            ))}
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            {outcome.data.isToday
              ? `Happy birthday! You turn ${outcome.data.turningAge} today.`
              : `Next birthday: ${outcome.data.weekday}, ${outcome.data.nextBirthday} — turning ${outcome.data.turningAge} in ${outcome.data.daysRemaining} day${outcome.data.daysRemaining === 1 ? "" : "s"}.`}
          </p>
        </>
      )}
      {!now && <p className="text-sm text-[var(--text-muted)]">Starting countdown…</p>}
    </div>
  );
}

export function DateToDayConverter() {
  return tool("date-to-day-converter", {
    fields: [{ id: "date", label: "Date", type: "date", defaultValue: "2025-01-01" }],
    live: true,
    outputLabel: "Day and calendar details",
    fileName: "date-day.txt",
    run: (v) => {
      const info = dateToDayInfo(v.date);
      return [
        `Date: ${info.longDate}`,
        `Weekday: ${info.weekday}`,
        `ISO date: ${info.iso}`,
        `Day of year: ${info.dayOfYear}`,
        `Week number (simple): ${info.weekNumber}`,
        `Quarter: Q${info.quarter}`,
        `Days in month: ${info.daysInMonth}`,
        `Leap year: ${info.isLeapYear ? "Yes" : "No"}`,
      ].join("\n");
    },
  });
}

export function DayOfWeekCalculator() {
  return tool("day-of-week-calculator", {
    fields: [{ id: "date", label: "Date", type: "date", defaultValue: "2026-03-01" }],
    live: true,
    outputLabel: "Day of the week",
    fileName: "day-of-week.txt",
    run: (v) => {
      const info = dateToDayInfo(v.date);
      return `${info.longDate}\nWeekday: ${info.weekday}\nDay of year: ${info.dayOfYear}\nQuarter: Q${info.quarter}`;
    },
  });
}

export function HijriDateConverter() {
  return tool("hijri-date-converter", {
    fields: [
      { id: "mode", label: "Conversion direction", type: "select", defaultValue: "gregorian", options: [{ value: "gregorian", label: "Gregorian to Hijri" }, { value: "hijri", label: "Hijri to Gregorian" }] },
      { id: "date", label: "Gregorian date", type: "date", defaultValue: "2025-03-01" },
      { id: "year", label: "Hijri year", type: "number", defaultValue: "1446" },
      { id: "month", label: "Hijri month (1–12)", type: "number", defaultValue: "9", min: 1, max: 12 },
      { id: "day", label: "Hijri day (1–30)", type: "number", defaultValue: "1", min: 1, max: 30 },
    ],
    live: true,
    outputLabel: "Converted date",
    fileName: "hijri-date.txt",
    submitLabel: "Convert date",
    run: (v) => {
      if (v.mode === "hijri") {
        const result = hijriToGregorian(Number(v.year), Number(v.month), Number(v.day));
        return `Hijri: ${result.hijriFormatted}\nGregorian: ${result.iso} (${result.formatted})\nNote: Hijri month starts can vary by one day with local moon sighting.`;
      }
      const result = gregorianToHijri(v.date);
      return `Gregorian: ${v.date}\nHijri: ${result.formatted}\nHijri numeric: ${result.year}-${String(result.month).padStart(2, "0")}-${String(result.day).padStart(2, "0")}\nNote: Umm al-Qura calendar estimate; local moon sighting may differ by a day.`;
    },
  });
}

export function HoursCalculator() {
  return tool("hours-calculator", {
    fields: [
      { id: "start", label: "Start time (HH:MM)", type: "text", defaultValue: "09:00", placeholder: "09:00" },
      { id: "end", label: "End time (HH:MM)", type: "text", defaultValue: "17:30", placeholder: "17:30" },
      { id: "breakMinutes", label: "Unpaid break (minutes)", type: "number", defaultValue: "30", min: 0 },
    ],
    live: true,
    outputLabel: "Hours worked",
    fileName: "hours.txt",
    run: (v) => {
      const result = calculateHoursBetween(v.start, v.end, Number(v.breakMinutes));
      return [
        `Start: ${v.start}`,
        `End: ${v.end}`,
        `Break: ${v.breakMinutes} minutes`,
        `Worked: ${result.formatted} (${result.workedMinutes} minutes)`,
        `Decimal hours: ${result.decimalHours.toFixed(2)}`,
        result.overnight ? "The end time is on the next day." : "Same-day shift.",
      ].join("\n");
    },
  });
}

export function JulianDateConverter() {
  return tool("julian-date-converter", {
    fields: [
      { id: "mode", label: "Conversion direction", type: "select", defaultValue: "gregorian", options: [{ value: "gregorian", label: "Gregorian to Julian calendar" }, { value: "julian", label: "Julian calendar to Gregorian" }] },
      { id: "date", label: "Date (YYYY-MM-DD)", type: "date", defaultValue: "2000-01-01" },
    ],
    live: true,
    outputLabel: "Julian conversion",
    fileName: "julian-date.txt",
    run: (v) => {
      const result = v.mode === "julian" ? julianCalendarToGregorian(v.date) : gregorianToJulianCalendar(v.date);
      return [
        v.mode === "julian" ? `Julian calendar date: ${v.date}` : `Gregorian date: ${v.date}`,
        v.mode === "julian" ? `Gregorian date: ${result.iso} (${result.formatted})` : `Julian calendar date: ${result.iso} (${result.formatted})`,
        `Julian Day Number: ${result.julianDayNumber}`,
      ].join("\n");
    },
  });
}

export function LeapYearChecker() {
  return tool("leap-year-checker", {
    fields: [{ id: "year", label: "Year", type: "number", defaultValue: "2024", min: 1, max: 9999 }],
    live: true,
    outputLabel: "Leap year result",
    fileName: "leap-year.txt",
    run: (v) => {
      const year = Number(v.year);
      const leap = isLeapYear(year);
      const before = year - 1;
      const after = year + (leap ? 1 : 0);
      return [
        `${year} is ${leap ? "a leap year" : "not a leap year"}.`,
        `February ${year} has ${leap ? 29 : 28} days.`,
        `Previous leap year: ${year - ((year % 4) || 4)}`,
        `Next leap year: ${after + ((4 - (after % 4)) % 4 === 0 ? 0 : 4 - (after % 4))}`,
        "Rule: divisible by 4, except centuries not divisible by 400.",
        `Check previous year ${before}: ${isLeapYear(before) ? "leap" : "not leap"}.`,
      ].join("\n");
    },
  });
}

export function MilitaryTimeConverter() {
  return tool("military-time-converter", {
    fields: [
      { id: "mode", label: "Direction", type: "select", defaultValue: "to12", options: [{ value: "to12", label: "24-hour to 12-hour" }, { value: "to24", label: "12-hour to 24-hour" }] },
      { id: "time", label: "Time", type: "text", defaultValue: "14:30", placeholder: "14:30 or 2:30 PM" },
    ],
    live: true,
    outputLabel: "Converted time",
    fileName: "military-time.txt",
    run: (v) => (v.mode === "to24" ? twelveHourToMilitary(v.time) : militaryToTwelveHour(v.time)),
  });
}

/* ── Phase 31 date and time tools ───────────────────────────────────────── */

export function MoonPhaseCalculator() {
  return tool("moon-phase-calculator", {
    fields: [
      { id: "date", label: "Date", type: "date", defaultValue: "2025-03-14" },
      { id: "time", label: "UTC time (HH:MM)", type: "text", defaultValue: "12:00" },
    ],
    live: true,
    outputLabel: "Moon phase estimate",
    fileName: "moon-phase.txt",
    run: (v) => {
      const result = moonPhase(v.date, v.time);
      return [
        `Date (UTC): ${v.date} ${v.time}`,
        `Phase: ${result.phase}`,
        `Illumination: ${result.illumination}%`,
        `Lunar age: ${result.ageDays} days`,
        `Approx. days to next full moon: ${result.nextFullMoonDays}`,
      ].join("\n");
    },
  });
}

export function RetirementDateCalculator() {
  return tool("retirement-date-calculator", {
    fields: [
      { id: "birthDate", label: "Birth date", type: "date", defaultValue: "1990-06-15" },
      { id: "retirementAge", label: "Retirement age", type: "number", defaultValue: "60", min: 30, max: 90 },
      { id: "asOf", label: "As of date", type: "date", defaultValue: "2026-01-01" },
    ],
    live: true,
    outputLabel: "Retirement date",
    fileName: "retirement-date.txt",
    run: (v) => {
      const result = retirementDate({ birthDate: v.birthDate, retirementAge: Number(v.retirementAge), asOf: v.asOf });
      return [
        `Retirement date: ${result.retirementDate}`,
        `Formatted: ${result.formatted}`,
        `Current age on ${v.asOf}: ${result.currentAge}`,
        `Years remaining: ${result.yearsRemaining}`,
        `Days remaining: ${result.daysRemaining}`,
      ].join("\n");
    },
  });
}

export function SubtractDaysFromDateCalculator() {
  return tool("subtract-days-from-date-calculator", {
    fields: [
      { id: "date", label: "Start date", type: "date", defaultValue: "2025-03-01" },
      { id: "days", label: "Days to subtract", type: "number", defaultValue: "30", min: 0 },
    ],
    live: true,
    outputLabel: "Result date",
    fileName: "subtract-days.txt",
    run: (v) => {
      const result = subtractDaysFromDate(v.date, Number(v.days));
      return [
        `Start date: ${result.start}`,
        `Days subtracted: ${result.days}`,
        `Result date: ${result.result}`,
        `Formatted: ${result.formatted}`,
        `Weekday: ${result.weekday}`,
      ].join("\n");
    },
  });
}

export function SunriseSunsetOfflineTable() {
  return tool("sunrise-sunset-offline-table", {
    fields: [
      { id: "date", label: "Start date", type: "date", defaultValue: "2025-06-21" },
      { id: "latitude", label: "Latitude", type: "number", defaultValue: "28.6139", step: 0.0001, min: -90, max: 90 },
      { id: "longitude", label: "Longitude", type: "number", defaultValue: "77.2090", step: 0.0001, min: -180, max: 180 },
      { id: "timezoneOffsetHours", label: "Timezone offset (hours)", type: "number", defaultValue: "5.5", step: 0.5, min: -14, max: 14 },
    ],
    live: true,
    outputLabel: "Seven-day sunrise and sunset table",
    fileName: "sunrise-sunset.txt",
    run: (v) => {
      const rows = ["Date        Sunrise  Sunset   Day length  Solar noon"];
      for (let index = 0; index < 7; index += 1) {
        const date = addDaysIso(v.date, index);
        const result = sunriseSunset({
          date,
          latitude: Number(v.latitude),
          longitude: Number(v.longitude),
          timezoneOffsetHours: Number(v.timezoneOffsetHours),
        });
        const length = `${Math.floor(result.dayLengthMinutes / 60)}h ${result.dayLengthMinutes % 60}m`;
        rows.push(`${date}  ${result.sunrise.padEnd(7)}  ${result.sunset.padEnd(7)}  ${length.padEnd(10)}  ${result.solarNoon}${result.polar === "none" ? "" : ` (${result.polar})`}`);
      }
      return `${rows.join("\n")}\n\nOffline NOAA-style estimate for the given coordinates and fixed UTC offset.`;
    },
  });
}

export function TimeCardCalculator() {
  return tool("time-card-calculator", {
    fields: [
      { id: "mon", label: "Monday hours", type: "number", defaultValue: "8", min: 0, max: 24, step: 0.25 },
      { id: "tue", label: "Tuesday hours", type: "number", defaultValue: "8", min: 0, max: 24, step: 0.25 },
      { id: "wed", label: "Wednesday hours", type: "number", defaultValue: "8", min: 0, max: 24, step: 0.25 },
      { id: "thu", label: "Thursday hours", type: "number", defaultValue: "8", min: 0, max: 24, step: 0.25 },
      { id: "fri", label: "Friday hours", type: "number", defaultValue: "8", min: 0, max: 24, step: 0.25 },
      { id: "sat", label: "Saturday hours", type: "number", defaultValue: "0", min: 0, max: 24, step: 0.25 },
      { id: "sun", label: "Sunday hours", type: "number", defaultValue: "0", min: 0, max: 24, step: 0.25 },
      { id: "rate", label: "Hourly rate", type: "number", defaultValue: "500", min: 0, step: 10 },
      { id: "threshold", label: "Overtime after hours", type: "number", defaultValue: "40", min: 0, max: 168 },
      { id: "multiplier", label: "Overtime multiplier", type: "number", defaultValue: "1.5", min: 1, step: 0.1 },
    ],
    live: true,
    outputLabel: "Time card totals",
    fileName: "time-card.txt",
    run: (v) => {
      const result = timeCardTotals({
        days: [v.mon, v.tue, v.wed, v.thu, v.fri, v.sat, v.sun].map(Number),
        hourlyRate: Number(v.rate),
        overtimeThreshold: Number(v.threshold),
        overtimeMultiplier: Number(v.multiplier),
      });
      return [
        `Total hours: ${result.totalHours}`,
        `Regular hours: ${result.regularHours}`,
        `Overtime hours: ${result.overtimeHours}`,
        `Regular pay: ${result.regularPay.toFixed(2)}`,
        `Overtime pay: ${result.overtimePay.toFixed(2)}`,
        `Total pay: ${result.totalPay.toFixed(2)}`,
      ].join("\n");
    },
  });
}

export function TimeDurationCalculator() {
  return tool("time-duration-calculator", {
    fields: [
      { id: "start", label: "Start time (HH:MM:SS)", type: "text", defaultValue: "09:30:00" },
      { id: "end", label: "End time (HH:MM:SS)", type: "text", defaultValue: "17:45:30" },
    ],
    live: true,
    outputLabel: "Time duration",
    fileName: "time-duration.txt",
    run: (v) => {
      const result = timeDurationBetween(v.start, v.end);
      return [
        `Start: ${v.start}`,
        `End: ${v.end}`,
        `Duration: ${result.formatted}`,
        `Hours: ${result.hours.toFixed(4)}`,
        `Minutes: ${result.minutes.toFixed(2)}`,
        `Seconds: ${result.seconds}`,
        result.overnight ? "The end time is on the next day." : "Same day.",
      ].join("\n");
    },
  });
}

export function TimerOnline() {
  const [minutes, setMinutes] = useState("5");
  const [seconds, setSeconds] = useState("0");
  const [remainingMs, setRemainingMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const endAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (endAtRef.current === null) return;
      const left = endAtRef.current - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        setRunning(false);
        setFinished(true);
        playBeep(2);
      } else {
        setRemainingMs(left);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [running]);

  const displayTotal = running || remainingMs > 0 ? remainingMs : (Number(minutes) * 60 + Number(seconds)) * 1000;
  const safeTotal = Math.max(0, Math.floor(displayTotal / 1000));
  const display = `${String(Math.floor(safeTotal / 60)).padStart(2, "0")}:${String(safeTotal % 60).padStart(2, "0")}`;

  const start = () => {
    const total = Math.max(1, (Number(minutes) || 0) * 60 + (Number(seconds) || 0)) * 1000;
    const base = remainingMs > 0 && !finished ? remainingMs : total;
    endAtRef.current = Date.now() + base;
    setRemainingMs(base);
    setRunning(true);
    setFinished(false);
  };

  const pause = () => {
    setRunning(false);
    if (endAtRef.current !== null) setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
  };

  const reset = () => {
    setRunning(false);
    setFinished(false);
    setRemainingMs(0);
    endAtRef.current = null;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
        <div className={`font-mono text-5xl font-semibold ${finished ? "text-[var(--accent-primary)]" : "text-[var(--text-primary)]"}`}>{display}</div>
        <p className="text-sm text-[var(--text-secondary)]">{finished ? "Timer finished" : running ? "Counting down" : remainingMs > 0 ? "Paused" : "Ready"}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {!running ? (
            <button type="button" onClick={start} className={primaryButton}><Play className="size-4" aria-hidden="true" /> {remainingMs > 0 ? "Resume" : "Start"}</button>
          ) : (
            <button type="button" onClick={pause} className={secondaryButton}><Pause className="size-4" aria-hidden="true" /> Pause</button>
          )}
          <button type="button" onClick={reset} className={secondaryButton}><RotateCcw className="size-4" aria-hidden="true" /> Reset</button>
        </div>
      </div>
      <div className="grid max-w-md gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="timer-min" className={labelClass}>Minutes</label>
          <input id="timer-min" type="number" min={0} max={999} value={minutes} onChange={(e) => setMinutes(e.target.value)} className={inputClass} disabled={running} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="timer-sec" className={labelClass}>Seconds</label>
          <input id="timer-sec" type="number" min={0} max={59} value={seconds} onChange={(e) => setSeconds(e.target.value)} className={inputClass} disabled={running} />
        </div>
      </div>
    </div>
  );
}

export function UnixTimeNow() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const output = now === null
    ? ""
    : [
        `Unix seconds: ${Math.floor(now / 1000)}`,
        `Unix milliseconds: ${now}`,
        `ISO UTC: ${new Date(now).toISOString()}`,
        `Local time: ${new Date(now).toString()}`,
        `UTC offset: ${-new Date(now).getTimezoneOffset() / 60} hours`,
      ].join("\n");

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 text-center">
        <p className={labelClass}>Current Unix timestamp (seconds)</p>
        <p className="mt-1 font-mono text-4xl font-semibold text-[var(--text-primary)]">{now === null ? "—" : Math.floor(now / 1000)}</p>
        <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">{now === null ? "Loading local clock…" : new Date(now).toISOString()}</p>
      </div>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Clock details</span>
          <ResultActions value={output} fileName="unix-time.txt" />
        </div>
        <pre className="overflow-auto whitespace-pre-wrap rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-base text-[var(--text-primary)]">{output || "Reading your device clock…"}</pre>
      </div>
    </div>
  );
}

export function ZodiacSignFinder() {
  return tool("zodiac-sign-finder", {
    fields: [
      { id: "month", label: "Birth month (1–12)", type: "number", defaultValue: "3", min: 1, max: 12 },
      { id: "day", label: "Birth day", type: "number", defaultValue: "21", min: 1, max: 31 },
    ],
    live: true,
    outputLabel: "Zodiac sign",
    fileName: "zodiac-sign.txt",
    run: (v) => {
      const result = zodiacSign(Number(v.month), Number(v.day));
      return [
        `Sign: ${result.sign}`,
        `Symbol: ${result.symbol}`,
        `Element: ${result.element}`,
        `Season dates: ${result.dateRange}`,
      ].join("\n");
    },
  });
}
