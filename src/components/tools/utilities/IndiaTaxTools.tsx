"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  INDIA_TAX_DATA,
  calculateIndianSavings,
  calculateProfessionalTax,
  calculateSalaryEstimate,
  calculateTaxLimit,
  calculateTdsOnRent,
  financialYearFromDate,
} from "@/lib/engines/indiaTax";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

function numberValue(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

export function IndiaTaxSavingsCalculator({ slug }: { slug: string }) {
  const [primary, setPrimary] = useState("");
  const [secondary, setSecondary] = useState("");
  const [years, setYears] = useState("5");
  const [rate, setRate] = useState(
    slug === "ssy-calculator" ? "8.2" :
    slug === "nsc-calculator" ? "7.7" :
    slug === "kvp-calculator" ? "7.5" :
    slug === "senior-citizen-savings-scheme-calculator" ? "8.2" :
    slug === "post-office-mis-calculator" ? "7.4" :
    slug === "post-office-td-calculator" ? "7.5" :
    slug === "post-office-rd-calculator" ? "6.7" :
    "7"
  );
  const [date, setDate] = useState("2025-12-01");
  const [state, setState] = useState<"maharashtra" | "karnataka" | "west-bengal" | "telangana" | "gujarat">("maharashtra");

  const outcome = useMemo(() => {
    try {
      if (slug === "financial-year-calculator" || slug === "assessment-year-finder") {
        return { kind: "year", value: financialYearFromDate(date) };
      }
      if (slug === "section-80c-calculator") {
        if (!primary.trim()) return null;
        return { kind: "limit", value: calculateTaxLimit(numberValue(primary), numberValue(primary), INDIA_TAX_DATA.section80C) };
      }
      if (slug === "section-80d-limit-calculator") {
        if (!primary.trim()) return null;
        return { kind: "limit", value: calculateTaxLimit(numberValue(primary), numberValue(primary), INDIA_TAX_DATA.section80D.individual) };
      }
      if (slug === "nps-tax-benefit-calculator") {
        if (!primary.trim()) return null;
        return { kind: "limit", value: calculateTaxLimit(numberValue(primary), numberValue(primary), INDIA_TAX_DATA.npsAdditionalDeduction80CCD1B) };
      }
      if (slug === "professional-tax-calculator") {
        if (!primary.trim()) return null;
        return { kind: "professional", value: calculateProfessionalTax(numberValue(primary), state) };
      }
      if (slug === "tds-on-rent-calculator") {
        if (!primary.trim()) return null;
        return { kind: "rent", value: calculateTdsOnRent(numberValue(primary), (secondary === "194m" ? "194m" : "194ib")) };
      }
      if (slug === "in-hand-salary-calculator" || slug === "ctc-calculator" || slug === "salary-calculator-india") {
        if (!primary.trim()) return null;
        return {
          kind: "salary",
          value: calculateSalaryEstimate(numberValue(primary), secondary.trim() ? numberValue(secondary) : 0, 0),
        };
      }
      if (!primary.trim()) return null;
      return {
        kind: "savings",
        value: calculateIndianSavings(
          slug === "post-office-rd-calculator" ? 0 : numberValue(primary),
          slug === "post-office-rd-calculator" ? numberValue(primary) : numberValue(secondary) || 0,
          Number(years),
          Number(rate)
        ),
      };
    } catch (error) {
      return { kind: "error", value: error instanceof Error ? error.message : "Could not calculate this estimate." };
    }
  }, [date, primary, rate, secondary, slug, state, years]);

  const report = typeof outcome === "object" && outcome
    ? JSON.stringify(outcome.value, null, 2)
    : "";

  return (
    <div className="space-y-5">
      {(slug === "financial-year-calculator" || slug === "assessment-year-finder") ? (
        <div className="space-y-1.5">
          <label htmlFor="india-tax-date" className={labelClass}>Date</label>
          <input id="india-tax-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="india-tax-primary" className={labelClass}>
              {slug.includes("salary") || slug === "professional-tax-calculator" ? "Monthly amount (₹)" :
               slug === "tds-on-rent-calculator" ? "Annual rent (₹)" :
               slug === "post-office-rd-calculator" ? "Monthly contribution (₹)" :
               "Amount (₹)"}
            </label>
            <input id="india-tax-primary" type="number" inputMode="decimal" min="0" step="any" value={primary} onChange={(event) => setPrimary(event.target.value)} placeholder="100000" className={inputClass} />
          </div>
          {slug === "in-hand-salary-calculator" || slug === "ctc-calculator" || slug === "salary-calculator-india" ? (
            <div className="space-y-1.5">
              <label htmlFor="india-tax-deductions" className={labelClass}>Monthly deductions (₹)</label>
              <input id="india-tax-deductions" type="number" inputMode="decimal" min="0" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="10000" className={inputClass} />
            </div>
          ) : slug === "professional-tax-calculator" ? (
            <div className="space-y-1.5">
              <label htmlFor="india-tax-state" className={labelClass}>State preset</label>
              <select id="india-tax-state" value={state} onChange={(event) => setState(event.target.value as typeof state)} className={inputClass}>
                <option value="maharashtra">Maharashtra</option>
                <option value="karnataka">Karnataka</option>
                <option value="west-bengal">West Bengal</option>
                <option value="telangana">Telangana</option>
                <option value="gujarat">Gujarat</option>
              </select>
            </div>
          ) : slug === "tds-on-rent-calculator" ? (
            <div className="space-y-1.5">
              <label htmlFor="india-tax-rent-section" className={labelClass}>Section preset</label>
              <select id="india-tax-rent-section" value={secondary || "194ib"} onChange={(event) => setSecondary(event.target.value)} className={inputClass}>
                <option value="194ib">Section 194-IB</option>
                <option value="194m">Section 194M</option>
              </select>
            </div>
          ) : !slug.includes("section") && !slug.includes("nps-tax") ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="india-tax-years" className={labelClass}>Years</label>
                <input id="india-tax-years" type="number" inputMode="numeric" min="1" max="100" value={years} onChange={(event) => setYears(event.target.value)} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="india-tax-rate" className={labelClass}>Annual rate (%)</label>
                <input id="india-tax-rate" type="number" inputMode="decimal" min="0" max="100" value={rate} onChange={(event) => setRate(event.target.value)} className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="india-tax-contribution" className={labelClass}>Annual contribution (₹)</label>
                <input id="india-tax-contribution" type="number" inputMode="decimal" min="0" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="50000" className={inputClass} />
              </div>
            </>
          ) : null}
        </div>
      )}

      {outcome?.kind === "error" && (
        <p role="alert" className="text-sm text-[var(--danger)]">{String(outcome.value)}</p>
      )}
      {outcome && outcome.kind !== "error" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="break-words font-mono text-base text-[var(--text-primary)]">
              <pre className="whitespace-pre-wrap">{report}</pre>
            </div>
            <ResultActions value={report} fileName="india-tax-savings-result.txt" />
          </div>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {slug.includes("tax") || slug.includes("salary") || slug.includes("tds") || slug.includes("professional")
              ? "For general information. Not tax, legal or financial advice."
              : `Scheme data reference: FY ${INDIA_TAX_DATA.financialYear}; reviewed ${INDIA_TAX_DATA.lastUpdated}.`}
          </p>
        </div>
      )}
    </div>
  );
}
