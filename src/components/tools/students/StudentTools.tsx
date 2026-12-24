"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  calculateAttendance,
  calculateExamScore,
  calculateFinalExamGrade,
  calculateMarksPercentage,
  calculateSemesterGpa,
  calculateStudyPlan,
} from "@/lib/engines/students";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const resultCardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

function numberValue(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function fmt(value: number, decimals = 2): string {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  });
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-words font-mono text-base font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}

function ResultCard({
  title,
  headline,
  summary,
  children,
  report,
  fileName,
}: {
  title: string;
  headline: string;
  summary?: string;
  children?: React.ReactNode;
  report: string;
  fileName: string;
}) {
  return (
    <div className={resultCardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <ResultActions value={report} fileName={fileName} />
      </div>
      <p className="mt-2 break-words font-mono text-2xl font-semibold text-[var(--text-primary)]">
        {headline}
      </p>
      {summary && <p className="mt-1 text-sm text-[var(--text-secondary)]">{summary}</p>}
      {children && <div className="mt-4 grid gap-3 sm:grid-cols-2">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Final Exam Grade Calculator                                         */
/* ------------------------------------------------------------------ */

export function FinalExamGradeCalculator() {
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const [weight, setWeight] = useState("");

  const outcome = useMemo(() => {
    if (!current.trim() || !target.trim() || !weight.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateFinalExamGrade({
          currentGrade: numberValue(current),
          targetGrade: numberValue(target),
          examWeightPercent: numberValue(weight),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the final exam grade.",
      };
    }
  }, [current, target, weight]);

  const report = outcome.result
    ? `Required final exam score: ${fmt(outcome.result.requiredExamPercent, 1)}%\n${outcome.result.message}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="final-current" className={labelClass}>Current grade (%)</label>
          <input id="final-current" type="number" inputMode="decimal" min="0" max="100" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="78" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="final-target" className={labelClass}>Target final grade (%)</label>
          <input id="final-target" type="number" inputMode="decimal" min="0" max="100" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="85" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="final-weight" className={labelClass}>Final exam weight (%)</label>
          <input id="final-weight" type="number" inputMode="decimal" min="0" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="40" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your current grade, target grade and exam weight to see the score you need.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Score needed on the final"
          headline={`${fmt(outcome.result.requiredExamPercent, 1)}%`}
          summary={outcome.result.message}
          report={report}
          fileName="final-exam-grade.txt"
        >
          <StatBox label="Reachable" value={outcome.result.possible ? "Yes" : "No"} />
          <StatBox label="Current grade" value={`${current}%`} />
          <StatBox label="Target grade" value={`${target}%`} />
          <StatBox label="Exam weight" value={`${weight}%`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Semester GPA Calculator                                             */
/* ------------------------------------------------------------------ */

interface GpaRow {
  id: number;
  name: string;
  grade: string;
  credits: string;
}

const GPA_GRADES = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const GPA10_GRADES = ["O", "A+", "A", "B+", "B", "C+", "C", "D", "P", "F"];

export function SemesterGpaCalculator() {
  const [scale, setScale] = useState<"4" | "10">("4");
  const [rows, setRows] = useState<GpaRow[]>([
    { id: 1, name: "Course 1", grade: "A", credits: "3" },
    { id: 2, name: "Course 2", grade: "B+", credits: "4" },
    { id: 3, name: "Course 3", grade: "A-", credits: "3" },
  ]);
  const [nextId, setNextId] = useState(4);

  const grades = scale === "4" ? GPA_GRADES : GPA10_GRADES;

  const updateRow = (id: number, field: keyof Omit<GpaRow, "id">, value: string) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const addRow = () => {
    if (rows.length >= 30) return;
    setRows((prev) => [
      ...prev,
      { id: nextId, name: `Course ${nextId}`, grade: grades[0], credits: "3" },
    ]);
    setNextId((n) => n + 1);
  };

  const removeRow = (id: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const outcome = useMemo(() => {
    if (rows.length === 0) return { result: null, error: null };
    try {
      return {
        result: calculateSemesterGpa(
          rows.map((row) => ({
            name: row.name,
            grade: row.grade,
            credits: numberValue(row.credits),
          })),
          scale
        ),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate GPA.",
      };
    }
  }, [rows, scale]);

  const report = outcome.result
    ? `Semester GPA (${scale === "4" ? "4.0" : "10"}-point scale): ${outcome.result.gpa.toFixed(2)}\nCredits: ${outcome.result.totalCredits}\nGrade points: ${outcome.result.totalGradePoints}\nCourses: ${outcome.result.courseCount}`
    : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-xs space-y-1.5">
          <label htmlFor="gpa-scale" className={labelClass}>Grading scale</label>
          <select
            id="gpa-scale"
            value={scale}
            onChange={(e) => {
              const nextScale = e.target.value as "4" | "10";
              setScale(nextScale);
              const list = nextScale === "4" ? GPA_GRADES : GPA10_GRADES;
              setRows((prev) =>
                prev.map((row) => ({
                  ...row,
                  grade: list.includes(row.grade) ? row.grade : list[0],
                }))
              );
            }}
            className={selectClass}
          >
            <option value="4">4.0 scale (A = 4.0)</option>
            <option value="10">10-point scale (O = 10)</option>
          </select>
        </div>
        <button
          type="button"
          onClick={addRow}
          disabled={rows.length >= 30}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add course
        </button>
      </div>

      <div className="space-y-2.5">
        {rows.map((row, index) => (
          <div key={row.id} className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-[1.5fr_1fr_1fr_auto]">
            <div>
              <label htmlFor={`gpa-name-${row.id}`} className="sr-only">Course {index + 1} name</label>
              <input
                id={`gpa-name-${row.id}`}
                type="text"
                value={row.name}
                onChange={(e) => updateRow(row.id, "name", e.target.value)}
                placeholder={`Course ${index + 1}`}
                aria-label={`Course ${index + 1} name`}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`gpa-grade-${row.id}`} className="sr-only">Course {index + 1} grade</label>
              <select
                id={`gpa-grade-${row.id}`}
                value={row.grade}
                onChange={(e) => updateRow(row.id, "grade", e.target.value)}
                aria-label={`Course ${index + 1} grade`}
                className={selectClass}
              >
                {grades.map((grade) => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`gpa-credits-${row.id}`} className="sr-only">Course {index + 1} credits</label>
              <input
                id={`gpa-credits-${row.id}`}
                type="number"
                inputMode="decimal"
                min="0.1"
                step="0.5"
                value={row.credits}
                onChange={(e) => updateRow(row.id, "credits", e.target.value)}
                aria-label={`Course ${index + 1} credits`}
                placeholder="3"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              disabled={rows.length <= 1}
              aria-label={`Remove course ${index + 1}`}
              className="flex h-10 w-10 items-center justify-center justify-self-start rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-30 sm:justify-self-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}
      {outcome.result && (
        <ResultCard
          title={`Semester GPA (${scale === "4" ? "4.0" : "10"}-point scale)`}
          headline={outcome.result.gpa.toFixed(2)}
          summary={`${outcome.result.courseCount} courses · ${fmt(outcome.result.totalCredits)} credits · ${fmt(outcome.result.totalGradePoints)} grade points`}
          report={report}
          fileName="semester-gpa-result.txt"
        >
          <StatBox label="Total credits" value={fmt(outcome.result.totalCredits)} />
          <StatBox label="Total grade points" value={fmt(outcome.result.totalGradePoints)} />
          <StatBox label="Courses" value={`${outcome.result.courseCount}`} />
          <StatBox label="Scale" value={scale === "4" ? "4.0" : "10"} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Attendance Percentage Calculator                                    */
/* ------------------------------------------------------------------ */

export function AttendancePercentageCalculator() {
  const [total, setTotal] = useState("");
  const [attended, setAttended] = useState("");
  const [target, setTarget] = useState("75");

  const outcome = useMemo(() => {
    if (!total.trim() || !attended.trim() || !target.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateAttendance({
          totalClasses: numberValue(total),
          attendedClasses: numberValue(attended),
          targetPercent: numberValue(target),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate attendance.",
      };
    }
  }, [attended, target, total]);

  const report = outcome.result
    ? `Attendance: ${fmt(outcome.result.currentPercent)}%\nTarget: ${fmt(outcome.result.targetPercent)}%\n${outcome.result.classesNeeded > 0 ? `Classes needed to reach target: ${outcome.result.classesNeeded}` : `Classes you can still miss: ${outcome.result.classesCanMiss}`}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="attendance-total" className={labelClass}>Total classes held</label>
          <input id="attendance-total" type="number" inputMode="numeric" min="1" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="120" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="attendance-attended" className={labelClass}>Classes attended</label>
          <input id="attendance-attended" type="number" inputMode="numeric" min="0" value={attended} onChange={(e) => setAttended(e.target.value)} placeholder="88" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="attendance-target" className={labelClass}>Target attendance (%)</label>
          <input id="attendance-target" type="number" inputMode="decimal" min="1" max="100" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="75" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your class totals and target percentage to check attendance.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Attendance"
          headline={`${fmt(outcome.result.currentPercent)}%`}
          summary={
            outcome.result.classesNeeded > 0
              ? `Attend ${outcome.result.classesNeeded} more class${outcome.result.classesNeeded === 1 ? "" : "es"} to reach ${fmt(outcome.result.targetPercent)}%.`
              : outcome.result.classesCanMiss > 0
                ? `You can miss ${outcome.result.classesCanMiss} more class${outcome.result.classesCanMiss === 1 ? "" : "es"} and stay at or above ${fmt(outcome.result.targetPercent)}%.`
                : `You are exactly at your ${fmt(outcome.result.targetPercent)}% target.`
          }
          report={report}
          fileName="attendance-result.txt"
        >
          <StatBox label="Current attendance" value={`${fmt(outcome.result.currentPercent)}%`} />
          <StatBox label="Target" value={`${fmt(outcome.result.targetPercent)}%`} />
          <StatBox label="Classes needed" value={`${outcome.result.classesNeeded}`} />
          <StatBox label="Classes can miss" value={`${outcome.result.classesCanMiss}`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Exam Study Planner                                                  */
/* ------------------------------------------------------------------ */

export function ExamStudyPlanner() {
  const [examDate, setExamDate] = useState("");
  const [topics, setTopics] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState("2");
  const [daysPerWeek, setDaysPerWeek] = useState("6");

  const outcome = useMemo(() => {
    if (!examDate || !topics.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateStudyPlan({
          examDate,
          today: new Date().toISOString().slice(0, 10),
          topics: numberValue(topics),
          hoursPerDay: numberValue(hoursPerDay),
          daysPerWeek: numberValue(daysPerWeek),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not build a study plan.",
      };
    }
  }, [daysPerWeek, examDate, hoursPerDay, topics]);

  const report = outcome.result
    ? `Days until exam: ${outcome.result.daysUntilExam}\nStudy days: ${outcome.result.studyDays}\nTotal study hours: ${outcome.result.totalHours}\nHours per topic: ${outcome.result.hoursPerTopic}\nMinutes per topic: ${outcome.result.minutesPerTopic}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="study-exam-date" className={labelClass}>Exam date</label>
          <input id="study-exam-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="study-topics" className={labelClass}>Topics or chapters to cover</label>
          <input id="study-topics" type="number" inputMode="numeric" min="1" max="500" value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="12" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="study-hours" className={labelClass}>Study hours per day</label>
          <input id="study-hours" type="number" inputMode="decimal" min="0.5" max="16" step="0.5" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} placeholder="2" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="study-days" className={labelClass}>Study days per week</label>
          <input id="study-days" type="number" inputMode="numeric" min="1" max="7" value={daysPerWeek} onChange={(e) => setDaysPerWeek(e.target.value)} placeholder="6" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Pick an exam date and enter your syllabus size and available study time.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Study plan"
          headline={`${fmt(outcome.result.totalHours, 1)} hours`}
          summary={`${outcome.result.studyDays} study days before the exam · ${fmt(outcome.result.hoursPerTopic, 2)} hours (${outcome.result.minutesPerTopic} min) per topic`}
          report={report}
          fileName="exam-study-plan.txt"
        >
          <StatBox label="Days until exam" value={`${outcome.result.daysUntilExam}`} />
          <StatBox label="Study days" value={`${outcome.result.studyDays}`} />
          <StatBox label="Hours per topic" value={`${fmt(outcome.result.hoursPerTopic, 2)} h`} />
          <StatBox label="Topics per study day" value={`${fmt(outcome.result.dailyTopics, 2)}`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Marks Percentage Calculator                                         */
/* ------------------------------------------------------------------ */

export function MarksPercentageCalculator() {
  const [obtained, setObtained] = useState("");
  const [total, setTotal] = useState("");

  const outcome = useMemo(() => {
    if (!obtained.trim() || !total.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateMarksPercentage(numberValue(obtained), numberValue(total)),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate percentage.",
      };
    }
  }, [obtained, total]);

  const report = outcome.result
    ? `Marks: ${obtained} / ${total}\nPercentage: ${fmt(outcome.result.percentage)}%\nGrade: ${outcome.result.grade}\nMarks lost: ${fmt(outcome.result.marksLost)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="marks-obtained" className={labelClass}>Marks obtained</label>
          <input id="marks-obtained" type="number" inputMode="decimal" min="0" value={obtained} onChange={(e) => setObtained(e.target.value)} placeholder="438" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="marks-total" className={labelClass}>Total marks</label>
          <input id="marks-total" type="number" inputMode="decimal" min="1" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="500" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter marks obtained and the maximum marks to convert them into a percentage.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Marks percentage"
          headline={`${fmt(outcome.result.percentage)}%`}
          summary={`${obtained} out of ${total} marks · grade ${outcome.result.grade}`}
          report={report}
          fileName="marks-percentage.txt"
        >
          <StatBox label="Percentage" value={`${fmt(outcome.result.percentage)}%`} />
          <StatBox label="Grade band" value={outcome.result.grade} />
          <StatBox label="Decimal fraction" value={fmt(outcome.result.fraction, 4)} />
          <StatBox label="Marks lost" value={fmt(outcome.result.marksLost)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Exam Score Calculator                                               */
/* ------------------------------------------------------------------ */

export function ExamScoreCalculator() {
  const [correct, setCorrect] = useState("");
  const [wrong, setWrong] = useState("");
  const [unanswered, setUnanswered] = useState("");
  const [marks, setMarks] = useState("1");
  const [negative, setNegative] = useState("0.25");

  const outcome = useMemo(() => {
    if (!correct.trim() || !wrong.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateExamScore({
          correct: numberValue(correct),
          wrong: numberValue(wrong),
          unanswered: unanswered.trim() ? numberValue(unanswered) : 0,
          marksPerCorrect: numberValue(marks),
          negativeMarksPerWrong: negative.trim() ? numberValue(negative) : 0,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the exam score.",
      };
    }
  }, [correct, marks, negative, unanswered, wrong]);

  const report = outcome.result
    ? `Score: ${fmt(outcome.result.score)} / ${fmt(outcome.result.maxScore)}\nPercentage: ${fmt(outcome.result.percentage)}%\nAccuracy: ${fmt(outcome.result.accuracyPercent)}%\nAttempted: ${outcome.result.attempted} of ${outcome.result.totalQuestions}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="exam-correct" className={labelClass}>Correct answers</label>
          <input id="exam-correct" type="number" inputMode="numeric" min="0" value={correct} onChange={(e) => setCorrect(e.target.value)} placeholder="42" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="exam-wrong" className={labelClass}>Wrong answers</label>
          <input id="exam-wrong" type="number" inputMode="numeric" min="0" value={wrong} onChange={(e) => setWrong(e.target.value)} placeholder="8" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="exam-unanswered" className={labelClass}>Unanswered (optional)</label>
          <input id="exam-unanswered" type="number" inputMode="numeric" min="0" value={unanswered} onChange={(e) => setUnanswered(e.target.value)} placeholder="10" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="exam-marks" className={labelClass}>Marks per correct answer</label>
          <input id="exam-marks" type="number" inputMode="decimal" min="0.01" step="0.25" value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="1" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="exam-negative" className={labelClass}>Negative marks per wrong answer</label>
          <input id="exam-negative" type="number" inputMode="decimal" min="0" step="0.25" value={negative} onChange={(e) => setNegative(e.target.value)} placeholder="0.25" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter correct and wrong answers to calculate your score with negative marking.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Exam score"
          headline={`${fmt(outcome.result.score)} / ${fmt(outcome.result.maxScore)}`}
          summary={`${fmt(outcome.result.percentage)}% overall · ${fmt(outcome.result.accuracyPercent)}% accuracy`}
          report={report}
          fileName="exam-score.txt"
        >
          <StatBox label="Percentage" value={`${fmt(outcome.result.percentage)}%`} />
          <StatBox label="Accuracy" value={`${fmt(outcome.result.accuracyPercent)}%`} />
          <StatBox label="Attempted" value={`${outcome.result.attempted} / ${outcome.result.totalQuestions}`} />
          <StatBox label="Unanswered" value={`${outcome.result.totalQuestions - outcome.result.attempted}`} />
        </ResultCard>
      )}
    </div>
  );
}
