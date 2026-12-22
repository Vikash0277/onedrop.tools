export interface DateRangeResult {
  totalDays: number;
  weeks: number;
  extraDays: number;
  weekdays: number;
  hours: number;
  minutes: number;
}

export function parseDateOnly(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    throw new Error("Choose a valid date.");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error("Choose a valid calendar date.");
  }
  return date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysBetweenDates(
  startValue: string,
  endValue: string,
  includeEndDate = false
): DateRangeResult {
  const start = parseDateOnly(startValue);
  const end = parseDateOnly(endValue);
  if (end.getTime() < start.getTime()) {
    throw new Error("End date must be on or after the start date.");
  }

  const calendarDays = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  const totalDays = calendarDays + (includeEndDate ? 1 : 0);

  let weekdays = 0;
  const cursor = new Date(start.getTime());
  const limit = includeEndDate ? end.getTime() : end.getTime() - DAY_MS;
  while (cursor.getTime() <= limit) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) weekdays += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    totalDays,
    weeks: Math.floor(totalDays / 7),
    extraDays: totalDays % 7,
    weekdays,
    hours: totalDays * 24,
    minutes: totalDays * 24 * 60,
  };
}

export function formatClock(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const centiseconds = Math.floor((safe % 1000) / 10);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(seconds).padStart(2, "0")}.${String(centiseconds).padStart(2, "0")}`;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  finished: boolean;
}

export function splitCountdown(msRemaining: number): CountdownParts {
  const clamped = Math.max(0, Math.floor(msRemaining / 1000));
  return {
    days: Math.floor(clamped / 86400),
    hours: Math.floor((clamped % 86400) / 3600),
    minutes: Math.floor((clamped % 3600) / 60),
    seconds: clamped % 60,
    totalSeconds: clamped,
    finished: clamped === 0,
  };
}
