export type Gender = "male" | "female";

export interface SleepInput {
  wakeTime: string;
  fallAsleepMinutes?: number;
}

export interface SleepBedtime {
  cycles: number;
  hours: number;
  bedtime: string;
  bedtimeLabel: string;
}

export interface SleepResult {
  wakeTime: string;
  wakeTimeLabel: string;
  fallAsleepMinutes: number;
  bedtimes: SleepBedtime[];
}

function parseClock(value: string, label: string): { minutes: number; hours: number; mins: number } {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) {
    throw new Error(`${label} must be a valid 24-hour time.`);
  }
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  return { minutes: hours * 60 + mins, hours, mins };
}

function clockLabel(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period}`;
}

function clock24(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours24).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function calculateSleepTimes(input: SleepInput): SleepResult {
  const wake = parseClock(input.wakeTime, "Wake-up time");
  const fallAsleep = input.fallAsleepMinutes ?? 15;
  if (!Number.isFinite(fallAsleep) || fallAsleep < 0 || fallAsleep > 120) {
    throw new Error("Minutes to fall asleep must be between 0 and 120.");
  }
  if (!Number.isInteger(fallAsleep)) {
    throw new Error("Minutes to fall asleep must be a whole number.");
  }
  const bedtimes: SleepBedtime[] = [4, 5, 6].map((cycles) => {
    const bedtimeMinutes = wake.minutes - cycles * 90 - fallAsleep;
    return {
      cycles,
      hours: cycles * 1.5,
      bedtime: clock24(bedtimeMinutes),
      bedtimeLabel: clockLabel(bedtimeMinutes),
    };
  });
  return {
    wakeTime: `${String(wake.hours).padStart(2, "0")}:${String(wake.mins).padStart(2, "0")}`,
    wakeTimeLabel: clockLabel(wake.minutes),
    fallAsleepMinutes: fallAsleep,
    bedtimes,
  };
}

export type MacroGoal = "maintain" | "cut" | "bulk";

export interface MacroInput {
  calories: number;
  weightKg: number;
  goal: MacroGoal;
}

export interface MacroResult {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  proteinCalories: number;
  carbsCalories: number;
  fatCalories: number;
  proteinPercent: number;
  carbsPercent: number;
  fatPercent: number;
}

const MACRO_RULES: Record<MacroGoal, { proteinPerKg: number; fatPercent: number }> = {
  maintain: { proteinPerKg: 1.8, fatPercent: 25 },
  cut: { proteinPerKg: 2, fatPercent: 25 },
  bulk: { proteinPerKg: 1.8, fatPercent: 20 },
};

export function calculateMacros(input: MacroInput): MacroResult {
  const { calories, weightKg, goal } = input;
  if (!Number.isFinite(calories) || calories < 800 || calories > 10000) {
    throw new Error("Daily calories must be between 800 and 10,000 kcal.");
  }
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 400) {
    throw new Error("Weight must be between 30 and 400 kg.");
  }
  const rule = MACRO_RULES[goal];
  if (!rule) {
    throw new Error("Choose maintain, cut or bulk as your goal.");
  }
  const proteinCalories = weightKg * rule.proteinPerKg * 4;
  const fatCalories = calories * (rule.fatPercent / 100);
  const carbsCalories = calories - proteinCalories - fatCalories;
  if (carbsCalories < 0) {
    throw new Error(
      "Calories are too low for that protein target. Raise daily calories or lower weight."
    );
  }
  const round = (value: number) => Math.round(value);
  return {
    calories: Math.round(calories),
    proteinGrams: round(proteinCalories / 4),
    carbsGrams: round(carbsCalories / 4),
    fatGrams: round(fatCalories / 9),
    proteinCalories: round(proteinCalories),
    carbsCalories: round(carbsCalories),
    fatCalories: round(fatCalories),
    proteinPercent: Math.round((proteinCalories / calories) * 1000) / 10,
    carbsPercent: Math.round((carbsCalories / calories) * 1000) / 10,
    fatPercent: rule.fatPercent,
  };
}

export type TdeeActivity = "sedentary" | "light" | "moderate" | "active" | "athlete";

const ACTIVITY_FACTORS: Record<TdeeActivity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

export interface TdeeInput {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: TdeeActivity;
}

export interface TdeeResult {
  bmr: number;
  tdee: number;
  cutCalories: number;
  maintainCalories: number;
  bulkCalories: number;
}

export function calculateTdee(input: TdeeInput): TdeeResult {
  const { gender, age, heightCm, weightKg, activity } = input;
  if (!Number.isFinite(age) || age < 13 || age > 100) {
    throw new Error("Age must be between 13 and 100.");
  }
  if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250) {
    throw new Error("Height must be between 100 and 250 cm.");
  }
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 400) {
    throw new Error("Weight must be between 30 and 400 kg.");
  }
  const factor = ACTIVITY_FACTORS[activity];
  if (factor === undefined) {
    throw new Error("Choose a valid activity level.");
  }
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (gender === "male" ? 5 : -161);
  const tdee = bmr * factor;
  if (tdee <= 0) {
    throw new Error("Those details do not produce a valid calorie estimate.");
  }
  const roundedTdee = Math.round(tdee);
  return {
    bmr: Math.round(bmr),
    tdee: roundedTdee,
    cutCalories: Math.max(1200, roundedTdee - 500),
    maintainCalories: roundedTdee,
    bulkCalories: roundedTdee + 300,
  };
}

export interface WaistHipInput {
  gender: Gender;
  waistCm: number;
  hipCm: number;
}

export interface WaistHipResult {
  ratio: number;
  category: "Low risk" | "Moderate risk" | "High risk";
  waistCm: number;
  hipCm: number;
}

export function calculateWaistHipRatio(input: WaistHipInput): WaistHipResult {
  const { gender, waistCm, hipCm } = input;
  if (!Number.isFinite(waistCm) || waistCm < 40 || waistCm > 250) {
    throw new Error("Waist must be between 40 and 250 cm.");
  }
  if (!Number.isFinite(hipCm) || hipCm < 50 || hipCm > 250) {
    throw new Error("Hip must be between 50 and 250 cm.");
  }
  if (gender !== "male" && gender !== "female") {
    throw new Error("Choose male or female for the risk thresholds.");
  }
  const ratio = waistCm / hipCm;
  const lowLimit = gender === "male" ? 0.9 : 0.85;
  const moderateLimit = gender === "male" ? 0.95 : 0.9;
  const category: WaistHipResult["category"] =
    ratio < lowLimit ? "Low risk" : ratio < moderateLimit ? "Moderate risk" : "High risk";
  return {
    ratio: Math.round(ratio * 100) / 100,
    category,
    waistCm,
    hipCm,
  };
}

export interface RunningPaceInput {
  distanceKm: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export interface RunningPaceResult {
  distanceKm: number;
  totalSeconds: number;
  pacePerKmSeconds: number;
  pacePerMileSeconds: number;
  pacePerKm: string;
  pacePerMile: string;
  speedKph: number;
}

function formatPace(totalSeconds: number): string {
  const rounded = Math.round(totalSeconds);
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function calculateRunningPace(input: RunningPaceInput): RunningPaceResult {
  const { distanceKm, hours, minutes, seconds } = input;
  if (!Number.isFinite(distanceKm) || distanceKm < 0.1 || distanceKm > 500) {
    throw new Error("Distance must be between 0.1 and 500 km.");
  }
  for (const [label, value, max] of [
    ["Hours", hours, 72],
    ["Minutes", minutes, 59],
    ["Seconds", seconds, 59],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > max || !Number.isInteger(value)) {
      throw new Error(`${label} must be a whole number between 0 and ${max}.`);
    }
  }
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  if (totalSeconds <= 0) {
    throw new Error("Finish time must be greater than zero.");
  }
  if (totalSeconds > 72 * 3600) {
    throw new Error("Finish time must be 72 hours or less.");
  }
  const pacePerKmSeconds = totalSeconds / distanceKm;
  const pacePerMileSeconds = pacePerKmSeconds * 1.609344;
  return {
    distanceKm,
    totalSeconds,
    pacePerKmSeconds,
    pacePerMileSeconds,
    pacePerKm: formatPace(pacePerKmSeconds),
    pacePerMile: formatPace(pacePerMileSeconds),
    speedKph: Math.round((distanceKm / (totalSeconds / 3600)) * 100) / 100,
  };
}

export interface OneRepMaxInput {
  weight: number;
  reps: number;
  unit: "kg" | "lb";
}

export interface OneRepMaxPercentage {
  percent: number;
  weight: number;
}

export interface OneRepMaxResult {
  unit: "kg" | "lb";
  weight: number;
  reps: number;
  epley: number;
  brzycki: number;
  lombardi: number;
  average: number;
  percentages: OneRepMaxPercentage[];
}

export function calculateOneRepMax(input: OneRepMaxInput): OneRepMaxResult {
  const { weight, reps, unit } = input;
  if (!Number.isFinite(weight) || weight <= 0 || weight > 2000) {
    throw new Error("Weight lifted must be greater than zero and at most 2000.");
  }
  if (!Number.isInteger(reps) || reps < 1 || reps > 15) {
    throw new Error("Reps must be a whole number between 1 and 15.");
  }
  if (unit !== "kg" && unit !== "lb") {
    throw new Error("Choose kg or lb as the weight unit.");
  }
  const epley = reps === 1 ? weight : weight * (1 + reps / 30);
  const brzycki = reps === 1 ? weight : (weight * 36) / (37 - reps);
  const lombardi = weight * Math.pow(reps, 0.1);
  const average = (epley + brzycki + lombardi) / 3;
  const oneDecimal = (value: number) => Math.round(value * 10) / 10;
  return {
    unit,
    weight,
    reps,
    epley: oneDecimal(epley),
    brzycki: oneDecimal(brzycki),
    lombardi: oneDecimal(lombardi),
    average: oneDecimal(average),
    percentages: [95, 90, 85, 80, 75].map((percent) => ({
      percent,
      weight: oneDecimal((average * percent) / 100),
    })),
  };
}
