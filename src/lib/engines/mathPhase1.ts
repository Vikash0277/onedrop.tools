export interface CalculatorField {
  id: string;
  label: string;
  placeholder?: string;
  type?: "text" | "select";
  options?: Array<{ value: string; label: string }>;
}

export interface CalculatorDefinition {
  slug: string;
  title: string;
  fields: CalculatorField[];
  sample: Record<string, string>;
  compute: (values: Record<string, string>) => string;
}

function num(values: Record<string, string>, id: string, label: string): number {
  const raw = (values[id] ?? "").trim();
  if (!raw) throw new Error(`Enter ${label.toLowerCase()}.`);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
  return value;
}

function numList(raw: string, label = "numbers"): number[] {
  const parts = raw
    .split(/[\s,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new Error(`Enter at least one number for ${label}.`);
  return parts.map((part) => {
    const value = Number(part);
    if (!Number.isFinite(value)) throw new Error(`Invalid number: ${part}`);
    return value;
  });
}

function fmt(value: number, digits = 6): string {
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  if (value === 0) return "0";
  const rounded = Number(value.toPrecision(digits));
  return Math.abs(rounded) >= 1e15 || (Math.abs(rounded) < 1e-6 && rounded !== 0)
    ? rounded.toExponential(6).replace(/\.?0+e/, "e")
    : rounded.toLocaleString("en-US", { maximumFractionDigits: 10 });
}

function gcdPair(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x;
}

function factorialBig(n: number): bigint {
  if (!Number.isInteger(n) || n < 0) throw new Error("Factorial needs a non-negative integer.");
  if (n > 1000) throw new Error("Use a value up to 1000 for factorial.");
  let result = 1n;
  for (let i = 2n; i <= BigInt(n); i += 1n) result *= i;
  return result;
}

function nPr(n: number, r: number): bigint {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) throw new Error("Use non-negative integers for n and r.");
  if (r > n) throw new Error("r cannot be greater than n.");
  let result = 1n;
  for (let i = 0n; i < BigInt(r); i += 1n) result *= BigInt(n) - i;
  return result;
}

function nCr(n: number, r: number): bigint {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) throw new Error("Use non-negative integers for n and r.");
  if (r > n) throw new Error("r cannot be greater than n.");
  const k = Math.min(r, n - r);
  let result = 1n;
  for (let i = 1n; i <= BigInt(k); i += 1n) {
    result = (result * (BigInt(n) - BigInt(k) + i)) / i;
  }
  return result;
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
  return true;
}

export const CALCULATORS_PHASE1: Record<string, CalculatorDefinition> = {
  "percentage-difference-calculator": {
    slug: "percentage-difference-calculator",
    title: "Percentage Difference Calculator",
    fields: [
      { id: "a", label: "First value", placeholder: "e.g. 80" },
      { id: "b", label: "Second value", placeholder: "e.g. 100" },
    ],
    sample: { a: "80", b: "100" },
    compute: (v) => {
      const a = num(v, "a", "First value");
      const b = num(v, "b", "Second value");
      if (a + b === 0) throw new Error("The average of the two values is zero.");
      const diff = Math.abs(a - b);
      const pct = (diff / ((Math.abs(a) + Math.abs(b)) / 2)) * 100;
      return `Difference: ${fmt(diff)}\nPercentage difference: ${fmt(pct)}%`;
    },
  },
  "percentage-increase-calculator": {
    slug: "percentage-increase-calculator",
    title: "Percentage Increase Calculator",
    fields: [
      { id: "from", label: "Original value", placeholder: "e.g. 200" },
      { id: "to", label: "New value", placeholder: "e.g. 250" },
    ],
    sample: { from: "200", to: "250" },
    compute: (v) => {
      const from = num(v, "from", "Original value");
      const to = num(v, "to", "New value");
      if (from === 0) throw new Error("Original value cannot be zero.");
      const diff = to - from;
      const pct = (diff / Math.abs(from)) * 100;
      return `Increase: ${fmt(diff)}\nPercentage increase: ${fmt(pct)}%`;
    },
  },
  "percentage-decrease-calculator": {
    slug: "percentage-decrease-calculator",
    title: "Percentage Decrease Calculator",
    fields: [
      { id: "from", label: "Original value", placeholder: "e.g. 250" },
      { id: "to", label: "New value", placeholder: "e.g. 200" },
    ],
    sample: { from: "250", to: "200" },
    compute: (v) => {
      const from = num(v, "from", "Original value");
      const to = num(v, "to", "New value");
      if (from === 0) throw new Error("Original value cannot be zero.");
      const diff = from - to;
      const pct = (diff / Math.abs(from)) * 100;
      return `Decrease: ${fmt(diff)}\nPercentage decrease: ${fmt(pct)}%`;
    },
  },
  "mean-median-mode-calculator": {
    slug: "mean-median-mode-calculator",
    title: "Mean Median Mode Calculator",
    fields: [{ id: "numbers", label: "Numbers (comma or space separated)", placeholder: "e.g. 4, 8, 15, 16, 23, 42" }],
    sample: { numbers: "4, 8, 15, 16, 23, 42" },
    compute: (v) => {
      const nums = numList(v.numbers ?? "");
      const sorted = [...nums].sort((a, b) => a - b);
      const mean = nums.reduce((sum, n) => sum + n, 0) / nums.length;
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const counts = new Map<number, number>();
      for (const n of sorted) counts.set(n, (counts.get(n) ?? 0) + 1);
      const maxCount = Math.max(...counts.values());
      const modes = [...counts.entries()].filter(([, c]) => c === maxCount && maxCount > 1).map(([n]) => n);
      return [
        `Count: ${nums.length}`,
        `Mean: ${fmt(mean)}`,
        `Median: ${fmt(median)}`,
        `Mode: ${modes.length ? modes.map((m) => fmt(m)).join(", ") : "No mode"}`,
        `Range: ${fmt(sorted[sorted.length - 1] - sorted[0])}`,
      ].join("\n");
    },
  },
  "proportion-calculator": {
    slug: "proportion-calculator",
    title: "Proportion Calculator",
    fields: [
      { id: "a", label: "a (first numerator)", placeholder: "e.g. 2" },
      { id: "b", label: "b (first denominator)", placeholder: "e.g. 3" },
      { id: "c", label: "c (second numerator)", placeholder: "e.g. 8" },
    ],
    sample: { a: "2", b: "3", c: "8" },
    compute: (v) => {
      const a = num(v, "a", "a");
      const b = num(v, "b", "b");
      const c = num(v, "c", "c");
      if (a === 0) throw new Error("a cannot be zero.");
      const x = (b * c) / a;
      return `${fmt(a)} / ${fmt(b)} = ${fmt(c)} / x\nx = ${fmt(x)}`;
    },
  },
  "mixed-number-calculator": {
    slug: "mixed-number-calculator",
    title: "Mixed Number Calculator",
    fields: [
      { id: "whole", label: "Whole number", placeholder: "e.g. 2" },
      { id: "numerator", label: "Numerator", placeholder: "e.g. 3" },
      { id: "denominator", label: "Denominator", placeholder: "e.g. 4" },
    ],
    sample: { whole: "2", numerator: "3", denominator: "4" },
    compute: (v) => {
      const whole = num(v, "whole", "Whole number");
      const numerator = num(v, "numerator", "Numerator");
      const denominator = num(v, "denominator", "Denominator");
      if (!Number.isInteger(whole) || !Number.isInteger(numerator) || !Number.isInteger(denominator)) throw new Error("Use integers for all three parts.");
      if (denominator === 0) throw new Error("Denominator cannot be zero.");
      const sign = whole < 0 || numerator < 0 ? -1 : 1;
      const absWhole = Math.abs(whole);
      const absNum = Math.abs(numerator);
      const absDen = Math.abs(denominator);
      const improperNum = sign * (absWhole * absDen + absNum);
      const decimal = improperNum / absDen;
      const g = gcdPair(Math.abs(improperNum), absDen) || 1;
      return [
        `Mixed number: ${whole} ${absNum}/${absDen}`,
        `Improper fraction: ${improperNum}/${absDen}`,
        `Simplified: ${improperNum / g}/${absDen / g}`,
        `Decimal: ${fmt(decimal)}`,
      ].join("\n");
    },
  },
  "exponent-calculator": {
    slug: "exponent-calculator",
    title: "Exponent Calculator",
    fields: [
      { id: "base", label: "Base", placeholder: "e.g. 2" },
      { id: "exponent", label: "Exponent", placeholder: "e.g. 10" },
    ],
    sample: { base: "2", exponent: "10" },
    compute: (v) => {
      const base = num(v, "base", "Base");
      const exponent = num(v, "exponent", "Exponent");
      const result = Math.pow(base, exponent);
      if (!Number.isFinite(result)) throw new Error("The result is too large or undefined.");
      return `${fmt(base)} ^ ${fmt(exponent)} = ${fmt(result)}`;
    },
  },
  "square-root-calculator": {
    slug: "square-root-calculator",
    title: "Square Root Calculator",
    fields: [{ id: "value", label: "Number", placeholder: "e.g. 144" }],
    sample: { value: "144" },
    compute: (v) => {
      const value = num(v, "value", "Number");
      if (value < 0) throw new Error("Square root needs a non-negative number.");
      return `√${fmt(value)} = ${fmt(Math.sqrt(value))}`;
    },
  },
  "cube-root-calculator": {
    slug: "cube-root-calculator",
    title: "Cube Root Calculator",
    fields: [{ id: "value", label: "Number", placeholder: "e.g. 27" }],
    sample: { value: "27" },
    compute: (v) => {
      const value = num(v, "value", "Number");
      return `∛${fmt(value)} = ${fmt(Math.cbrt(value))}`;
    },
  },
  "log-calculator": {
    slug: "log-calculator",
    title: "Log Calculator",
    fields: [
      { id: "value", label: "Number", placeholder: "e.g. 1000" },
      { id: "base", label: "Base (optional, default 10)", placeholder: "10" },
    ],
    sample: { value: "1000", base: "10" },
    compute: (v) => {
      const value = num(v, "value", "Number");
      const baseRaw = (v.base ?? "").trim();
      const base = baseRaw ? Number(baseRaw) : 10;
      if (value <= 0) throw new Error("Logarithm needs a positive number.");
      if (!Number.isFinite(base) || base <= 0 || base === 1) throw new Error("Base must be positive and not equal to 1.");
      return `log_${fmt(base)}(${fmt(value)}) = ${fmt(Math.log(value) / Math.log(base))}\nln(${fmt(value)}) = ${fmt(Math.log(value))}`;
    },
  },
  "factorial-calculator": {
    slug: "factorial-calculator",
    title: "Factorial Calculator",
    fields: [{ id: "n", label: "Non-negative integer", placeholder: "e.g. 10" }],
    sample: { n: "10" },
    compute: (v) => {
      const n = num(v, "n", "Non-negative integer");
      return `${n}! = ${factorialBig(n).toString()}`;
    },
  },
  "prime-factorization-calculator": {
    slug: "prime-factorization-calculator",
    title: "Prime Factorization Calculator",
    fields: [{ id: "n", label: "Integer greater than 1", placeholder: "e.g. 360" }],
    sample: { n: "360" },
    compute: (v) => {
      const n = num(v, "n", "Integer");
      if (!Number.isInteger(n) || n < 2) throw new Error("Enter an integer of 2 or more.");
      if (n > 1e12) throw new Error("Use a value up to 1 trillion.");
      let remaining = n;
      const factors: number[] = [];
      for (let p = 2; p * p <= remaining; p += p === 2 ? 1 : 2) {
        while (remaining % p === 0) {
          factors.push(p);
          remaining /= p;
        }
      }
      if (remaining > 1) factors.push(remaining);
      const grouped = new Map<number, number>();
      for (const f of factors) grouped.set(f, (grouped.get(f) ?? 0) + 1);
      const expression = [...grouped.entries()].map(([p, c]) => (c === 1 ? `${p}` : `${p}^${c}`)).join(" × ");
      return `${n} = ${expression}${isPrime(n) ? "\nThis number is prime." : ""}`;
    },
  },
  "gcd-calculator": {
    slug: "gcd-calculator",
    title: "GCD Calculator",
    fields: [{ id: "numbers", label: "Integers (comma or space separated)", placeholder: "e.g. 48, 180" }],
    sample: { numbers: "48, 180" },
    compute: (v) => {
      const nums = numList(v.numbers ?? "");
      if (nums.some((n) => !Number.isInteger(n))) throw new Error("Enter whole numbers only.");
      const result = nums.reduce((a, b) => gcdPair(a, b));
      return `GCD(${nums.join(", ")}) = ${result}`;
    },
  },
  "lcm-calculator": {
    slug: "lcm-calculator",
    title: "LCM Calculator",
    fields: [{ id: "numbers", label: "Integers (comma or space separated)", placeholder: "e.g. 12, 18" }],
    sample: { numbers: "12, 18" },
    compute: (v) => {
      const nums = numList(v.numbers ?? "");
      if (nums.some((n) => !Number.isInteger(n))) throw new Error("Enter whole numbers only.");
      if (nums.some((n) => n === 0)) return "LCM of a set containing zero is 0";
      const result = nums.reduce((a, b) => Math.abs(a * b) / (gcdPair(a, b) || 1));
      return `LCM(${nums.join(", ")}) = ${fmt(result)}`;
    },
  },
  "linear-equation-solver": {
    slug: "linear-equation-solver",
    title: "Linear Equation Solver",
    fields: [
      { id: "a", label: "a in ax + b = c", placeholder: "e.g. 2" },
      { id: "b", label: "b", placeholder: "e.g. 5" },
      { id: "c", label: "c", placeholder: "e.g. 17" },
    ],
    sample: { a: "2", b: "5", c: "17" },
    compute: (v) => {
      const a = num(v, "a", "a");
      const b = num(v, "b", "b");
      const c = num(v, "c", "c");
      if (a === 0) throw new Error("a cannot be zero in a linear equation.");
      const x = (c - b) / a;
      return `Equation: ${fmt(a)}x + ${fmt(b)} = ${fmt(c)}\nx = ${fmt(x)}`;
    },
  },
  "system-of-equations-solver": {
    slug: "system-of-equations-solver",
    title: "System of Equations Solver",
    fields: [
      { id: "a1", label: "a₁ in a₁x + b₁y = c₁", placeholder: "e.g. 2" },
      { id: "b1", label: "b₁", placeholder: "e.g. 1" },
      { id: "c1", label: "c₁", placeholder: "e.g. 5" },
      { id: "a2", label: "a₂ in a₂x + b₂y = c₂", placeholder: "e.g. 1" },
      { id: "b2", label: "b₂", placeholder: "e.g. -1" },
      { id: "c2", label: "c₂", placeholder: "e.g. 1" },
    ],
    sample: { a1: "2", b1: "1", c1: "5", a2: "1", b2: "-1", c2: "1" },
    compute: (v) => {
      const a1 = num(v, "a1", "a₁"), b1 = num(v, "b1", "b₁"), c1 = num(v, "c1", "c₁");
      const a2 = num(v, "a2", "a₂"), b2 = num(v, "b2", "b₂"), c2 = num(v, "c2", "c₂");
      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) < 1e-12) {
        const consistent = Math.abs(a1 * c2 - a2 * c1) < 1e-9 && Math.abs(b1 * c2 - b2 * c1) < 1e-9;
        return consistent ? "Infinitely many solutions (the equations are dependent)." : "No solution (the lines are parallel).";
      }
      const x = (c1 * b2 - c2 * b1) / det;
      const y = (a1 * c2 - a2 * c1) / det;
      return `x = ${fmt(x)}\ny = ${fmt(y)}`;
    },
  },
  "variance-calculator": {
    slug: "variance-calculator",
    title: "Variance Calculator",
    fields: [{ id: "numbers", label: "Numbers (comma or space separated)", placeholder: "e.g. 2, 4, 4, 4, 5, 5, 7, 9" }],
    sample: { numbers: "2, 4, 4, 4, 5, 5, 7, 9" },
    compute: (v) => {
      const nums = numList(v.numbers ?? "");
      const mean = nums.reduce((s, n) => s + n, 0) / nums.length;
      const sq = nums.reduce((s, n) => s + (n - mean) ** 2, 0);
      const pop = sq / nums.length;
      const sample = nums.length > 1 ? sq / (nums.length - 1) : NaN;
      return [
        `Count: ${nums.length}`,
        `Mean: ${fmt(mean)}`,
        `Population variance: ${fmt(pop)}`,
        `Population standard deviation: ${fmt(Math.sqrt(pop))}`,
        nums.length > 1 ? `Sample variance: ${fmt(sample)}` : "Sample variance: needs at least 2 values",
        nums.length > 1 ? `Sample standard deviation: ${fmt(Math.sqrt(sample))}` : "",
      ].filter(Boolean).join("\n");
    },
  },
  "permutation-calculator": {
    slug: "permutation-calculator",
    title: "Permutation Calculator",
    fields: [
      { id: "n", label: "Total items (n)", placeholder: "e.g. 5" },
      { id: "r", label: "Items chosen (r)", placeholder: "e.g. 3" },
    ],
    sample: { n: "5", r: "3" },
    compute: (v) => `P(${num(v, "n", "n")}, ${num(v, "r", "r")}) = ${nPr(num(v, "n", "n"), num(v, "r", "r")).toString()}`,
  },
  "combination-calculator": {
    slug: "combination-calculator",
    title: "Combination Calculator",
    fields: [
      { id: "n", label: "Total items (n)", placeholder: "e.g. 5" },
      { id: "r", label: "Items chosen (r)", placeholder: "e.g. 3" },
    ],
    sample: { n: "5", r: "3" },
    compute: (v) => `C(${num(v, "n", "n")}, ${num(v, "r", "r")}) = ${nCr(num(v, "n", "n"), num(v, "r", "r")).toString()}`,
  },
  "probability-calculator": {
    slug: "probability-calculator",
    title: "Probability Calculator",
    fields: [
      { id: "favorable", label: "Favorable outcomes", placeholder: "e.g. 1" },
      { id: "total", label: "Total outcomes", placeholder: "e.g. 6" },
    ],
    sample: { favorable: "1", total: "6" },
    compute: (v) => {
      const favorable = num(v, "favorable", "Favorable outcomes");
      const total = num(v, "total", "Total outcomes");
      if (total <= 0) throw new Error("Total outcomes must be greater than zero.");
      if (favorable < 0 || favorable > total) throw new Error("Favorable outcomes must be between 0 and total outcomes.");
      const p = favorable / total;
      const g = gcdPair(favorable, total) || 1;
      return `Probability: ${favorable / g}/${total / g}\nDecimal: ${fmt(p)}\nPercentage: ${fmt(p * 100)}%\nOdds against: ${total - favorable}:${favorable}`;
    },
  },
  "determinant-calculator": {
    slug: "determinant-calculator",
    title: "Determinant Calculator",
    fields: [
      { id: "a", label: "a (row 1, column 1)", placeholder: "e.g. 1" },
      { id: "b", label: "b (row 1, column 2)", placeholder: "e.g. 2" },
      { id: "c", label: "c (row 2, column 1)", placeholder: "e.g. 3" },
      { id: "d", label: "d (row 2, column 2)", placeholder: "e.g. 4" },
    ],
    sample: { a: "1", b: "2", c: "3", d: "4" },
    compute: (v) => {
      const a = num(v, "a", "a"), b = num(v, "b", "b"), c = num(v, "c", "c"), d = num(v, "d", "d");
      return `Matrix: [[${fmt(a)}, ${fmt(b)}], [${fmt(c)}, ${fmt(d)}]]\nDeterminant = ad − bc = ${fmt(a * d - b * c)}`;
    },
  },
  "vector-calculator": {
    slug: "vector-calculator",
    title: "Vector Calculator",
    fields: [
      { id: "ax", label: "Aₓ", placeholder: "e.g. 3" },
      { id: "ay", label: "Aᵧ", placeholder: "e.g. 4" },
      { id: "az", label: "A₂", placeholder: "e.g. 0" },
      { id: "bx", label: "Bₓ", placeholder: "e.g. 1" },
      { id: "by", label: "Bᵧ", placeholder: "e.g. 2" },
      { id: "bz", label: "B₂", placeholder: "e.g. 0" },
    ],
    sample: { ax: "3", ay: "4", az: "0", bx: "1", by: "2", bz: "0" },
    compute: (v) => {
      const ax = num(v, "ax", "Aₓ"), ay = num(v, "ay", "Aᵧ"), az = num(v, "az", "A₂");
      const bx = num(v, "bx", "Bₓ"), by = num(v, "by", "Bᵧ"), bz = num(v, "bz", "B₂");
      const dot = ax * bx + ay * by + az * bz;
      const cross = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      return [
        `|A| = ${fmt(Math.hypot(ax, ay, az))}`,
        `|B| = ${fmt(Math.hypot(bx, by, bz))}`,
        `Dot product A·B = ${fmt(dot)}`,
        `Cross product A×B = (${cross.map((n) => fmt(n)).join(", ")})`,
      ].join("\n");
    },
  },
  "triangle-calculator": {
    slug: "triangle-calculator",
    title: "Triangle Calculator",
    fields: [
      { id: "a", label: "Side a", placeholder: "e.g. 3" },
      { id: "b", label: "Side b", placeholder: "e.g. 4" },
      { id: "c", label: "Side c", placeholder: "e.g. 5" },
    ],
    sample: { a: "3", b: "4", c: "5" },
    compute: (v) => {
      const a = num(v, "a", "Side a"), b = num(v, "b", "Side b"), c = num(v, "c", "Side c");
      if (a <= 0 || b <= 0 || c <= 0) throw new Error("All sides must be positive.");
      if (a + b <= c || a + c <= b || b + c <= a) throw new Error("These sides cannot form a triangle.");
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      const angle = (opposite: number, x: number, y: number) => (Math.acos((x * x + y * y - opposite * opposite) / (2 * x * y)) * 180) / Math.PI;
      const sides = [a, b, c].sort((x, y) => x - y);
      const type = sides[0] === sides[2] ? "Equilateral" : sides[0] === sides[1] || sides[1] === sides[2] ? "Isosceles" : "Scalene";
      const right = Math.abs(sides[0] ** 2 + sides[1] ** 2 - sides[2] ** 2) < 1e-9;
      return [
        `Perimeter: ${fmt(a + b + c)}`,
        `Area: ${fmt(area)}`,
        `Angles: A=${fmt(angle(a, b, c))}°, B=${fmt(angle(b, a, c))}°, C=${fmt(angle(c, a, b))}°`,
        `Type: ${type}${right ? " right" : ""} triangle`,
      ].join("\n");
    },
  },
  "pythagorean-theorem-calculator": {
    slug: "pythagorean-theorem-calculator",
    title: "Pythagorean Theorem Calculator",
    fields: [
      { id: "a", label: "Leg a", placeholder: "e.g. 3" },
      { id: "b", label: "Leg b", placeholder: "e.g. 4" },
    ],
    sample: { a: "3", b: "4" },
    compute: (v) => {
      const a = num(v, "a", "Leg a"), b = num(v, "b", "Leg b");
      if (a <= 0 || b <= 0) throw new Error("Legs must be positive numbers.");
      const c = Math.hypot(a, b);
      return `a² + b² = c²\n${fmt(a)}² + ${fmt(b)}² = ${fmt(c)}²\nHypotenuse c = ${fmt(c)}`;
    },
  },
  "circle-calculator": {
    slug: "circle-calculator",
    title: "Circle Calculator",
    fields: [{ id: "r", label: "Radius", placeholder: "e.g. 7" }],
    sample: { r: "7" },
    compute: (v) => {
      const r = num(v, "r", "Radius");
      if (r < 0) throw new Error("Radius cannot be negative.");
      return [
        `Diameter: ${fmt(2 * r)}`,
        `Circumference: ${fmt(2 * Math.PI * r)}`,
        `Area: ${fmt(Math.PI * r * r)}`,
      ].join("\n");
    },
  },
};

export const PHASE1_CALCULATOR_SLUGS = Object.keys(CALCULATORS_PHASE1);

export function getCalculatorDefinition(slug: string): CalculatorDefinition {
  const definition = CALCULATORS_PHASE1[slug];
  if (!definition) throw new Error(`Unknown calculator: ${slug}`);
  return definition;
}
