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

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function getZonedParts(
  date: Date,
  timeZone: string
): ZonedParts {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw new Error("Choose a valid time zone.");
  }
  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour") % 24,
    minute: read("minute"),
    second: read("second"),
  };
}

export function zonedWallTimeToUtc(
  dateValue: string,
  timeValue: string,
  timeZone: string
): Date {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue.trim());
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeValue.trim());
  if (!dateMatch || !timeMatch) {
    throw new Error("Enter a valid date and time.");
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = Number(timeMatch[3] ?? "0");
  if (hour > 23 || minute > 59 || second > 59) {
    throw new Error("Enter a valid time between 00:00 and 23:59.");
  }
  const wallUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  if (Number.isNaN(wallUtc)) {
    throw new Error("Enter a valid date.");
  }

  let guess = wallUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = getZonedParts(new Date(guess), timeZone);
    const observed = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    const diff = wallUtc - observed;
    if (diff === 0) break;
    guess += diff;
  }
  return new Date(guess);
}

export function getUtcOffsetMinutes(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  return Math.round((asUtc - date.getTime()) / 60000);
}

export function formatUtcOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const absolute = Math.abs(minutes);
  const hours = Math.floor(absolute / 60);
  const mins = absolute % 60;
  return `UTC${sign}${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function formatDateTimeInZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  } catch {
    throw new Error("Choose a valid time zone.");
  }
}
