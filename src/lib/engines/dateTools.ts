import { parseDateOnly } from "./timeTools";

const DAY_MS = 24 * 60 * 60 * 1000;

const longDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatIso(date: Date): string {
  const year = date.getUTCFullYear();
  if (year < 1000 || year > 9999) {
    throw new Error("The resulting date is outside the supported range.");
  }
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface DaysBetweenResult {
  start: string;
  end: string;
  includeEndDate: boolean;
  calendarDays: number;
  totalDays: number;
  weeks: number;
  extraDays: number;
  weekdays: number;
  weekendDays: number;
  startFormatted: string;
  endFormatted: string;
}

export function calculateDaysBetween(
  startValue: string,
  endValue: string,
  includeEndDate = false
): DaysBetweenResult {
  const start = parseDateOnly(startValue);
  const end = parseDateOnly(endValue);
  if (end.getTime() < start.getTime()) {
    throw new Error("The end date must be on or after the start date.");
  }

  const calendarDays = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  const totalDays = calendarDays + (includeEndDate ? 1 : 0);

  let weekdays = 0;
  let weekendDays = 0;
  const cursor = new Date(start.getTime());
  const lastIncluded = includeEndDate
    ? end.getTime()
    : end.getTime() - DAY_MS;

  while (cursor.getTime() <= lastIncluded) {
    const day = cursor.getUTCDay();
    if (day === 0 || day === 6) weekendDays += 1;
    else weekdays += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    start: startValue,
    end: endValue,
    includeEndDate,
    calendarDays,
    totalDays,
    weeks: Math.floor(totalDays / 7),
    extraDays: totalDays % 7,
    weekdays,
    weekendDays,
    startFormatted: shortDateFormatter.format(start),
    endFormatted: shortDateFormatter.format(end),
  };
}

export interface AddDaysResult {
  startDate: string;
  days: number;
  resultDate: string;
  formatted: string;
  weekday: string;
  isWeekend: boolean;
}

export function addDaysToDate(startValue: string, days: number): AddDaysResult {
  const start = parseDateOnly(startValue);
  if (!Number.isFinite(days) || !Number.isInteger(days)) {
    throw new Error("Enter a whole number of days.");
  }
  if (Math.abs(days) > 1000000) {
    throw new Error("Keep the number of days between -1,000,000 and 1,000,000.");
  }
  const result = new Date(start.getTime() + days * DAY_MS);
  const iso = formatIso(result);
  const weekday = result.getUTCDay();

  return {
    startDate: startValue,
    days,
    resultDate: iso,
    formatted: longDateFormatter.format(result),
    weekday: longDateFormatter.format(result).split(",")[0],
    isWeekend: weekday === 0 || weekday === 6,
  };
}

export function formatMonthLabel(monthValue: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue.trim());
  if (!match) return monthValue;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return monthValue;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function currentMonthValue(): string {
  return new Date().toISOString().slice(0, 7);
}
