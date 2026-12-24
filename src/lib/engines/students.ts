export interface FinalExamGradeInput {
  currentGrade: number;
  targetGrade: number;
  examWeightPercent: number;
}

export interface FinalExamGradeResult {
  requiredExamPercent: number;
  possible: boolean;
  message: string;
}

export function calculateFinalExamGrade(
  input: FinalExamGradeInput
): FinalExamGradeResult {
  const { currentGrade, targetGrade, examWeightPercent } = input;
  for (const [label, value] of [
    ["Current grade", currentGrade],
    ["Target grade", targetGrade],
    ["Exam weight", examWeightPercent],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new Error(`${label} must be between 0 and 100.`);
    }
  }
  if (examWeightPercent === 0 || examWeightPercent === 100) {
    throw new Error("Exam weight must be greater than 0 and less than 100.");
  }
  const weight = examWeightPercent / 100;
  const required = (targetGrade - currentGrade * (1 - weight)) / weight;
  const possible = required <= 100;
  let message: string;
  if (required <= 0) {
    message = "You have already secured this target; any exam score keeps it.";
  } else if (possible) {
    message = `Score at least ${Math.ceil(required)}% on the final exam to reach your target.`;
  } else {
    message = "That target is not reachable with this exam weight alone.";
  }
  return {
    requiredExamPercent: Math.round(required * 10) / 10,
    possible,
    message,
  };
}

export interface CourseGrade {
  name: string;
  grade: string;
  credits: number;
}

const GRADE_POINTS: Record<string, number> = {
  "A+": 4,
  A: 4,
  "A-": 3.7,
  "B+": 3.3,
  B: 3,
  "B-": 2.7,
  "C+": 2.3,
  C: 2,
  "C-": 1.7,
  "D+": 1.3,
  D: 1,
  F: 0,
};

const PERCENTAGE_GRADES: Record<string, number> = {
  "O": 10,
  "A+": 9,
  "A": 8.5,
  "B+": 8,
  "B": 7.5,
  "C+": 7,
  "C": 6.5,
  "D": 6,
  "P": 5,
  "F": 0,
};

export interface SemesterGpaResult {
  gpa: number;
  totalCredits: number;
  totalGradePoints: number;
  courseCount: number;
  breakdown: Array<{
    name: string;
    grade: string;
    credits: number;
    points: number;
  }>;
}

export function calculateSemesterGpa(
  courses: CourseGrade[],
  scale: "4" | "10" = "4"
): SemesterGpaResult {
  if (courses.length === 0) {
    throw new Error("Add at least one course to calculate GPA.");
  }
  if (courses.length > 30) {
    throw new Error("Enter 30 courses or fewer.");
  }
  const table = scale === "4" ? GRADE_POINTS : PERCENTAGE_GRADES;
  let totalCredits = 0;
  let totalGradePoints = 0;
  const breakdown = courses.map((course) => {
    const grade = course.grade.trim().toUpperCase();
    const points = table[grade];
    if (points === undefined) {
      throw new Error(`Grade "${course.grade}" is not valid for the ${scale === "4" ? "4.0" : "10"}-point scale.`);
    }
    if (!Number.isFinite(course.credits) || course.credits <= 0 || course.credits > 30) {
      throw new Error("Each course needs credits between 0.1 and 30.");
    }
    totalCredits += course.credits;
    totalGradePoints += points * course.credits;
    return {
      name: course.name.trim() || "Course",
      grade,
      credits: course.credits,
      points,
    };
  });
  if (totalCredits <= 0) {
    throw new Error("Total credits must be greater than zero.");
  }
  return {
    gpa: Math.round((totalGradePoints / totalCredits) * 100) / 100,
    totalCredits: Math.round(totalCredits * 100) / 100,
    totalGradePoints: Math.round(totalGradePoints * 100) / 100,
    courseCount: courses.length,
    breakdown,
  };
}

export interface AttendanceInput {
  totalClasses: number;
  attendedClasses: number;
  targetPercent: number;
}

export interface AttendanceResult {
  currentPercent: number;
  targetPercent: number;
  classesNeeded: number;
  classesCanMiss: number;
  status: "above" | "on-target" | "below";
}

export function calculateAttendance(input: AttendanceInput): AttendanceResult {
  const { totalClasses, attendedClasses, targetPercent } = input;
  if (!Number.isFinite(totalClasses) || totalClasses <= 0) {
    throw new Error("Total classes must be greater than zero.");
  }
  if (
    !Number.isFinite(attendedClasses) ||
    attendedClasses < 0 ||
    attendedClasses > totalClasses
  ) {
    throw new Error("Attended classes must be between 0 and total classes.");
  }
  if (!Number.isFinite(targetPercent) || targetPercent <= 0 || targetPercent > 100) {
    throw new Error("Target attendance must be between 1 and 100%.");
  }
  if (!Number.isInteger(totalClasses) || !Number.isInteger(attendedClasses)) {
    throw new Error("Class counts must be whole numbers.");
  }
  const currentPercent = (attendedClasses / totalClasses) * 100;
  if (targetPercent === 100 && currentPercent < 100) {
    throw new Error("A 100% target cannot be reached after missing a class.");
  }
  let classesNeeded = 0;
  if (currentPercent < targetPercent) {
    const needed =
      (targetPercent * totalClasses / 100 - attendedClasses) /
      (1 - targetPercent / 100);
    classesNeeded = Math.max(1, Math.ceil(needed));
  }
  const canMiss = Math.floor(attendedClasses * 100 / targetPercent - totalClasses);
  const status =
    Math.abs(currentPercent - targetPercent) < 0.001
      ? "on-target"
      : currentPercent > targetPercent
        ? "above"
        : "below";
  return {
    currentPercent: Math.round(currentPercent * 100) / 100,
    targetPercent,
    classesNeeded,
    classesCanMiss: status === "above" ? Math.max(0, canMiss) : 0,
    status,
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

export interface StudyPlanInput {
  examDate: string;
  today?: string;
  topics: number;
  hoursPerDay: number;
  daysPerWeek: number;
}

export interface StudyPlanResult {
  daysUntilExam: number;
  studyDays: number;
  totalHours: number;
  hoursPerTopic: number;
  minutesPerTopic: number;
  dailyTopics: number;
}

export function calculateStudyPlan(input: StudyPlanInput): StudyPlanResult {
  const today = input.today
    ? parseIsoDate(input.today, "Today's date")
    : new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const exam = parseIsoDate(input.examDate, "Exam date");
  const diffDays = Math.ceil((exam.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) {
    throw new Error("Exam date must be today or later.");
  }
  const daysUntilExam = Math.max(1, diffDays);
  if (!Number.isFinite(input.topics) || input.topics <= 0 || input.topics > 500) {
    throw new Error("Enter between 1 and 500 topics or chapters.");
  }
  if (!Number.isFinite(input.hoursPerDay) || input.hoursPerDay <= 0 || input.hoursPerDay > 16) {
    throw new Error("Study hours per day must be between 0.5 and 16.");
  }
  if (!Number.isFinite(input.daysPerWeek) || input.daysPerWeek < 1 || input.daysPerWeek > 7) {
    throw new Error("Study days per week must be between 1 and 7.");
  }
  const studyDays = Math.max(
    1,
    Math.floor((daysUntilExam * input.daysPerWeek) / 7)
  );
  const totalHours = studyDays * input.hoursPerDay;
  const hoursPerTopic = totalHours / input.topics;
  return {
    daysUntilExam,
    studyDays,
    totalHours: Math.round(totalHours * 100) / 100,
    hoursPerTopic: Math.round(hoursPerTopic * 100) / 100,
    minutesPerTopic: Math.round(hoursPerTopic * 60),
    dailyTopics: Math.round((input.topics / studyDays) * 100) / 100,
  };
}

export interface MarksPercentageResult {
  percentage: number;
  fraction: number;
  grade: string;
  marksLost: number;
}

export function calculateMarksPercentage(
  marksObtained: number,
  totalMarks: number
): MarksPercentageResult {
  if (!Number.isFinite(totalMarks) || totalMarks <= 0) {
    throw new Error("Total marks must be greater than zero.");
  }
  if (
    !Number.isFinite(marksObtained) ||
    marksObtained < 0 ||
    marksObtained > totalMarks
  ) {
    throw new Error("Marks obtained must be between 0 and total marks.");
  }
  const percentage = (marksObtained / totalMarks) * 100;
  const grade =
    percentage >= 90
      ? "A1"
      : percentage >= 80
        ? "A2"
        : percentage >= 70
          ? "B1"
          : percentage >= 60
            ? "B2"
            : percentage >= 50
              ? "C1"
              : percentage >= 40
                ? "C2"
                : "F";
  return {
    percentage: Math.round(percentage * 100) / 100,
    fraction: Math.round((marksObtained / totalMarks) * 10000) / 10000,
    grade,
    marksLost: Math.round((totalMarks - marksObtained) * 100) / 100,
  };
}

export interface ExamScoreInput {
  correct: number;
  wrong: number;
  unanswered?: number;
  marksPerCorrect: number;
  negativeMarksPerWrong?: number;
}

export interface ExamScoreResult {
  totalQuestions: number;
  attempted: number;
  score: number;
  maxScore: number;
  percentage: number;
  accuracyPercent: number;
}

export function calculateExamScore(input: ExamScoreInput): ExamScoreResult {
  const { correct, wrong, marksPerCorrect } = input;
  const unanswered = input.unanswered ?? 0;
  const negative = input.negativeMarksPerWrong ?? 0;
  for (const [label, value] of [
    ["Correct answers", correct],
    ["Wrong answers", wrong],
    ["Unanswered questions", unanswered],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`${label} must be a whole number of zero or more.`);
    }
  }
  if (!Number.isFinite(marksPerCorrect) || marksPerCorrect <= 0) {
    throw new Error("Marks per correct answer must be greater than zero.");
  }
  if (!Number.isFinite(negative) || negative < 0) {
    throw new Error("Negative marks cannot be below zero.");
  }
  const attempted = correct + wrong;
  const totalQuestions = attempted + unanswered;
  if (totalQuestions <= 0) {
    throw new Error("Enter at least one question.");
  }
  if (negative > marksPerCorrect) {
    throw new Error("Negative marks cannot exceed marks per correct answer.");
  }
  const score = correct * marksPerCorrect - wrong * negative;
  const maxScore = totalQuestions * marksPerCorrect;
  return {
    totalQuestions,
    attempted,
    score: Math.round(score * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    percentage: Math.round((score / maxScore) * 10000) / 100,
    accuracyPercent:
      attempted > 0
        ? Math.round((correct / attempted) * 10000) / 100
        : 0,
  };
}
