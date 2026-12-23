"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Plus, Trash2 } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { formatConvertedValue } from "@/lib/engines/converters";
import {
  ACTIVITY_MULTIPLIERS,
  INGREDIENT_GRAMS_PER_CUP,
  calculateBmr,
  calculateDailyCalories,
  calculateFraction,
  calculateGcdLcmList,
  calculatePermComb,
  calculateStdDev,
  calculateWaterIntake,
  calculateWeightedGrade,
  checkPrimeNumber,
  convertAcresToSqFt,
  convertCookingVolume,
  convertShoeSize,
  convertSpeed,
  convertSqFtToSqM,
  convertTime,
  cupsToGrams,
  percentageToCgpa,
  solveQuadratic,
  type CookingUnit,
  type GradeRow,
  type IngredientId,
  type SpeedUnit,
  type TimeUnit,
} from "@/lib/engines/phase2Batch3";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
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

export function SpeedConverter() {
  const [value, setValue] = useState("100");
  const [from, setFrom] = useState<SpeedUnit>("kmh");
  const [to, setTo] = useState<SpeedUnit>("mph");

  const { result, error } = useMemo(() => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n)) return { result: "", error: null };
    try {
      return { result: formatConvertedValue(convertSpeed(n, from, to)), error: null };
    } catch (err) {
      return { result: "", error: err instanceof Error ? err.message : "Invalid speed." };
    }
  }, [value, from, to]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="spd-val" className={labelClass}>Value</label>
          <input id="spd-val" type="number" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="spd-from" className={labelClass}>From</label>
          <select id="spd-from" value={from} onChange={(e) => setFrom(e.target.value as SpeedUnit)} className={selectClass}>
            <option value="kmh">km/h</option>
            <option value="mph">mph</option>
            <option value="mps">m/s</option>
            <option value="knot">knots</option>
            <option value="fps">ft/s</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="spd-to" className={labelClass}>To</label>
          <select id="spd-to" value={to} onChange={(e) => setTo(e.target.value as SpeedUnit)} className={selectClass}>
            <option value="mph">mph</option>
            <option value="kmh">km/h</option>
            <option value="mps">m/s</option>
            <option value="knot">knots</option>
            <option value="fps">ft/s</option>
          </select>
        </div>
      </div>
      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <span className={labelClass}>Converted speed</span>
          <ResultActions value={result} fileName="speed.txt" mimeType="text/plain" />
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{result || "—"}</p>
      </div>
    </div>
  );
}

export function TimeConverter() {
  const [value, setValue] = useState("2");
  const [from, setFrom] = useState<TimeUnit>("hr");
  const [to, setTo] = useState<TimeUnit>("min");

  const result = useMemo(() => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n)) return "";
    return formatConvertedValue(convertTime(n, from, to));
  }, [value, from, to]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="time-val" className={labelClass}>Duration</label>
          <input id="time-val" type="number" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="time-from" className={labelClass}>From</label>
          <select id="time-from" value={from} onChange={(e) => setFrom(e.target.value as TimeUnit)} className={selectClass}>
            <option value="ms">Milliseconds</option>
            <option value="s">Seconds</option>
            <option value="min">Minutes</option>
            <option value="hr">Hours</option>
            <option value="day">Days</option>
            <option value="week">Weeks</option>
            <option value="month">Months (avg)</option>
            <option value="year">Years (avg)</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="time-to" className={labelClass}>To</label>
          <select id="time-to" value={to} onChange={(e) => setTo(e.target.value as TimeUnit)} className={selectClass}>
            <option value="min">Minutes</option>
            <option value="s">Seconds</option>
            <option value="ms">Milliseconds</option>
            <option value="hr">Hours</option>
            <option value="day">Days</option>
            <option value="week">Weeks</option>
            <option value="month">Months (avg)</option>
            <option value="year">Years (avg)</option>
          </select>
        </div>
      </div>
      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <span className={labelClass}>Converted duration</span>
          <ResultActions value={result} fileName="time.txt" mimeType="text/plain" />
        </div>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{result || "—"}</p>
      </div>
    </div>
  );
}

export function CookingMeasurementConverter() {
  const [value, setValue] = useState("1");
  const [from, setFrom] = useState<CookingUnit>("cup");
  const [to, setTo] = useState<CookingUnit>("ml");

  const result = useMemo(() => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n)) return "";
    return formatConvertedValue(convertCookingVolume(n, from, to), 3);
  }, [value, from, to]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="cook-val" className={labelClass}>Amount</label>
          <input id="cook-val" type="number" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cook-from" className={labelClass}>From</label>
          <select id="cook-from" value={from} onChange={(e) => setFrom(e.target.value as CookingUnit)} className={selectClass}>
            <option value="cup">Cups (US)</option>
            <option value="tbsp">Tablespoons (tbsp)</option>
            <option value="tsp">Teaspoons (tsp)</option>
            <option value="fl_oz">Fluid ounces (fl oz)</option>
            <option value="ml">Milliliters (ml)</option>
            <option value="liter">Liters (L)</option>
            <option value="pint">Pints</option>
            <option value="quart">Quarts</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cook-to" className={labelClass}>To</label>
          <select id="cook-to" value={to} onChange={(e) => setTo(e.target.value as CookingUnit)} className={selectClass}>
            <option value="ml">Milliliters (ml)</option>
            <option value="cup">Cups (US)</option>
            <option value="tbsp">Tablespoons (tbsp)</option>
            <option value="tsp">Teaspoons (tsp)</option>
            <option value="fl_oz">Fluid ounces (fl oz)</option>
            <option value="liter">Liters (L)</option>
            <option value="pint">Pints</option>
            <option value="quart">Quarts</option>
          </select>
        </div>
      </div>
      <div className={cardClass}>
        <p className={labelClass}>Converted measurement</p>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{result || "—"}</p>
      </div>
    </div>
  );
}

export function CupsToGramsTool() {
  const [cups, setCups] = useState("1");
  const [ingredient, setIngredient] = useState<IngredientId>("all-purpose-flour");

  const { res, error } = useMemo(() => {
    const n = Number(cups);
    if (!cups.trim() || !Number.isFinite(n)) return { res: null, error: null };
    try {
      return { res: cupsToGrams(n, ingredient), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid cups." };
    }
  }, [cups, ingredient]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="cups-in" className={labelClass}>Cups (US)</label>
          <input id="cups-in" type="number" min={0} step="0.25" value={cups} onChange={(e) => setCups(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cups-ing" className={labelClass}>Ingredient</label>
          <select id="cups-ing" value={ingredient} onChange={(e) => setIngredient(e.target.value as IngredientId)} className={selectClass}>
            {Object.entries(INGREDIENT_GRAMS_PER_CUP).map(([id, item]) => (
              <option key={id} value={id}>{item.label} ({item.gramsPerCup} g/cup)</option>
            ))}
          </select>
        </div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Grams</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.grams} g</p></div>
          <div className={cardClass}><p className={labelClass}>Ounces</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.ounces} oz</p></div>
          <div className={cardClass}><p className={labelClass}>Kilograms</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.kilograms} kg</p></div>
        </div>
      )}
    </div>
  );
}

export function ShoeSizeConverter() {
  const [usSize, setUsSize] = useState("9");
  const [gender, setGender] = useState<"men" | "women">("men");

  const { res, error } = useMemo(() => {
    const n = Number(usSize);
    if (!usSize.trim() || !Number.isFinite(n)) return { res: null, error: null };
    try {
      return { res: convertShoeSize(n, gender), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid size." };
    }
  }, [usSize, gender]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="shoe-us" className={labelClass}>US Shoe Size (2–18)</label>
          <input id="shoe-us" type="number" min={2} max={18} step="0.5" value={usSize} onChange={(e) => setUsSize(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="shoe-gen" className={labelClass}>Sizing chart</label>
          <select id="shoe-gen" value={gender} onChange={(e) => setGender(e.target.value as "men" | "women")} className={selectClass}>
            <option value="men">Men&apos;s</option>
            <option value="women">Women&apos;s</option>
          </select>
        </div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className={cardClass}><p className={labelClass}>US</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.us}</p></div>
          <div className={cardClass}><p className={labelClass}>UK / India</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.uk}</p></div>
          <div className={cardClass}><p className={labelClass}>EU</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.eu}</p></div>
          <div className={cardClass}><p className={labelClass}>Foot length</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.cm} cm</p></div>
        </div>
      )}
    </div>
  );
}

export function AcresToSquareFeetTool() {
  const [value, setValue] = useState("1");
  const [direction, setDirection] = useState<"acres-to-sqft" | "sqft-to-acres">("acres-to-sqft");

  const result = useMemo(() => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n) || n < 0) return "";
    return formatConvertedValue(convertAcresToSqFt(n, direction), 4);
  }, [value, direction]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-44 flex-1 space-y-1.5">
          <label htmlFor="acre-val" className={labelClass}>
            {direction === "acres-to-sqft" ? "Acres" : "Square feet (sq ft)"}
          </label>
          <input id="acre-val" type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
        </div>
        <button
          type="button"
          onClick={() => setDirection((d) => (d === "acres-to-sqft" ? "sqft-to-acres" : "acres-to-sqft"))}
          className={secondaryButton}
        >
          <ArrowLeftRight className="size-3.5" aria-hidden="true" />
          Swap direction
        </button>
      </div>
      <div className={cardClass}>
        <p className={labelClass}>{direction === "acres-to-sqft" ? "Square feet (sq ft)" : "Acres"}</p>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{result || "—"}</p>
      </div>
    </div>
  );
}

export function SqFtToSqMTool() {
  const [value, setValue] = useState("1000");
  const [direction, setDirection] = useState<"sqft-to-sqm" | "sqm-to-sqft">("sqft-to-sqm");

  const result = useMemo(() => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n) || n < 0) return "";
    return formatConvertedValue(convertSqFtToSqM(n, direction), 4);
  }, [value, direction]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-44 flex-1 space-y-1.5">
          <label htmlFor="sqft-val" className={labelClass}>
            {direction === "sqft-to-sqm" ? "Square feet (sq ft)" : "Square meters (sq m)"}
          </label>
          <input id="sqft-val" type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
        </div>
        <button
          type="button"
          onClick={() => setDirection((d) => (d === "sqft-to-sqm" ? "sqm-to-sqft" : "sqft-to-sqm"))}
          className={secondaryButton}
        >
          <ArrowLeftRight className="size-3.5" aria-hidden="true" />
          Swap direction
        </button>
      </div>
      <div className={cardClass}>
        <p className={labelClass}>{direction === "sqft-to-sqm" ? "Square meters (sq m)" : "Square feet (sq ft)"}</p>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{result || "—"}</p>
      </div>
    </div>
  );
}

export function FractionCalculator() {
  const [n1, setN1] = useState("1");
  const [d1, setD1] = useState("2");
  const [n2, setN2] = useState("1");
  const [d2, setD2] = useState("3");
  const [op, setOp] = useState<"add" | "sub" | "mul" | "div">("add");

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateFraction(Number(n1), Number(d1), Number(n2), Number(d2), op), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid fraction." };
    }
  }, [n1, d1, n2, d2, op]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-5 sm:items-end">
        <div className="space-y-1.5"><label htmlFor="f-n1" className={labelClass}>Num 1</label><input id="f-n1" type="number" value={n1} onChange={(e) => setN1(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="f-d1" className={labelClass}>Den 1</label><input id="f-d1" type="number" value={d1} onChange={(e) => setD1(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5">
          <label htmlFor="f-op" className={labelClass}>Operator</label>
          <select id="f-op" value={op} onChange={(e) => setOp(e.target.value as "add" | "sub" | "mul" | "div")} className={selectClass}>
            <option value="add">+ Add</option>
            <option value="sub">- Subtract</option>
            <option value="mul">× Multiply</option>
            <option value="div">÷ Divide</option>
          </select>
        </div>
        <div className="space-y-1.5"><label htmlFor="f-n2" className={labelClass}>Num 2</label><input id="f-n2" type="number" value={n2} onChange={(e) => setN2(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="f-d2" className={labelClass}>Den 2</label><input id="f-d2" type="number" value={d2} onChange={(e) => setD2(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Simplified fraction</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.numerator}/{res.denominator}</p></div>
          <div className={cardClass}><p className={labelClass}>Mixed number</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.mixed}</p></div>
          <div className={cardClass}><p className={labelClass}>Decimal</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.decimal}</p></div>
        </div>
      )}
    </div>
  );
}

export function GradeCalculator() {
  const [rows, setRows] = useState<GradeRow[]>([
    { label: "Assignments", score: 88, weight: 30 },
    { label: "Midterm", score: 82, weight: 30 },
    { label: "Final Exam", score: 91, weight: 40 },
  ]);

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateWeightedGrade(rows), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid grades." };
    }
  }, [rows]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-4 sm:items-center">
            <input
              type="text"
              value={row.label}
              aria-label={`Item ${idx + 1} name`}
              onChange={(e) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)))}
              className={inputClass}
            />
            <input
              type="number"
              value={row.score}
              aria-label={`Item ${idx + 1} score`}
              onChange={(e) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, score: Number(e.target.value) } : r)))}
              className={inputClass}
              placeholder="Score %"
            />
            <input
              type="number"
              value={row.weight}
              aria-label={`Item ${idx + 1} weight`}
              onChange={(e) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, weight: Number(e.target.value) } : r)))}
              className={inputClass}
              placeholder="Weight %"
            />
            <button
              type="button"
              onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
              disabled={rows.length <= 1}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setRows((prev) => [...prev, { label: `Item ${prev.length + 1}`, score: 80, weight: 10 }])}
        className={secondaryButton}
      >
        <Plus className="size-3.5" aria-hidden="true" />
        Add assessment
      </button>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Weighted average</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.weightedAverage}%</p></div>
          <div className={cardClass}><p className={labelClass}>Letter grade</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.letterGrade}</p></div>
          <div className={cardClass}><p className={labelClass}>Total weight</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.totalWeight}%</p></div>
        </div>
      )}
    </div>
  );
}

export function PercentageToCgpaCalculator() {
  const [percentage, setPercentage] = useState("85.5");
  const [scale, setScale] = useState<10 | 4>(10);
  const [divisor, setDivisor] = useState("9.5");

  const { cgpa, error } = useMemo(() => {
    const p = Number(percentage);
    if (!percentage.trim() || !Number.isFinite(p)) return { cgpa: null, error: null };
    try {
      return { cgpa: percentageToCgpa(p, scale, Number(divisor) || 9.5), error: null };
    } catch (err) {
      return { cgpa: null, error: err instanceof Error ? err.message : "Invalid percentage." };
    }
  }, [percentage, scale, divisor]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="p2c-pct" className={labelClass}>Percentage (0–100)</label><input id="p2c-pct" type="number" min={0} max={100} step="0.1" value={percentage} onChange={(e) => setPercentage(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5">
          <label htmlFor="p2c-scale" className={labelClass}>CGPA scale</label>
          <select id="p2c-scale" value={scale} onChange={(e) => setScale(Number(e.target.value) as 10 | 4)} className={selectClass}>
            <option value={10}>10.0 scale (CBSE / India)</option>
            <option value={4}>4.0 GPA scale</option>
          </select>
        </div>
        {scale === 10 && (
          <div className="space-y-1.5"><label htmlFor="p2c-div" className={labelClass}>Multiplier / divisor</label><input id="p2c-div" type="number" step="0.1" value={divisor} onChange={(e) => setDivisor(e.target.value)} className={inputClass} /></div>
        )}
      </div>
      <div className={cardClass}>
        <p className={labelClass}>Equivalent CGPA</p>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{cgpa !== null ? `${cgpa} / ${scale}.0` : "—"}</p>
      </div>
    </div>
  );
}

export function BmrCalculator() {
  const [weightKg, setWeightKg] = useState("70");
  const [heightCm, setHeightCm] = useState("175");
  const [age, setAge] = useState("28");
  const [sex, setSex] = useState<"male" | "female">("male");

  const { bmr, error } = useMemo(() => {
    try {
      return {
        bmr: calculateBmr({ weightKg: Number(weightKg), heightCm: Number(heightCm), age: Number(age), sex }).bmr,
        error: null,
      };
    } catch (err) {
      return { bmr: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [weightKg, heightCm, age, sex]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="space-y-1.5"><label htmlFor="bmr-w" className={labelClass}>Weight (kg)</label><input id="bmr-w" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="bmr-h" className={labelClass}>Height (cm)</label><input id="bmr-h" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="bmr-a" className={labelClass}>Age (years)</label><input id="bmr-a" type="number" value={age} onChange={(e) => setAge(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5">
          <label htmlFor="bmr-s" className={labelClass}>Sex</label>
          <select id="bmr-s" value={sex} onChange={(e) => setSex(e.target.value as "male" | "female")} className={selectClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
      </div>
      <div className={cardClass}>
        <p className={labelClass}>Basal Metabolic Rate (Mifflin-St Jeor)</p>
        <p className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">{bmr !== null ? `${bmr} kcal / day` : "—"}</p>
      </div>
    </div>
  );
}

export function CalorieCalculator() {
  const [weightKg, setWeightKg] = useState("70");
  const [heightCm, setHeightCm] = useState("175");
  const [age, setAge] = useState("28");
  const [sex, setSex] = useState<"male" | "female">("male");
  const [activity, setActivity] = useState<keyof typeof ACTIVITY_MULTIPLIERS>("moderate");

  const { res, error } = useMemo(() => {
    try {
      const { bmr } = calculateBmr({ weightKg: Number(weightKg), heightCm: Number(heightCm), age: Number(age), sex });
      return { res: calculateDailyCalories(bmr, activity), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [weightKg, heightCm, age, sex, activity]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-5">
        <div className="space-y-1.5"><label htmlFor="cal-w" className={labelClass}>Weight (kg)</label><input id="cal-w" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="cal-h" className={labelClass}>Height (cm)</label><input id="cal-h" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="cal-a" className={labelClass}>Age</label><input id="cal-a" type="number" value={age} onChange={(e) => setAge(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5">
          <label htmlFor="cal-s" className={labelClass}>Sex</label>
          <select id="cal-s" value={sex} onChange={(e) => setSex(e.target.value as "male" | "female")} className={selectClass}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cal-act" className={labelClass}>Activity</label>
          <select id="cal-act" value={activity} onChange={(e) => setActivity(e.target.value as keyof typeof ACTIVITY_MULTIPLIERS)} className={selectClass}>
            {Object.entries(ACTIVITY_MULTIPLIERS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className={cardClass}><p className={labelClass}>Maintenance</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{res.maintenance} kcal</p></div>
          <div className={cardClass}><p className={labelClass}>Mild loss (-250)</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{res.mildLoss} kcal</p></div>
          <div className={cardClass}><p className={labelClass}>Weight loss (-500)</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{res.weightLoss} kcal</p></div>
          <div className={cardClass}><p className={labelClass}>Mild gain (+300)</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{res.mildGain} kcal</p></div>
        </div>
      )}
    </div>
  );
}

export function WaterIntakeCalculator() {
  const [weightKg, setWeightKg] = useState("70");
  const [exercise, setExercise] = useState("30");

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateWaterIntake(Number(weightKg), Number(exercise) || 0), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [weightKg, exercise]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="wat-w" className={labelClass}>Body weight (kg)</label><input id="wat-w" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="wat-ex" className={labelClass}>Daily exercise (minutes)</label><input id="wat-ex" type="number" min={0} value={exercise} onChange={(e) => setExercise(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Daily water</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.liters} L</p></div>
          <div className={cardClass}><p className={labelClass}>Milliliters</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.ml} ml</p></div>
          <div className={cardClass}><p className={labelClass}>250 ml glasses</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.glasses250ml}</p></div>
        </div>
      )}
    </div>
  );
}

export function PrimeNumberChecker() {
  const [value, setValue] = useState("97");
  const { res, error } = useMemo(() => {
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n)) return { res: null, error: null };
    try {
      return { res: checkPrimeNumber(n), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid integer." };
    }
  }, [value]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="space-y-1.5">
        <label htmlFor="prime-in" className={labelClass}>Integer to test</label>
        <input id="prime-in" type="number" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
      </div>
      {res && (
        <div className={cardClass}>
          <p className="text-lg font-semibold text-[var(--text-primary)]">{res.isPrime ? "Prime number" : "Not prime"}</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{res.reason}</p>
        </div>
      )}
    </div>
  );
}

export function GcdLcmCalculator() {
  const [input, setInput] = useState("12, 18, 24");
  const { res, error } = useMemo(() => {
    if (!input.trim()) return { res: null, error: null };
    try {
      return { res: calculateGcdLcmList(input), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid list." };
    }
  }, [input]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="space-y-1.5">
        <label htmlFor="gcd-in" className={labelClass}>Integers (comma or space separated)</label>
        <input id="gcd-in" type="text" value={input} onChange={(e) => setInput(e.target.value)} className={inputClass} />
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cardClass}><p className={labelClass}>GCD (HCF)</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.gcd}</p></div>
          <div className={cardClass}><p className={labelClass}>LCM</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.lcm}</p></div>
        </div>
      )}
    </div>
  );
}

export function QuadraticEquationSolver() {
  const [a, setA] = useState("1");
  const [b, setB] = useState("-5");
  const [c, setC] = useState("6");

  const { res, error } = useMemo(() => {
    try {
      return { res: solveQuadratic(Number(a), Number(b), Number(c)), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid coefficients." };
    }
  }, [a, b, c]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="q-a" className={labelClass}>a (x²)</label><input id="q-a" type="number" value={a} onChange={(e) => setA(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="q-b" className={labelClass}>b (x)</label><input id="q-b" type="number" value={b} onChange={(e) => setB(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="q-c" className={labelClass}>c (constant)</label><input id="q-c" type="number" value={c} onChange={(e) => setC(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Roots</p><p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">{res.roots.join(", ")}</p></div>
          <div className={cardClass}><p className={labelClass}>Discriminant (Δ)</p><p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">{res.discriminant}</p></div>
          <div className={cardClass}><p className={labelClass}>Nature</p><p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{res.nature}</p></div>
        </div>
      )}
    </div>
  );
}

export function StandardDeviationCalculator() {
  const [input, setInput] = useState("10, 12, 23, 23, 16, 23, 21, 16");
  const [mode, setMode] = useState<"sample" | "population">("sample");

  const { res, error } = useMemo(() => {
    if (!input.trim()) return { res: null, error: null };
    try {
      return { res: calculateStdDev(input, mode), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid dataset." };
    }
  }, [input, mode]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="sd-in" className={labelClass}>Dataset (comma, space or newline separated)</label>
          <input id="sd-in" type="text" value={input} onChange={(e) => setInput(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sd-mode" className={labelClass}>Formula</label>
          <select id="sd-mode" value={mode} onChange={(e) => setMode(e.target.value as "sample" | "population")} className={selectClass}>
            <option value="sample">Sample (n - 1)</option>
            <option value="population">Population (n)</option>
          </select>
        </div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className={cardClass}><p className={labelClass}>Standard Deviation</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.stdDev}</p></div>
          <div className={cardClass}><p className={labelClass}>Variance</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.variance}</p></div>
          <div className={cardClass}><p className={labelClass}>Mean</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.mean}</p></div>
          <div className={cardClass}><p className={labelClass}>Count</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.count}</p></div>
        </div>
      )}
    </div>
  );
}

export function PermutationCombinationCalculator() {
  const [n, setN] = useState("10");
  const [r, setR] = useState("3");

  const { res, error } = useMemo(() => {
    try {
      return { res: calculatePermComb(Number(n), Number(r)), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [n, r]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="pc-n" className={labelClass}>Total items (n)</label><input id="pc-n" type="number" min={0} max={170} value={n} onChange={(e) => setN(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="pc-r" className={labelClass}>Chosen items (r)</label><input id="pc-r" type="number" min={0} max={170} value={r} onChange={(e) => setR(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cardClass}><p className={labelClass}>Permutations (nPr)</p><p className="mt-1 break-all font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.permutations}</p></div>
          <div className={cardClass}><p className={labelClass}>Combinations (nCr)</p><p className="mt-1 break-all font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.combinations}</p></div>
        </div>
      )}
    </div>
  );
}
