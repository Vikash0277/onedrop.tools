export type Gender = "male" | "female";

export interface BodyFatInput {
  gender: Gender;
  heightCm: number;
  waistCm: number;
  neckCm: number;
  hipCm?: number;
  weightKg?: number;
}

export interface BodyFatResult {
  bodyFatPercent: number;
  category: string;
  fatMassKg: number | null;
  leanMassKg: number | null;
}

function assertPositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be greater than zero.`);
  }
}

function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function calculateBodyFat(input: BodyFatInput): BodyFatResult {
  const { gender, heightCm, waistCm, neckCm, hipCm, weightKg } = input;
  assertPositive(heightCm, "Height");
  assertPositive(waistCm, "Waist");
  assertPositive(neckCm, "Neck");

  if (heightCm < 100 || heightCm > 250) {
    throw new Error("Enter a height between 100 and 250 cm.");
  }

  let percent: number;
  const heightIn = heightCm / 2.54;
  const waistIn = waistCm / 2.54;
  const neckIn = neckCm / 2.54;
  if (gender === "male") {
    if (waistCm <= neckCm) {
      throw new Error("Waist must be larger than neck for the US Navy formula.");
    }
    percent =
      86.01 * Math.log10(waistIn - neckIn) -
      70.041 * Math.log10(heightIn) +
      36.76;
  } else {
    if (hipCm === undefined || !Number.isFinite(hipCm) || hipCm <= 0) {
      throw new Error("Enter a hip measurement for the female formula.");
    }
    if (waistCm + hipCm <= neckCm) {
      throw new Error("Waist plus hip must be larger than neck for the US Navy formula.");
    }
    percent =
      163.205 * Math.log10(waistIn + hipCm / 2.54 - neckIn) -
      97.684 * Math.log10(heightIn) -
      78.387;
  }

  if (!Number.isFinite(percent)) {
    throw new Error("Could not estimate body fat from those measurements.");
  }
  percent = Math.max(2, Math.min(70, percent));

  const categories =
    gender === "male"
      ? [
          { max: 6, label: "Essential fat" },
          { max: 14, label: "Athletic" },
          { max: 18, label: "Fitness" },
          { max: 25, label: "Average" },
          { max: Infinity, label: "Above average" },
        ]
      : [
          { max: 14, label: "Essential fat" },
          { max: 21, label: "Athletic" },
          { max: 25, label: "Fitness" },
          { max: 32, label: "Average" },
          { max: Infinity, label: "Above average" },
        ];
  const category =
    categories.find((item) => percent < item.max)?.label ?? "Average";

  const mass = weightKg && weightKg > 0 ? weightKg : null;
  return {
    bodyFatPercent: round(percent),
    category,
    fatMassKg: mass ? round((mass * percent) / 100) : null,
    leanMassKg: mass ? round(mass - (mass * percent) / 100) : null,
  };
}

export interface IdealWeightInput {
  gender: Gender;
  heightCm: number;
}

export interface IdealWeightResult {
  devineKg: number;
  robinsonKg: number;
  millerKg: number;
  hamwiKg: number;
  healthyMinKg: number;
  healthyMaxKg: number;
}

export function calculateIdealWeight(input: IdealWeightInput): IdealWeightResult {
  const { gender, heightCm } = input;
  assertPositive(heightCm, "Height");
  if (heightCm < 120 || heightCm > 230) {
    throw new Error("Enter a height between 120 and 230 cm.");
  }
  const inchesOverFiveFeet = heightCm / 2.54 - 60;
  const male = gender === "male";
  const devineKg = (male ? 50 : 45.5) + 2.3 * inchesOverFiveFeet;
  const robinsonKg = (male ? 52 : 49) + (male ? 1.9 : 1.7) * inchesOverFiveFeet;
  const millerKg = (male ? 56.2 : 53.1) + (male ? 1.41 : 1.36) * inchesOverFiveFeet;
  const hamwiKg = (male ? 48 : 45.5) + (male ? 2.7 : 2.2) * inchesOverFiveFeet;
  const meters = heightCm / 100;
  const healthyMinKg = 18.5 * meters * meters;
  const healthyMaxKg = 24.9 * meters * meters;

  return {
    devineKg: round(Math.max(0, devineKg)),
    robinsonKg: round(Math.max(0, robinsonKg)),
    millerKg: round(Math.max(0, millerKg)),
    hamwiKg: round(Math.max(0, hamwiKg)),
    healthyMinKg: round(healthyMinKg),
    healthyMaxKg: round(healthyMaxKg),
  };
}

export type ProteinActivity =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "athlete";

const PROTEIN_FACTORS: Record<ProteinActivity, number> = {
  sedentary: 0.8,
  light: 1,
  moderate: 1.2,
  active: 1.6,
  athlete: 2,
};

export interface ProteinIntakeResult {
  gramsPerKg: number;
  grams: number;
  calories: number;
  lowGrams: number;
  highGrams: number;
}

export function calculateProteinIntake(
  weightKg: number,
  activity: ProteinActivity
): ProteinIntakeResult {
  assertPositive(weightKg, "Weight");
  if (weightKg > 400) {
    throw new Error("Enter a weight of 400 kg or less.");
  }
  const factor = PROTEIN_FACTORS[activity];
  if (factor === undefined) {
    throw new Error("Choose a valid activity level.");
  }
  const grams = weightKg * factor;
  return {
    gramsPerKg: factor,
    grams: Math.round(grams),
    calories: Math.round(grams * 4),
    lowGrams: Math.round(weightKg * Math.max(0.8, factor - 0.2)),
    highGrams: Math.round(weightKg * (factor + 0.2)),
  };
}

function parseIsoDate(value: string, label: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} must be a valid date.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`${label} must be a valid date.`);
  }
  return date;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export interface PregnancyDueDateInput {
  lmp: string;
  cycleLength?: number;
  today?: string;
}

export interface PregnancyDueDateResult {
  dueDate: string;
  gestationalDays: number;
  gestationalWeeks: number;
  extraDays: number;
  trimester: string;
  daysRemaining: number;
  progressPercent: number;
}

export function calculatePregnancyDueDate(
  input: PregnancyDueDateInput
): PregnancyDueDateResult {
  const lmp = parseIsoDate(input.lmp, "Last period start date");
  const cycleLength = input.cycleLength ?? 28;
  if (!Number.isFinite(cycleLength) || cycleLength < 20 || cycleLength > 45) {
    throw new Error("Enter a cycle length between 20 and 45 days.");
  }
  const today = input.today
    ? parseIsoDate(input.today, "Today's date")
    : new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  if (today.getTime() < lmp.getTime()) {
    throw new Error("Last period date cannot be after today.");
  }
  const gestationalDays = Math.floor(
    (today.getTime() - lmp.getTime()) / 86400000
  );
  if (gestationalDays > 320) {
    throw new Error("That start date is more than 45 weeks ago. Check the date.");
  }
  const due = addDays(lmp, 280 + (cycleLength - 28));
  const daysRemaining = Math.max(
    0,
    Math.ceil((due.getTime() - today.getTime()) / 86400000)
  );
  const weeks = Math.floor(gestationalDays / 7);
  const trimester = weeks < 14 ? "First trimester" : weeks < 28 ? "Second trimester" : "Third trimester";

  return {
    dueDate: isoDate(due),
    gestationalDays,
    gestationalWeeks: weeks,
    extraDays: gestationalDays % 7,
    trimester,
    daysRemaining,
    progressPercent: round(Math.min(100, (gestationalDays / 280) * 100)),
  };
}

export interface OvulationInput {
  lmp: string;
  cycleLength?: number;
}

export interface OvulationResult {
  ovulationDate: string;
  fertileStart: string;
  fertileEnd: string;
  nextPeriodDate: string;
}

export function calculateOvulation(input: OvulationInput): OvulationResult {
  const lmp = parseIsoDate(input.lmp, "Last period start date");
  const cycleLength = input.cycleLength ?? 28;
  if (!Number.isFinite(cycleLength) || cycleLength < 20 || cycleLength > 45) {
    throw new Error("Enter a cycle length between 20 and 45 days.");
  }
  const nextPeriod = addDays(lmp, cycleLength);
  const ovulation = addDays(nextPeriod, -14);
  return {
    ovulationDate: isoDate(ovulation),
    fertileStart: isoDate(addDays(ovulation, -5)),
    fertileEnd: isoDate(addDays(ovulation, 1)),
    nextPeriodDate: isoDate(nextPeriod),
  };
}

export interface HeartRateZone {
  name: string;
  low: number;
  high: number;
  description: string;
}

export interface HeartRateZonesResult {
  maxHeartRate: number;
  method: "max" | "karvonen";
  zones: HeartRateZone[];
}

const HR_ZONE_DEFS: Array<{
  name: string;
  lowPct: number;
  highPct: number;
  description: string;
}> = [
  { name: "Zone 1 · Recovery", lowPct: 0.5, highPct: 0.6, description: "Easy breathing, warm-up and active recovery." },
  { name: "Zone 2 · Endurance", lowPct: 0.6, highPct: 0.7, description: "Conversational pace for aerobic base building." },
  { name: "Zone 3 · Tempo", lowPct: 0.7, highPct: 0.8, description: "Steady effort that feels moderately hard." },
  { name: "Zone 4 · Threshold", lowPct: 0.8, highPct: 0.9, description: "Hard effort near lactate threshold." },
  { name: "Zone 5 · Maximum", lowPct: 0.9, highPct: 1, description: "Short, all-out intervals and sprints." },
];

export function calculateHeartRateZones(
  age: number,
  restingHeartRate?: number
): HeartRateZonesResult {
  if (!Number.isFinite(age) || age < 10 || age > 100) {
    throw new Error("Enter an age between 10 and 100 years.");
  }
  const maxHeartRate = Math.round(220 - age);
  let resting: number | undefined;
  if (restingHeartRate !== undefined) {
    if (
      !Number.isFinite(restingHeartRate) ||
      restingHeartRate < 30 ||
      restingHeartRate > 120
    ) {
      throw new Error("Resting heart rate should be between 30 and 120 bpm.");
    }
    if (restingHeartRate >= maxHeartRate) {
      throw new Error("Resting heart rate must be below your estimated maximum.");
    }
    resting = restingHeartRate;
  }
  const reserve = resting !== undefined ? maxHeartRate - resting : maxHeartRate;
  const zones = HR_ZONE_DEFS.map((zone) => {
    const low = Math.round((resting ?? 0) + reserve * zone.lowPct);
    const high = Math.round((resting ?? 0) + reserve * zone.highPct);
    return {
      name: zone.name,
      low,
      high: zone.highPct === 1 ? maxHeartRate : high,
      description: zone.description,
    };
  });
  return {
    maxHeartRate,
    method: resting !== undefined ? "karvonen" : "max",
    zones,
  };
}
