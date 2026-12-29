"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Check, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ErrorAlert, StatBox, fmt } from "@/components/tools/Phase5Ui";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import {
  PERIODIC_TABLE,
  balanceChemicalEquation,
  buildMultiplicationTable,
  calculateCgpa,
  calculateFinalGrade,
  calculateMolarMass,
  calculateReadingWpm,
  calculateTypingStats,
  calculateWeightedGpa,
  searchElements,
} from "@/lib/engines/phase34";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass = "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton = "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const secondaryButton = "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

const num = (value: string, label: string): number => {
  if (value.trim() === "") throw new Error(`${label} is required.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a number.`);
  return parsed;
};

/* ── CGPA ──────────────────────────────────────────────────────────────── */

interface SemesterRow { name: string; gpa: string; credits: string; }

export function CgpaCalculator() {
  const [rows, setRows] = useState<SemesterRow[]>([
    { name: "Semester 1", gpa: "8.2", credits: "20" },
    { name: "Semester 2", gpa: "8.6", credits: "20" },
  ]);
  const outcome = useMemo(() => {
    try {
      const result = calculateCgpa(rows.map((row, index) => ({ name: row.name || `Semester ${index + 1}`, gpa: num(row.gpa, "GPA"), credits: num(row.credits, "Credits") })));
      return { result, error: null };
    } catch (err) {
      return { result: null, error: err instanceof Error ? err.message : "Check the values." };
    }
  }, [rows]);
  const report = outcome.result ? `CGPA: ${outcome.result.cgpa} / 10\nTotal credits: ${outcome.result.totalCredits}\nApprox. percentage (CGPA × 9.5): ${outcome.result.percentage}%` : "";
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
            <input aria-label={`Semester ${index + 1} name`} value={row.name} onChange={(event) => setRows((current) => current.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} className={inputClass} placeholder={`Semester ${index + 1}`} />
            <input aria-label={`Semester ${index + 1} GPA`} type="number" step="0.01" min={0} max={10} value={row.gpa} onChange={(event) => setRows((current) => current.map((item, i) => i === index ? { ...item, gpa: event.target.value } : item))} className={inputClass} placeholder="GPA" />
            <input aria-label={`Semester ${index + 1} credits`} type="number" step="1" min={1} value={row.credits} onChange={(event) => setRows((current) => current.map((item, i) => i === index ? { ...item, credits: event.target.value } : item))} className={inputClass} placeholder="Credits" />
            <button type="button" aria-label="Remove semester" onClick={() => setRows((current) => current.filter((_, i) => i !== index))} disabled={rows.length <= 1} className={secondaryButton}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows((current) => [...current, { name: `Semester ${current.length + 1}`, gpa: "", credits: "20" }])} className={secondaryButton}><Plus className="h-4 w-4" />Add semester</button>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {outcome.result && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Credit-weighted CGPA</span>
            <ResultActions value={report} fileName="cgpa-result.txt" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold text-[var(--text-primary)]">{outcome.result.cgpa.toFixed(2)} <span className="text-base text-[var(--text-secondary)]">/ 10</span></p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <StatBox label="Total credits" value={String(outcome.result.totalCredits)} />
            <StatBox label="Approx. percentage" value={`${fmt(outcome.result.percentage, 2)}%`} />
            <StatBox label="Semesters" value={String(outcome.result.semesters)} />
          </div>
          <p className="mt-3 text-xs text-[var(--text-muted)]">The ×9.5 percentage conversion is a common UGC-style approximation; your university formula may differ.</p>
        </div>
      )}
    </div>
  );
}

/* ── GPA ───────────────────────────────────────────────────────────────── */

interface CourseRow { name: string; gradePoint: string; credits: string; }

export function GpaCalculator() {
  const [rows, setRows] = useState<CourseRow[]>([
    { name: "Course 1", gradePoint: "4", credits: "3" },
    { name: "Course 2", gradePoint: "3.3", credits: "4" },
  ]);
  const outcome = useMemo(() => {
    try {
      const result = calculateWeightedGpa(rows.map((row, index) => ({ name: row.name || `Course ${index + 1}`, gradePoint: num(row.gradePoint, "Grade point"), credits: num(row.credits, "Credits") })));
      return { result, error: null };
    } catch (err) {
      return { result: null, error: err instanceof Error ? err.message : "Check the values." };
    }
  }, [rows]);
  const report = outcome.result ? `Weighted GPA: ${outcome.result.gpa}\nTotal grade points: ${outcome.result.totalPoints}\nTotal credits: ${outcome.result.totalCredits}` : "";
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
            <input aria-label={`Course ${index + 1} name`} value={row.name} onChange={(event) => setRows((current) => current.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} className={inputClass} placeholder={`Course ${index + 1}`} />
            <input aria-label={`Course ${index + 1} grade point`} type="number" step="0.01" min={0} value={row.gradePoint} onChange={(event) => setRows((current) => current.map((item, i) => i === index ? { ...item, gradePoint: event.target.value } : item))} className={inputClass} placeholder="Grade point" />
            <input aria-label={`Course ${index + 1} credits`} type="number" step="0.5" min={0.5} value={row.credits} onChange={(event) => setRows((current) => current.map((item, i) => i === index ? { ...item, credits: event.target.value } : item))} className={inputClass} placeholder="Credits" />
            <button type="button" aria-label="Remove course" onClick={() => setRows((current) => current.filter((_, i) => i !== index))} disabled={rows.length <= 1} className={secondaryButton}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows((current) => [...current, { name: `Course ${current.length + 1}`, gradePoint: "", credits: "3" }])} className={secondaryButton}><Plus className="h-4 w-4" />Add course</button>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {outcome.result && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Credit-weighted GPA</span>
            <ResultActions value={report} fileName="gpa-result.txt" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold text-[var(--text-primary)]">{outcome.result.gpa.toFixed(2)}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <StatBox label="Total grade points" value={String(outcome.result.totalPoints)} />
            <StatBox label="Total credits" value={String(outcome.result.totalCredits)} />
            <StatBox label="Courses" value={String(outcome.result.courses)} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Simple form configs ───────────────────────────────────────────────── */

const FORM_CONFIGS: Record<string, FormToolConfig> = {
  "final-grade-calculator": {
    live: true,
    fields: [
      { id: "current", label: "Current grade (%)", type: "number", defaultValue: "80", min: 0, max: 100, step: "any" },
      { id: "weight", label: "Final exam weight (%)", type: "number", defaultValue: "40", min: 1, max: 100, step: "any" },
      { id: "desired", label: "Desired final grade (%)", type: "number", defaultValue: "85", min: 0, max: 100, step: "any" },
    ],
    run: (v) => {
      const r = calculateFinalGrade({ currentPercent: num(v.current, "Current grade"), finalWeightPercent: num(v.weight, "Final weight"), desiredPercent: num(v.desired, "Desired grade") });
      const status = r.alreadySecured ? "You have already secured this grade." : r.achievable ? "Achievable — score at least this on the final." : "Not achievable with a 100% final; aim lower.";
      return `Required final exam score: ${fmt(r.requiredFinalPercent, 2)}%\n${status}\nCurrent contribution (${fmt(100 - r.weightPercent, 0)}%): ${fmt(r.minPossiblePercent, 2)}%\nMaximum possible final grade: ${fmt(r.maxPossiblePercent, 2)}%`;
    },
    outputLabel: "Final exam target",
    fileName: "final-grade.txt",
  },
  "molar-mass-calculator": {
    live: true,
    fields: [
      { id: "formula", label: "Chemical formula", type: "text", defaultValue: "Ca(OH)2", placeholder: "e.g. H2SO4, Ca(OH)2, C6H12O6" },
    ],
    run: (v) => {
      const r = calculateMolarMass(v.formula);
      const lines = r.parts.map((p) => `${p.symbol} × ${p.count} (${p.name}, ${p.mass}) = ${fmt(p.subtotal, 4)} g/mol`);
      return [`Molar mass of ${r.formula}: ${fmt(r.totalMass, 4)} g/mol`, "", ...lines].join("\n");
    },
    outputLabel: "Molar mass breakdown",
    fileName: "molar-mass.txt",
  },
  "chemical-formula-balancer-lite": {
    live: true,
    fields: [
      { id: "equation", label: "Unbalanced equation", type: "text", defaultValue: "CH4 + O2 -> CO2 + H2O", placeholder: "e.g. H2 + O2 -> H2O" },
    ],
    run: (v) => {
      const r = balanceChemicalEquation(v.equation);
      return `Balanced equation: ${r.formatted}\n\nCoefficients: ${r.coefficients.join(", ")}\nSupports up to 10 compounds, one reaction, and whole-number coefficients. Check the reaction is chemically valid.`;
    },
    outputLabel: "Balanced equation",
    fileName: "balanced-equation.txt",
  },
  "multiplication-table-generator": {
    live: true,
    fields: [
      { id: "number", label: "Number to multiply (1–1000)", type: "number", defaultValue: "7", min: 1, max: 1000, step: 1 },
      { id: "limit", label: "Up to (1–50)", type: "number", defaultValue: "12", min: 1, max: 50, step: 1 },
      { id: "style", label: "Format", type: "select", defaultValue: "horizontal", options: [{ value: "horizontal", label: "List (7 × 1 = 7)" }, { value: "grid", label: "Multiplication grid (TSV)" }] },
    ],
    run: (v) => buildMultiplicationTable(num(v.number, "Number"), num(v.limit, "Limit"), v.style === "grid" ? "grid" : "horizontal"),
    outputLabel: "Multiplication table",
    fileName: "multiplication-table.txt",
  },
};

export function EducationPhase2Tool({ slug }: { slug: string }) {
  const config = FORM_CONFIGS[slug];
  if (config) return <ConfigFormTool slug={slug} config={config} />;
  if (slug === "cgpa-calculator") return <CgpaCalculator />;
  if (slug === "gpa-calculator") return <GpaCalculator />;
  if (slug === "periodic-table-lookup") return <PeriodicTableLookup />;
  if (slug === "flashcard-maker") return <FlashcardMaker />;
  if (slug === "quiz-maker-local") return <QuizMakerLocal />;
  if (slug === "reading-speed-test") return <ReadingSpeedTest />;
  if (slug === "typing-speed-test") return <TypingSpeedTest />;
  if (slug === "times-table-practice") return <TimesTablePractice />;
  return null;
}

/* ── Periodic table ────────────────────────────────────────────────────── */

export function PeriodicTableLookup() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchElements(query), [query]);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="element-search" className={labelClass}>Search by name, symbol or atomic number</label>
        <input id="element-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. Oxygen, Fe, 26" className={inputClass} />
      </div>
      <p className="text-xs text-[var(--text-muted)]">{results.length} of {PERIODIC_TABLE.length} elements shown. Atomic masses are standard reference values.</p>
      <div className="max-h-[520px] overflow-auto rounded-2xl border border-[var(--border-subtle)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]">
            <tr><th className="px-3 py-2">Z</th><th className="px-3 py-2">Symbol</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Mass</th><th className="px-3 py-2">Category</th></tr>
          </thead>
          <tbody>
            {results.map((element) => (
              <tr key={element.number} className="border-t border-[var(--border-subtle)] text-[var(--text-primary)]">
                <td className="px-3 py-2 font-mono">{element.number}</td>
                <td className="px-3 py-2 font-mono font-semibold">{element.symbol}</td>
                <td className="px-3 py-2">{element.name}</td>
                <td className="px-3 py-2 font-mono">{element.mass}</td>
                <td className="px-3 py-2 text-[var(--text-secondary)]">{element.category}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {results.length === 0 && <p className="text-sm text-[var(--text-muted)]">No element matches that search.</p>}
    </div>
  );
}

/* ── Flashcards ────────────────────────────────────────────────────────── */

interface Flashcard { id: string; front: string; back: string; }
function makeId(): string { return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`; }

export function FlashcardMaker() {
  const [cards, setCards, hydrated] = useLocalStorage<Flashcard[]>("tooldrop-flashcards", []);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const add = () => {
    if (!front.trim() || !back.trim()) return;
    setCards((current) => [...current, { id: makeId(), front: front.trim(), back: back.trim() }]);
    setFront("");
    setBack("");
  };
  const current = cards[index];
  return (
    <div className="space-y-4">
      <div className={cardClass}>
        <p className="mb-3 text-sm font-medium text-[var(--text-primary)]">Add a flashcard</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><label htmlFor="flash-front" className={labelClass}>Front (question)</label><input id="flash-front" value={front} onChange={(event) => setFront(event.target.value)} placeholder="What is photosynthesis?" className={inputClass} /></div>
          <div className="space-y-1.5"><label htmlFor="flash-back" className={labelClass}>Back (answer)</label><input id="flash-back" value={back} onChange={(event) => setBack(event.target.value)} placeholder="Plants convert light into chemical energy" className={inputClass} /></div>
        </div>
        <button type="button" onClick={add} disabled={!front.trim() || !back.trim()} className={`${primaryButton} mt-3`}><Plus className="h-4 w-4" />Add flashcard</button>
      </div>
      {!hydrated ? <p className="text-sm text-[var(--text-muted)]">Loading cards…</p> : cards.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No flashcards yet. Add one above to start practising.</p> : (
        <div className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">Card {index + 1} of {cards.length}</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setIndex((i) => (i - 1 + cards.length) % cards.length); setFlipped(false); }} className={secondaryButton}>Previous</button>
              <button type="button" onClick={() => { setIndex((i) => (i + 1) % cards.length); setFlipped(false); }} className={secondaryButton}>Next</button>
            </div>
          </div>
          <button type="button" onClick={() => setFlipped((v) => !v)} className="min-h-40 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center text-lg text-[var(--text-primary)]">
            <span className="block text-xs uppercase tracking-wide text-[var(--text-muted)]">{flipped ? "Answer" : "Question"} · click to flip</span>
            <span className="mt-3 block whitespace-pre-wrap">{flipped ? current.back : current.front}</span>
          </button>
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={() => { setCards((current) => current.filter((card) => card.id !== current[index].id)); setFlipped(false); setIndex(0); }} className={secondaryButton}><Trash2 className="h-4 w-4" />Delete card</button>
          </div>
        </div>
      )}
      {cards.length > 0 && <div className="flex justify-end"><ResultActions value={cards.map((card) => `Q: ${card.front}\nA: ${card.back}`).join("\n\n")} fileName="flashcards.txt" /></div>}
    </div>
  );
}

/* ── Quiz maker ────────────────────────────────────────────────────────── */

interface QuizQuestion { id: string; question: string; options: string[]; correct: number; }
interface QuizState { questions: QuizQuestion[]; }

export function QuizMakerLocal() {
  const [quiz, setQuiz, hydrated] = useLocalStorage<QuizState>("tooldrop-quiz", { questions: [] });
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correct, setCorrect] = useState(0);
  const [taking, setTaking] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addQuestion = () => {
    setError(null);
    if (!question.trim()) { setError("Enter the question text."); return; }
    if (options.some((option) => !option.trim())) { setError("Fill in all four answer options."); return; }
    const next: QuizQuestion = { id: makeId(), question: question.trim(), options: options.map((option) => option.trim()), correct };
    setQuiz((current) => ({ questions: [...current.questions, next] }));
    setQuestion("");
    setOptions(["", "", "", ""]);
    setCorrect(0);
  };
  const score = quiz.questions.filter((item) => answers[item.id] === item.correct).length;
  const report = quiz.questions.map((item, index) => `${index + 1}. ${item.question}\n   Answer: ${item.options[item.correct]}`).join("\n");

  return (
    <div className="space-y-4">
      {!taking ? (
        <>
          <div className={cardClass}>
            <p className="mb-3 text-sm font-medium text-[var(--text-primary)]">Create a multiple-choice question</p>
            <div className="space-y-1.5">
              <label htmlFor="quiz-question" className={labelClass}>Question</label>
              <input id="quiz-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Which planet is the largest?" className={inputClass} />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input type="radio" name="quiz-correct" aria-label={`Mark option ${index + 1} correct`} checked={correct === index} onChange={() => setCorrect(index)} className="size-4 accent-[var(--accent-primary)]" />
                  <input aria-label={`Option ${index + 1}`} value={option} onChange={(event) => setOptions((current) => current.map((item, i) => i === index ? event.target.value : item))} placeholder={`Option ${index + 1}`} className={inputClass} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={addQuestion} className={primaryButton}><Plus className="h-4 w-4" />Add question</button>
              <span className="text-xs text-[var(--text-muted)]">Select the radio button beside the correct answer.</span>
            </div>
            {error && <div className="mt-3"><ErrorAlert message={error} /></div>}
          </div>
          {!hydrated ? <p className="text-sm text-[var(--text-muted)]">Loading quiz…</p> : (
            <div className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-[var(--text-primary)]">Saved questions ({quiz.questions.length})</p>
                <div className="flex gap-2">
                  <button type="button" disabled={quiz.questions.length === 0} onClick={() => { setTaking(true); setAnswers({}); setSubmitted(false); }} className={primaryButton}><BookOpen className="h-4 w-4" />Start quiz</button>
                  <button type="button" disabled={quiz.questions.length === 0} onClick={() => setQuiz({ questions: [] })} className={secondaryButton}><Trash2 className="h-4 w-4" />Clear</button>
                </div>
              </div>
              {quiz.questions.length > 0 && (
                <ol className="mt-3 space-y-2 text-sm text-[var(--text-primary)]">
                  {quiz.questions.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2">
                      <span>{item.question}</span>
                      <button type="button" aria-label="Delete question" onClick={() => setQuiz((current) => ({ questions: current.questions.filter((q) => q.id !== item.id) }))} className="text-[var(--text-muted)] hover:text-[var(--danger)]"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ol>
              )}
              {quiz.questions.length > 0 && <div className="mt-3 flex justify-end"><ResultActions value={report} fileName="quiz-questions.txt" /></div>}
            </div>
          )}
        </>
      ) : (
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-[var(--text-primary)]">Quiz ({quiz.questions.length} questions)</p>
            <button type="button" onClick={() => { setTaking(false); setSubmitted(false); }} className={secondaryButton}>Back to editor</button>
          </div>
          <ol className="space-y-4">
            {quiz.questions.map((item, index) => (
              <li key={item.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
                <p className="mb-2 text-sm font-medium text-[var(--text-primary)]">{index + 1}. {item.question}</p>
                <div className="space-y-1.5">
                  {item.options.map((option, optionIndex) => {
                    const selected = answers[item.id] === optionIndex;
                    const isCorrect = submitted && optionIndex === item.correct;
                    const isWrong = submitted && selected && optionIndex !== item.correct;
                    return (
                      <label key={optionIndex} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${isCorrect ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]" : isWrong ? "border-[var(--danger)] bg-[var(--danger-soft)]" : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"} text-[var(--text-primary)]`}>
                        <input type="radio" name={item.id} checked={selected} disabled={submitted} onChange={() => setAnswers((current) => ({ ...current, [item.id]: optionIndex }))} className="size-4 accent-[var(--accent-primary)]" />
                        {option}
                      </label>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
          {!submitted ? (
            <button type="button" onClick={() => setSubmitted(true)} className={`${primaryButton} mt-4`}><Check className="h-4 w-4" />Submit quiz</button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="text-base font-semibold text-[var(--text-primary)]">Score: {score} / {quiz.questions.length}</p>
              <button type="button" onClick={() => { setAnswers({}); setSubmitted(false); }} className={secondaryButton}><RotateCcw className="h-4 w-4" />Try again</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Reading speed test ────────────────────────────────────────────────── */

const READING_PASSAGE = "Reading clearly is a skill that improves with steady practice. When you read without rushing, your eyes move smoothly across each line and your mind links ideas together. Try to keep a comfortable pace, pause at commas, and avoid going back over the same sentence again and again. A quiet space and good light help you focus. After a few minutes, take a moment to recall the main idea instead of memorising every word. Over time, this habit builds both speed and understanding, which makes study and work easier. Keep practising a little every day and notice how your pace changes.";

export function ReadingSpeedTest() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<{ wpm: number } | null>(null);
  const words = useMemo(() => READING_PASSAGE.trim().split(/\s+/).length, []);

  useEffect(() => {
    if (startedAt === null || done) return;
    const timer = window.setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 100);
    return () => window.clearInterval(timer);
  }, [startedAt, done]);

  const finish = () => {
    if (startedAt === null) return;
    const seconds = Math.max(1, (Date.now() - startedAt) / 1000);
    setElapsed(seconds);
    setDone(true);
    setResult(calculateReadingWpm(words, seconds));
  };
  const reset = () => { setStartedAt(null); setElapsed(0); setDone(false); setResult(null); };

  return (
    <div className="space-y-4">
      <div className={cardClass}>
        <p className="text-base leading-7 text-[var(--text-primary)]">{READING_PASSAGE}</p>
        <p className="mt-2 text-xs text-[var(--text-muted)]">{words} words</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {startedAt === null && <button type="button" onClick={() => setStartedAt(Date.now())} className={primaryButton}>Start reading timer</button>}
        {startedAt !== null && !done && <button type="button" onClick={finish} className={primaryButton}>I finished reading</button>}
        <span className="font-mono text-base text-[var(--text-primary)]">{elapsed.toFixed(1)} s</span>
        {done && <button type="button" onClick={reset} className={secondaryButton}><RotateCcw className="h-4 w-4" />Retry</button>}
      </div>
      {result && <div className={cardClass}><div className="flex items-center justify-between"><span className="text-xs text-[var(--text-secondary)]">Reading speed</span><ResultActions value={`${words} words in ${elapsed.toFixed(1)} seconds = ${result.wpm} WPM`} fileName="reading-speed.txt" /></div><p className="mt-2 font-mono text-3xl font-semibold text-[var(--text-primary)]">{result.wpm} WPM</p><p className="mt-1 text-sm text-[var(--text-secondary)]">Average adult silent reading is roughly 200–250 WPM. Comprehension matters more than raw speed.</p></div>}
    </div>
  );
}

/* ── Typing speed test ─────────────────────────────────────────────────── */

const TYPING_TARGET = "The quick brown fox jumps over the lazy dog while the calm river flows past the quiet village.";

export function TypingSpeedTest() {
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [now, setNow] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (startedAt === null || finished) return;
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [startedAt, finished]);
  const elapsed = startedAt === null ? 0 : Math.max(0.1, (now - startedAt) / 1000);
  const stats = useMemo(() => {
    if (startedAt === null || typed.length === 0) return null;
    try { return calculateTypingStats(typed, TYPING_TARGET, Math.max(1, elapsed)); } catch { return null; }
  }, [typed, startedAt, elapsed]);

  const handleChange = (value: string) => {
    if (value.length > TYPING_TARGET.length) return;
    if (startedAt === null) { setStartedAt(Date.now()); setNow(Date.now()); }
    setTyped(value);
    if (value === TYPING_TARGET) {
      setNow(Date.now());
      setFinished(true);
    }
  };
  const reset = () => { setTyped(""); setStartedAt(null); setFinished(false); setNow(0); inputRef.current?.focus(); };
  const report = stats ? `WPM: ${stats.wpm}\nRaw WPM: ${stats.rawWpm}\nAccuracy: ${stats.accuracy}%\nCorrect characters: ${stats.correctChars}\nIncorrect characters: ${stats.incorrectChars}\nTime: ${stats.minutes} minutes` : "";

  const targetChars = Array.from(TYPING_TARGET);
  const typedChars = Array.from(typed);

  return (
    <div className="space-y-4">
      <div className={cardClass}>
        <p className="font-mono text-base leading-relaxed">
          {targetChars.map((char, index) => {
            const typedChar = typedChars[index];
            const state = typedChar === undefined ? "text-[var(--text-muted)]" : typedChar === char ? "text-[var(--accent-primary)]" : "text-[var(--danger)] underline";
            return <span key={index} className={state}>{char}</span>;
          })}
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="typing-input" className={labelClass}>Type the sentence above</label>
        <textarea ref={inputRef} id="typing-input" rows={3} value={typed} disabled={finished} onChange={(event) => handleChange(event.target.value)} placeholder="Start typing to begin the timer…" className={textareaClass} autoComplete="off" spellCheck={false} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={reset} className={secondaryButton}><RotateCcw className="h-4 w-4" />Reset</button>
        <span className="font-mono text-sm text-[var(--text-primary)]">{elapsed.toFixed(1)} s</span>
      </div>
      {stats && (
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2"><span className="text-xs text-[var(--text-secondary)]">Live result</span><ResultActions value={report} fileName="typing-result.txt" /></div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <StatBox label="Net WPM" value={String(stats.wpm)} />
            <StatBox label="Accuracy" value={`${stats.accuracy}%`} />
            <StatBox label="Errors" value={String(stats.incorrectChars)} />
          </div>
          {finished && <p className="mt-3 text-sm text-[var(--accent-primary)]">Finished! Reset to try again.</p>}
        </div>
      )}
    </div>
  );
}

/* ── Times table practice ──────────────────────────────────────────────── */

function randomInt(max: number): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

function makeTimesQuestion(tables: string): { a: number; b: number } {
  const match = /^(\d+)\s*-\s*(\d+)$/.exec(tables.trim());
  const min = match ? Math.max(1, Number(match[1])) : 1;
  const max = match ? Math.min(20, Math.max(min, Number(match[2]))) : 12;
  return { a: min + randomInt(max - min + 1), b: min + randomInt(max - min + 1) };
}

export function TimesTablePractice() {
  const [tables, setTables] = useState("1-12");
  const [question, setQuestion] = useState<{ a: number; b: number }>(() => makeTimesQuestion("1-12"));
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  const nextQuestion = () => {
    setQuestion(makeTimesQuestion(tables));
    setAnswer("");
    setFeedback("");
    setError(null);
  };

  const changeRange = (value: string) => {
    setTables(value);
    setQuestion(makeTimesQuestion(value));
    setAnswer("");
    setFeedback("");
    setError(null);
  };

  const check = () => {
    if (!question) return;
    const value = Number(answer);
    if (answer.trim() === "" || !Number.isFinite(value)) { setError("Enter a number answer."); return; }
    const correct = value === question.a * question.b;
    setScore((current) => ({ correct: current.correct + (correct ? 1 : 0), total: current.total + 1 }));
    setFeedback(correct ? "Correct!" : `Not quite — ${question.a} × ${question.b} = ${question.a * question.b}.`);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="practice-range" className={labelClass}>Tables to practise (e.g. 1-12 or 7-9)</label>
          <input id="practice-range" value={tables} onChange={(event) => changeRange(event.target.value)} className={inputClass} placeholder="1-12" />
        </div>
        <div className="space-y-1.5">
          <span className={labelClass}>Score</span>
          <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)]">{score.correct} correct / {score.total} answered</p>
        </div>
      </div>
      {question && (
        <div className={cardClass}>
          <p className="font-mono text-3xl font-semibold text-[var(--text-primary)]">{question.a} × {question.b} = ?</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input aria-label="Your answer" type="number" value={answer} onChange={(event) => setAnswer(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") check(); }} placeholder="Answer" className={`${inputClass} max-w-40`} />
            <button type="button" onClick={check} className={primaryButton}>Check answer</button>
            <button type="button" onClick={nextQuestion} className={secondaryButton}>Next question</button>
          </div>
          {feedback && <p className={`mt-3 text-sm ${feedback === "Correct!" ? "text-[var(--accent-primary)]" : "text-[var(--danger)]"}`}>{feedback}</p>}
        </div>
      )}
      {error && <ErrorAlert message={error} />}
      <p className="text-xs text-[var(--text-muted)]">Questions use your browser&apos;s cryptographic random source. Practice results are not stored.</p>
    </div>
  );
}
