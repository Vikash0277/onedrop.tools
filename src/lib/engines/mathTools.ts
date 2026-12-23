export interface CgpaResult {
  cgpa: number;
  multiplier: number;
  maxCgpa: number;
  percentage: number;
  formula: string;
}

export function cgpaToPercentage(
  cgpa: number,
  multiplier = 9.5,
  maxCgpa = 10
): CgpaResult {
  if (!Number.isFinite(cgpa)) throw new Error("Enter a valid CGPA.");
  if (!Number.isFinite(multiplier)) throw new Error("Enter a valid multiplier.");
  if (!Number.isFinite(maxCgpa)) throw new Error("Enter a valid maximum CGPA.");
  if (maxCgpa <= 0 || maxCgpa > 100) {
    throw new Error("Maximum CGPA must be between 0 and 100.");
  }
  if (cgpa < 0 || cgpa > maxCgpa) {
    throw new Error(`CGPA must be between 0 and ${maxCgpa}.`);
  }
  if (multiplier <= 0 || multiplier > 20) {
    throw new Error("Multiplier must be greater than 0 and at most 20.");
  }
  const percentage = cgpa * multiplier;
  if (percentage > 100) {
    throw new Error("That combination gives a percentage above 100%. Check the multiplier.");
  }
  return {
    cgpa,
    multiplier,
    maxCgpa,
    percentage: Math.round((percentage + Number.EPSILON) * 100) / 100,
    formula: `${cgpa} × ${multiplier}`,
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

export interface RatioResult {
  parts: number[];
  text: string;
  decimalScale: number;
  convertedToIntegers: boolean;
}

export function simplifyRatio(values: number[]): RatioResult {
  if (!Array.isArray(values) || values.length < 2 || values.length > 4) {
    throw new Error("Enter between 2 and 4 ratio parts.");
  }
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error("All ratio parts must be valid numbers.");
  }
  if (values.some((value) => value <= 0)) {
    throw new Error("Ratio parts must be greater than zero.");
  }

  let maxDecimals = 0;
  let scale = 1;
  for (const value of values) {
    const text = String(value);
    if (text.includes("e-") || text.includes("E-")) {
      const exponent = Number(text.split(/e-/i)[1] ?? 0);
      maxDecimals = Math.max(maxDecimals, exponent);
    } else {
      const dot = text.indexOf(".");
      if (dot >= 0) maxDecimals = Math.max(maxDecimals, text.length - dot - 1);
    }
  }
  if (maxDecimals > 6) {
    throw new Error("Use ratios with at most 6 decimal places.");
  }
  for (let i = 0; i < maxDecimals; i += 1) scale *= 10;

  const integers = values.map((value) => Math.round(value * scale));
  if (integers.some((value) => !Number.isSafeInteger(value) || value <= 0)) {
    throw new Error("These ratio parts are too large or too small to simplify.");
  }

  let divisor = integers[0];
  for (let i = 1; i < integers.length; i += 1) {
    divisor = gcd(divisor, integers[i]);
  }
  const parts = integers.map((value) => value / divisor);
  if (parts.some((value) => !Number.isSafeInteger(value))) {
    throw new Error("These ratio parts are too large to simplify.");
  }

  return {
    parts,
    text: parts.join(" : "),
    decimalScale: scale,
    convertedToIntegers: scale > 1,
  };
}

export function parseRatioInput(text: string): number[] {
  const parts = text
    .split(/[:/,]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new Error("Enter a ratio, for example 16:9.");
  return parts.map((part) => {
    const value = Number(part);
    if (!Number.isFinite(value)) throw new Error("Each ratio part must be a number.");
    return value;
  });
}

export interface ProportionResult {
  a: number;
  b: number;
  c: number;
  x: number;
  equation: string;
}

export function solveProportion(a: number, b: number, c: number): ProportionResult {
  for (const [label, value] of [
    ["first term", a],
    ["second term", b],
    ["third term", c],
  ] as const) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`The ${label} must be greater than zero.`);
    }
  }
  const x = (b * c) / a;
  if (!Number.isFinite(x)) throw new Error("Could not solve this proportion.");
  return {
    a,
    b,
    c,
    x,
    equation: `${a} : ${b} = ${c} : ${Number(x.toPrecision(12))}`,
  };
}
