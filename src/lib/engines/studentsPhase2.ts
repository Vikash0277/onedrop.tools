export interface WeightedGradeItem {
  name: string;
  score: number;
  weight: number;
}

export interface WeightedGradeResult {
  weightedGrade: number;
  totalWeight: number;
  letter: string;
  items: Array<{ name: string; score: number; weight: number; weightedPoints: number }>;
}

function letterGrade(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function calculateWeightedGrade(items: WeightedGradeItem[]): WeightedGradeResult {
  if (items.length === 0) {
    throw new Error("Add at least one grade category.");
  }
  if (items.length > 20) {
    throw new Error("Enter 20 grade categories or fewer.");
  }
  let totalWeight = 0;
  let weightedTotal = 0;
  const rows = items.map((item, index) => {
    const name = item.name.trim() || `Category ${index + 1}`;
    if (!Number.isFinite(item.score) || item.score < 0 || item.score > 100) {
      throw new Error(`Score for ${name} must be between 0 and 100.`);
    }
    if (!Number.isFinite(item.weight) || item.weight <= 0 || item.weight > 100) {
      throw new Error(`Weight for ${name} must be between 0.1 and 100.`);
    }
    totalWeight += item.weight;
    weightedTotal += item.score * item.weight;
    return {
      name,
      score: item.score,
      weight: item.weight,
      weightedPoints: Math.round(((item.score * item.weight) / 100) * 100) / 100,
    };
  });
  if (Math.abs(totalWeight - 100) > 0.01) {
    throw new Error(
      `Weights must total 100% (currently ${Math.round(totalWeight * 100) / 100}%).`
    );
  }
  const weightedGrade = Math.round((weightedTotal / 100) * 100) / 100;
  return {
    weightedGrade,
    totalWeight: Math.round(totalWeight * 100) / 100,
    letter: letterGrade(weightedGrade),
    items: rows,
  };
}

export interface ExamPercentileInput {
  score: number;
  otherScores: number[];
}

export interface ExamPercentileResult {
  totalCandidates: number;
  rank: number;
  percentile: number;
  topPercent: number;
  score: number;
}

export function calculateExamPercentile(input: ExamPercentileInput): ExamPercentileResult {
  const { score, otherScores } = input;
  if (!Number.isFinite(score) || score < 0 || score > 100000) {
    throw new Error("Your score must be between 0 and 100,000.");
  }
  if (otherScores.length === 0) {
    throw new Error("Add at least one other candidate's score.");
  }
  if (otherScores.length > 5000) {
    throw new Error("Enter 5000 other scores or fewer.");
  }
  let higher = 0;
  for (const value of otherScores) {
    if (!Number.isFinite(value) || value < 0 || value > 100000) {
      throw new Error("Every score must be a number between 0 and 100,000.");
    }
    if (value > score) higher += 1;
  }
  const totalCandidates = otherScores.length + 1;
  const rank = higher + 1;
  const percentile = ((totalCandidates - rank) / totalCandidates) * 100;
  const topPercent = (rank / totalCandidates) * 100;
  return {
    totalCandidates,
    rank,
    percentile: Math.round(percentile * 100) / 100,
    topPercent: Math.round(topPercent * 100) / 100,
    score,
  };
}

export type CurveMethod = "scale" | "sqrt" | "bonus";

export interface CurvedGradeInput {
  rawScore: number;
  method: CurveMethod;
  highestScore?: number;
  bonusPoints?: number;
}

export interface CurvedGradeResult {
  rawScore: number;
  curvedScore: number;
  letter: string;
  method: CurveMethod;
}

export function calculateCurvedGrade(input: CurvedGradeInput): CurvedGradeResult {
  const { rawScore, method } = input;
  if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100) {
    throw new Error("Raw score must be between 0 and 100.");
  }
  let curved: number;
  if (method === "scale") {
    const highest = input.highestScore;
    if (highest === undefined || !Number.isFinite(highest) || highest <= 0 || highest > 100) {
      throw new Error("Highest score must be greater than 0 and at most 100.");
    }
    if (highest < rawScore) {
      throw new Error("Highest score cannot be lower than the raw score.");
    }
    curved = (rawScore / highest) * 100;
  } else if (method === "sqrt") {
    curved = Math.sqrt(rawScore) * 10;
  } else if (method === "bonus") {
    const bonus = input.bonusPoints ?? 0;
    if (!Number.isFinite(bonus) || bonus < 0 || bonus > 50) {
      throw new Error("Bonus points must be between 0 and 50.");
    }
    curved = Math.min(100, rawScore + bonus);
  } else {
    throw new Error("Choose a valid curve method.");
  }
  curved = Math.round(curved * 100) / 100;
  return {
    rawScore,
    curvedScore: curved,
    letter: letterGrade(curved),
    method,
  };
}

export interface GpaGoalInput {
  currentGpa: number;
  completedCredits: number;
  targetGpa: number;
  newCredits: number;
  scale: 4 | 10;
}

export interface GpaGoalResult {
  requiredGpa: number;
  possible: boolean;
  alreadyAchieved: boolean;
  scale: 4 | 10;
  projectedCredits: number;
}

export function calculateGpaGoal(input: GpaGoalInput): GpaGoalResult {
  const { currentGpa, completedCredits, targetGpa, newCredits, scale } = input;
  if (scale !== 4 && scale !== 10) {
    throw new Error("GPA scale must be 4 or 10.");
  }
  if (!Number.isFinite(currentGpa) || currentGpa < 0 || currentGpa > scale) {
    throw new Error(`Current GPA must be between 0 and ${scale}.`);
  }
  if (!Number.isFinite(targetGpa) || targetGpa <= 0 || targetGpa > scale) {
    throw new Error(`Target GPA must be greater than 0 and at most ${scale}.`);
  }
  if (!Number.isFinite(completedCredits) || completedCredits < 0 || completedCredits > 400) {
    throw new Error("Completed credits must be between 0 and 400.");
  }
  if (!Number.isFinite(newCredits) || newCredits <= 0 || newCredits > 120) {
    throw new Error("New credits must be greater than 0 and at most 120.");
  }
  const projectedCredits = completedCredits + newCredits;
  const rawRequired =
    (targetGpa * projectedCredits - currentGpa * completedCredits) / newCredits;
  const alreadyAchieved = rawRequired <= 0;
  const requiredGpa = Math.round(Math.max(0, rawRequired) * 100) / 100;
  return {
    requiredGpa,
    possible: alreadyAchieved || rawRequired <= scale + 1e-9,
    alreadyAchieved,
    scale,
    projectedCredits,
  };
}

export interface ExamCountdownInput {
  examDate: string;
  today?: string;
  dailyHours?: number;
}

export interface ExamCountdownResult {
  daysLeft: number;
  weeksLeft: number;
  remainingDays: number;
  totalStudyHours: number;
  dailyHours: number;
  examWeekday: string;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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

export function calculateExamCountdown(input: ExamCountdownInput): ExamCountdownResult {
  const exam = parseIsoDate(input.examDate, "Exam date");
  const today = input.today
    ? parseIsoDate(input.today, "Today's date")
    : new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  const daysLeft = Math.round((exam.getTime() - today.getTime()) / 86400000);
  if (daysLeft < 0) {
    throw new Error("Exam date cannot be in the past.");
  }
  const dailyHours = input.dailyHours ?? 2;
  if (!Number.isFinite(dailyHours) || dailyHours < 0 || dailyHours > 16) {
    throw new Error("Daily study hours must be between 0 and 16.");
  }
  return {
    daysLeft,
    weeksLeft: Math.floor(daysLeft / 7),
    remainingDays: daysLeft % 7,
    totalStudyHours: Math.round(daysLeft * dailyHours * 10) / 10,
    dailyHours,
    examWeekday: WEEKDAYS[exam.getUTCDay()],
  };
}

export interface IeltsInput {
  listening: number;
  reading: number;
  writing: number;
  speaking: number;
}

export interface IeltsResult {
  average: number;
  overallBand: number;
  sections: { listening: number; reading: number; writing: number; speaking: number };
}

export function calculateIeltsBand(input: IeltsInput): IeltsResult {
  const entries = [
    ["Listening", input.listening],
    ["Reading", input.reading],
    ["Writing", input.writing],
    ["Speaking", input.speaking],
  ] as const;
  for (const [label, value] of entries) {
    if (!Number.isFinite(value) || value < 0 || value > 9) {
      throw new Error(`${label} band must be between 0 and 9.`);
    }
    if (Math.abs(value * 2 - Math.round(value * 2)) > 1e-9) {
      throw new Error(`${label} band must be in steps of 0.5.`);
    }
  }
  const average = (input.listening + input.reading + input.writing + input.speaking) / 4;
  return {
    average: Math.round(average * 100) / 100,
    overallBand: Math.round(average * 2) / 2,
    sections: {
      listening: input.listening,
      reading: input.reading,
      writing: input.writing,
      speaking: input.speaking,
    },
  };
}
