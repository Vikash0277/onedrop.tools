"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  calculateBodyFat,
  calculateHeartRateZones,
  calculateIdealWeight,
  calculateOvulation,
  calculatePregnancyDueDate,
  calculateProteinIntake,
  type Gender,
  type ProteinActivity,
} from "@/lib/engines/health";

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

function fmt(value: number, decimals = 1): string {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  });
}

function formatDateLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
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
/* Body Fat Percentage Calculator                                      */
/* ------------------------------------------------------------------ */

export function BodyFatPercentageCalculator() {
  const [gender, setGender] = useState<Gender>("male");
  const [height, setHeight] = useState("");
  const [waist, setWaist] = useState("");
  const [neck, setNeck] = useState("");
  const [hip, setHip] = useState("");
  const [weight, setWeight] = useState("");

  const outcome = useMemo(() => {
    if (!height.trim() || !waist.trim() || !neck.trim()) return { result: null, error: null };
    if (gender === "female" && !hip.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateBodyFat({
          gender,
          heightCm: numberValue(height),
          waistCm: numberValue(waist),
          neckCm: numberValue(neck),
          hipCm: hip.trim() ? numberValue(hip) : undefined,
          weightKg: weight.trim() ? numberValue(weight) : undefined,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not estimate body fat.",
      };
    }
  }, [gender, height, hip, neck, waist, weight]);

  const report = outcome.result
    ? `Body fat: ${fmt(outcome.result.bodyFatPercent)}% (${outcome.result.category})${outcome.result.fatMassKg !== null ? `\nFat mass: ${fmt(outcome.result.fatMassKg)} kg\nLean mass: ${fmt(outcome.result.leanMassKg ?? 0)} kg` : ""}`
    : "";

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Uses the US Navy circumference method. Measure at the navel for waist, just below the larynx for neck, and at the widest point for hips. Tape should be snug without compressing skin.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="bodyfat-gender" className={labelClass}>Gender</label>
          <select id="bodyfat-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={selectClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="bodyfat-height" className={labelClass}>Height (cm)</label>
          <input id="bodyfat-height" type="number" inputMode="decimal" min="100" max="250" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="bodyfat-waist" className={labelClass}>Waist (cm)</label>
          <input id="bodyfat-waist" type="number" inputMode="decimal" min="0" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="82" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="bodyfat-neck" className={labelClass}>Neck (cm)</label>
          <input id="bodyfat-neck" type="number" inputMode="decimal" min="0" value={neck} onChange={(e) => setNeck(e.target.value)} placeholder="37" className={inputClass} />
        </div>
        {gender === "female" && (
          <div className="space-y-1.5">
            <label htmlFor="bodyfat-hip" className={labelClass}>Hip (cm)</label>
            <input id="bodyfat-hip" type="number" inputMode="decimal" min="0" value={hip} onChange={(e) => setHip(e.target.value)} placeholder="95" className={inputClass} />
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="bodyfat-weight" className={labelClass}>Weight (kg, optional)</label>
          <input id="bodyfat-weight" type="number" inputMode="decimal" min="0" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your measurements to estimate body fat percentage.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Estimated body fat"
          headline={`${fmt(outcome.result.bodyFatPercent)}%`}
          summary={`${outcome.result.category} range for ${gender === "male" ? "men" : "women"}.`}
          report={report}
          fileName="body-fat-result.txt"
        >
          <StatBox label="Category" value={outcome.result.category} />
          {outcome.result.fatMassKg !== null && (
            <StatBox label="Fat mass" value={`${fmt(outcome.result.fatMassKg)} kg`} />
          )}
          {outcome.result.leanMassKg !== null && (
            <StatBox label="Lean mass" value={`${fmt(outcome.result.leanMassKg)} kg`} />
          )}
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ideal Weight Calculator                                             */
/* ------------------------------------------------------------------ */

export function IdealWeightCalculator() {
  const [gender, setGender] = useState<Gender>("male");
  const [height, setHeight] = useState("");

  const outcome = useMemo(() => {
    if (!height.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateIdealWeight({ gender, heightCm: numberValue(height) }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate ideal weight.",
      };
    }
  }, [gender, height]);

  const report = outcome.result
    ? `Ideal weight estimates for ${height} cm (${gender})\nDevine: ${fmt(outcome.result.devineKg)} kg\nRobinson: ${fmt(outcome.result.robinsonKg)} kg\nMiller: ${fmt(outcome.result.millerKg)} kg\nHamwi: ${fmt(outcome.result.hamwiKg)} kg\nHealthy BMI range: ${fmt(outcome.result.healthyMinKg)}–${fmt(outcome.result.healthyMaxKg)} kg`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ideal-gender" className={labelClass}>Gender</label>
          <select id="ideal-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={selectClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ideal-height" className={labelClass}>Height (cm)</label>
          <input id="ideal-height" type="number" inputMode="decimal" min="120" max="230" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="170" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your height to compare four common ideal-weight formulas.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Ideal body weight"
          headline={`${fmt(outcome.result.devineKg)} kg`}
          summary={`Devine formula · healthy BMI range ${fmt(outcome.result.healthyMinKg)}–${fmt(outcome.result.healthyMaxKg)} kg`}
          report={report}
          fileName="ideal-weight-result.txt"
        >
          <StatBox label="Devine" value={`${fmt(outcome.result.devineKg)} kg`} />
          <StatBox label="Robinson" value={`${fmt(outcome.result.robinsonKg)} kg`} />
          <StatBox label="Miller" value={`${fmt(outcome.result.millerKg)} kg`} />
          <StatBox label="Hamwi" value={`${fmt(outcome.result.hamwiKg)} kg`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Protein Intake Calculator                                           */
/* ------------------------------------------------------------------ */

export function ProteinIntakeCalculator() {
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState<ProteinActivity>("moderate");

  const outcome = useMemo(() => {
    if (!weight.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateProteinIntake(numberValue(weight), activity),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate protein intake.",
      };
    }
  }, [activity, weight]);

  const report = outcome.result
    ? `Daily protein target: ${outcome.result.grams} g\nRange: ${outcome.result.lowGrams}–${outcome.result.highGrams} g\nProtein calories: ${outcome.result.calories} kcal\nFactor: ${outcome.result.gramsPerKg} g/kg`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="protein-weight" className={labelClass}>Body weight (kg)</label>
          <input id="protein-weight" type="number" inputMode="decimal" min="1" max="400" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="protein-activity" className={labelClass}>Activity level</label>
          <select id="protein-activity" value={activity} onChange={(e) => setActivity(e.target.value as ProteinActivity)} className={selectClass}>
            <option value="sedentary">Sedentary (0.8 g/kg)</option>
            <option value="light">Light activity (1.0 g/kg)</option>
            <option value="moderate">Moderate exercise (1.2 g/kg)</option>
            <option value="active">Active / strength training (1.6 g/kg)</option>
            <option value="athlete">Athlete / heavy training (2.0 g/kg)</option>
          </select>
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your weight and activity level for a daily protein target.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Daily protein target"
          headline={`${outcome.result.grams} g`}
          summary={`${outcome.result.gramsPerKg} g per kg of body weight · ${outcome.result.calories} kcal from protein`}
          report={report}
          fileName="protein-intake-result.txt"
        >
          <StatBox label="Suggested range" value={`${outcome.result.lowGrams}–${outcome.result.highGrams} g`} />
          <StatBox label="Protein calories" value={`${outcome.result.calories} kcal`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pregnancy Due Date Calculator                                       */
/* ------------------------------------------------------------------ */

export function PregnancyDueDateCalculator() {
  const [lmp, setLmp] = useState("");
  const [cycle, setCycle] = useState("28");

  const outcome = useMemo(() => {
    if (!lmp) return { result: null, error: null };
    try {
      return {
        result: calculatePregnancyDueDate({
          lmp,
          cycleLength: numberValue(cycle) || 28,
          today: new Date().toISOString().slice(0, 10),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate due date.",
      };
    }
  }, [cycle, lmp]);

  const report = outcome.result
    ? `Due date: ${outcome.result.dueDate}\nGestational age: ${outcome.result.gestationalWeeks}w ${outcome.result.extraDays}d\nTrimester: ${outcome.result.trimester}\nDays remaining: ${outcome.result.daysRemaining}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="pregnancy-lmp" className={labelClass}>First day of last period</label>
          <input id="pregnancy-lmp" type="date" value={lmp} onChange={(e) => setLmp(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pregnancy-cycle" className={labelClass}>Average cycle length (days)</label>
          <input id="pregnancy-cycle" type="number" inputMode="numeric" min="20" max="45" value={cycle} onChange={(e) => setCycle(e.target.value)} placeholder="28" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Choose the first day of your last menstrual period to estimate the due date.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Estimated due date"
          headline={formatDateLabel(outcome.result.dueDate)}
          summary={`${outcome.result.gestationalWeeks} weeks ${outcome.result.extraDays} days along · ${outcome.result.trimester}`}
          report={report}
          fileName="pregnancy-due-date.txt"
        >
          <StatBox label="Days remaining" value={`${outcome.result.daysRemaining} days`} />
          <StatBox label="Pregnancy progress" value={`${fmt(outcome.result.progressPercent)}%`} />
          <StatBox label="Gestational age" value={`${outcome.result.gestationalWeeks}w ${outcome.result.extraDays}d`} />
          <StatBox label="Trimester" value={outcome.result.trimester} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ovulation Calculator                                                */
/* ------------------------------------------------------------------ */

export function OvulationCalculator() {
  const [lmp, setLmp] = useState("");
  const [cycle, setCycle] = useState("28");

  const outcome = useMemo(() => {
    if (!lmp) return { result: null, error: null };
    try {
      return {
        result: calculateOvulation({ lmp, cycleLength: numberValue(cycle) || 28 }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate ovulation.",
      };
    }
  }, [cycle, lmp]);

  const report = outcome.result
    ? `Ovulation date: ${outcome.result.ovulationDate}\nFertile window: ${outcome.result.fertileStart} to ${outcome.result.fertileEnd}\nNext period: ${outcome.result.nextPeriodDate}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ovulation-lmp" className={labelClass}>First day of last period</label>
          <input id="ovulation-lmp" type="date" value={lmp} onChange={(e) => setLmp(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ovulation-cycle" className={labelClass}>Average cycle length (days)</label>
          <input id="ovulation-cycle" type="number" inputMode="numeric" min="20" max="45" value={cycle} onChange={(e) => setCycle(e.target.value)} placeholder="28" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your last period date and typical cycle length to estimate ovulation and fertile days.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Estimated ovulation date"
          headline={formatDateLabel(outcome.result.ovulationDate)}
          summary={`Fertile window ${formatDateLabel(outcome.result.fertileStart)} – ${formatDateLabel(outcome.result.fertileEnd)}`}
          report={report}
          fileName="ovulation-result.txt"
        >
          <StatBox label="Fertile window starts" value={formatDateLabel(outcome.result.fertileStart)} />
          <StatBox label="Fertile window ends" value={formatDateLabel(outcome.result.fertileEnd)} />
          <StatBox label="Next period" value={formatDateLabel(outcome.result.nextPeriodDate)} />
          <StatBox label="Cycle length" value={`${cycle || "28"} days`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Heart Rate Zones Calculator                                         */
/* ------------------------------------------------------------------ */

export function HeartRateZonesCalculator() {
  const [age, setAge] = useState("");
  const [resting, setResting] = useState("");

  const outcome = useMemo(() => {
    if (!age.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateHeartRateZones(
          numberValue(age),
          resting.trim() ? numberValue(resting) : undefined
        ),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate heart rate zones.",
      };
    }
  }, [age, resting]);

  const report = outcome.result
    ? `Estimated max heart rate: ${outcome.result.maxHeartRate} bpm\n${outcome.result.zones.map((z) => `${z.name}: ${z.low}–${z.high} bpm`).join("\n")}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="hr-age" className={labelClass}>Age (years)</label>
          <input id="hr-age" type="number" inputMode="numeric" min="10" max="100" value={age} onChange={(e) => setAge(e.target.value)} placeholder="30" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="hr-resting" className={labelClass}>Resting heart rate (bpm, optional)</label>
          <input id="hr-resting" type="number" inputMode="numeric" min="30" max="120" value={resting} onChange={(e) => setResting(e.target.value)} placeholder="65" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your age to see five training zones. Add resting heart rate for Karvonen zones.</p>
      )}
      {outcome.result && (
        <div className={resultCardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Estimated maximum heart rate</span>
            <ResultActions value={report} fileName="heart-rate-zones.txt" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {outcome.result.maxHeartRate} bpm
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {outcome.result.method === "karvonen"
              ? "Zones use the Karvonen heart-rate reserve method."
              : "Zones use percentages of estimated maximum heart rate."}
          </p>
          <div className="mt-4 space-y-2">
            {outcome.result.zones.map((zone) => (
              <div key={zone.name} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)]">{zone.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">{zone.description}</div>
                </div>
                <div className="font-mono text-sm font-semibold text-[var(--accent-primary)]">
                  {zone.low}–{zone.high} bpm
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
