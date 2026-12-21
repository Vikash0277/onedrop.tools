/* -------------------------------------------------------------------------- */
/* Diff                                                                       */
/* -------------------------------------------------------------------------- */

export type DiffRowType = "equal" | "added" | "removed";

export interface DiffRow {
  type: DiffRowType;
  text: string;
  oldLine: number | null;
  newLine: number | null;
}

function splitLines(text: string): string[] {
  if (text === "") return [];
  return text.replace(/\r\n/g, "\n").split("\n");
}

export function diffLines(
  oldText: string,
  newText: string
): DiffRow[] {
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);

  if (
    oldLines.length > 2000 ||
    newLines.length > 2000 ||
    oldLines.length * newLines.length > 4_000_000
  ) {
    throw new Error("These texts are too large for a line diff. Compare under 2,000 lines at a time.");
  }

  const rows = oldLines.length + 1;
  const cols = newLines.length + 1;
  const table: Uint32Array[] = Array.from(
    { length: rows },
    () => new Uint32Array(cols)
  );

  for (let i = oldLines.length - 1; i >= 0; i -= 1) {
    for (let j = newLines.length - 1; j >= 0; j -= 1) {
      table[i][j] =
        oldLines[i] === newLines[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const result: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < oldLines.length && j < newLines.length) {
    if (oldLines[i] === newLines[j]) {
      result.push({
        type: "equal",
        text: oldLines[i],
        oldLine: i + 1,
        newLine: j + 1,
      });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      result.push({
        type: "removed",
        text: oldLines[i],
        oldLine: i + 1,
        newLine: null,
      });
      i += 1;
    } else {
      result.push({
        type: "added",
        text: newLines[j],
        oldLine: null,
        newLine: j + 1,
      });
      j += 1;
    }
  }
  while (i < oldLines.length) {
    result.push({
      type: "removed",
      text: oldLines[i],
      oldLine: i + 1,
      newLine: null,
    });
    i += 1;
  }
  while (j < newLines.length) {
    result.push({
      type: "added",
      text: newLines[j],
      oldLine: null,
      newLine: j + 1,
    });
    j += 1;
  }

  return result;
}

export interface DiffSummary {
  added: number;
  removed: number;
  unchanged: number;
}

export function summarizeDiff(rows: readonly DiffRow[]): DiffSummary {
  return rows.reduce<DiffSummary>(
    (summary, row) => {
      if (row.type === "added") summary.added += 1;
      else if (row.type === "removed") summary.removed += 1;
      else summary.unchanged += 1;
      return summary;
    },
    { added: 0, removed: 0, unchanged: 0 }
  );
}

/* -------------------------------------------------------------------------- */
/* Regex                                                                      */
/* -------------------------------------------------------------------------- */

export interface RegexMatch {
  index: number;
  value: string;
  groups: (string | undefined)[];
}

export interface RegexRunResult {
  matches: RegexMatch[];
  truncated: boolean;
}

export function runRegex(
  pattern: string,
  flags: string,
  text: string,
  maxMatches = 500
): RegexRunResult {
  if (!pattern) throw new Error("Enter a regular expression pattern.");
  if (!text) return { matches: [], truncated: false };

  const cleanedFlags = Array.from(
    new Set(flags.trim().replace(/[^dgimsuvy]/g, "").split(""))
  ).join("");
  const withGlobal = cleanedFlags.includes("g")
    ? cleanedFlags
    : `${cleanedFlags}g`;

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, withGlobal);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid regular expression";
    throw new Error(`Invalid regular expression: ${message}`);
  }

  const matches: RegexMatch[] = [];
  let truncated = false;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    matches.push({
      index: match.index,
      value: match[0],
      groups: match.slice(1),
    });

    if (match[0] === "") {
      regex.lastIndex += 1;
    }

    if (matches.length >= maxMatches) {
      if (regex.exec(text) !== null) truncated = true;
      break;
    }
  }

  return { matches, truncated };
}

/* -------------------------------------------------------------------------- */
/* UUID                                                                       */
/* -------------------------------------------------------------------------- */

export function generateUuidV4(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  if (
    typeof globalThis.crypto === "undefined" ||
    typeof globalThis.crypto.getRandomValues !== "function"
  ) {
    throw new Error("This browser does not provide a secure random generator.");
  }

  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUuids(count: number, uppercase = false): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error("Choose between 1 and 100 UUIDs.");
  }
  return Array.from({ length: count }, () => {
    const value = generateUuidV4();
    return uppercase ? value.toUpperCase() : value;
  });
}

/* -------------------------------------------------------------------------- */
/* Cron                                                                       */
/* -------------------------------------------------------------------------- */

export type CronFrequency =
  | "every-minute"
  | "every-5-minutes"
  | "hourly"
  | "daily"
  | "weekdays"
  | "weekly"
  | "monthly";

export interface CronOptions {
  frequency: CronFrequency;
  hour: number;
  minute: number;
  weekday: number;
  dayOfMonth: number;
}

export function buildCronExpression(options: CronOptions): string {
  const { frequency, hour, minute, weekday, dayOfMonth } = options;
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error("Hour must be between 0 and 23.");
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new Error("Minute must be between 0 and 59.");
  }
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    throw new Error("Weekday must be between 0 and 6.");
  }
  if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
    throw new Error("Day of month must be between 1 and 31.");
  }

  switch (frequency) {
    case "every-minute":
      return "* * * * *";
    case "every-5-minutes":
      return "*/5 * * * *";
    case "hourly":
      return `${minute} * * * *`;
    case "daily":
      return `${minute} ${hour} * * *`;
    case "weekdays":
      return `${minute} ${hour} * * 1-5`;
    case "weekly":
      return `${minute} ${hour} * * ${weekday}`;
    case "monthly":
      return `${minute} ${hour} ${dayOfMonth} * *`;
  }
}

export function describeCron(options: CronOptions): string {
  const { frequency, hour, minute, weekday, dayOfMonth } = options;
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  switch (frequency) {
    case "every-minute":
      return "Runs every minute.";
    case "every-5-minutes":
      return "Runs every 5 minutes.";
    case "hourly":
      return `Runs once an hour at minute ${minute}.`;
    case "daily":
      return `Runs every day at ${time}.`;
    case "weekdays":
      return `Runs Monday to Friday at ${time}.`;
    case "weekly":
      return `Runs every ${days[weekday] ?? "Sunday"} at ${time}.`;
    case "monthly":
      return `Runs on day ${dayOfMonth} of every month at ${time}.`;
  }
}
