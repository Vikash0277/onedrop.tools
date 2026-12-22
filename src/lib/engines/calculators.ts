export type PercentageMode = "of" | "ratio" | "change";

export interface PercentageResult {
  value: number;
  formula: string;
  explanation: string;
}

export function calculatePercentage(
  mode: PercentageMode,
  first: number,
  second: number
): PercentageResult {
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    throw new Error("Enter valid numbers.");
  }
  if (mode === "of") {
    const raw = (first / 100) * second;
    const result = Number(raw.toPrecision(12));
    return {
      value: result,
      formula: `${first}% × ${second}`,
      explanation: `${first}% of ${second} is ${formatResult(result)}.`,
    };
  }
  if (mode === "ratio") {
    if (second === 0) throw new Error("The whole value cannot be zero.");
    const result = Number(((first / second) * 100).toPrecision(12));
    return {
      value: result,
      formula: `(${first} ÷ ${second}) × 100`,
      explanation: `${first} is ${formatResult(result)}% of ${second}.`,
    };
  }
  const result = Number((second * (1 + first / 100)).toPrecision(12));
  return {
    value: result,
    formula: `${second} ${first >= 0 ? "+" : "−"} ${Math.abs(first)}%`,
    explanation: `${second} ${first >= 0 ? "increased" : "decreased"} by ${Math.abs(
      first
    )}% is ${formatResult(result)}.`,
  };
}

export function formatResult(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    maximumFractionDigits: maxDecimals,
    minimumFractionDigits: 0,
  });
}

export interface PercentageChangeResult {
  change: number;
  percent: number;
  direction: "increase" | "decrease" | "none";
}

export function percentageChange(oldValue: number, newValue: number): PercentageChangeResult {
  if (!Number.isFinite(oldValue) || !Number.isFinite(newValue)) {
    throw new Error("Enter valid numbers.");
  }
  if (oldValue === 0) {
    throw new Error("The original value cannot be zero.");
  }
  const change = newValue - oldValue;
  const percent = (change / Math.abs(oldValue)) * 100;
  return {
    change,
    percent,
    direction: change > 0 ? "increase" : change < 0 ? "decrease" : "none",
  };
}

export function parseNumberList(input: string): number[] {
  const parts = input
    .split(/[\s,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Enter at least one number.");
  const values = parts.map((part) => Number(part));
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error("Use numbers separated by commas, spaces or new lines.");
  }
  return values;
}

export interface StatisticsResult {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: number[];
  min: number;
  max: number;
  range: number;
}

export function calculateStatistics(values: number[]): StatisticsResult {
  if (values.length === 0) throw new Error("Enter at least one number.");
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error("All values must be finite numbers.");
  }
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((total, value) => total + value, 0);
  const mean = sum / values.length;
  const middle = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];

  const counts = new Map<number, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const highestCount = Math.max(...counts.values());
  const mode =
    highestCount > 1
      ? [...counts.entries()]
          .filter(([, count]) => count === highestCount)
          .map(([value]) => value)
          .sort((a, b) => a - b)
      : [];

  return {
    count: values.length,
    sum,
    mean,
    median,
    mode,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    range: sorted[sorted.length - 1] - sorted[0],
  };
}

export interface DiscountResult {
  originalPrice: number;
  discountPercent: number;
  savings: number;
  finalPrice: number;
}

export function calculateDiscount(price: number, discountPercent: number): DiscountResult {
  if (!Number.isFinite(price) || price < 0) throw new Error("Enter a valid price.");
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new Error("Discount must be between 0 and 100 percent.");
  }
  const savings = price * (discountPercent / 100);
  return {
    originalPrice: price,
    discountPercent,
    savings,
    finalPrice: price - savings,
  };
}

export interface TipResult {
  bill: number;
  tipPercent: number;
  people: number;
  tip: number;
  total: number;
  perPerson: number;
}

export function calculateTip(
  bill: number,
  tipPercent: number,
  people: number
): TipResult {
  if (!Number.isFinite(bill) || bill < 0) throw new Error("Enter a valid bill amount.");
  if (!Number.isFinite(tipPercent) || tipPercent < 0) {
    throw new Error("Tip percentage cannot be negative.");
  }
  if (!Number.isInteger(people) || people < 1) {
    throw new Error("Number of people must be a whole number of at least 1.");
  }
  const tip = bill * (tipPercent / 100);
  const total = bill + tip;
  return {
    bill,
    tipPercent,
    people,
    tip,
    total,
    perPerson: total / people,
  };
}

export interface BmiResult {
  bmi: number;
  category: "Underweight" | "Healthy weight" | "Overweight" | "Obesity";
}

export function calculateBmi(weightKg: number, heightCm: number): BmiResult {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error("Enter a valid weight in kilograms.");
  }
  if (!Number.isFinite(heightCm) || heightCm <= 0) {
    throw new Error("Enter a valid height in centimetres.");
  }
  const meters = heightCm / 100;
  const bmi = weightKg / (meters * meters);
  const rounded = Math.round(bmi * 10) / 10;
  let category: BmiResult["category"];
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < 25) category = "Healthy weight";
  else if (bmi < 30) category = "Overweight";
  else category = "Obesity";
  return { bmi: rounded, category };
}

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export function parseIsoDate(input: string): DateParts | null {
  const match = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function toUtcTimestamp(parts: DateParts): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export interface DateBreakdown {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

export function dateBreakdown(start: DateParts, end: DateParts): DateBreakdown {
  const totalDays = Math.round(
    (toUtcTimestamp(end) - toUtcTimestamp(start)) / 86400000
  );
  if (totalDays < 0) {
    throw new Error("The end date must be on or after the start date.");
  }
  let years = end.year - start.year;
  let months = end.month - start.month;
  let days = end.day - start.day;
  if (days < 0) {
    months -= 1;
    const previousMonth = end.month === 1 ? 12 : end.month - 1;
    const previousYear = end.month === 1 ? end.year - 1 : end.year;
    days += daysInMonth(previousYear, previousMonth);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days, totalDays };
}

export interface AgeResult extends DateBreakdown {
  nextBirthdayDays: number;
}

export function calculateAge(dobInput: string, asOfInput?: string): AgeResult {
  const dob = parseIsoDate(dobInput);
  if (!dob) throw new Error("Enter the date of birth as YYYY-MM-DD.");
  const today = asOfInput?.trim() ? parseIsoDate(asOfInput) : currentUtcDate();
  if (!today) throw new Error("Enter the as-of date as YYYY-MM-DD.");
  const breakdown = dateBreakdown(dob, today);

  let nextBirthdayYear = today.year;
  let nextBirthday = { year: nextBirthdayYear, month: dob.month, day: dob.day };
  if (
    toUtcTimestamp(nextBirthday) < toUtcTimestamp(today) ||
    !parseIsoDate(
      `${nextBirthday.year}-${String(nextBirthday.month).padStart(2, "0")}-${String(
        nextBirthday.day
      ).padStart(2, "0")}`
    )
  ) {
    // Handle 29 February birthdays in non-leap years by moving to 1 March.
    const candidate = new Date(Date.UTC(nextBirthdayYear, dob.month - 1, dob.day));
    if (candidate.getUTCMonth() !== dob.month - 1) {
      nextBirthday = { year: nextBirthdayYear, month: 3, day: 1 };
    }
    if (toUtcTimestamp(nextBirthday) < toUtcTimestamp(today)) {
      nextBirthdayYear += 1;
      const nextCandidate = new Date(Date.UTC(nextBirthdayYear, dob.month - 1, dob.day));
      if (nextCandidate.getUTCMonth() !== dob.month - 1) {
        nextBirthday = { year: nextBirthdayYear, month: 3, day: 1 };
      } else {
        nextBirthday = { year: nextBirthdayYear, month: dob.month, day: dob.day };
      }
    }
  }

  const nextBirthdayDays = Math.round(
    (toUtcTimestamp(nextBirthday) - toUtcTimestamp(today)) / 86400000
  );

  return { ...breakdown, nextBirthdayDays };
}

function currentUtcDate(): DateParts {
  const now = new Date();
  return {
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
    day: now.getUTCDate(),
  };
}

export interface DateDifferenceResult extends DateBreakdown {
  weeks: number;
  businessDays: number;
}

export function dateDifference(startInput: string, endInput: string): DateDifferenceResult {
  const start = parseIsoDate(startInput);
  if (!start) throw new Error("Enter the start date as YYYY-MM-DD.");
  const end = parseIsoDate(endInput);
  if (!end) throw new Error("Enter the end date as YYYY-MM-DD.");
  const breakdown = dateBreakdown(start, end);

  let businessDays = 0;
  const startStamp = toUtcTimestamp(start);
  const endStamp = toUtcTimestamp(end);
  for (let stamp = startStamp; stamp <= endStamp; stamp += 86400000) {
    const weekday = new Date(stamp).getUTCDay();
    if (weekday !== 0 && weekday !== 6) businessDays += 1;
  }

  return {
    ...breakdown,
    weeks: Number((breakdown.totalDays / 7).toFixed(2)),
    businessDays,
  };
}
