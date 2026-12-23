import { parseNumberList } from "@/lib/engines/calculators";
import { calculateEmi, calculateIncomeTaxIndia } from "@/lib/engines/finance";

/* ------------------------------------------------------------------ */
/* 1. Converters (7)                                                  */
/* ------------------------------------------------------------------ */

export type SpeedUnit = "mps" | "kmh" | "mph" | "knot" | "fps";

const SPEED_TO_MPS: Record<SpeedUnit, number> = {
  mps: 1,
  kmh: 1 / 3.6,
  mph: 0.44704,
  knot: 0.514444,
  fps: 0.3048,
};

export function convertSpeed(value: number, from: SpeedUnit, to: SpeedUnit): number {
  if (!Number.isFinite(value)) throw new Error("Enter a valid numeric speed.");
  const mps = value * SPEED_TO_MPS[from];
  return mps / SPEED_TO_MPS[to];
}

export type TimeUnit = "ms" | "s" | "min" | "hr" | "day" | "week" | "month" | "year";

const TIME_TO_SECONDS: Record<TimeUnit, number> = {
  ms: 0.001,
  s: 1,
  min: 60,
  hr: 3600,
  day: 86400,
  week: 604800,
  month: 2629746,
  year: 31556952,
};

export function convertTime(value: number, from: TimeUnit, to: TimeUnit): number {
  if (!Number.isFinite(value)) throw new Error("Enter a valid numeric duration.");
  const seconds = value * TIME_TO_SECONDS[from];
  return seconds / TIME_TO_SECONDS[to];
}

export type CookingUnit = "ml" | "tsp" | "tbsp" | "fl_oz" | "cup" | "pint" | "quart" | "liter";

const COOKING_TO_ML: Record<CookingUnit, number> = {
  ml: 1,
  tsp: 4.92892,
  tbsp: 14.7868,
  fl_oz: 29.5735,
  cup: 236.588,
  pint: 473.176,
  quart: 946.353,
  liter: 1000,
};

export function convertCookingVolume(
  value: number,
  from: CookingUnit,
  to: CookingUnit
): number {
  if (!Number.isFinite(value)) throw new Error("Enter a valid numeric measurement.");
  const ml = value * COOKING_TO_ML[from];
  return ml / COOKING_TO_ML[to];
}

export type IngredientId =
  | "all-purpose-flour"
  | "sugar"
  | "brown-sugar"
  | "butter"
  | "rice"
  | "oats"
  | "milk"
  | "water"
  | "honey";

export const INGREDIENT_GRAMS_PER_CUP: Record<
  IngredientId,
  { label: string; gramsPerCup: number }
> = {
  "all-purpose-flour": { label: "All-purpose flour", gramsPerCup: 120 },
  sugar: { label: "Granulated sugar", gramsPerCup: 200 },
  "brown-sugar": { label: "Packed brown sugar", gramsPerCup: 213 },
  butter: { label: "Butter", gramsPerCup: 227 },
  rice: { label: "Uncooked white rice", gramsPerCup: 185 },
  oats: { label: "Rolled oats", gramsPerCup: 90 },
  milk: { label: "Milk", gramsPerCup: 245 },
  water: { label: "Water", gramsPerCup: 237 },
  honey: { label: "Honey", gramsPerCup: 340 },
};

export function cupsToGrams(
  cups: number,
  ingredient: IngredientId
): { grams: number; ounces: number; kilograms: number } {
  if (!Number.isFinite(cups) || cups < 0) {
    throw new Error("Enter a non-negative number of cups.");
  }
  const grams = cups * INGREDIENT_GRAMS_PER_CUP[ingredient].gramsPerCup;
  return {
    grams: Number(grams.toFixed(2)),
    ounces: Number((grams / 28.3495).toFixed(2)),
    kilograms: Number((grams / 1000).toFixed(4)),
  };
}

export function convertShoeSize(
  usSize: number,
  gender: "men" | "women"
): { us: number; uk: number; eu: number; cm: number } {
  if (!Number.isFinite(usSize) || usSize < 2 || usSize > 18) {
    throw new Error("Enter a US shoe size between 2 and 18.");
  }
  const uk = gender === "men" ? usSize - 1 : usSize - 2;
  const eu = gender === "men" ? Math.round(usSize + 33) : Math.round(usSize + 31);
  const cm =
    gender === "men"
      ? Number((22 + (usSize - 4) * 0.85).toFixed(1))
      : Number((21.5 + (usSize - 5) * 0.85).toFixed(1));
  return { us: usSize, uk, eu, cm };
}

export function convertAcresToSqFt(
  value: number,
  direction: "acres-to-sqft" | "sqft-to-acres"
): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Enter a non-negative area value.");
  }
  return direction === "acres-to-sqft" ? value * 43560 : value / 43560;
}

export function convertSqFtToSqM(
  value: number,
  direction: "sqft-to-sqm" | "sqm-to-sqft"
): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Enter a non-negative area value.");
  }
  const factor = 0.09290304;
  return direction === "sqft-to-sqm" ? value * factor : value / factor;
}

/* ------------------------------------------------------------------ */
/* 2. Calculators & Math (11)                                         */
/* ------------------------------------------------------------------ */

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function calculateFraction(
  n1: number,
  d1: number,
  n2: number,
  d2: number,
  op: "add" | "sub" | "mul" | "div"
): { numerator: number; denominator: number; decimal: number; mixed: string } {
  if (![n1, d1, n2, d2].every(Number.isInteger)) {
    throw new Error("Use whole integers for numerators and denominators.");
  }
  if (d1 === 0 || d2 === 0) throw new Error("Denominator cannot be zero.");

  let num = 0;
  let den = 1;
  if (op === "add") {
    num = n1 * d2 + n2 * d1;
    den = d1 * d2;
  } else if (op === "sub") {
    num = n1 * d2 - n2 * d1;
    den = d1 * d2;
  } else if (op === "mul") {
    num = n1 * n2;
    den = d1 * d2;
  } else {
    if (n2 === 0) throw new Error("Cannot divide by zero.");
    num = n1 * d2;
    den = d1 * n2;
  }

  if (den < 0) {
    num = -num;
    den = -den;
  }
  const divisor = num === 0 ? den : gcd(num, den);
  const sn = num / divisor;
  const sd = den / divisor;
  const whole = Math.trunc(sn / sd);
  const rem = Math.abs(sn % sd);
  const mixed =
    rem === 0 ? String(whole) : whole !== 0 ? `${whole} ${rem}/${sd}` : `${sn}/${sd}`;

  return {
    numerator: sn,
    denominator: sd,
    decimal: Number((sn / sd).toFixed(6)),
    mixed,
  };
}

export interface GradeRow {
  label: string;
  score: number;
  weight: number;
}

export function calculateWeightedGrade(rows: GradeRow[]): {
  weightedAverage: number;
  totalWeight: number;
  letterGrade: string;
} {
  const valid = rows.filter((r) => Number.isFinite(r.score) && Number.isFinite(r.weight) && r.weight > 0);
  if (valid.length === 0) {
    throw new Error("Add at least one item with a positive weight.");
  }
  const totalWeight = valid.reduce((sum, r) => sum + r.weight, 0);
  const weightedSum = valid.reduce((sum, r) => sum + r.score * r.weight, 0);
  const weightedAverage = Number((weightedSum / totalWeight).toFixed(2));

  let letterGrade = "F";
  if (weightedAverage >= 90) letterGrade = "A+";
  else if (weightedAverage >= 85) letterGrade = "A";
  else if (weightedAverage >= 80) letterGrade = "A-";
  else if (weightedAverage >= 75) letterGrade = "B+";
  else if (weightedAverage >= 70) letterGrade = "B";
  else if (weightedAverage >= 65) letterGrade = "C+";
  else if (weightedAverage >= 60) letterGrade = "C";
  else if (weightedAverage >= 50) letterGrade = "D";

  return { weightedAverage, totalWeight, letterGrade };
}

export function percentageToCgpa(
  percentage: number,
  scale: 10 | 4 = 10,
  divisor = 9.5
): number {
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new Error("Enter a percentage between 0 and 100.");
  }
  if (scale === 4) {
    return Number(((percentage / 100) * 4).toFixed(2));
  }
  const safeDiv = divisor > 0 ? divisor : 9.5;
  return Number(Math.min(10, percentage / safeDiv).toFixed(2));
}

export function calculateBmr(options: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: "male" | "female";
}): { bmr: number } {
  const { weightKg, heightCm, age, sex } = options;
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) {
    throw new Error("Enter positive weight, height and age.");
  }
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(sex === "male" ? base + 5 : base - 161);
  return { bmr };
}

export const ACTIVITY_MULTIPLIERS = {
  sedentary: { label: "Sedentary (little or no exercise)", factor: 1.2 },
  light: { label: "Lightly active (1–3 days/week)", factor: 1.375 },
  moderate: { label: "Moderately active (3–5 days/week)", factor: 1.55 },
  active: { label: "Very active (6–7 days/week)", factor: 1.725 },
  extra: { label: "Extra active (physical job or 2x training)", factor: 1.9 },
} as const;

export function calculateDailyCalories(
  bmr: number,
  activity: keyof typeof ACTIVITY_MULTIPLIERS
): {
  maintenance: number;
  mildLoss: number;
  weightLoss: number;
  mildGain: number;
} {
  const maintenance = Math.round(bmr * ACTIVITY_MULTIPLIERS[activity].factor);
  return {
    maintenance,
    mildLoss: Math.max(1200, maintenance - 250),
    weightLoss: Math.max(1200, maintenance - 500),
    mildGain: maintenance + 300,
  };
}

export function calculateWaterIntake(
  weightKg: number,
  exerciseMinutes = 0
): { liters: number; ml: number; glasses250ml: number } {
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new Error("Enter a positive body weight.");
  }
  const extraMl = Math.max(0, exerciseMinutes) * 12;
  const ml = Math.round(weightKg * 35 + extraMl);
  return {
    ml,
    liters: Number((ml / 1000).toFixed(2)),
    glasses250ml: Math.ceil(ml / 250),
  };
}

export function checkPrimeNumber(n: number): {
  isPrime: boolean;
  factors: number[];
  reason: string;
} {
  if (!Number.isInteger(n) || n < 0 || n > 1_000_000_000) {
    throw new Error("Enter an integer between 0 and 1,000,000,000.");
  }
  if (n < 2) {
    return { isPrime: false, factors: n === 1 ? [1] : [], reason: `${n} is not a prime number.` };
  }
  if (n === 2) return { isPrime: true, factors: [2], reason: "2 is the only even prime number." };

  const factors: number[] = [];
  let rem = n;
  while (rem % 2 === 0) {
    factors.push(2);
    rem /= 2;
  }
  for (let d = 3; d * d <= rem; d += 2) {
    while (rem % d === 0) {
      factors.push(d);
      rem /= d;
    }
  }
  if (rem > 1) factors.push(rem);

  const isPrime = factors.length === 1 && factors[0] === n;
  return {
    isPrime,
    factors,
    reason: isPrime
      ? `${n} is prime (divisible only by 1 and ${n}).`
      : `${n} is composite (${factors.join(" × ")}).`,
  };
}

export function calculateGcdLcmList(input: string): { gcd: number; lcm: number; count: number } {
  const nums = parseNumberList(input).map((n) => Math.trunc(Math.abs(n)));
  if (nums.length < 2) {
    throw new Error("Enter at least two integers separated by commas or spaces.");
  }
  let g = nums[0];
  let l = nums[0];
  for (let i = 1; i < nums.length; i += 1) {
    g = gcd(g, nums[i]);
    l = lcm(l, nums[i]);
  }
  return { gcd: g, lcm: l, count: nums.length };
}

export function solveQuadratic(a: number, b: number, c: number): {
  discriminant: number;
  nature: string;
  roots: string[];
} {
  if (a === 0) throw new Error("Coefficient 'a' must not be zero for a quadratic equation.");
  const d = b * b - 4 * a * c;
  if (d > 0) {
    const r1 = (-b + Math.sqrt(d)) / (2 * a);
    const r2 = (-b - Math.sqrt(d)) / (2 * a);
    return {
      discriminant: Number(d.toFixed(6)),
      nature: "Two distinct real roots",
      roots: [Number(r1.toFixed(6)).toString(), Number(r2.toFixed(6)).toString()],
    };
  }
  if (d === 0) {
    const r = -b / (2 * a);
    return {
      discriminant: 0,
      nature: "One repeated real root",
      roots: [Number(r.toFixed(6)).toString()],
    };
  }
  const real = (-b / (2 * a)).toFixed(4);
  const imag = (Math.sqrt(-d) / (2 * a)).toFixed(4);
  return {
    discriminant: Number(d.toFixed(6)),
    nature: "Two complex conjugate roots",
    roots: [`${real} + ${imag}i`, `${real} - ${imag}i`],
  };
}

export function calculateStdDev(
  input: string,
  mode: "population" | "sample" = "sample"
): {
  count: number;
  mean: number;
  variance: number;
  stdDev: number;
} {
  const values = parseNumberList(input);
  if (values.length === 0) throw new Error("Enter numbers separated by commas or spaces.");
  if (mode === "sample" && values.length < 2) {
    throw new Error("Sample standard deviation requires at least 2 numbers.");
  }
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const sqDiff = values.reduce((s, v) => s + (v - mean) ** 2, 0);
  const denom = mode === "sample" ? values.length - 1 : values.length;
  const variance = sqDiff / denom;
  return {
    count: values.length,
    mean: Number(mean.toFixed(4)),
    variance: Number(variance.toFixed(4)),
    stdDev: Number(Math.sqrt(variance).toFixed(4)),
  };
}

export function calculatePermComb(n: number, r: number): {
  permutations: string;
  combinations: string;
} {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
    throw new Error("Enter integers with 0 ≤ r ≤ n.");
  }
  if (n > 170) throw new Error("Maximum n supported is 170.");
  let perm = BigInt(1);
  for (let i = 0; i < r; i += 1) {
    perm *= BigInt(n - i);
  }
  let rFact = BigInt(1);
  for (let i = 2; i <= r; i += 1) {
    rFact *= BigInt(i);
  }
  const comb = perm / rFact;
  return {
    permutations: perm.toString(),
    combinations: comb.toString(),
  };
}

/* ------------------------------------------------------------------ */
/* 3. Finance (7)                                                     */
/* ------------------------------------------------------------------ */

export function calculateMortgage(options: {
  homePrice: number;
  downPayment: number;
  annualRate: number;
  years: number;
  annualPropertyTax?: number;
  annualInsurance?: number;
}): {
  loanAmount: number;
  monthlyPrincipalInterest: number;
  monthlyTaxInsurance: number;
  totalMonthlyPayment: number;
  totalInterest: number;
} {
  const loanAmount = Math.max(0, options.homePrice - options.downPayment);
  if (loanAmount <= 0 || options.years <= 0) {
    throw new Error("Loan amount and term must be greater than zero.");
  }
  const emiRes = calculateEmi(loanAmount, options.annualRate, options.years * 12);
  const monthlyTaxInsurance =
    ((options.annualPropertyTax ?? 0) + (options.annualInsurance ?? 0)) / 12;
  return {
    loanAmount,
    monthlyPrincipalInterest: emiRes.monthlyEmi,
    monthlyTaxInsurance: Number(monthlyTaxInsurance.toFixed(2)),
    totalMonthlyPayment: Number((emiRes.monthlyEmi + monthlyTaxInsurance).toFixed(2)),
    totalInterest: emiRes.totalInterest,
  };
}

export function calculateInflation(
  amount: number,
  annualRatePercent: number,
  years: number
): { futureCost: number; purchasingPower: number } {
  if (amount < 0 || years < 0) throw new Error("Amount and years must be non-negative.");
  const factor = (1 + annualRatePercent / 100) ** years;
  return {
    futureCost: Number((amount * factor).toFixed(2)),
    purchasingPower: Number((amount / factor).toFixed(2)),
  };
}

export function calculateHraExemption(options: {
  basicSalaryMonthly: number;
  hraReceivedMonthly: number;
  rentPaidMonthly: number;
  isMetro: boolean;
}): {
  exemptMonthly: number;
  taxableMonthly: number;
  exemptAnnual: number;
} {
  const { basicSalaryMonthly, hraReceivedMonthly, rentPaidMonthly, isMetro } = options;
  if (basicSalaryMonthly <= 0) throw new Error("Enter a positive monthly basic salary.");
  const rule1 = Math.max(0, hraReceivedMonthly);
  const rule2 = basicSalaryMonthly * (isMetro ? 0.5 : 0.4);
  const rule3 = Math.max(0, rentPaidMonthly - 0.1 * basicSalaryMonthly);
  const exemptMonthly = Math.round(Math.min(rule1, rule2, rule3));
  const taxableMonthly = Math.max(0, Math.round(hraReceivedMonthly - exemptMonthly));
  return {
    exemptMonthly,
    taxableMonthly,
    exemptAnnual: exemptMonthly * 12,
  };
}

export function calculateGratuity(
  lastDrawnMonthlyWage: number,
  yearsOfService: number,
  coveredUnderAct = true
): { gratuity: number; roundedYears: number } {
  if (lastDrawnMonthlyWage <= 0 || yearsOfService < 0) {
    throw new Error("Enter valid salary and service years.");
  }
  const roundedYears = Math.round(yearsOfService);
  const divisor = coveredUnderAct ? 26 : 30;
  const gratuity = Math.round((lastDrawnMonthlyWage * 15 * roundedYears) / divisor);
  return { gratuity, roundedYears };
}

export function calculateInHandSalaryIndia(options: {
  annualCtc: number;
  employeePfMonthly?: number;
  professionalTaxMonthly?: number;
  regime?: "new" | "old";
}): {
  grossMonthly: number;
  employeePfMonthly: number;
  monthlyIncomeTax: number;
  professionalTaxMonthly: number;
  inHandMonthly: number;
  inHandAnnual: number;
} {
  if (options.annualCtc <= 0) throw new Error("Enter a positive annual CTC.");
  const pfMonthly = options.employeePfMonthly ?? Math.min(1800, Math.round((options.annualCtc * 0.4 * 0.12) / 12));
  const ptMonthly = options.professionalTaxMonthly ?? 200;
  const taxResult = calculateIncomeTaxIndia({
    grossIncome: options.annualCtc,
    regime: options.regime ?? "new",
    salaried: true,
    deductions: 0,
  });
  const monthlyIncomeTax = Math.round(taxResult.totalTax / 12);
  const grossMonthly = Math.round(options.annualCtc / 12);
  const inHandMonthly = Math.max(0, grossMonthly - pfMonthly - ptMonthly - monthlyIncomeTax);
  return {
    grossMonthly,
    employeePfMonthly: pfMonthly,
    monthlyIncomeTax,
    professionalTaxMonthly: ptMonthly,
    inHandMonthly,
    inHandAnnual: inHandMonthly * 12,
  };
}

export const TDS_SECTIONS = {
  "194J_tech": { label: "194J — Technical / Call Center (2%)", rate: 2 },
  "194J_prof": { label: "194J — Professional Fees (10%)", rate: 10 },
  "194C_ind": { label: "194C — Contractor Individual/HUF (1%)", rate: 1 },
  "194C_oth": { label: "194C — Contractor Company/Other (2%)", rate: 2 },
  "194H": { label: "194H — Commission / Brokerage (2%)", rate: 2 },
  "194I_rent": { label: "194I(b) — Rent of Land/Building (10%)", rate: 10 },
  "194A": { label: "194A — Interest other than securities (10%)", rate: 10 },
} as const;

export function calculateTds(
  amount: number,
  ratePercent: number,
  panAvailable = true
): { tdsAmount: number; netPayable: number; effectiveRate: number } {
  if (amount < 0) throw new Error("Enter a non-negative payment amount.");
  const effectiveRate = panAvailable ? ratePercent : Math.max(ratePercent, 20);
  const tdsAmount = Number(((amount * effectiveRate) / 100).toFixed(2));
  return {
    tdsAmount,
    netPayable: Number((amount - tdsAmount).toFixed(2)),
    effectiveRate,
  };
}

export function calculateBreakEven(
  fixedCosts: number,
  unitPrice: number,
  variableCostPerUnit: number
): {
  contributionMargin: number;
  breakEvenUnits: number;
  breakEvenRevenue: number;
} {
  if (fixedCosts < 0 || unitPrice <= 0 || variableCostPerUnit < 0) {
    throw new Error("Enter valid positive price and non-negative costs.");
  }
  const contributionMargin = unitPrice - variableCostPerUnit;
  if (contributionMargin <= 0) {
    throw new Error("Selling price per unit must exceed variable cost per unit.");
  }
  const breakEvenUnits = Math.ceil(fixedCosts / contributionMargin);
  return {
    contributionMargin: Number(contributionMargin.toFixed(2)),
    breakEvenUnits,
    breakEvenRevenue: Number((breakEvenUnits * unitPrice).toFixed(2)),
  };
}
