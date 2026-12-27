"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  BIGHA_BY_STATE,
  calculateCapitalGainsOnProperty,
  calculateCarpetVsBuiltUp,
  calculateConstructionCost,
  convertLandArea,
  getAllLandUnits,
  type LandUnit,
} from "@/lib/engines/indiaLand";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

const TRADITIONAL_FACTORS: Record<string, number> = {
  tola: 11.6638038,
  ratti: 0.1215,
  masha: 0.972,
  seer: 0.9331,
  maund: 37.324,
  quintal: 100,
  kos: 3.218688,
  hath: 45.72,
  katori: 180,
};

function unitFromSlug(slug: string): [string, string] {
  const map: Record<string, [string, string]> = {
    "bigha-to-sq-ft": ["bigha", "sq-ft"],
    "bigha-to-acre": ["bigha", "acre"],
    "bigha-to-sq-m": ["bigha", "sq-m"],
    "bigha-to-hectare": ["bigha", "hectare"],
    "bigha-to-guntha": ["bigha", "guntha"],
    "biswa-to-sq-ft": ["biswa", "sq-ft"],
    "biswa-to-bigha": ["biswa", "bigha"],
    "gaj-to-sq-ft": ["gaj", "sq-ft"],
    "sq-yard-to-gaj": ["sq-yard", "gaj"],
    "gaj-to-sq-m": ["gaj", "sq-m"],
    "guntha-to-sq-ft": ["guntha", "sq-ft"],
    "guntha-to-acre": ["guntha", "acre"],
    "acre-to-guntha": ["acre", "guntha"],
    "acre-to-bigha": ["acre", "bigha"],
    "acre-to-hectare": ["acre", "hectare"],
    "acre-to-sq-ft": ["acre", "sq-ft"],
    "hectare-to-acre": ["hectare", "acre"],
    "hectare-to-bigha": ["hectare", "bigha"],
    "kanal-to-marla": ["kanal", "marla"],
    "kanal-to-sq-ft": ["kanal", "sq-ft"],
    "marla-to-sq-ft": ["marla", "sq-ft"],
    "katha-to-sq-ft": ["katha", "sq-ft"],
    "cent-to-sq-ft": ["cent", "sq-ft"],
    "cent-to-acre": ["cent", "acre"],
    "ground-to-sq-ft": ["ground", "sq-ft"],
    "are-to-sq-m": ["are", "sq-m"],
    "decimal-to-sq-ft": ["decimal", "sq-ft"],
    "dhur-to-sq-ft": ["dhur", "sq-ft"],
    "killa-to-acre": ["killa", "acre"],
    "aankadam-to-sq-ft": ["aankadam", "sq-ft"],
    "sq-ft-to-gaj": ["sq-ft", "gaj"],
    "sq-ft-to-bigha": ["sq-ft", "bigha"],
    "sq-ft-to-cent": ["sq-ft", "cent"],
    "sq-ft-to-guntha": ["sq-ft", "guntha"],
  };
  return map[slug] ?? ["bigha", "sq-ft"];
}

function stateKeyForSlug(slug: string): string | undefined {
  const state = slug.match(/bigha-to-sq-ft-(.+)$/)?.[1];
  return state;
}

function fmt(value: number, digits = 6): string {
  return value.toLocaleString("en-IN", { maximumFractionDigits: digits });
}

export function IndiaLandConverter({ slug }: { slug: string }) {
  const preset = unitFromSlug(slug);
  const [fromId, setFromId] = useState(preset[0]);
  const [toId, setToId] = useState(preset[1]);
  const [value, setValue] = useState("");
  const [customFactor, setCustomFactor] = useState("");
  const units = getAllLandUnits();
  const stateKey = stateKeyForSlug(slug);

  const outcome = useMemo(() => {
    if (!value.trim()) return { result: null, error: null };
    try {
      const factor = customFactor.trim() === ""
        ? stateKey ? BIGHA_BY_STATE[stateKey]?.sqFt : undefined
        : Number(customFactor);
      return {
        result: convertLandArea(Number(value), fromId, toId, factor),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not convert the area.",
      };
    }
  }, [customFactor, fromId, stateKey, toId, value]);

  const stateFactor = stateKey ? BIGHA_BY_STATE[stateKey] : undefined;
  const report = outcome.result
    ? `${fmt(Number(value))} ${outcome.result.fromUnit} = ${fmt(outcome.result.value)} ${outcome.result.toUnit}\nFactor used: ${fmt(outcome.result.factorUsed, 4)} sq ft per ${outcome.result.fromUnit}\n${outcome.result.note}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="land-value" className={labelClass}>Area value</label>
          <input id="land-value" type="number" inputMode="decimal" min="0" step="any" value={value} onChange={(event) => setValue(event.target.value)} placeholder="1" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="land-from" className={labelClass}>From unit</label>
          <select id="land-from" value={fromId} onChange={(event) => setFromId(event.target.value)} className={inputClass}>
            {units.map((unit: LandUnit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="land-to" className={labelClass}>To unit</label>
          <select id="land-to" value={toId} onChange={(event) => setToId(event.target.value)} className={inputClass}>
            {units.map((unit: LandUnit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="land-factor" className={labelClass}>Custom factor (sq ft per source unit)</label>
          <input id="land-factor" type="number" inputMode="decimal" min="0.000001" step="any" value={customFactor} onChange={(event) => setCustomFactor(event.target.value)} placeholder={stateFactor ? String(stateFactor.sqFt) : "Optional"} className={inputClass} />
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-secondary)]">
          {stateFactor ? stateFactor.note : "Leave the custom factor blank to use the national reference value."}
        </div>
      </div>

      {outcome.error && <p role="alert" className="text-sm text-[var(--danger)]">{outcome.error}</p>}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter an area to convert. Regional units are estimates, not legal measurements.</p>
      )}
      {outcome.result && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Converted area</p>
              <p className="mt-1 break-words font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(outcome.result.value)} {outcome.result.toUnit}</p>
            </div>
            <ResultActions value={report} fileName="india-land-conversion.txt" />
          </div>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{outcome.result.note}</p>
        </div>
      )}
    </div>
  );
}

export function TraditionalUnitConverter({ slug }: { slug: string }) {
  const [value, setValue] = useState("");
  const [direction, setDirection] = useState(slug);
  const result = useMemo(() => {
    const amount = Number(value);
    if (!value.trim() || !Number.isFinite(amount) || amount < 0) return null;
    const grams = direction.includes("tola")
      ? direction === "tola-to-kg" ? amount * TRADITIONAL_FACTORS.tola / 1000
        : direction === "tola-to-gram" ? amount * TRADITIONAL_FACTORS.tola
        : direction === "gram-to-tola" ? amount / TRADITIONAL_FACTORS.tola
        : amount
      : direction === "ratti-to-gram" ? amount * TRADITIONAL_FACTORS.ratti
      : direction === "masha-to-gram" ? amount * TRADITIONAL_FACTORS.masha
      : direction === "seer-to-kg" ? amount * TRADITIONAL_FACTORS.seer
      : direction === "maund-to-kg" ? amount * TRADITIONAL_FACTORS.maund
      : direction === "quintal-to-kg" ? amount / 10
      : direction === "kg-to-quintal" ? amount / 100
      : direction === "ton-to-quintal" ? amount * 10
      : direction === "gaj-to-meter" ? amount * 0.9144
      : direction === "gaj-to-feet" ? amount * 3
      : direction === "kos-to-km" ? amount * TRADITIONAL_FACTORS.kos
      : direction === "km-to-kos" ? amount / TRADITIONAL_FACTORS.kos
      : direction === "hath-to-cm" ? amount * TRADITIONAL_FACTORS.hath
      : direction === "katori-to-ml" ? amount * TRADITIONAL_FACTORS.katori
      : direction === "lakh-to-crore" ? amount / 100
      : direction === "crore-to-lakh" ? amount * 100
      : direction === "lakh-to-thousand" ? amount * 100
      : direction === "rupees-to-lakh-converter" ? amount / 100000
      : direction === "indian-number-format-converter" ? amount
      : amount;
    return grams;
  }, [direction, value]);

  const report = result === null ? "" : `${fmt(Number(value), 6)} ${direction} = ${fmt(result, 6)}`;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="traditional-value" className={labelClass}>Value</label>
          <input id="traditional-value" type="number" inputMode="decimal" min="0" step="any" value={value} onChange={(event) => setValue(event.target.value)} placeholder="1" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="traditional-direction" className={labelClass}>Conversion</label>
          <select id="traditional-direction" value={direction} onChange={(event) => setDirection(event.target.value)} className={inputClass}>
            <option value="tola-to-gram">Tola to gram</option>
            <option value="tola-to-kg">Tola to kg</option>
            <option value="gram-to-tola">Gram to tola</option>
            <option value="ratti-to-gram">Ratti to gram</option>
            <option value="masha-to-gram">Masha to gram</option>
            <option value="seer-to-kg">Seer to kg</option>
            <option value="maund-to-kg">Maund to kg</option>
            <option value="quintal-to-kg">Quintal to kg</option>
            <option value="kg-to-quintal">kg to quintal</option>
            <option value="ton-to-quintal">Ton to quintal</option>
            <option value="gaj-to-meter">Gaj to metre</option>
            <option value="gaj-to-feet">Gaj to feet</option>
            <option value="kos-to-km">Kos to km</option>
            <option value="km-to-kos">Km to kos</option>
            <option value="hath-to-cm">Hath to cm</option>
            <option value="katori-to-ml">Katori to ml</option>
            <option value="lakh-to-crore">Lakh to crore</option>
            <option value="crore-to-lakh">Crore to lakh</option>
            <option value="lakh-to-thousand">Lakh to thousand</option>
            <option value="rupees-to-lakh-converter">Rupees to lakh</option>
            <option value="indian-number-format-converter">Indian number format</option>
          </select>
        </div>
      </div>
      {result !== null && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Converted value</p>
              <p className="mt-1 break-words font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(result, 6)}</p>
            </div>
            <ResultActions value={report} fileName="traditional-unit-conversion.txt" />
          </div>
        </div>
      )}
    </div>
  );
}

export function IndiaPropertyCalculator({ slug }: { slug: string }) {
  const [primary, setPrimary] = useState("");
  const [loading, setLoading] = useState("25");
  const [floors, setFloors] = useState("1");
  const [rate, setRate] = useState("2200");

  const outcome = useMemo(() => {
    const amount = Number(primary);
    if (!primary.trim() || !Number.isFinite(amount) || amount < 0) return null;
    if (slug.includes("super-built-up-to-carpet-area")) {
      return calculateCarpetVsBuiltUp(amount, "sbu-to-carpet", Number(loading));
    }
    if (slug.includes("carpet-area-to-super-built-up")) {
      return calculateCarpetVsBuiltUp(amount, "carpet-to-sbu", Number(loading));
    }
    if (slug === "house-construction-cost-calculator") {
      return calculateConstructionCost(amount, Number(floors), "standard", Number(rate));
    }
    if (slug === "capital-gains-on-property-calculator") {
      return calculateCapitalGainsOnProperty(amount, amount * 0.8, 2020, 2024);
    }
    return null;
  }, [floors, loading, primary, rate, slug]);

  const report = outcome
    ? JSON.stringify(outcome, null, 2)
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="property-primary" className={labelClass}>Value</label>
          <input id="property-primary" type="number" inputMode="decimal" min="0" step="any" value={primary} onChange={(event) => setPrimary(event.target.value)} placeholder="1000" className={inputClass} />
        </div>
        {(slug.includes("carpet-area") || slug.includes("super-built-up")) && (
          <div className="space-y-1.5">
            <label htmlFor="property-loading" className={labelClass}>Loading percentage</label>
            <input id="property-loading" type="number" inputMode="decimal" min="0" max="100" value={loading} onChange={(event) => setLoading(event.target.value)} className={inputClass} />
          </div>
        )}
        {slug === "house-construction-cost-calculator" && (
          <>
            <div className="space-y-1.5">
              <label htmlFor="property-floors" className={labelClass}>Floors</label>
              <input id="property-floors" type="number" inputMode="numeric" min="1" max="20" value={floors} onChange={(event) => setFloors(event.target.value)} className={inputClass} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="property-rate" className={labelClass}>Cost per sq ft (₹)</label>
              <input id="property-rate" type="number" inputMode="decimal" min="1" value={rate} onChange={(event) => setRate(event.target.value)} className={inputClass} />
            </div>
          </>
        )}
      </div>
      {outcome ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="break-words font-mono text-base text-[var(--text-primary)]">{report}</p>
            <ResultActions value={report} fileName="india-property-result.txt" />
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">Enter a value to calculate the property estimate.</p>
      )}
    </div>
  );
}
