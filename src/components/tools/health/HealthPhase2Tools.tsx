"use client";

import { useMemo, useState } from "react";
import {
  ErrorAlert,
  ResultCard,
  StatBox,
  fmt,
  inputClass,
  labelClass,
  numberValue,
  selectClass,
} from "@/components/tools/Phase5Ui";
import {
  calculateMacros,
  calculateOneRepMax,
  calculateRunningPace,
  calculateSleepTimes,
  calculateTdee,
  calculateWaistHipRatio,
  type Gender,
  type MacroGoal,
  type TdeeActivity,
} from "@/lib/engines/healthPhase2";

/* ------------------------------------------------------------------ */
/* Sleep Calculator                                                    */
/* ------------------------------------------------------------------ */

export function SleepCalculator() {
  const [wakeTime, setWakeTime] = useState("");
  const [fallAsleep, setFallAsleep] = useState("15");

  const outcome = useMemo(() => {
    if (!wakeTime.trim() || !fallAsleep.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateSleepTimes({
          wakeTime,
          fallAsleepMinutes: numberValue(fallAsleep),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate bedtimes.",
      };
    }
  }, [fallAsleep, wakeTime]);

  const report = outcome.result
    ? `Wake-up time: ${outcome.result.wakeTimeLabel}\nMinutes to fall asleep: ${outcome.result.fallAsleepMinutes}\n${outcome.result.bedtimes
        .map((item) => `${item.hours} hours (${item.cycles} cycles): ${item.bedtimeLabel}`)
        .join("\n")}`
    : "";

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Sleep runs in roughly 90-minute cycles. Pick your wake-up time and how long you usually take to fall asleep to see bedtimes for 6, 7.5 and 9 hours of sleep.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="sleep-wake" className={labelClass}>Wake-up time</label>
          <input id="sleep-wake" type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sleep-fall" className={labelClass}>Minutes to fall asleep</label>
          <input id="sleep-fall" type="number" inputMode="numeric" min="0" max="120" value={fallAsleep} onChange={(e) => setFallAsleep(e.target.value)} placeholder="15" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Choose a wake-up time to see three bedtime options for complete sleep cycles.</p>
      )}
      {outcome.result && (
        <ResultCard
          title={`Bedtime for 5 cycles · wake ${outcome.result.wakeTimeLabel}`}
          headline={outcome.result.bedtimes[1].bedtimeLabel}
          summary={`7.5 hours of sleep plus ${outcome.result.fallAsleepMinutes} minutes to fall asleep`}
          report={report}
          fileName="sleep-calculator.txt"
        >
          {outcome.result.bedtimes.map((item) => (
            <StatBox
              key={item.cycles}
              label={`${item.hours} hours · ${item.cycles} cycles`}
              value={item.bedtimeLabel}
            />
          ))}
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Macro Calculator                                                    */
/* ------------------------------------------------------------------ */

export function MacroCalculator() {
  const [calories, setCalories] = useState("");
  const [weight, setWeight] = useState("");
  const [goal, setGoal] = useState<MacroGoal>("maintain");

  const outcome = useMemo(() => {
    if (!calories.trim() || !weight.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateMacros({
          calories: numberValue(calories),
          weightKg: numberValue(weight),
          goal,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate macros.",
      };
    }
  }, [calories, goal, weight]);

  const report = outcome.result
    ? `Daily calories: ${outcome.result.calories} kcal\nGoal: ${goal}\nProtein: ${outcome.result.proteinGrams} g (${outcome.result.proteinPercent}%)\nCarbs: ${outcome.result.carbsGrams} g (${outcome.result.carbsPercent}%)\nFat: ${outcome.result.fatGrams} g (${outcome.result.fatPercent}%)`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="macro-calories" className={labelClass}>Daily calories (kcal)</label>
          <input id="macro-calories" type="number" inputMode="numeric" min="800" max="10000" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="2000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="macro-weight" className={labelClass}>Body weight (kg)</label>
          <input id="macro-weight" type="number" inputMode="decimal" min="30" max="400" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="macro-goal" className={labelClass}>Goal</label>
          <select id="macro-goal" value={goal} onChange={(e) => setGoal(e.target.value as MacroGoal)} className={selectClass}>
            <option value="maintain">Maintain weight</option>
            <option value="cut">Cut (fat loss)</option>
            <option value="bulk">Bulk (muscle gain)</option>
          </select>
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter daily calories and body weight to split your intake into protein, carbs and fat.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Daily macronutrients"
          headline={`${outcome.result.proteinGrams} g protein`}
          summary={`${outcome.result.carbsGrams} g carbs · ${outcome.result.fatGrams} g fat · ${fmt(outcome.result.calories, 0)} kcal`}
          report={report}
          fileName="macro-calculator.txt"
        >
          <StatBox label="Protein" value={`${outcome.result.proteinGrams} g · ${outcome.result.proteinPercent}%`} />
          <StatBox label="Carbohydrates" value={`${outcome.result.carbsGrams} g · ${outcome.result.carbsPercent}%`} />
          <StatBox label="Fat" value={`${outcome.result.fatGrams} g · ${outcome.result.fatPercent}%`} />
          <StatBox label="Calories" value={`${fmt(outcome.result.calories, 0)} kcal`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TDEE Calculator                                                     */
/* ------------------------------------------------------------------ */

export function TdeeCalculator() {
  const [gender, setGender] = useState<Gender>("male");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState<TdeeActivity>("moderate");

  const outcome = useMemo(() => {
    if (!age.trim() || !height.trim() || !weight.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateTdee({
          gender,
          age: numberValue(age),
          heightCm: numberValue(height),
          weightKg: numberValue(weight),
          activity,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not estimate daily energy needs.",
      };
    }
  }, [activity, age, gender, height, weight]);

  const report = outcome.result
    ? `BMR: ${outcome.result.bmr} kcal/day\nTDEE: ${outcome.result.tdee} kcal/day\nCut target: ${outcome.result.cutCalories} kcal/day\nMaintain: ${outcome.result.maintainCalories} kcal/day\nBulk target: ${outcome.result.bulkCalories} kcal/day`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="tdee-gender" className={labelClass}>Gender</label>
          <select id="tdee-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={selectClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tdee-age" className={labelClass}>Age (years)</label>
          <input id="tdee-age" type="number" inputMode="numeric" min="13" max="100" value={age} onChange={(e) => setAge(e.target.value)} placeholder="30" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tdee-height" className={labelClass}>Height (cm)</label>
          <input id="tdee-height" type="number" inputMode="decimal" min="100" max="250" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tdee-weight" className={labelClass}>Weight (kg)</label>
          <input id="tdee-weight" type="number" inputMode="decimal" min="30" max="400" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" className={inputClass} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="tdee-activity" className={labelClass}>Activity level</label>
          <select id="tdee-activity" value={activity} onChange={(e) => setActivity(e.target.value as TdeeActivity)} className={selectClass}>
            <option value="sedentary">Sedentary — little or no exercise</option>
            <option value="light">Light — exercise 1–3 days a week</option>
            <option value="moderate">Moderate — exercise 3–5 days a week</option>
            <option value="active">Active — exercise 6–7 days a week</option>
            <option value="athlete">Athlete — intense training or physical job</option>
          </select>
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your age, height, weight and activity level to estimate your maintenance calories.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Total daily energy expenditure"
          headline={`${fmt(outcome.result.tdee, 0)} kcal/day`}
          summary={`BMR ${fmt(outcome.result.bmr, 0)} kcal · Cut ${fmt(outcome.result.cutCalories, 0)} kcal · Bulk ${fmt(outcome.result.bulkCalories, 0)} kcal`}
          report={report}
          fileName="tdee-calculator.txt"
        >
          <StatBox label="BMR (Mifflin-St Jeor)" value={`${fmt(outcome.result.bmr, 0)} kcal`} />
          <StatBox label="Maintain weight" value={`${fmt(outcome.result.maintainCalories, 0)} kcal`} />
          <StatBox label="Cut (−500 kcal)" value={`${fmt(outcome.result.cutCalories, 0)} kcal`} />
          <StatBox label="Bulk (+300 kcal)" value={`${fmt(outcome.result.bulkCalories, 0)} kcal`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Waist to Hip Ratio Calculator                                       */
/* ------------------------------------------------------------------ */

export function WaistHipRatioCalculator() {
  const [gender, setGender] = useState<Gender>("male");
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");

  const outcome = useMemo(() => {
    if (!waist.trim() || !hip.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateWaistHipRatio({
          gender,
          waistCm: numberValue(waist),
          hipCm: numberValue(hip),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate waist-to-hip ratio.",
      };
    }
  }, [gender, hip, waist]);

  const report = outcome.result
    ? `Waist: ${fmt(outcome.result.waistCm, 1)} cm\nHip: ${fmt(outcome.result.hipCm, 1)} cm\nWaist-to-hip ratio: ${outcome.result.ratio.toFixed(2)}\nRisk category: ${outcome.result.category}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="whr-gender" className={labelClass}>Gender</label>
          <select id="whr-gender" value={gender} onChange={(e) => setGender(e.target.value as Gender)} className={selectClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="whr-waist" className={labelClass}>Waist (cm)</label>
          <input id="whr-waist" type="number" inputMode="decimal" min="40" max="250" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="80" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="whr-hip" className={labelClass}>Hip (cm)</label>
          <input id="whr-hip" type="number" inputMode="decimal" min="50" max="250" value={hip} onChange={(e) => setHip(e.target.value)} placeholder="95" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Measure your waist at its narrowest point and your hips at their widest point, then enter both in centimetres.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Waist-to-hip ratio"
          headline={`${outcome.result.ratio.toFixed(2)} · ${outcome.result.category}`}
          summary="WHO-style threshold estimate for central obesity risk; not a diagnosis."
          report={report}
          fileName="waist-to-hip-ratio.txt"
        >
          <StatBox label="Waist" value={`${fmt(outcome.result.waistCm, 1)} cm`} />
          <StatBox label="Hip" value={`${fmt(outcome.result.hipCm, 1)} cm`} />
          <StatBox label="Ratio" value={outcome.result.ratio.toFixed(2)} />
          <StatBox label="Risk category" value={outcome.result.category} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Running Pace Calculator                                             */
/* ------------------------------------------------------------------ */

export function RunningPaceCalculator() {
  const [distance, setDistance] = useState("");
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("0");

  const outcome = useMemo(() => {
    if (!distance.trim() || !minutes.trim() || !hours.trim() || !seconds.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateRunningPace({
          distanceKm: numberValue(distance),
          hours: numberValue(hours),
          minutes: numberValue(minutes),
          seconds: numberValue(seconds),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate running pace.",
      };
    }
  }, [distance, hours, minutes, seconds]);

  const report = outcome.result
    ? `Distance: ${outcome.result.distanceKm} km\nPace per km: ${outcome.result.pacePerKm}\nPace per mile: ${outcome.result.pacePerMile}\nSpeed: ${outcome.result.speedKph} km/h`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="pace-distance" className={labelClass}>Distance (km)</label>
          <input id="pace-distance" type="number" inputMode="decimal" min="0.1" max="500" step="0.01" value={distance} onChange={(e) => setDistance(e.target.value)} placeholder="5" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pace-hours" className={labelClass}>Hours</label>
          <input id="pace-hours" type="number" inputMode="numeric" min="0" max="72" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="0" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pace-minutes" className={labelClass}>Minutes</label>
          <input id="pace-minutes" type="number" inputMode="numeric" min="0" max="59" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="25" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pace-seconds" className={labelClass}>Seconds</label>
          <input id="pace-seconds" type="number" inputMode="numeric" min="0" max="59" value={seconds} onChange={(e) => setSeconds(e.target.value)} placeholder="0" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter a distance and finish time to get your pace per kilometre and per mile, plus average speed.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Average running pace"
          headline={`${outcome.result.pacePerKm} /km`}
          summary={`${outcome.result.pacePerMile} per mile · ${fmt(outcome.result.speedKph, 2)} km/h`}
          report={report}
          fileName="running-pace.txt"
        >
          <StatBox label="Pace per km" value={`${outcome.result.pacePerKm} /km`} />
          <StatBox label="Pace per mile" value={`${outcome.result.pacePerMile} /mi`} />
          <StatBox label="Average speed" value={`${fmt(outcome.result.speedKph, 2)} km/h`} />
          <StatBox label="Distance" value={`${fmt(outcome.result.distanceKm, 2)} km`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* One Rep Max Calculator                                              */
/* ------------------------------------------------------------------ */

export function OneRepMaxCalculator() {
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("5");
  const [unit, setUnit] = useState<"kg" | "lb">("kg");

  const outcome = useMemo(() => {
    if (!weight.trim() || !reps.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateOneRepMax({
          weight: numberValue(weight),
          reps: numberValue(reps),
          unit,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not estimate one-rep max.",
      };
    }
  }, [reps, unit, weight]);

  const report = outcome.result
    ? `Lift: ${outcome.result.weight} ${outcome.result.unit} × ${outcome.result.reps} reps\nEstimated 1RM: ${outcome.result.average} ${outcome.result.unit}\nEpley: ${outcome.result.epley}\nBrzycki: ${outcome.result.brzycki}\nLombardi: ${outcome.result.lombardi}\n${outcome.result.percentages
        .map((item) => `${item.percent}%: ${item.weight} ${outcome.result?.unit}`)
        .join("\n")}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="orm-weight" className={labelClass}>Weight lifted</label>
          <input id="orm-weight" type="number" inputMode="decimal" min="0" max="2000" step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="100" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="orm-reps" className={labelClass}>Reps completed</label>
          <input id="orm-reps" type="number" inputMode="numeric" min="1" max="15" value={reps} onChange={(e) => setReps(e.target.value)} placeholder="5" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="orm-unit" className={labelClass}>Weight unit</label>
          <select id="orm-unit" value={unit} onChange={(e) => setUnit(e.target.value as "kg" | "lb")} className={selectClass}>
            <option value="kg">Kilograms (kg)</option>
            <option value="lb">Pounds (lb)</option>
          </select>
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter a weight you lifted for 1 to 15 reps to estimate your one-rep max and training percentages.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Estimated one-rep max"
          headline={`${fmt(outcome.result.average, 1)} ${outcome.result.unit}`}
          summary={`Average of Epley (${fmt(outcome.result.epley, 1)}), Brzycki (${fmt(outcome.result.brzycki, 1)}) and Lombardi (${fmt(outcome.result.lombardi, 1)})`}
          report={report}
          fileName="one-rep-max.txt"
        >
          <StatBox label="Epley formula" value={`${fmt(outcome.result.epley, 1)} ${outcome.result.unit}`} />
          <StatBox label="Brzycki formula" value={`${fmt(outcome.result.brzycki, 1)} ${outcome.result.unit}`} />
          <StatBox label="Lombardi formula" value={`${fmt(outcome.result.lombardi, 1)} ${outcome.result.unit}`} />
          <StatBox label="Input lift" value={`${fmt(outcome.result.weight, 1)} ${outcome.result.unit} × ${outcome.result.reps}`} />
          <div className="sm:col-span-2">
            <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Training percentages of estimated 1RM</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {outcome.result.percentages.map((item) => (
                <div key={item.percent} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-2 text-center">
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">{item.percent}%</div>
                  <div className="font-mono text-sm font-semibold text-[var(--text-primary)]">{fmt(item.weight, 1)} {outcome.result?.unit}</div>
                </div>
              ))}
            </div>
          </div>
        </ResultCard>
      )}
    </div>
  );
}
