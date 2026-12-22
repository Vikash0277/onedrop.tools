export type UnitCategory = "length" | "weight" | "temperature" | "area" | "volume" | "data";

export interface UnitOption {
  id: string;
  label: string;
  factor: number;
}

export const UNIT_CATEGORIES: Record<
  UnitCategory,
  { label: string; units: UnitOption[] }
> = {
  length: {
    label: "Length",
    units: [
      { id: "mm", label: "Millimetres (mm)", factor: 0.001 },
      { id: "cm", label: "Centimetres (cm)", factor: 0.01 },
      { id: "m", label: "Metres (m)", factor: 1 },
      { id: "km", label: "Kilometres (km)", factor: 1000 },
      { id: "in", label: "Inches (in)", factor: 0.0254 },
      { id: "ft", label: "Feet (ft)", factor: 0.3048 },
      { id: "yd", label: "Yards (yd)", factor: 0.9144 },
      { id: "mi", label: "Miles (mi)", factor: 1609.344 },
    ],
  },
  weight: {
    label: "Weight",
    units: [
      { id: "mg", label: "Milligrams (mg)", factor: 0.000001 },
      { id: "g", label: "Grams (g)", factor: 0.001 },
      { id: "kg", label: "Kilograms (kg)", factor: 1 },
      { id: "t", label: "Metric tonnes (t)", factor: 1000 },
      { id: "oz", label: "Ounces (oz)", factor: 0.028349523125 },
      { id: "lb", label: "Pounds (lb)", factor: 0.45359237 },
      { id: "st", label: "Stone (st)", factor: 6.35029318 },
    ],
  },
  temperature: {
    label: "Temperature",
    units: [
      { id: "c", label: "Celsius (°C)", factor: 1 },
      { id: "f", label: "Fahrenheit (°F)", factor: 1 },
      { id: "k", label: "Kelvin (K)", factor: 1 },
    ],
  },
  area: {
    label: "Area",
    units: [
      { id: "mm2", label: "Square millimetres (mm²)", factor: 0.000001 },
      { id: "cm2", label: "Square centimetres (cm²)", factor: 0.0001 },
      { id: "m2", label: "Square metres (m²)", factor: 1 },
      { id: "km2", label: "Square kilometres (km²)", factor: 1000000 },
      { id: "in2", label: "Square inches (in²)", factor: 0.00064516 },
      { id: "ft2", label: "Square feet (ft²)", factor: 0.09290304 },
      { id: "yd2", label: "Square yards (yd²)", factor: 0.83612736 },
      { id: "acre", label: "Acres", factor: 4046.8564224 },
      { id: "ha", label: "Hectares (ha)", factor: 10000 },
    ],
  },
  volume: {
    label: "Volume",
    units: [
      { id: "ml", label: "Millilitres (ml)", factor: 0.001 },
      { id: "l", label: "Litres (l)", factor: 1 },
      { id: "m3", label: "Cubic metres (m³)", factor: 1000 },
      { id: "tsp", label: "Teaspoons (US)", factor: 0.00492892159375 },
      { id: "tbsp", label: "Tablespoons (US)", factor: 0.01478676478125 },
      { id: "floz", label: "Fluid ounces (US)", factor: 0.0295735295625 },
      { id: "cup", label: "Cups (US)", factor: 0.2365882365 },
      { id: "pint", label: "Pints (US)", factor: 0.473176473 },
      { id: "gal", label: "Gallons (US)", factor: 3.785411784 },
    ],
  },
  data: {
    label: "Data storage",
    units: [
      { id: "b", label: "Bytes (B)", factor: 1 },
      { id: "kb", label: "Kilobytes (KB)", factor: 1000 },
      { id: "mb", label: "Megabytes (MB)", factor: 1000000 },
      { id: "gb", label: "Gigabytes (GB)", factor: 1000000000 },
      { id: "tb", label: "Terabytes (TB)", factor: 1000000000000 },
      { id: "kib", label: "Kibibytes (KiB)", factor: 1024 },
      { id: "mib", label: "Mebibytes (MiB)", factor: 1048576 },
      { id: "gib", label: "Gibibytes (GiB)", factor: 1073741824 },
      { id: "tib", label: "Tebibytes (TiB)", factor: 1099511627776 },
    ],
  },
};

export function findUnit(category: UnitCategory, unitId: string): UnitOption {
  const unit = UNIT_CATEGORIES[category].units.find((item) => item.id === unitId);
  if (!unit) {
    throw new Error(`Unknown ${category} unit: ${unitId}`);
  }
  return unit;
}

export function convertTemperature(value: number, from: string, to: string): number {
  let celsius: number;
  if (from === "c") celsius = value;
  else if (from === "f") celsius = ((value - 32) * 5) / 9;
  else if (from === "k") celsius = value - 273.15;
  else throw new Error(`Unknown temperature unit: ${from}`);

  if (to === "c") return celsius;
  if (to === "f") return (celsius * 9) / 5 + 32;
  if (to === "k") return celsius + 273.15;
  throw new Error(`Unknown temperature unit: ${to}`);
}

export function convertUnit(
  category: UnitCategory,
  value: number,
  from: string,
  to: string
): number {
  if (!Number.isFinite(value)) {
    throw new Error("Enter a valid number to convert.");
  }
  if (category === "temperature") {
    return convertTemperature(value, from, to);
  }
  const fromUnit = findUnit(category, from);
  const toUnit = findUnit(category, to);
  return (value * fromUnit.factor) / toUnit.factor;
}

export function formatConvertedValue(value: number, maxDecimals = 6): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  const absolute = Math.abs(value);
  if (absolute < 0.000001 || absolute >= 1e15) {
    return value.toExponential(6).replace(/\.?0+e/, "e");
  }
  return value.toLocaleString("en-US", {
    maximumFractionDigits: maxDecimals,
    useGrouping: true,
  });
}

const ONES = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const SCALES = ["", "Thousand", "Million", "Billion", "Trillion"];

function threeDigitWords(value: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (rest < 20) {
    if (rest > 0) parts.push(ONES[rest]);
  } else {
    const tens = Math.floor(rest / 10);
    const ones = rest % 10;
    parts.push(ones > 0 ? `${TENS[tens]}-${ONES[ones]}` : TENS[tens]);
  }
  return parts.join(" ");
}

function integerToWords(value: number): string {
  if (value === 0) return "Zero";
  const groups: number[] = [];
  let remaining = value;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }
  if (groups.length > SCALES.length) {
    throw new Error("Number is too large to convert to words.");
  }
  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (group === 0) continue;
    const words = threeDigitWords(group);
    parts.push(SCALES[index] ? `${words} ${SCALES[index]}` : words);
  }
  return parts.join(" ");
}

export function numberToWords(value: number): string {
  if (!Number.isFinite(value)) {
    throw new Error("Enter a valid number.");
  }
  if (Math.abs(value) >= 1e15) {
    throw new Error("Enter a number smaller than one quadrillion.");
  }
  const sign = value < 0 ? "Minus " : "";
  const absolute = Math.abs(value);
  const integerPart = Math.floor(absolute);
  const decimalPart = absolute - integerPart;
  let result = `${sign}${integerToWords(integerPart)}`;

  if (decimalPart > 0) {
    const digits = decimalPart.toFixed(10).replace(/0+$/, "").slice(2);
    if (digits.length > 0) {
      result += ` Point ${digits
        .split("")
        .map((digit) => ONES[Number(digit)])
        .join(" ")}`;
    }
  }
  return result;
}

const ROMAN_VALUES: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

const ROMAN_PATTERN = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

export function numberToRoman(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 3999) {
    throw new Error("Enter a whole number between 1 and 3999.");
  }
  let remaining = value;
  let result = "";
  for (const [amount, symbol] of ROMAN_VALUES) {
    while (remaining >= amount) {
      result += symbol;
      remaining -= amount;
    }
  }
  return result;
}

export function romanToNumber(input: string): number {
  const clean = input.trim().toUpperCase();
  if (!clean) throw new Error("Enter a Roman numeral such as XIV.");
  if (!ROMAN_PATTERN.test(clean)) {
    throw new Error("Use valid Roman numerals from I to MMMCMXCIX.");
  }
  const values: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let index = 0; index < clean.length; index += 1) {
    const current = values[clean[index]];
    const next = values[clean[index + 1]] ?? 0;
    total += current < next ? -current : current;
  }
  return total;
}

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x || 1;
}

export interface FractionResult {
  numerator: number;
  denominator: number;
  mixed: string;
  decimal: number;
}

export function decimalToFraction(input: string, maxDenominator = 10000): FractionResult {
  const trimmed = input.trim();
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(trimmed)) {
    throw new Error("Enter a decimal number such as 0.75 or 2.5.");
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) throw new Error("Enter a valid decimal number.");
  if (!Number.isInteger(maxDenominator) || maxDenominator < 1) {
    throw new Error("Maximum denominator must be a positive whole number.");
  }

  const negative = trimmed.startsWith("-");
  const unsigned = trimmed.replace(/^[+-]/, "");
  const [wholePart, fractionalPart = ""] = unsigned.split(".");
  const digits = `${wholePart}${fractionalPart}`.replace(/^0+(?=\d)/, "") || "0";
  let numerator = Number(digits);
  let denominator = Math.pow(10, fractionalPart.length);

  if (denominator > maxDenominator) {
    // Best rational approximation with the requested denominator cap.
    const target = Math.abs(value);
    let bestNumerator = Math.round(target);
    let bestDenominator = 1;
    let bestError = Math.abs(target - bestNumerator);
    for (let candidate = 1; candidate <= maxDenominator; candidate += 1) {
      const candidateNumerator = Math.round(target * candidate);
      const error = Math.abs(target - candidateNumerator / candidate);
      if (error < bestError) {
        bestError = error;
        bestNumerator = candidateNumerator;
        bestDenominator = candidate;
        if (error < 1e-12) break;
      }
    }
    numerator = bestNumerator;
    denominator = bestDenominator;
  }

  const divisor = greatestCommonDivisor(numerator, denominator);
  numerator = denominator === 0 ? 0 : numerator / divisor;
  denominator = denominator === 0 ? 1 : denominator / divisor;
  if (negative) numerator = -numerator;

  let mixed = `${numerator}/${denominator}`;
  if (denominator !== 1) {
    const absNumerator = Math.abs(numerator);
    const whole = Math.floor(absNumerator / denominator);
    const remainder = absNumerator % denominator;
    if (whole > 0 && remainder > 0) {
      mixed = `${numerator < 0 ? "-" : ""}${whole} ${remainder}/${denominator}`;
    }
  } else {
    mixed = String(numerator);
  }

  return { numerator, denominator, mixed, decimal: numerator / denominator };
}

export interface DecimalFractionReport extends FractionResult {
  percent: string;
}

export function fractionToDecimal(input: string): DecimalFractionReport {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Enter a fraction such as 3/4.");
  const match = trimmed.match(/^([+-]?)(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  let numerator: number;
  let denominator: number;
  if (match) {
    const sign = match[1] === "-" ? -1 : 1;
    const whole = match[2] ? Number(match[2]) : 0;
    const partNumerator = Number(match[3]);
    denominator = Number(match[4]);
    if (denominator === 0) throw new Error("The denominator cannot be zero.");
    numerator = sign * (whole * denominator + partNumerator);
  } else if (/^[+-]?\d+$/.test(trimmed)) {
    numerator = Number(trimmed);
    denominator = 1;
  } else {
    throw new Error("Use a fraction like 3/4, -2/5 or 1 1/2.");
  }

  const divisor = greatestCommonDivisor(numerator, denominator);
  numerator /= divisor;
  denominator /= divisor;
  const decimal = numerator / denominator;
  const rounded = Number(decimal.toFixed(10));
  const percentValue = Number((decimal * 100).toFixed(6));

  return {
    numerator,
    denominator,
    mixed: denominator === 1 ? String(numerator) : `${numerator}/${denominator}`,
    decimal: rounded,
    percent: `${percentValue.toLocaleString("en-US", { maximumFractionDigits: 6 })}%`,
  };
}

export interface AspectRatioResult {
  ratio: string;
  decimal: number;
  width: number;
  height: number;
  divisor: number;
}

export function simplifyAspectRatio(width: number, height: number): AspectRatioResult {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("Enter positive width and height values.");
  }
  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    const scale = 1000;
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const divisor = greatestCommonDivisor(width, height);
  return {
    ratio: `${width / divisor}:${height / divisor}`,
    decimal: Number((width / height).toFixed(4)),
    width,
    height,
    divisor,
  };
}
