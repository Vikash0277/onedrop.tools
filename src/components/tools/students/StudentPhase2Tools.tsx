"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  ErrorAlert,
  ResultCard,
  StatBox,
  fmt,
  inputClass,
  labelClass,
  numberValue,
  selectClass,
  textareaClass,
} from "@/components/tools/Phase5Ui";
import {
  calculateCurvedGrade,
  calculateExamCountdown,
  calculateExamPercentile,
  calculateGpaGoal,
  calculateIeltsBand,
  calculateWeightedGrade,
  type CurveMethod,
} from "@/lib/engines/studentsPhase2";

/* ------------------------------------------------------------------ */
/* Weighted Grade Calculator                                           */
/* ------------------------------------------------------------------ */

interface WeightedRow {
  id: number;
  name: string;
  score: string;
  weight: string;
}

const INITIAL_WEIGHTED_ROWS: WeightedRow[] = [
  { id: 1, name: "Assignments", score: "85", weight: "30" },
  { id: 2, name: "Midterm", score: "78", weight: "20" },
  { id: 3, name: "Final exam", score: "88", weight: "50" },
];

export function WeightedGradeCalculator() {
  const [rows, setRows] = useState<WeightedRow[]>(INITIAL_WEIGHTED_ROWS);
  const [nextId, setNextId] = useState(4);

  const updateRow = (id: number, field: "name" | "score" | "weight", value: string) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const addRow = () => {
    if (rows.length >= 20) return;
    setRows((prev) => [...prev, { id: nextId, name: "", score: "", weight: "" }]);
    setNextId((id) => id + 1);
  };

  const removeRow = (id: number) => {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((row) => row.id !== id)));
  };

  const outcome = useMemo(() => {
    if (rows.length === 0) return { result: null, error: null };
    try {
      return {
        result: calculateWeightedGrade(
          rows.map((row) => ({
            name: row.name,
            score: numberValue(row.score),
            weight: numberValue(row.weight),
          }))
        ),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the weighted grade.",
      };
    }
  }, [rows]);

  const report = outcome.result
    ? `Weighted grade: ${outcome.result.weightedGrade}% (${outcome.result.letter})\nTotal weight: ${outcome.result.totalWeight}%\n${outcome.result.items
        .map((item) => `${item.name}: ${item.score}% × ${item.weight}% = ${item.weightedPoints} points`)
        .join("\n")}`
    : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Add each graded category with its score and weight. Weights must add up to 100%.
        </p>
        <button
          type="button"
          onClick={addRow}
          disabled={rows.length >= 20}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add category
        </button>
      </div>

      <div className="space-y-2.5">
        {rows.map((row, index) => (
          <div
            key={row.id}
            className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:grid-cols-[1.5fr_1fr_1fr_auto]"
          >
            <div>
              <label htmlFor={`wgrade-name-${row.id}`} className="sr-only">
                Category {index + 1} name
              </label>
              <input
                id={`wgrade-name-${row.id}`}
                type="text"
                value={row.name}
                onChange={(e) => updateRow(row.id, "name", e.target.value)}
                placeholder={`Category ${index + 1}`}
                aria-label={`Category ${index + 1} name`}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`wgrade-score-${row.id}`} className="sr-only">
                Category {index + 1} score
              </label>
              <input
                id={`wgrade-score-${row.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                max="100"
                value={row.score}
                onChange={(e) => updateRow(row.id, "score", e.target.value)}
                aria-label={`Category ${index + 1} score`}
                placeholder="Score %"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`wgrade-weight-${row.id}`} className="sr-only">
                Category {index + 1} weight
              </label>
              <input
                id={`wgrade-weight-${row.id}`}
                type="number"
                inputMode="decimal"
                min="0.1"
                max="100"
                value={row.weight}
                onChange={(e) => updateRow(row.id, "weight", e.target.value)}
                aria-label={`Category ${index + 1} weight`}
                placeholder="Weight %"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              disabled={rows.length <= 1}
              aria-label={`Remove category ${index + 1}`}
              className="flex h-10 w-10 items-center justify-center justify-self-start rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-30 sm:justify-self-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Add a category to calculate your weighted grade.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Weighted course grade"
          headline={`${fmt(outcome.result.weightedGrade, 2)}% · ${outcome.result.letter}`}
          summary={`${outcome.result.items.length} categories · weights total ${fmt(outcome.result.totalWeight, 2)}%`}
          report={report}
          fileName="weighted-grade.txt"
        >
          <StatBox label="Weighted grade" value={`${fmt(outcome.result.weightedGrade, 2)}%`} />
          <StatBox label="Letter grade" value={outcome.result.letter} />
          <StatBox label="Total weight" value={`${fmt(outcome.result.totalWeight, 2)}%`} />
          <StatBox label="Categories" value={`${outcome.result.items.length}`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Exam Percentile Calculator                                          */
/* ------------------------------------------------------------------ */

function parseScoreList(value: string): number[] {
  const tokens = value.split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0) {
    throw new Error("Add at least one other candidate's score.");
  }
  return tokens.map((token) => {
    const score = Number(token);
    if (!Number.isFinite(score)) {
      throw new Error("Enter scores as numbers separated by commas, spaces or new lines.");
    }
    return score;
  });
}

export function ExamPercentileCalculator() {
  const [score, setScore] = useState("");
  const [otherScores, setOtherScores] = useState("");

  const outcome = useMemo(() => {
    if (!score.trim() || !otherScores.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateExamPercentile({
          score: numberValue(score),
          otherScores: parseScoreList(otherScores),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the percentile.",
      };
    }
  }, [otherScores, score]);

  const report = outcome.result
    ? `Score: ${outcome.result.score}\nCandidates: ${outcome.result.totalCandidates}\nRank: ${outcome.result.rank}\nPercentile: ${outcome.result.percentile}%\nTop: ${outcome.result.topPercent}%`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-1.5">
          <label htmlFor="percentile-score" className={labelClass}>Your score</label>
          <input
            id="percentile-score"
            type="number"
            inputMode="decimal"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="580"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="percentile-scores" className={labelClass}>
            Other candidates&apos; scores
          </label>
          <textarea
            id="percentile-scores"
            rows={4}
            value={otherScores}
            onChange={(e) => setOtherScores(e.target.value)}
            placeholder="610, 450, 700, 580, 490"
            className={textareaClass}
          />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Separate scores with commas, spaces or new lines. Add every other candidate&apos;s score once; equal scores share the same rank.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your score and at least one other score to estimate your exam percentile and rank.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Exam percentile estimate"
          headline={`${fmt(outcome.result.percentile, 2)} percentile`}
          summary={`Rank ${outcome.result.rank} of ${outcome.result.totalCandidates} · top ${fmt(outcome.result.topPercent, 2)}% of candidates`}
          report={report}
          fileName="exam-percentile.txt"
        >
          <StatBox label="Your rank" value={`${outcome.result.rank}`} />
          <StatBox label="Total candidates" value={`${outcome.result.totalCandidates}`} />
          <StatBox label="Percentile" value={`${fmt(outcome.result.percentile, 2)}%`} />
          <StatBox label="Top percentage" value={`${fmt(outcome.result.topPercent, 2)}%`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Curved Grade Calculator                                             */
/* ------------------------------------------------------------------ */

const CURVE_LABELS: Record<CurveMethod, string> = {
  scale: "Scale to highest score",
  sqrt: "Square-root curve",
  bonus: "Add bonus points",
};

export function CurvedGradeCalculator() {
  const [rawScore, setRawScore] = useState("");
  const [method, setMethod] = useState<CurveMethod>("scale");
  const [highestScore, setHighestScore] = useState("");
  const [bonusPoints, setBonusPoints] = useState("5");

  const outcome = useMemo(() => {
    if (!rawScore.trim()) return { result: null, error: null };
    if (method === "scale" && !highestScore.trim()) return { result: null, error: null };
    if (method === "bonus" && !bonusPoints.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateCurvedGrade({
          rawScore: numberValue(rawScore),
          method,
          highestScore: method === "scale" ? numberValue(highestScore) : undefined,
          bonusPoints: method === "bonus" ? numberValue(bonusPoints) : undefined,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the curved grade.",
      };
    }
  }, [bonusPoints, highestScore, method, rawScore]);

  const report = outcome.result
    ? `Raw score: ${outcome.result.rawScore}%\nMethod: ${CURVE_LABELS[outcome.result.method]}\nCurved score: ${outcome.result.curvedScore}%\nLetter grade: ${outcome.result.letter}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="curve-score" className={labelClass}>Raw score (%)</label>
          <input id="curve-score" type="number" inputMode="decimal" min="0" max="100" value={rawScore} onChange={(e) => setRawScore(e.target.value)} placeholder="72" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="curve-method" className={labelClass}>Curve method</label>
          <select id="curve-method" value={method} onChange={(e) => setMethod(e.target.value as CurveMethod)} className={selectClass}>
            <option value="scale">Scale to highest score</option>
            <option value="sqrt">Square-root curve</option>
            <option value="bonus">Add bonus points</option>
          </select>
        </div>
        {method === "scale" && (
          <div className="space-y-1.5">
            <label htmlFor="curve-highest" className={labelClass}>Highest score in class (%)</label>
            <input id="curve-highest" type="number" inputMode="decimal" min="1" max="100" value={highestScore} onChange={(e) => setHighestScore(e.target.value)} placeholder="90" className={inputClass} />
          </div>
        )}
        {method === "bonus" && (
          <div className="space-y-1.5">
            <label htmlFor="curve-points" className={labelClass}>Bonus points</label>
            <input id="curve-points" type="number" inputMode="decimal" min="0" max="50" step="0.5" value={bonusPoints} onChange={(e) => setBonusPoints(e.target.value)} placeholder="5" className={inputClass} />
          </div>
        )}
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Scaling sets the highest raw score to 100%. The square-root curve uses 10 × √raw score. Bonus points are added and capped at 100%.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter a raw score and the values your teacher uses to see the curved grade.</p>
      )}
      {outcome.result && (
        <ResultCard
          title={`Curved grade · ${CURVE_LABELS[outcome.result.method]}`}
          headline={`${fmt(outcome.result.curvedScore, 2)}% · ${outcome.result.letter}`}
          summary={`Raw score ${fmt(outcome.result.rawScore, 2)}% becomes ${fmt(outcome.result.curvedScore, 2)}% after the curve.`}
          report={report}
          fileName="curved-grade.txt"
        >
          <StatBox label="Raw score" value={`${fmt(outcome.result.rawScore, 2)}%`} />
          <StatBox label="Curved score" value={`${fmt(outcome.result.curvedScore, 2)}%`} />
          <StatBox label="Letter grade" value={outcome.result.letter} />
          <StatBox label="Method" value={CURVE_LABELS[outcome.result.method]} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* GPA Goal Calculator                                                 */
/* ------------------------------------------------------------------ */

export function GpaGoalCalculator() {
  const [scale, setScale] = useState<"4" | "10">("4");
  const [currentGpa, setCurrentGpa] = useState("");
  const [completedCredits, setCompletedCredits] = useState("");
  const [targetGpa, setTargetGpa] = useState("");
  const [newCredits, setNewCredits] = useState("");

  const outcome = useMemo(() => {
    if (
      !currentGpa.trim() ||
      !completedCredits.trim() ||
      !targetGpa.trim() ||
      !newCredits.trim()
    ) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateGpaGoal({
          currentGpa: numberValue(currentGpa),
          completedCredits: numberValue(completedCredits),
          targetGpa: numberValue(targetGpa),
          newCredits: numberValue(newCredits),
          scale: scale === "4" ? 4 : 10,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the GPA goal.",
      };
    }
  }, [completedCredits, currentGpa, newCredits, scale, targetGpa]);

  const result = outcome.result;
  let summary = "";
  if (result) {
    if (result.alreadyAchieved) {
      summary = "You can earn a 0.00 GPA next term and still meet or exceed your target.";
    } else if (result.possible) {
      summary = `Earn at least ${fmt(result.requiredGpa, 2)} GPA across ${fmt(numberValue(newCredits), 2)} new credits to reach your target.`;
    } else {
      summary = `That would require ${fmt(result.requiredGpa, 2)}, above the ${result.scale}.0 maximum. Lower the target or add more credits.`;
    }
  }
  const report = result
    ? `Current GPA: ${fmt(numberValue(currentGpa), 2)} (${fmt(numberValue(completedCredits), 2)} credits)\nTarget GPA: ${fmt(numberValue(targetGpa), 2)}\nNew credits: ${fmt(numberValue(newCredits), 2)}\nRequired GPA next term: ${fmt(result.requiredGpa, 2)}\nPossible: ${result.possible ? "Yes" : "No"}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="gpagoal-scale" className={labelClass}>GPA scale</label>
          <select id="gpagoal-scale" value={scale} onChange={(e) => setScale(e.target.value as "4" | "10")} className={selectClass}>
            <option value="4">4.0 scale</option>
            <option value="10">10-point scale</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="gpagoal-current" className={labelClass}>Current GPA</label>
          <input id="gpagoal-current" type="number" inputMode="decimal" min="0" max={scale === "4" ? 4 : 10} step="0.01" value={currentGpa} onChange={(e) => setCurrentGpa(e.target.value)} placeholder="3.2" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="gpagoal-credits" className={labelClass}>Credits completed</label>
          <input id="gpagoal-credits" type="number" inputMode="decimal" min="0" max="400" value={completedCredits} onChange={(e) => setCompletedCredits(e.target.value)} placeholder="60" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="gpagoal-target" className={labelClass}>Target GPA</label>
          <input id="gpagoal-target" type="number" inputMode="decimal" min="0.01" max={scale === "4" ? 4 : 10} step="0.01" value={targetGpa} onChange={(e) => setTargetGpa(e.target.value)} placeholder="3.4" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="gpagoal-newcredits" className={labelClass}>New credits next term</label>
          <input id="gpagoal-newcredits" type="number" inputMode="decimal" min="1" max="120" value={newCredits} onChange={(e) => setNewCredits(e.target.value)} placeholder="30" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your current GPA, completed credits, target GPA and next term&apos;s credits to see what GPA you need.</p>
      )}
      {result && (
        <ResultCard
          title="GPA goal for next term"
          headline={
            result.alreadyAchieved
              ? "Target already secured"
              : result.possible
                ? `${fmt(result.requiredGpa, 2)} GPA needed`
                : `${fmt(result.requiredGpa, 2)} needed · not reachable`
          }
          summary={summary}
          report={report}
          fileName="gpa-goal.txt"
        >
          <StatBox label="Required GPA next term" value={fmt(result.requiredGpa, 2)} />
          <StatBox label="Possible in one term" value={result.possible ? "Yes" : "No"} />
          <StatBox label="Scale" value={`${result.scale}.0`} />
          <StatBox label="Projected credits" value={fmt(result.projectedCredits, 2)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Exam Countdown Calculator                                           */
/* ------------------------------------------------------------------ */

export function ExamCountdownCalculator() {
  const [examDate, setExamDate] = useState("");
  const [today, setToday] = useState("");
  const [dailyHours, setDailyHours] = useState("2");

  const outcome = useMemo(() => {
    if (!examDate.trim() || !dailyHours.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateExamCountdown({
          examDate,
          today: today.trim() ? today : undefined,
          dailyHours: numberValue(dailyHours),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the exam countdown.",
      };
    }
  }, [dailyHours, examDate, today]);

  const report = outcome.result
    ? `Exam date: ${examDate} (${outcome.result.examWeekday})\nDays left: ${outcome.result.daysLeft}\nWeeks and days: ${outcome.result.weeksLeft} weeks, ${outcome.result.remainingDays} days\nDaily study hours: ${outcome.result.dailyHours}\nTotal study hours available: ${outcome.result.totalStudyHours}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="countdown-exam-date" className={labelClass}>Exam date</label>
          <input id="countdown-exam-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="countdown-today" className={labelClass}>Today&apos;s date (optional)</label>
          <input id="countdown-today" type="date" value={today} onChange={(e) => setToday(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="countdown-hours" className={labelClass}>Study hours per day</label>
          <input id="countdown-hours" type="number" inputMode="decimal" min="0" max="16" step="0.5" value={dailyHours} onChange={(e) => setDailyHours(e.target.value)} placeholder="2" className={inputClass} />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Leave today&apos;s date blank to use your device&apos;s current date. Total study hours are days remaining multiplied by your daily hours.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Choose your exam date to see the days, weeks and study hours left.</p>
      )}
      {outcome.result && (
        <ResultCard
          title={`Exam on ${outcome.result.examWeekday}`}
          headline={`${outcome.result.daysLeft} days left`}
          summary={`${outcome.result.weeksLeft} weeks${outcome.result.remainingDays ? ` and ${outcome.result.remainingDays} days` : ""} · ${fmt(outcome.result.totalStudyHours, 1)} study hours at ${fmt(outcome.result.dailyHours, 1)} hours/day`}
          report={report}
          fileName="exam-countdown.txt"
        >
          <StatBox label="Days left" value={`${outcome.result.daysLeft}`} />
          <StatBox label="Weeks and days" value={`${outcome.result.weeksLeft}w ${outcome.result.remainingDays}d`} />
          <StatBox label="Study hours available" value={`${fmt(outcome.result.totalStudyHours, 1)} h`} />
          <StatBox label="Exam weekday" value={outcome.result.examWeekday} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* IELTS Band Calculator                                               */
/* ------------------------------------------------------------------ */

export function IeltsBandCalculator() {
  const [listening, setListening] = useState("");
  const [reading, setReading] = useState("");
  const [writing, setWriting] = useState("");
  const [speaking, setSpeaking] = useState("");

  const outcome = useMemo(() => {
    if (!listening.trim() || !reading.trim() || !writing.trim() || !speaking.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateIeltsBand({
          listening: numberValue(listening),
          reading: numberValue(reading),
          writing: numberValue(writing),
          speaking: numberValue(speaking),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the overall band.",
      };
    }
  }, [listening, reading, speaking, writing]);

  const report = outcome.result
    ? `Listening: ${outcome.result.sections.listening}\nReading: ${outcome.result.sections.reading}\nWriting: ${outcome.result.sections.writing}\nSpeaking: ${outcome.result.sections.speaking}\nAverage: ${outcome.result.average}\nOverall band: ${outcome.result.overallBand}`
    : "";

  const fields: Array<{
    id: string;
    label: string;
    value: string;
    set: (value: string) => void;
    placeholder: string;
  }> = [
    { id: "ielts-listening", label: "Listening band", value: listening, set: setListening, placeholder: "6.5" },
    { id: "ielts-reading", label: "Reading band", value: reading, set: setReading, placeholder: "6.5" },
    { id: "ielts-writing", label: "Writing band", value: writing, set: setWriting, placeholder: "5.0" },
    { id: "ielts-speaking", label: "Speaking band", value: speaking, set: setSpeaking, placeholder: "7.0" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label htmlFor={field.id} className={labelClass}>
              {field.label}
            </label>
            <input
              id={field.id}
              type="number"
              inputMode="decimal"
              min="0"
              max="9"
              step="0.5"
              value={field.value}
              onChange={(e) => field.set(e.target.value)}
              placeholder={field.placeholder}
              className={inputClass}
            />
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Enter each section score from 0 to 9 in steps of 0.5. The overall band is the average rounded to the nearest half band.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter all four section bands to calculate the overall IELTS band.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Overall IELTS band"
          headline={`Band ${outcome.result.overallBand.toFixed(1)}`}
          summary={`Section average ${fmt(outcome.result.average, 2)}, rounded to the nearest 0.5 band.`}
          report={report}
          fileName="ielts-band.txt"
        >
          <StatBox label="Listening" value={outcome.result.sections.listening.toFixed(1)} />
          <StatBox label="Reading" value={outcome.result.sections.reading.toFixed(1)} />
          <StatBox label="Writing" value={outcome.result.sections.writing.toFixed(1)} />
          <StatBox label="Speaking" value={outcome.result.sections.speaking.toFixed(1)} />
        </ResultCard>
      )}
    </div>
  );
}
