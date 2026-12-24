"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  calculateCagr,
  calculateCompoundInterest,
  calculateEmi,
  calculateFd,
  calculateIncomeTaxIndia,
  calculateLoan,
  calculateLumpsum,
  calculateMarkup,
  calculatePpf,
  calculateProfitMargin,
  calculateRd,
  calculateSimpleInterest,
  calculateSip,
  type TaxRegime,
} from "@/lib/engines/finance";
import { cgpaToPercentage } from "@/lib/engines/mathTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const statGridClass = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4";
const resultCardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";
const emptyCardClass =
  "flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-center";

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

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className={emptyCardClass}>
      <p className="max-w-md text-sm text-[var(--text-secondary)]">{children}</p>
    </div>
  );
}

function StatBox({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
      <div className="text-[11px] font-medium text-[var(--text-muted)]">{label}</div>
      <div className="mt-1 break-words font-mono text-base font-semibold text-[var(--text-primary)]">
        {value}
      </div>
      {hint && <div className="mt-1 text-[11px] text-[var(--text-muted)]">{hint}</div>}
    </div>
  );
}

function ResetButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={secondaryButton}>
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Reset</span>
    </button>
  );
}

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: digits,
  }).format(value);
}

function optionalNumber(value: string, fallback: number): number {
  return value.trim() === "" ? fallback : Number(value);
}

interface Outcome<T> {
  result: T | null;
  error: string | null;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function useOutcome<T>(compute: () => T | null): Outcome<T> {
  try {
    const result = compute();
    return { result, error: null };
  } catch (error) {
    return { result: null, error: errorMessage(error, "Could not calculate this value.") };
  }
}

/* ------------------------------------------------------------------ */
/* EMI Calculator                                                      */
/* ------------------------------------------------------------------ */

export function EmiCalculator({
  preset,
}: Partial<ToolComponentProps> = {}) {
  const emiPreset = preset?.kind === "emi" ? preset : null;
  const initialPrincipal = emiPreset?.principal ?? "";
  const initialRate = emiPreset?.rate ?? "";
  const initialTenure = emiPreset?.tenure ?? "";
  const initialUnit = emiPreset?.unit ?? "months";
  const [principal, setPrincipal] = useState(initialPrincipal);
  const [rate, setRate] = useState(initialRate);
  const [tenure, setTenure] = useState(initialTenure);
  const [unit, setUnit] = useState<"months" | "years">(initialUnit);

  const outcome = useOutcome(() => {
    if (!principal.trim() || !rate.trim() || !tenure.trim()) return null;
    const months = unit === "years" ? Number(tenure) * 12 : Number(tenure);
    return calculateEmi(Number(principal), Number(rate), months);
  });

  const result = outcome.result;
  const report = result
    ? [
        "EMI calculation",
        `Loan amount: ${formatMoney(result.principal)}`,
        `Annual interest rate: ${formatNumber(result.annualRate)}%`,
        `Tenure: ${result.months} months`,
        `Monthly EMI: ${formatMoney(result.monthlyEmi)}`,
        `Total interest: ${formatMoney(result.totalInterest)}`,
        `Total payment: ${formatMoney(result.totalPayment)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setPrincipal(initialPrincipal);
    setRate(initialRate);
    setTenure(initialTenure);
    setUnit(initialUnit);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="emi-principal" className={labelClass}>
            Loan amount (₹)
          </label>
          <input
            id="emi-principal"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="500000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="emi-rate" className={labelClass}>
            Annual interest rate (%)
          </label>
          <input
            id="emi-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="9.5"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="emi-tenure" className={labelClass}>
            Loan tenure
          </label>
          <input
            id="emi-tenure"
            type="number"
            min={0}
            step="any"
            value={tenure}
            onChange={(event) => setTenure(event.target.value)}
            placeholder="60"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="emi-unit" className={labelClass}>
            Tenure unit
          </label>
          <select
            id="emi-unit"
            value={unit}
            onChange={(event) => setUnit(event.target.value as "months" | "years")}
            className={selectClass}
          >
            <option value="months">Months</option>
            <option value="years">Years</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!principal && !rate && !tenure} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a loan amount, annual interest rate and tenure to see the monthly EMI and total
          interest.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Monthly EMI" value={formatMoney(result.monthlyEmi)} />
            <StatBox label="Total interest" value={formatMoney(result.totalInterest)} />
            <StatBox label="Total payment" value={formatMoney(result.totalPayment)} />
            <StatBox label="Principal" value={formatMoney(result.principal)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Interest makes up{" "}
              {formatNumber(
                result.principal > 0 ? (result.totalInterest / result.principal) * 100 : 0
              )}
              % of the principal.
            </span>
            <ResultActions value={report} fileName="emi-calculation.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loan Calculator                                                     */
/* ------------------------------------------------------------------ */

export function LoanCalculator() {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [tenure, setTenure] = useState("");
  const [unit, setUnit] = useState<"months" | "years">("months");
  const [extra, setExtra] = useState("");

  const outcome = useOutcome(() => {
    if (!principal.trim() || !rate.trim() || !tenure.trim()) return null;
    const months = unit === "years" ? Number(tenure) * 12 : Number(tenure);
    return calculateLoan(
      Number(principal),
      Number(rate),
      months,
      optionalNumber(extra, 0)
    );
  });

  const result = outcome.result;
  const report = result
    ? [
        "Loan repayment plan",
        `Loan amount: ${formatMoney(result.principal)}`,
        `Annual interest rate: ${formatNumber(result.annualRate)}%`,
        `Scheduled tenure: ${result.months} months`,
        `Monthly EMI: ${formatMoney(result.monthlyEmi)}`,
        `Extra monthly payment: ${formatMoney(result.extraMonthly)}`,
        `Actual payoff: ${result.actualMonths} months`,
        `Interest saved: ${formatMoney(result.interestSaved)}`,
        `Months saved: ${result.monthsSaved}`,
        `Total interest: ${formatMoney(result.totalInterest)}`,
        `Total payment: ${formatMoney(result.totalPayment)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setPrincipal("");
    setRate("");
    setTenure("");
    setExtra("");
    setUnit("months");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5">
          <label htmlFor="loan-principal" className={labelClass}>
            Loan amount (₹)
          </label>
          <input
            id="loan-principal"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="800000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="loan-rate" className={labelClass}>
            Interest rate (% p.a.)
          </label>
          <input
            id="loan-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="8.5"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="loan-tenure" className={labelClass}>
            Tenure
          </label>
          <input
            id="loan-tenure"
            type="number"
            min={0}
            step="any"
            value={tenure}
            onChange={(event) => setTenure(event.target.value)}
            placeholder="20"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="loan-unit" className={labelClass}>
            Unit
          </label>
          <select
            id="loan-unit"
            value={unit}
            onChange={(event) => setUnit(event.target.value as "months" | "years")}
            className={selectClass}
          >
            <option value="months">Months</option>
            <option value="years">Years</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="loan-extra" className={labelClass}>
            Extra monthly payment (₹)
          </label>
          <input
            id="loan-extra"
            type="number"
            min={0}
            step="any"
            value={extra}
            onChange={(event) => setExtra(event.target.value)}
            placeholder="Optional, e.g. 2000"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!principal && !rate && !tenure && !extra} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter loan details to estimate the EMI, payoff time and interest saved by paying extra
          each month.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Monthly EMI" value={formatMoney(result.monthlyEmi)} />
            <StatBox
              label="Payoff time"
              value={`${result.actualMonths} months`}
              hint={
                result.monthsSaved > 0
                  ? `${result.monthsSaved} months earlier than scheduled`
                  : "Matches the scheduled tenure"
              }
            />
            <StatBox label="Total interest" value={formatMoney(result.totalInterest)} />
            <StatBox
              label="Interest saved"
              value={formatMoney(result.interestSaved)}
              hint={result.extraMonthly > 0 ? "Compared with no extra payment" : "Add an extra payment to save interest"}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Total repayment with this plan: {formatMoney(result.totalPayment)}
            </span>
            <ResultActions value={report} fileName="loan-repayment-plan.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SIP Calculator                                                      */
/* ------------------------------------------------------------------ */

export function SipCalculator({
  preset,
}: Partial<ToolComponentProps> = {}) {
  const sipPreset = preset?.kind === "sip" ? preset : null;
  const initialMonthly = sipPreset?.monthly ?? "";
  const initialRate = sipPreset?.rate ?? "";
  const initialYears = sipPreset?.years ?? "";
  const [monthly, setMonthly] = useState(initialMonthly);
  const [rate, setRate] = useState(initialRate);
  const [years, setYears] = useState(initialYears);

  const outcome = useOutcome(() => {
    if (!monthly.trim() || !rate.trim() || !years.trim()) return null;
    return calculateSip(Number(monthly), Number(rate), Number(years));
  });

  const result = outcome.result;
  const report = result
    ? [
        "SIP projection",
        `Monthly investment: ${formatMoney(result.monthlyInvestment)}`,
        `Expected annual return: ${formatNumber(result.annualRate)}%`,
        `Investment period: ${formatNumber(result.years)} years (${result.months} months)`,
        `Total invested: ${formatMoney(result.invested)}`,
        `Estimated future value: ${formatMoney(result.futureValue)}`,
        `Estimated gains: ${formatMoney(result.gains)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setMonthly(initialMonthly);
    setRate(initialRate);
    setYears(initialYears);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="sip-monthly" className={labelClass}>
            Monthly investment (₹)
          </label>
          <input
            id="sip-monthly"
            type="number"
            min={0}
            step="any"
            value={monthly}
            onChange={(event) => setMonthly(event.target.value)}
            placeholder="5000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sip-rate" className={labelClass}>
            Expected annual return (%)
          </label>
          <input
            id="sip-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="12"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sip-years" className={labelClass}>
            Investment period (years)
          </label>
          <input
            id="sip-years"
            type="number"
            min={0}
            max={60}
            step="any"
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="10"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!monthly && !rate && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a monthly SIP amount, expected return and duration to project the corpus and gains.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Total invested" value={formatMoney(result.invested)} />
            <StatBox label="Estimated future value" value={formatMoney(result.futureValue)} />
            <StatBox label="Estimated gains" value={formatMoney(result.gains)} />
            <StatBox label="Duration" value={`${result.months} months`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Projections assume a constant return and monthly compounding; actual returns vary.
            </span>
            <ResultActions value={report} fileName="sip-projection.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FD Calculator                                                       */
/* ------------------------------------------------------------------ */

const COMPOUNDING_OPTIONS = [
  { value: 1, label: "Yearly" },
  { value: 2, label: "Half-yearly" },
  { value: 4, label: "Quarterly" },
  { value: 12, label: "Monthly" },
  { value: 365, label: "Daily" },
];

export function FdCalculator() {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("");
  const [compounding, setCompounding] = useState("4");

  const outcome = useOutcome(() => {
    if (!principal.trim() || !rate.trim() || !years.trim()) return null;
    return calculateFd(
      Number(principal),
      Number(rate),
      Number(years),
      Number(compounding)
    );
  });

  const result = outcome.result;
  const report = result
    ? [
        "Fixed deposit estimate",
        `Principal: ${formatMoney(result.principal)}`,
        `Annual interest rate: ${formatNumber(result.annualRate)}%`,
        `Tenure: ${formatNumber(result.years)} years`,
        `Compounding: ${result.compoundingPerYear} times per year`,
        `Maturity amount: ${formatMoney(result.maturity)}`,
        `Interest earned: ${formatMoney(result.interest)}`,
        `Effective annual yield: ${formatNumber(result.effectiveAnnualRate, 3)}%`,
      ].join("\n")
    : "";

  const reset = () => {
    setPrincipal("");
    setRate("");
    setYears("");
    setCompounding("4");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="fd-principal" className={labelClass}>
            Deposit amount (₹)
          </label>
          <input
            id="fd-principal"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="100000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="fd-rate" className={labelClass}>
            Interest rate (% p.a.)
          </label>
          <input
            id="fd-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="7.1"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="fd-years" className={labelClass}>
            Tenure (years)
          </label>
          <input
            id="fd-years"
            type="number"
            min={0}
            max={100}
            step="any"
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="5"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="fd-compounding" className={labelClass}>
            Compounding
          </label>
          <select
            id="fd-compounding"
            value={compounding}
            onChange={(event) => setCompounding(event.target.value)}
            className={selectClass}
          >
            {COMPOUNDING_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!principal && !rate && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a deposit amount, rate and tenure to see the maturity value and effective yield.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Maturity amount" value={formatMoney(result.maturity)} />
            <StatBox label="Interest earned" value={formatMoney(result.interest)} />
            <StatBox
              label="Effective annual yield"
              value={`${formatNumber(result.effectiveAnnualRate, 3)}%`}
            />
            <StatBox label="Principal" value={formatMoney(result.principal)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Assumes interest is reinvested and compounded {COMPOUNDING_OPTIONS.find((o) => o.value === Number(compounding))?.label.toLowerCase()}.
            </span>
            <ResultActions value={report} fileName="fd-estimate.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Compound Interest Calculator                                        */
/* ------------------------------------------------------------------ */

export function CompoundInterestCalculator() {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("");
  const [compounding, setCompounding] = useState("1");

  const outcome = useOutcome(() => {
    if (!principal.trim() || !rate.trim() || !years.trim()) return null;
    return calculateCompoundInterest(
      Number(principal),
      Number(rate),
      Number(years),
      Number(compounding)
    );
  });

  const result = outcome.result;
  const report = result
    ? [
        "Compound interest calculation",
        `Principal: ${formatMoney(result.principal)}`,
        `Annual interest rate: ${formatNumber(result.annualRate)}%`,
        `Time period: ${formatNumber(result.years)} years`,
        `Compounding: ${result.compoundingPerYear} times per year`,
        `Maturity amount: ${formatMoney(result.maturity)}`,
        `Compound interest: ${formatMoney(result.interest)}`,
        `Effective annual rate: ${formatNumber(result.effectiveAnnualRate, 3)}%`,
      ].join("\n")
    : "";

  const reset = () => {
    setPrincipal("");
    setRate("");
    setYears("");
    setCompounding("1");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="compound-principal" className={labelClass}>
            Principal amount (₹)
          </label>
          <input
            id="compound-principal"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="50000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="compound-rate" className={labelClass}>
            Annual interest rate (%)
          </label>
          <input
            id="compound-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="8"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="compound-years" className={labelClass}>
            Time period (years)
          </label>
          <input
            id="compound-years"
            type="number"
            min={0}
            max={100}
            step="any"
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="3"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="compound-frequency" className={labelClass}>
            Compounding frequency
          </label>
          <select
            id="compound-frequency"
            value={compounding}
            onChange={(event) => setCompounding(event.target.value)}
            className={selectClass}
          >
            {COMPOUNDING_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!principal && !rate && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter the principal, rate and time period to calculate compound growth and effective
          yield.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Maturity amount" value={formatMoney(result.maturity)} />
            <StatBox label="Compound interest" value={formatMoney(result.interest)} />
            <StatBox
              label="Effective annual rate"
              value={`${formatNumber(result.effectiveAnnualRate, 3)}%`}
            />
            <StatBox label="Principal" value={formatMoney(result.principal)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Formula: A = P × (1 + r / n)^(n × t).
            </span>
            <ResultActions value={report} fileName="compound-interest.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Simple Interest Calculator                                          */
/* ------------------------------------------------------------------ */

export function SimpleInterestCalculator() {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("");

  const outcome = useOutcome(() => {
    if (!principal.trim() || !rate.trim() || !years.trim()) return null;
    return calculateSimpleInterest(Number(principal), Number(rate), Number(years));
  });

  const result = outcome.result;
  const report = result
    ? [
        "Simple interest calculation",
        `Principal: ${formatMoney(result.principal)}`,
        `Annual interest rate: ${formatNumber(result.annualRate)}%`,
        `Time period: ${formatNumber(result.years)} years`,
        `Simple interest: ${formatMoney(result.interest)}`,
        `Total amount: ${formatMoney(result.total)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setPrincipal("");
    setRate("");
    setYears("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="simple-principal" className={labelClass}>
            Principal amount (₹)
          </label>
          <input
            id="simple-principal"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="20000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="simple-rate" className={labelClass}>
            Annual interest rate (%)
          </label>
          <input
            id="simple-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="6"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="simple-years" className={labelClass}>
            Time period (years)
          </label>
          <input
            id="simple-years"
            type="number"
            min={0}
            max={100}
            step="any"
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="2"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!principal && !rate && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter principal, rate and time in years to calculate simple interest.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Simple interest" value={formatMoney(result.interest)} />
            <StatBox label="Total amount" value={formatMoney(result.total)} />
            <StatBox label="Principal" value={formatMoney(result.principal)} />
            <StatBox
              label="Rate"
              value={`${formatNumber(result.annualRate)}% for ${formatNumber(result.years)} yr`}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Formula: Interest = P × R × T ÷ 100.
            </span>
            <ResultActions value={report} fileName="simple-interest.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CAGR Calculator                                                     */
/* ------------------------------------------------------------------ */

export function CagrCalculator() {
  const [initial, setInitial] = useState("");
  const [finalValue, setFinalValue] = useState("");
  const [years, setYears] = useState("");

  const outcome = useOutcome(() => {
    if (!initial.trim() || !finalValue.trim() || !years.trim()) return null;
    return calculateCagr(Number(initial), Number(finalValue), Number(years));
  });

  const result = outcome.result;
  const report = result
    ? [
        "CAGR calculation",
        `Initial value: ${formatMoney(result.initialValue)}`,
        `Final value: ${formatMoney(result.finalValue)}`,
        `Number of years: ${formatNumber(result.years)}`,
        `CAGR: ${formatNumber(result.cagrPercent, 3)}%`,
        `Absolute gain: ${formatMoney(result.absoluteGain)}`,
        `Growth multiple: ${formatNumber(result.multiple, 3)}×`,
      ].join("\n")
    : "";

  const reset = () => {
    setInitial("");
    setFinalValue("");
    setYears("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="cagr-initial" className={labelClass}>
            Initial value (₹)
          </label>
          <input
            id="cagr-initial"
            type="number"
            min={0}
            step="any"
            value={initial}
            onChange={(event) => setInitial(event.target.value)}
            placeholder="100000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cagr-final" className={labelClass}>
            Final value (₹)
          </label>
          <input
            id="cagr-final"
            type="number"
            min={0}
            step="any"
            value={finalValue}
            onChange={(event) => setFinalValue(event.target.value)}
            placeholder="200000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cagr-years" className={labelClass}>
            Number of years
          </label>
          <input
            id="cagr-years"
            type="number"
            min={0}
            max={100}
            step="any"
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="5"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!initial && !finalValue && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter starting and ending values with the number of years to calculate the compound
          annual growth rate.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox
              label="CAGR"
              value={`${formatNumber(result.cagrPercent, 3)}%`}
              hint="Annualised growth rate"
            />
            <StatBox label="Absolute gain" value={formatMoney(result.absoluteGain)} />
            <StatBox label="Growth multiple" value={`${formatNumber(result.multiple, 3)}×`} />
            <StatBox label="Duration" value={`${formatNumber(result.years)} years`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              CAGR = (Final ÷ Initial)^(1 ÷ years) − 1.
            </span>
            <ResultActions value={report} fileName="cagr-calculation.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Income Tax Calculator (India)                                       */
/* ------------------------------------------------------------------ */

export function IncomeTaxCalculatorIndia() {
  const [income, setIncome] = useState("");
  const [regime, setRegime] = useState<TaxRegime>("new");
  const [salaried, setSalaried] = useState(true);
  const [deductions, setDeductions] = useState("");

  const outcome = useOutcome(() => {
    if (!income.trim()) return null;
    return calculateIncomeTaxIndia({
      grossIncome: Number(income),
      regime,
      salaried,
      deductions: optionalNumber(deductions, 0),
    });
  });

  const result = outcome.result;
  const report = result
    ? [
        "Income tax estimate (India)",
        `Regime: ${result.regime === "new" ? "New regime" : "Old regime"}`,
        `Gross income: ${formatMoney(result.grossIncome)}`,
        `Standard deduction: ${formatMoney(result.standardDeduction)}`,
        `Other deductions: ${formatMoney(result.otherDeductions)}`,
        `Taxable income: ${formatMoney(result.taxableIncome)}`,
        `Tax before rebate: ${formatMoney(result.taxBeforeRebate)}`,
        `Rebate: ${formatMoney(result.rebate)}`,
        `Health & education cess: ${formatMoney(result.cess)}`,
        `Total tax: ${formatMoney(result.totalTax)}`,
        `Effective tax rate: ${formatNumber(result.effectiveRate)}%`,
        `Monthly tax: ${formatMoney(result.monthlyTax)}`,
        `Estimated take-home: ${formatMoney(result.takeHome)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setIncome("");
    setRegime("new");
    setSalaried(true);
    setDeductions("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="tax-income" className={labelClass}>
            Gross annual income (₹)
          </label>
          <input
            id="tax-income"
            type="number"
            min={0}
            step="any"
            value={income}
            onChange={(event) => setIncome(event.target.value)}
            placeholder="1500000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <span className={labelClass}>Tax regime</span>
          <div
            role="group"
            aria-label="Tax regime"
            className="inline-flex w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          >
            {(["new", "old"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={regime === option}
                onClick={() => setRegime(option)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  regime === option
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {option === "new" ? "New regime" : "Old regime"}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tax-deductions" className={labelClass}>
            Deductions under old regime (₹)
          </label>
          <input
            id="tax-deductions"
            type="number"
            min={0}
            step="any"
            value={deductions}
            onChange={(event) => setDeductions(event.target.value)}
            disabled={regime === "new"}
            placeholder={regime === "new" ? "Not applicable in new regime" : "150000"}
            className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-50`}
          />
        </div>
        <div className="flex flex-col justify-end gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={salaried}
              onChange={(event) => setSalaried(event.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            <span>Salaried (apply standard deduction)</span>
          </label>
          <ResetButton onClick={reset} disabled={!income && !deductions} />
        </div>
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter gross annual income to estimate tax under the new or old regime, including slabs,
          rebate and cess.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Total tax" value={formatMoney(result.totalTax)} />
            <StatBox label="Effective tax rate" value={`${formatNumber(result.effectiveRate)}%`} />
            <StatBox label="Monthly tax" value={formatMoney(result.monthlyTax)} />
            <StatBox label="Estimated take-home" value={formatMoney(result.takeHome)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatBox label="Taxable income" value={formatMoney(result.taxableIncome)} />
            <StatBox label="Standard deduction" value={formatMoney(result.standardDeduction)} />
            <StatBox
              label="Other deductions"
              value={formatMoney(result.otherDeductions)}
              hint={regime === "new" ? "Deductions are not used in the new regime" : undefined}
            />
            <StatBox
              label="Rebate"
              value={formatMoney(result.rebate)}
              hint={`Tax before rebate ${formatMoney(result.taxBeforeRebate)} · Cess ${formatMoney(result.cess)}`}
            />
          </div>

          <div className={resultCardClass}>
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Slab breakdown ({result.regime === "new" ? "new" : "old"} regime)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-xs">
                <thead className="text-[var(--text-muted)]">
                  <tr className="border-b border-[var(--border-subtle)]">
                    <th className="py-2 pr-3 font-medium">Income slab</th>
                    <th className="py-2 pr-3 font-medium">Rate</th>
                    <th className="py-2 pr-3 font-medium">Income in slab</th>
                    <th className="py-2 text-right font-medium">Tax</th>
                  </tr>
                </thead>
                <tbody>
                  {result.slabs.map((slab) => (
                    <tr
                      key={slab.label}
                      className="border-b border-[var(--border-subtle)] last:border-0"
                    >
                      <td className="py-2 pr-3 text-[var(--text-primary)]">{slab.label}</td>
                      <td className="py-2 pr-3 font-mono text-[var(--text-secondary)]">
                        {formatNumber(slab.ratePercent)}%
                      </td>
                      <td className="py-2 pr-3 font-mono text-[var(--text-secondary)]">
                        {formatMoney(slab.income)}
                      </td>
                      <td className="py-2 text-right font-mono text-[var(--text-primary)]">
                        {formatMoney(slab.tax)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="max-w-xl text-xs text-[var(--text-muted)]">
              Illustrative estimate using the new-regime slabs (₹4L–₹24L) and old-regime slabs
              with standard deduction, rebate and 4% cess. Surcharge and marginal relief are not
              modelled; confirm with official rules before filing.
            </span>
            <ResultActions value={report} fileName="income-tax-estimate.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profit Margin Calculator                                            */
/* ------------------------------------------------------------------ */

export function ProfitMarginCalculator() {
  const [cost, setCost] = useState("");
  const [selling, setSelling] = useState("");

  const outcome = useOutcome(() => {
    if (!cost.trim() || !selling.trim()) return null;
    return calculateProfitMargin(Number(cost), Number(selling));
  });

  const result = outcome.result;
  const report = result
    ? [
        "Profit margin calculation",
        `Cost price: ${formatMoney(result.costPrice)}`,
        `Selling price: ${formatMoney(result.sellingPrice)}`,
        `${result.isLoss ? "Loss" : "Profit"}: ${formatMoney(Math.abs(result.profit))}`,
        `Gross margin: ${formatNumber(result.marginPercent, 3)}%`,
        `Markup on cost: ${formatNumber(result.markupPercent, 3)}%`,
      ].join("\n")
    : "";

  const reset = () => {
    setCost("");
    setSelling("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="margin-cost" className={labelClass}>
            Cost price (₹)
          </label>
          <input
            id="margin-cost"
            type="number"
            min={0}
            step="any"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
            placeholder="60"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="margin-selling" className={labelClass}>
            Selling price (₹)
          </label>
          <input
            id="margin-selling"
            type="number"
            min={0}
            step="any"
            value={selling}
            onChange={(event) => setSelling(event.target.value)}
            placeholder="100"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!cost && !selling} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a cost price and selling price to see profit or loss, margin percentage and markup.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {result.isLoss ? "Loss" : "Profit"}
              </div>
              <div
                className={`mt-1 break-words font-mono text-base font-semibold ${
                  result.isLoss ? "text-[var(--danger)]" : "text-[var(--success)]"
                }`}
              >
                {formatMoney(Math.abs(result.profit))}
              </div>
            </div>
            <StatBox label="Profit margin" value={`${formatNumber(result.marginPercent, 3)}%`} />
            <StatBox label="Markup on cost" value={`${formatNumber(result.markupPercent, 3)}%`} />
            <StatBox label="Selling price" value={formatMoney(result.sellingPrice)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Margin = profit ÷ selling price. Markup = profit ÷ cost price.
            </span>
            <ResultActions value={report} fileName="profit-margin.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Markup Calculator                                                   */
/* ------------------------------------------------------------------ */

export function MarkupCalculator() {
  const [cost, setCost] = useState("");
  const [markup, setMarkup] = useState("");

  const outcome = useOutcome(() => {
    if (!cost.trim() || !markup.trim()) return null;
    return calculateMarkup(Number(cost), Number(markup));
  });

  const result = outcome.result;
  const report = result
    ? [
        "Markup calculation",
        `Cost price: ${formatMoney(result.costPrice)}`,
        `Markup percentage: ${formatNumber(result.markupPercent)}%`,
        `Selling price: ${formatMoney(result.sellingPrice)}`,
        `Profit: ${formatMoney(result.profit)}`,
        `Profit margin: ${formatNumber(result.marginPercent, 3)}%`,
      ].join("\n")
    : "";

  const reset = () => {
    setCost("");
    setMarkup("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="markup-cost" className={labelClass}>
            Cost price (₹)
          </label>
          <input
            id="markup-cost"
            type="number"
            min={0}
            step="any"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
            placeholder="80"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="markup-percent" className={labelClass}>
            Markup percentage (%)
          </label>
          <input
            id="markup-percent"
            type="number"
            min={0}
            step="any"
            value={markup}
            onChange={(event) => setMarkup(event.target.value)}
            placeholder="25"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!cost && !markup} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a cost price and desired markup to find the selling price and resulting margin.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Selling price" value={formatMoney(result.sellingPrice)} />
            <StatBox label="Profit" value={formatMoney(result.profit)} />
            <StatBox label="Profit margin" value={`${formatNumber(result.marginPercent, 3)}%`} />
            <StatBox label="Markup applied" value={`${formatNumber(result.markupPercent)}%`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Selling price = cost + (cost × markup ÷ 100).
            </span>
            <ResultActions value={report} fileName="markup-calculation.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CGPA to Percentage Calculator                                       */
/* ------------------------------------------------------------------ */

export function CgpaToPercentageCalculator() {
  const [cgpa, setCgpa] = useState("");
  const [multiplier, setMultiplier] = useState("");
  const [maxCgpa, setMaxCgpa] = useState("10");

  const outcome = useOutcome(() => {
    if (!cgpa.trim()) return null;
    return cgpaToPercentage(
      Number(cgpa),
      optionalNumber(multiplier, 9.5),
      Number(maxCgpa)
    );
  });

  const result = outcome.result;
  const report = result
    ? [
        "CGPA to percentage conversion",
        `CGPA: ${formatNumber(result.cgpa, 3)} / ${formatNumber(result.maxCgpa, 2)}`,
        `Multiplier: ${formatNumber(result.multiplier, 3)}`,
        `Percentage: ${formatNumber(result.percentage, 2)}%`,
        `Formula: ${result.formula}`,
      ].join("\n")
    : "";

  const reset = () => {
    setCgpa("");
    setMultiplier("");
    setMaxCgpa("10");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="cgpa-value" className={labelClass}>
            CGPA
          </label>
          <input
            id="cgpa-value"
            type="number"
            min={0}
            step="any"
            value={cgpa}
            onChange={(event) => setCgpa(event.target.value)}
            placeholder="8.2"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cgpa-multiplier" className={labelClass}>
            Multiplier (blank uses 9.5)
          </label>
          <input
            id="cgpa-multiplier"
            type="number"
            min={0}
            step="any"
            value={multiplier}
            onChange={(event) => setMultiplier(event.target.value)}
            placeholder="9.5"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cgpa-max" className={labelClass}>
            Maximum CGPA scale
          </label>
          <select
            id="cgpa-max"
            value={maxCgpa}
            onChange={(event) => setMaxCgpa(event.target.value)}
            className={selectClass}
          >
            <option value="10">10-point scale</option>
            <option value="4">4-point scale</option>
            <option value="5">5-point scale</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!cgpa && !multiplier} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter your CGPA to convert it to a percentage using the common 9.5 multiplier or your
          university&apos;s own factor.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={resultCardClass}>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Percentage
            </div>
            <div className="mt-1 font-mono text-3xl font-semibold text-[var(--accent-primary)]">
              {formatNumber(result.percentage, 2)}%
            </div>
            <div className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
              {result.formula} = {formatNumber(result.percentage, 2)}%
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--accent-soft)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)]"
                style={{ width: `${Math.max(0, Math.min(100, result.percentage))}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Different boards use different multipliers; enter your university&apos;s factor if it
              is not 9.5.
            </span>
            <ResultActions value={report} fileName="cgpa-to-percentage.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RD Calculator                                                       */
/* ------------------------------------------------------------------ */

export function RdCalculator() {
  const [monthly, setMonthly] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("");

  const outcome = useOutcome(() => {
    if (!monthly.trim() || !rate.trim() || !months.trim()) return null;
    return calculateRd(Number(monthly), Number(rate), Number(months));
  });

  const result = outcome.result;
  const report = result
    ? [
        "Recurring deposit estimate",
        `Monthly deposit: ${formatMoney(result.monthlyDeposit)}`,
        `Annual interest rate: ${formatNumber(result.annualRate)}%`,
        `Tenure: ${result.months} months`,
        `Total invested: ${formatMoney(result.invested)}`,
        `Maturity amount: ${formatMoney(result.maturity)}`,
        `Interest earned: ${formatMoney(result.interest)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setMonthly("");
    setRate("");
    setMonths("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="rd-monthly" className={labelClass}>
            Monthly deposit (₹)
          </label>
          <input
            id="rd-monthly"
            type="number"
            min={0}
            step="any"
            value={monthly}
            onChange={(event) => setMonthly(event.target.value)}
            placeholder="4000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rd-rate" className={labelClass}>
            Interest rate (% p.a.)
          </label>
          <input
            id="rd-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="7"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rd-months" className={labelClass}>
            Tenure (months)
          </label>
          <input
            id="rd-months"
            type="number"
            min={1}
            max={600}
            step={1}
            value={months}
            onChange={(event) => setMonths(event.target.value)}
            placeholder="24"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!monthly && !rate && !months} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a monthly deposit, interest rate and whole-month tenure to estimate RD maturity.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Maturity amount" value={formatMoney(result.maturity)} />
            <StatBox label="Total invested" value={formatMoney(result.invested)} />
            <StatBox label="Interest earned" value={formatMoney(result.interest)} />
            <StatBox label="Tenure" value={`${result.months} months`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Uses quarterly compounding equivalent to the bank RD rate; small rounding differences
              are normal.
            </span>
            <ResultActions value={report} fileName="rd-estimate.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lumpsum Calculator                                                  */
/* ------------------------------------------------------------------ */

export function LumpsumCalculator() {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("");

  const outcome = useOutcome(() => {
    if (!principal.trim() || !rate.trim() || !years.trim()) return null;
    return calculateLumpsum(Number(principal), Number(rate), Number(years));
  });

  const result = outcome.result;
  const report = result
    ? [
        "Lumpsum projection",
        `Investment amount: ${formatMoney(result.principal)}`,
        `Expected annual return: ${formatNumber(result.annualRate)}%`,
        `Investment period: ${formatNumber(result.years)} years`,
        `Estimated maturity value: ${formatMoney(result.maturity)}`,
        `Estimated gains: ${formatMoney(result.gains)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setPrincipal("");
    setRate("");
    setYears("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="lumpsum-principal" className={labelClass}>
            Investment amount (₹)
          </label>
          <input
            id="lumpsum-principal"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="100000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="lumpsum-rate" className={labelClass}>
            Expected annual return (%)
          </label>
          <input
            id="lumpsum-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="12"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="lumpsum-years" className={labelClass}>
            Investment period (years)
          </label>
          <input
            id="lumpsum-years"
            type="number"
            min={0}
            max={60}
            step="any"
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="10"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!principal && !rate && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter a one-time investment, expected return and duration to project lumpsum growth.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Estimated maturity value" value={formatMoney(result.maturity)} />
            <StatBox label="Estimated gains" value={formatMoney(result.gains)} />
            <StatBox label="Invested amount" value={formatMoney(result.principal)} />
            <StatBox label="Duration" value={`${formatNumber(result.years)} years`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Assumes annual compounding at a constant expected return. Actual market returns vary.
            </span>
            <ResultActions value={report} fileName="lumpsum-projection.txt" />
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PPF Calculator                                                      */
/* ------------------------------------------------------------------ */

export function PpfCalculator() {
  const [yearly, setYearly] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("");

  const outcome = useOutcome(() => {
    if (!yearly.trim() || !rate.trim() || !years.trim()) return null;
    return calculatePpf(Number(yearly), Number(rate), Number(years));
  });

  const result = outcome.result;
  const report = result
    ? [
        "PPF projection",
        `Yearly deposit: ${formatMoney(result.yearlyDeposit)}`,
        `Interest rate: ${formatNumber(result.annualRate)}%`,
        `Period: ${result.years} years`,
        `Total invested: ${formatMoney(result.invested)}`,
        `Estimated maturity: ${formatMoney(result.maturity)}`,
        `Estimated interest: ${formatMoney(result.interest)}`,
      ].join("\n")
    : "";

  const reset = () => {
    setYearly("");
    setRate("");
    setYears("");
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="ppf-yearly" className={labelClass}>
            Yearly deposit (₹, max 1,50,000)
          </label>
          <input
            id="ppf-yearly"
            type="number"
            min={0}
            max={150000}
            step="any"
            value={yearly}
            onChange={(event) => setYearly(event.target.value)}
            placeholder="150000"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ppf-rate" className={labelClass}>
            Interest rate (% p.a.)
          </label>
          <input
            id="ppf-rate"
            type="number"
            min={0}
            max={30}
            step="any"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="7.1"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ppf-years" className={labelClass}>
            Period (whole years)
          </label>
          <input
            id="ppf-years"
            type="number"
            min={1}
            max={50}
            step={1}
            value={years}
            onChange={(event) => setYears(event.target.value)}
            placeholder="15"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ResetButton onClick={reset} disabled={!yearly && !rate && !years} />
      </div>

      {outcome.error && <ErrorAlert message={outcome.error} />}

      {!result && !outcome.error && (
        <EmptyState>
          Enter your annual PPF contribution, the interest rate and a whole-year period to project
          maturity.
        </EmptyState>
      )}

      {result && (
        <>
          <div className={statGridClass}>
            <StatBox label="Estimated maturity" value={formatMoney(result.maturity)} />
            <StatBox label="Total invested" value={formatMoney(result.invested)} />
            <StatBox label="Estimated interest" value={formatMoney(result.interest)} />
            <StatBox label="Period" value={`${result.years} years`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              Assumes a constant rate and deposits at the start of each financial year. The PPF
              deposit cap is ₹1,50,000 per year.
            </span>
            <ResultActions value={report} fileName="ppf-projection.txt" />
          </div>
        </>
      )}
    </div>
  );
}
