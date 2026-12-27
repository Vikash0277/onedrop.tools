import type { CalculatorDefinition } from "./mathPhase1";

function num(values: Record<string, string>, id: string, label: string): number {
  const raw = (values[id] ?? "").trim();
  if (!raw) throw new Error(`Enter ${label.toLowerCase()}.`);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
  return value;
}

function optNum(values: Record<string, string>, id: string): number | null {
  const raw = (values[id] ?? "").trim();
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error("Enter valid numbers or leave one field blank to solve it.");
  return value;
}

function fmt(value: number, digits = 6): string {
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  if (value === 0) return "0";
  const rounded = Number(value.toPrecision(digits));
  return Math.abs(rounded) >= 1e15 || (Math.abs(rounded) < 1e-6 && rounded !== 0)
    ? rounded.toExponential(6).replace(/\.?0+e/, "e")
    : rounded.toLocaleString("en-US", { maximumFractionDigits: 10 });
}

function parseArithmeticExpression(raw: string, base: 2 | 16): { a: string; b: string; op: string; left: bigint; right: bigint } {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  const match = /^([0-9a-fA-F]+)\s*([+\-*/])\s*([0-9a-fA-F]+)$/.exec(cleaned);
  if (!match) throw new Error(`Enter two ${base === 2 ? "binary" : "hex"} numbers separated by +, -, * or /.`);
  const validate = (text: string) => base === 2 ? /^[01]+$/.test(text) : /^[0-9a-fA-F]+$/.test(text);
  if (!validate(match[1]) || !validate(match[3])) {
    throw new Error(base === 2 ? "Binary numbers may contain only 0 and 1." : "Hex numbers may contain only 0-9 and A-F.");
  }
  return {
    a: match[1],
    b: match[3],
    op: match[2],
    left: BigInt(base === 2 ? `0b${match[1]}` : `0x${match[1]}`),
    right: BigInt(base === 2 ? `0b${match[3]}` : `0x${match[3]}`),
  };
}

function arithmeticReport(raw: string, base: 2 | 16): string {
  const { a, b, op, left, right } = parseArithmeticExpression(raw, base);
  let result: bigint;
  if (op === "+") result = left + right;
  else if (op === "-") result = left - right;
  else if (op === "*") result = left * right;
  else {
    if (right === 0n) throw new Error("Cannot divide by zero.");
    result = left / right;
  }
  return [
    `Expression: ${a} ${op} ${b}`,
    `Base ${base} result: ${result.toString(base).toUpperCase()}`,
    `Decimal: ${result.toString(10)}`,
    base === 2 ? `Hex: ${result.toString(16).toUpperCase()}` : `Binary: ${result.toString(2)}`,
  ].join("\n");
}

const RESISTOR_COLORS: Record<string, { digit?: number; multiplier?: number; tolerance?: number }> = {
  black: { digit: 0, multiplier: 1 }, brown: { digit: 1, multiplier: 10, tolerance: 1 },
  red: { digit: 2, multiplier: 100, tolerance: 2 }, orange: { digit: 3, multiplier: 1000 },
  yellow: { digit: 4, multiplier: 10000 }, green: { digit: 5, multiplier: 100000, tolerance: 0.5 },
  blue: { digit: 6, multiplier: 1000000, tolerance: 0.25 }, violet: { digit: 7, multiplier: 10000000, tolerance: 0.1 },
  grey: { digit: 8, multiplier: 100000000, tolerance: 0.05 }, white: { digit: 9, multiplier: 1000000000 },
  gold: { multiplier: 0.1, tolerance: 5 }, silver: { multiplier: 0.01, tolerance: 10 },
};

function formatOhms(value: number): string {
  if (value >= 1e9) return `${fmt(value / 1e9)} GΩ`;
  if (value >= 1e6) return `${fmt(value / 1e6)} MΩ`;
  if (value >= 1e3) return `${fmt(value / 1e3)} kΩ`;
  return `${fmt(value)} Ω`;
}

export const CALCULATORS_PHASE2: Record<string, CalculatorDefinition> = {
  "rectangle-area-calculator": {
    slug: "rectangle-area-calculator",
    title: "Rectangle Area Calculator",
    fields: [
      { id: "length", label: "Length", placeholder: "e.g. 12" },
      { id: "width", label: "Width", placeholder: "e.g. 8" },
    ],
    sample: { length: "12", width: "8" },
    compute: (v) => {
      const l = num(v, "length", "Length"), w = num(v, "width", "Width");
      if (l <= 0 || w <= 0) throw new Error("Length and width must be positive.");
      return [`Area: ${fmt(l * w)} square units`, `Perimeter: ${fmt(2 * (l + w))} units`, `Diagonal: ${fmt(Math.hypot(l, w))} units`].join("\n");
    },
  },
  "triangle-area-calculator": {
    slug: "triangle-area-calculator",
    title: "Triangle Area Calculator",
    fields: [
      { id: "base", label: "Base", placeholder: "e.g. 10" },
      { id: "height", label: "Height", placeholder: "e.g. 6" },
    ],
    sample: { base: "10", height: "6" },
    compute: (v) => {
      const b = num(v, "base", "Base"), h = num(v, "height", "Height");
      if (b <= 0 || h <= 0) throw new Error("Base and height must be positive.");
      return `Area = ½ × base × height = ${fmt(0.5 * b * h)} square units\nBase: ${fmt(b)}, Height: ${fmt(h)}`;
    },
  },
  "sphere-volume-calculator": {
    slug: "sphere-volume-calculator",
    title: "Sphere Volume Calculator",
    fields: [{ id: "radius", label: "Radius", placeholder: "e.g. 5" }],
    sample: { radius: "5" },
    compute: (v) => {
      const r = num(v, "radius", "Radius");
      if (r < 0) throw new Error("Radius cannot be negative.");
      return [`Volume: ${fmt((4 / 3) * Math.PI * r ** 3)} cubic units`, `Surface area: ${fmt(4 * Math.PI * r ** 2)} square units`, `Diameter: ${fmt(2 * r)} units`].join("\n");
    },
  },
  "cylinder-volume-calculator": {
    slug: "cylinder-volume-calculator",
    title: "Cylinder Volume Calculator",
    fields: [
      { id: "radius", label: "Radius", placeholder: "e.g. 4" },
      { id: "height", label: "Height", placeholder: "e.g. 10" },
    ],
    sample: { radius: "4", height: "10" },
    compute: (v) => {
      const r = num(v, "radius", "Radius"), h = num(v, "height", "Height");
      if (r < 0 || h < 0) throw new Error("Radius and height cannot be negative.");
      return [`Volume: ${fmt(Math.PI * r ** 2 * h)} cubic units`, `Lateral surface area: ${fmt(2 * Math.PI * r * h)} square units`, `Total surface area: ${fmt(2 * Math.PI * r * (r + h))} square units`].join("\n");
    },
  },
  "cone-volume-calculator": {
    slug: "cone-volume-calculator",
    title: "Cone Volume Calculator",
    fields: [
      { id: "radius", label: "Radius", placeholder: "e.g. 4" },
      { id: "height", label: "Height", placeholder: "e.g. 9" },
    ],
    sample: { radius: "4", height: "9" },
    compute: (v) => {
      const r = num(v, "radius", "Radius"), h = num(v, "height", "Height");
      if (r < 0 || h < 0) throw new Error("Radius and height cannot be negative.");
      const slant = Math.hypot(r, h);
      return [`Volume: ${fmt((1 / 3) * Math.PI * r ** 2 * h)} cubic units`, `Slant height: ${fmt(slant)} units`, `Total surface area: ${fmt(Math.PI * r * (r + slant))} square units`].join("\n");
    },
  },
  "slope-calculator": {
    slug: "slope-calculator",
    title: "Slope Calculator",
    fields: [
      { id: "x1", label: "x₁", placeholder: "e.g. 1" },
      { id: "y1", label: "y₁", placeholder: "e.g. 2" },
      { id: "x2", label: "x₂", placeholder: "e.g. 4" },
      { id: "y2", label: "y₂", placeholder: "e.g. 8" },
    ],
    sample: { x1: "1", y1: "2", x2: "4", y2: "8" },
    compute: (v) => {
      const x1 = num(v, "x1", "x₁"), y1 = num(v, "y1", "y₁"), x2 = num(v, "x2", "x₂"), y2 = num(v, "y2", "y₂");
      if (x1 === x2) return `Slope: undefined (vertical line x = ${fmt(x1)})`;
      const slope = (y2 - y1) / (x2 - x1);
      const intercept = y1 - slope * x1;
      const angle = (Math.atan(slope) * 180) / Math.PI;
      return [
        `Slope (m): ${fmt(slope)}`,
        `Angle: ${fmt(angle)}°`,
        `Line: y = ${fmt(slope)}x ${intercept >= 0 ? "+" : "−"} ${fmt(Math.abs(intercept))}`,
      ].join("\n");
    },
  },
  "distance-calculator": {
    slug: "distance-calculator",
    title: "Distance Calculator",
    fields: [
      { id: "x1", label: "x₁", placeholder: "e.g. 1" },
      { id: "y1", label: "y₁", placeholder: "e.g. 2" },
      { id: "x2", label: "x₂", placeholder: "e.g. 4" },
      { id: "y2", label: "y₂", placeholder: "e.g. 6" },
    ],
    sample: { x1: "1", y1: "2", x2: "4", y2: "6" },
    compute: (v) => {
      const x1 = num(v, "x1", "x₁"), y1 = num(v, "y1", "y₁"), x2 = num(v, "x2", "x₂"), y2 = num(v, "y2", "y₂");
      return `Distance = √((${fmt(x2)} − ${fmt(x1)})² + (${fmt(y2)} − ${fmt(y1)})²) = ${fmt(Math.hypot(x2 - x1, y2 - y1))}`;
    },
  },
  "midpoint-calculator": {
    slug: "midpoint-calculator",
    title: "Midpoint Calculator",
    fields: [
      { id: "x1", label: "x₁", placeholder: "e.g. 2" },
      { id: "y1", label: "y₁", placeholder: "e.g. 4" },
      { id: "x2", label: "x₂", placeholder: "e.g. 8" },
      { id: "y2", label: "y₂", placeholder: "e.g. 10" },
    ],
    sample: { x1: "2", y1: "4", x2: "8", y2: "10" },
    compute: (v) => {
      const x1 = num(v, "x1", "x₁"), y1 = num(v, "y1", "y₁"), x2 = num(v, "x2", "x₂"), y2 = num(v, "y2", "y₂");
      return `Midpoint = ((${fmt(x1)} + ${fmt(x2)})/2, (${fmt(y1)} + ${fmt(y2)})/2)\nMidpoint = (${fmt((x1 + x2) / 2)}, ${fmt((y1 + y2) / 2)})`;
    },
  },
  "random-number-picker": {
    slug: "random-number-picker",
    title: "Random Number Picker",
    fields: [
      { id: "min", label: "Minimum (inclusive)", placeholder: "e.g. 1" },
      { id: "max", label: "Maximum (inclusive)", placeholder: "e.g. 100" },
    ],
    sample: { min: "1", max: "100" },
    compute: (v) => {
      let min = num(v, "min", "Minimum"), max = num(v, "max", "Maximum");
      if (!Number.isInteger(min) || !Number.isInteger(max)) throw new Error("Use whole numbers for the range.");
      if (min > max) [min, max] = [max, min];
      const pick = min + Math.floor(Math.random() * (max - min + 1));
      return `Random number between ${min} and ${max}: ${pick}`;
    },
  },
  "sig-fig-calculator": {
    slug: "sig-fig-calculator",
    title: "Sig Fig Calculator",
    fields: [
      { id: "value", label: "Number", placeholder: "e.g. 12345.678" },
      { id: "sigfigs", label: "Significant figures", placeholder: "e.g. 4" },
    ],
    sample: { value: "12345.678", sigfigs: "4" },
    compute: (v) => {
      const value = num(v, "value", "Number");
      const sig = num(v, "sigfigs", "Significant figures");
      if (!Number.isInteger(sig) || sig < 1 || sig > 15) throw new Error("Significant figures must be an integer from 1 to 15.");
      if (value === 0) return `0 has ${sig} significant figures at the requested precision.`;
      const rounded = Number(value.toPrecision(sig));
      return `Original: ${v.value}\nRounded to ${sig} significant figure${sig === 1 ? "" : "s"}: ${fmt(rounded, 15)}\nScientific notation: ${value.toExponential(sig - 1)}`;
    },
  },
  "scientific-notation-converter": {
    slug: "scientific-notation-converter",
    title: "Scientific Notation Converter",
    fields: [{ id: "value", label: "Number or scientific notation", placeholder: "e.g. 0.000045 or 4.5e-5" }],
    sample: { value: "0.000045" },
    compute: (v) => {
      const raw = (v.value ?? "").trim().replace(/×10\^?/i, "e").replace(/\s+/g, "");
      if (!raw) throw new Error("Enter a number or scientific notation.");
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new Error("Enter a valid number or scientific notation such as 4.5e-5.");
      return [`Decimal: ${fmt(value, 12)}`, `Scientific notation: ${value.toExponential()}`, `Engineering notation: ${value.toExponential()}`, `E-notation: ${value.toExponential().replace("e", "e")}`].join("\n");
    },
  },
  "binary-calculator": {
    slug: "binary-calculator",
    title: "Binary Calculator",
    fields: [{ id: "expression", label: "Binary expression", placeholder: "e.g. 1010 + 0110" }],
    sample: { expression: "1010 + 0110" },
    compute: (v) => arithmeticReport(v.expression ?? "", 2),
  },
  "hex-calculator": {
    slug: "hex-calculator",
    title: "HEX Calculator",
    fields: [{ id: "expression", label: "Hex expression", placeholder: "e.g. 1A + 2F" }],
    sample: { expression: "1A + 2F" },
    compute: (v) => arithmeticReport(v.expression ?? "", 16),
  },
  "ohms-law-calculator": {
    slug: "ohms-law-calculator",
    title: "Ohms Law Calculator",
    fields: [
      { id: "voltage", label: "Voltage (V) — leave one field blank", placeholder: "e.g. 12" },
      { id: "current", label: "Current (A)", placeholder: "e.g. 2" },
      { id: "resistance", label: "Resistance (Ω)", placeholder: "leave blank to solve" },
    ],
    sample: { voltage: "12", current: "2", resistance: "" },
    compute: (v) => {
      const voltage = optNum(v, "voltage"), current = optNum(v, "current"), resistance = optNum(v, "resistance");
      const count = [voltage, current, resistance].filter((x) => x !== null).length;
      if (count < 2) throw new Error("Enter any two of voltage, current and resistance.");
      let V = voltage, I = current, R = resistance;
      if (V === null && I !== null && R !== null) V = I * R;
      else if (I === null && V !== null && R !== null) {
        if (R === 0) throw new Error("Resistance cannot be zero.");
        I = V / R;
      } else if (R === null && V !== null && I !== null) {
        if (I === 0) throw new Error("Current cannot be zero.");
        R = V / I;
      }
      const vValue = V as number, iValue = I as number, rValue = R as number;
      if (Math.abs(vValue - iValue * rValue) > 1e-6 * Math.max(1, Math.abs(vValue))) {
        throw new Error("The three values are not consistent with Ohm's law.");
      }
      return [`Voltage: ${fmt(vValue)} V`, `Current: ${fmt(iValue)} A`, `Resistance: ${fmt(rValue)} Ω`, `Power: ${fmt(vValue * iValue)} W`].join("\n");
    },
  },
  "resistor-color-code-calculator": {
    slug: "resistor-color-code-calculator",
    title: "Resistor Color Code Calculator",
    fields: [{ id: "colors", label: "4 band colors (space separated)", placeholder: "e.g. brown black red gold" }],
    sample: { colors: "brown black red gold" },
    compute: (v) => {
      const parts = (v.colors ?? "").trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
      if (parts.length < 3 || parts.length > 4) throw new Error("Enter 3 or 4 resistor band colors, such as brown black red gold.");
      const first = RESISTOR_COLORS[parts[0]], second = RESISTOR_COLORS[parts[1]], third = RESISTOR_COLORS[parts[2]];
      if (!first?.digit && first?.digit !== 0) throw new Error(`Unknown first band color: ${parts[0]}`);
      if (!second?.digit && second?.digit !== 0) throw new Error(`Unknown second band color: ${parts[1]}`);
      if (!third?.multiplier) throw new Error(`Invalid third band color: ${parts[2]}`);
      const base = (first.digit * 10 + second.digit) * third.multiplier;
      const tolerance = parts[3] ? RESISTOR_COLORS[parts[3]]?.tolerance : undefined;
      if (parts[3] && tolerance === undefined) throw new Error(`Invalid tolerance band color: ${parts[3]}`);
      return [
        `Resistance: ${formatOhms(base)}`,
        `Tolerance: ${tolerance !== undefined ? `±${tolerance}%` : "not specified"}`,
        `Range: ${tolerance !== undefined ? `${formatOhms(base * (1 - tolerance / 100))} to ${formatOhms(base * (1 + tolerance / 100))}` : "not calculated"}`,
      ].join("\n");
    },
  },
  "voltage-drop-calculator": {
    slug: "voltage-drop-calculator",
    title: "Voltage Drop Calculator",
    fields: [
      { id: "current", label: "Current (A)", placeholder: "e.g. 10" },
      { id: "resistance", label: "Resistance (Ω)", placeholder: "e.g. 0.5" },
    ],
    sample: { current: "10", resistance: "0.5" },
    compute: (v) => {
      const i = num(v, "current", "Current"), r = num(v, "resistance", "Resistance");
      if (i < 0 || r < 0) throw new Error("Current and resistance cannot be negative.");
      const drop = i * r;
      return [`Voltage drop: ${fmt(drop)} V`, `Power loss: ${fmt(drop * i)} W`, `Resistance: ${fmt(r)} Ω at ${fmt(i)} A`].join("\n");
    },
  },
};

export const PHASE2_CALCULATOR_SLUGS = Object.keys(CALCULATORS_PHASE2);

export function getCalculatorDefinition(slug: string): CalculatorDefinition {
  const definition = CALCULATORS_PHASE2[slug];
  if (!definition) throw new Error(`Unknown calculator: ${slug}`);
  return definition;
}
