"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { calculateBodyFatNavy, calculateHeartRateZones, calculatePeriodCalendar, calculateStepsToKm } from "@/lib/engines/phase34";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton = "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const secondaryButton = "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function HealthNotice() {
  return (
    <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
      General information only. This tool is not medical advice, diagnosis or treatment. Consult a qualified healthcare professional for personal guidance.
    </p>
  );
}

function beep() {
  try {
    const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.value = 880;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.4);
    window.setTimeout(() => void ctx.close(), 600);
  } catch { /* audio optional */ }
}

function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function NumField({ id, label, value, onChange, min, max, step = "any" }: { id: string; label: string; value: string; onChange: (v: string) => void; min?: number; max?: number; step?: number | "any" }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input id={id} type="number" min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} />
    </div>
  );
}

const num = (value: string, label: string): number => {
  if (value.trim() === "") throw new Error(`${label} is required.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a number.`);
  return parsed;
};
const fmt = (value: number, digits = 2) => value.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

/* ── 20-20-20 eye timer ────────────────────────────────────────────────── */

export function EyeTimer202020() {
  const [phase, setPhase] = useState<"idle" | "work" | "rest">("idle");
  const [remaining, setRemaining] = useState(20 * 60);
  const [cycles, setCycles] = useState(0);
  const [workMinutes, setWorkMinutes] = useState("20");
  const [restSeconds, setRestSeconds] = useState("20");

  const workSeconds = Math.max(1, Math.round((Number(workMinutes) || 20) * 60));
  const restLen = Math.max(5, Math.round(Number(restSeconds) || 20));

  useEffect(() => {
    if (phase === "idle") return;
    const timer = window.setInterval(() => {
      setRemaining((current) => {
        if (current > 1) return current - 1;
        if (phase === "work") {
          beep();
          setPhase("rest");
          return restLen;
        }
        beep();
        setCycles((value) => value + 1);
        setPhase("work");
        return workSeconds;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, workSeconds, restLen]);

  const start = () => { setPhase("work"); setRemaining(workSeconds); };
  const stop = () => { setPhase("idle"); setRemaining(workSeconds); };
  const reset = () => { setPhase("idle"); setRemaining(workSeconds); setCycles(0); };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <NumField id="eye-work" label="Screen time (minutes)" value={workMinutes} onChange={setWorkMinutes} min={1} max={120} />
        <NumField id="eye-rest" label="Break time (seconds)" value={restSeconds} onChange={setRestSeconds} min={5} max={300} />
      </div>
      <div className={`${cardClass} text-center`}>
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
          {phase === "idle" ? "Ready" : phase === "work" ? "Screen work — look 20 feet away when the timer ends" : "Rest your eyes — look 20 feet away for 20 seconds"}
        </p>
        <p className="mt-2 font-mono text-5xl font-semibold text-[var(--text-primary)]">{formatClock(remaining)}</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Completed cycles: {cycles}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {phase === "idle" ? (
            <button type="button" onClick={start} className={primaryButton}><Play className="h-4 w-4" />Start 20-20-20 timer</button>
          ) : (
            <button type="button" onClick={stop} className={secondaryButton}><Pause className="h-4 w-4" />Pause</button>
          )}
          <button type="button" onClick={reset} className={secondaryButton}><RotateCcw className="h-4 w-4" />Reset</button>
        </div>
      </div>
      <p className="text-sm text-[var(--text-secondary)]">The 20-20-20 rule suggests taking a 20-second break to look at something 20 feet away every 20 minutes of screen time. A short chime plays at each switch.</p>
      <HealthNotice />
    </div>
  );
}

/* ── Config-form health calculators ────────────────────────────────────── */

const CONFIGS: Record<string, FormToolConfig> = {
  "body-fat-calculator": {
    live: true,
    fields: [
      { id: "gender", label: "Sex", type: "select", defaultValue: "male", options: [{ value: "male", label: "Male" }, { value: "female", label: "Female" }] },
      { id: "height", label: "Height (cm)", type: "number", defaultValue: "178", min: 50, max: 250, step: "any" },
      { id: "neck", label: "Neck circumference (cm)", type: "number", defaultValue: "38", min: 15, max: 100, step: "any" },
      { id: "waist", label: "Waist circumference (cm)", type: "number", defaultValue: "85", min: 30, max: 250, step: "any" },
      { id: "hip", label: "Hip circumference (cm, female only)", type: "number", defaultValue: "95", min: 0, max: 250, step: "any" },
    ],
    run: (v) => {
      const gender = v.gender === "female" ? "female" : "male";
      const r = calculateBodyFatNavy({ gender, heightCm: num(v.height, "Height"), neckCm: num(v.neck, "Neck"), waistCm: num(v.waist, "Waist"), hipCm: gender === "female" ? num(v.hip, "Hip") : 0 });
      return `Estimated body fat (US Navy tape method): ${fmt(r.bodyFatPercent, 1)}%\nCategory: ${r.category}\n\nMeasure at the widest point without compressing the tape. The method is an estimate and not a clinical measurement.`;
    },
    outputLabel: "Body fat estimate",
    fileName: "body-fat.txt",
  },
  "heart-rate-zone-calculator": {
    live: true,
    fields: [
      { id: "age", label: "Age (years)", type: "number", defaultValue: "30", min: 10, max: 100, step: 1 },
      { id: "resting", label: "Resting heart rate (bpm)", type: "number", defaultValue: "60", min: 30, max: 120, step: 1 },
      { id: "method", label: "Method", type: "select", defaultValue: "karvonen", options: [{ value: "karvonen", label: "Karvonen (heart rate reserve)" }, { value: "max", label: "Percent of maximum heart rate" }] },
    ],
    run: (v) => {
      const r = calculateHeartRateZones({ age: num(v.age, "Age"), restingHr: num(v.resting, "Resting heart rate"), method: v.method === "max" ? "max" : "karvonen" });
      return [`Estimated max heart rate (220 − age): ${r.maxHr} bpm`, `Method: ${r.method === "karvonen" ? "Karvonen" : "Percent of max"}`, "", ...r.zones.map((zone) => `${zone.name}: ${zone.lowBpm}–${zone.highBpm} bpm`)].join("\n");
    },
    outputLabel: "Training zones",
    fileName: "heart-rate-zones.txt",
  },
  "period-calculator": {
    live: true,
    fields: [
      { id: "last", label: "First day of last period", type: "date", defaultValue: "2026-01-01" },
      { id: "cycle", label: "Average cycle length (days)", type: "number", defaultValue: "28", min: 18, max: 60, step: 1 },
      { id: "period", label: "Period length (days)", type: "number", defaultValue: "5", min: 1, max: 15, step: 1 },
      { id: "cycles", label: "Cycles to predict (1–12)", type: "number", defaultValue: "6", min: 1, max: 12, step: 1 },
    ],
    run: (v) => {
      const r = calculatePeriodCalendar({ lastPeriodIso: v.last, cycleDays: num(v.cycle, "Cycle length"), periodDays: num(v.period, "Period length"), cycles: num(v.cycles, "Cycles") });
      const lines = r.periods.map((p, index) => `Cycle ${index + 1}: period ${p.start} to ${p.end} · fertile window ${p.fertileStart} to ${p.fertileEnd} · estimated ovulation ${p.ovulation}`);
      return [`Last period: ${r.lastPeriod} · cycle ${r.cycleDays} days · bleeding ${r.periodDays} days`, "", ...lines, "", "Predictions are estimates based on your average cycle and may change with stress, illness or travel."].join("\n");
    },
    outputLabel: "Predicted periods",
    fileName: "period-predictions.txt",
  },
  "step-to-km-calculator": {
    live: true,
    fields: [
      { id: "steps", label: "Number of steps", type: "number", defaultValue: "10000", min: 0, step: 1 },
      { id: "stride", label: "Stride length (cm, optional)", type: "number", defaultValue: "", min: 0, step: "any", placeholder: "Leave blank to estimate from height" },
      { id: "height", label: "Height (cm, optional)", type: "number", defaultValue: "170", min: 50, max: 250, step: "any" },
    ],
    run: (v) => {
      const r = calculateStepsToKm({ steps: num(v.steps, "Steps"), strideCm: v.stride.trim() ? num(v.stride, "Stride") : undefined, heightCm: v.height.trim() ? num(v.height, "Height") : undefined });
      return `Steps: ${r.steps}\nStride used: ${fmt(r.strideCm, 1)} cm\nDistance: ${fmt(r.km, 3)} km (${fmt(r.miles, 3)} miles)\nRough energy estimate: ~${r.calories} kcal\nApprox. walking time at 100 steps/min: ${r.minutes} minutes\n\nStride defaults to about 41.5% of height or 70 cm. Distance and calories are approximate.`;
    },
    outputLabel: "Steps to distance",
    fileName: "steps-to-km.txt",
  },
};

/* ── Breathing timer ───────────────────────────────────────────────────── */

type BreathPhase = "inhale" | "hold" | "exhale" | "hold2";

export function BreathingExerciseTimer() {
  const [pattern, setPattern] = useState<"478" | "box" | "calm">("478");
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>("inhale");
  const [remaining, setRemaining] = useState(4);
  const [rounds, setRounds] = useState(0);
  const steps = useMemo(() => {
    if (pattern === "box") return [{ phase: "inhale" as BreathPhase, label: "Inhale", seconds: 4 }, { phase: "hold" as BreathPhase, label: "Hold", seconds: 4 }, { phase: "exhale" as BreathPhase, label: "Exhale", seconds: 4 }, { phase: "hold2" as BreathPhase, label: "Hold", seconds: 4 }];
    if (pattern === "calm") return [{ phase: "inhale" as BreathPhase, label: "Inhale", seconds: 4 }, { phase: "exhale" as BreathPhase, label: "Exhale", seconds: 6 }];
    return [{ phase: "inhale" as BreathPhase, label: "Inhale", seconds: 4 }, { phase: "hold" as BreathPhase, label: "Hold", seconds: 7 }, { phase: "exhale" as BreathPhase, label: "Exhale", seconds: 8 }];
  }, [pattern]);
  const stepIndex = steps.findIndex((item) => item.phase === phase);
  const currentStep = steps[stepIndex] ?? steps[0];

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value > 1) return value - 1;
        const nextIndex = (steps.findIndex((item) => item.phase === phase) + 1) % steps.length;
        if (nextIndex === 0) setRounds((r) => r + 1);
        setPhase(steps[nextIndex].phase);
        return steps[nextIndex].seconds;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phase, steps]);

  const start = () => {
    setPhase(steps[0].phase);
    setRemaining(steps[0].seconds);
    setRounds(0);
    setRunning(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {([{ id: "478", label: "4-7-8 relaxing" }, { id: "box", label: "Box 4-4-4-4" }, { id: "calm", label: "Calm 4-6" }] as const).map((item) => (
          <button key={item.id} type="button" onClick={() => { setPattern(item.id); setRunning(false); }} className={pattern === item.id ? primaryButton : secondaryButton}>{item.label}</button>
        ))}
      </div>
      <div className={`${cardClass} text-center`}>
        <p className="text-sm font-medium text-[var(--text-secondary)]">{running ? `${currentStep.label} — follow the count` : "Choose a pattern and begin"}</p>
        <p className="mt-2 font-mono text-6xl font-semibold text-[var(--text-primary)]">{running ? remaining : currentStep.seconds}</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Rounds completed: {rounds}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {running ? <button type="button" onClick={() => setRunning(false)} className={secondaryButton}><Pause className="h-4 w-4" />Pause</button> : <button type="button" onClick={start} className={primaryButton}><Play className="h-4 w-4" />Start breathing</button>}
          <button type="button" onClick={() => { setRunning(false); setPhase(steps[0].phase); setRemaining(steps[0].seconds); setRounds(0); }} className={secondaryButton}><RotateCcw className="h-4 w-4" />Reset</button>
        </div>
      </div>
      <p className="text-sm text-[var(--text-secondary)]">Breathe in slowly through the nose and out through the mouth. Stop if you feel dizzy or uncomfortable.</p>
      <HealthNotice />
    </div>
  );
}

/* ── HIIT timer ────────────────────────────────────────────────────────── */

export function HiitTimer() {
  const [work, setWork] = useState("30");
  const [rest, setRest] = useState("15");
  const [roundsGoal, setRoundsGoal] = useState("8");
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<"work" | "rest" | "done">("work");
  const [remaining, setRemaining] = useState(30);
  const [round, setRound] = useState(1);
  const workSec = Math.max(5, Math.round(Number(work) || 30));
  const restSec = Math.max(5, Math.round(Number(rest) || 15));
  const totalRounds = Math.min(50, Math.max(1, Math.round(Number(roundsGoal) || 8)));

  useEffect(() => {
    if (!running || mode === "done") return;
    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value > 1) return value - 1;
        beep();
        if (mode === "work") {
          if (round >= totalRounds) { setMode("done"); setRunning(false); return 0; }
          setMode("rest");
          return restSec;
        }
        setRound((r) => r + 1);
        setMode("work");
        return workSec;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, mode, round, totalRounds, workSec, restSec]);

  const reset = () => { setRunning(false); setMode("work"); setRound(1); setRemaining(workSec); };
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <NumField id="hiit-work" label="Work (seconds)" value={work} onChange={(v) => { setWork(v); if (!running) { setRemaining(Math.max(5, Number(v) || 30)); } }} min={5} max={600} />
        <NumField id="hiit-rest" label="Rest (seconds)" value={rest} onChange={setRest} min={5} max={600} />
        <NumField id="hiit-rounds" label="Rounds" value={roundsGoal} onChange={setRoundsGoal} min={1} max={50} />
      </div>
      <div className={`${cardClass} text-center`}>
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">{mode === "done" ? "Workout complete" : mode === "work" ? "Work" : "Rest"}</p>
        <p className="mt-2 font-mono text-6xl font-semibold text-[var(--text-primary)]">{mode === "done" ? "Done" : formatClock(remaining)}</p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Round {Math.min(round, totalRounds)} of {totalRounds}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {mode === "done" ? <button type="button" onClick={reset} className={primaryButton}><RotateCcw className="h-4 w-4" />Restart</button> : running ? <button type="button" onClick={() => setRunning(false)} className={secondaryButton}><Pause className="h-4 w-4" />Pause</button> : <button type="button" onClick={() => setRunning(true)} className={primaryButton}><Play className="h-4 w-4" />Start HIIT</button>}
          {mode !== "done" && <button type="button" onClick={reset} className={secondaryButton}><RotateCcw className="h-4 w-4" />Reset</button>}
        </div>
      </div>
      <p className="text-sm text-[var(--text-secondary)]">Warm up before starting and scale the work and rest intervals to your fitness level.</p>
      <HealthNotice />
    </div>
  );
}

/* ── Workout timer (stopwatch with laps) ───────────────────────────────── */

export function WorkoutTimer() {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [laps, setLaps] = useState<number[]>([]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsedMs((startedAt === null ? 0 : elapsedMs) + 100), 100);
    return () => window.clearInterval(timer);
  }, [running, startedAt, elapsedMs]);

  const toggle = () => {
    if (running) {
      setRunning(false);
    } else {
      setStartedAt(Date.now() - elapsedMs);
      setRunning(true);
    }
  };
  const lap = useCallback(() => {
    setLaps((current) => [...current, elapsedMs]);
  }, [elapsedMs]);
  const reset = () => { setRunning(false); setElapsedMs(0); setStartedAt(null); setLaps([]); };
  const format = (ms: number) => {
    const total = Math.floor(ms / 100) / 10;
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, "0")}:${seconds.toFixed(1).padStart(4, "0")}`;
  };
  const report = laps.map((time, index) => `Lap ${index + 1}: ${format(time)}`).join("\n");

  return (
    <div className="space-y-4">
      <div className={`${cardClass} text-center`}>
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">Workout stopwatch</p>
        <p className="mt-2 font-mono text-6xl font-semibold text-[var(--text-primary)]">{format(elapsedMs)}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={toggle} className={primaryButton}>{running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{running ? "Pause" : elapsedMs > 0 ? "Resume" : "Start"}</button>
          <button type="button" onClick={lap} disabled={!running} className={secondaryButton}>Lap</button>
          <button type="button" onClick={reset} className={secondaryButton}><RotateCcw className="h-4 w-4" />Reset</button>
        </div>
      </div>
      {laps.length > 0 && (
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Laps</span>
            <ResultActions value={report} fileName="workout-laps.txt" />
          </div>
          <ul className="mt-2 space-y-1 font-mono text-sm text-[var(--text-primary)]">
            {laps.map((time, index) => <li key={index} className="flex justify-between border-t border-[var(--border-subtle)] py-1.5 first:border-0"><span>Lap {index + 1}</span><span>{format(time)}</span></li>)}
          </ul>
        </div>
      )}
      <p className="text-xs text-[var(--text-muted)]">Runs entirely in this browser tab. Closing or refreshing the page clears the stopwatch and laps.</p>
      <HealthNotice />
    </div>
  );
}

export function HealthPhase3Tool({ slug }: { slug: string }) {
  if (slug === "20-20-20-eye-timer") return <EyeTimer202020 />;
  if (slug === "breathing-exercise-timer") return <BreathingExerciseTimer />;
  if (slug === "hiit-timer") return <HiitTimer />;
  if (slug === "workout-timer") return <WorkoutTimer />;
  const config = CONFIGS[slug];
  if (!config) return null;
  return (
    <div className="space-y-4">
      <ConfigFormTool slug={slug} config={config} />
      <HealthNotice />
    </div>
  );
}
