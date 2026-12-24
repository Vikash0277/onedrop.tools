"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  AREA_UNIT_LABELS,
  calculateHomeAffordability,
  calculatePricePerArea,
  calculatePropertyAppreciation,
  calculateRentalYield,
  calculateRentVsBuy,
  calculateStampDuty,
  type AreaUnit,
} from "@/lib/engines/realEstate";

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

function optionalNumber(value: string, fallback: number): number {
  return value.trim() === "" ? fallback : Number(value);
}

function rupees(value: number, decimals = 0): string {
  return `₹${value.toLocaleString("en-IN", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  })}`;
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
/* Rental Yield Calculator                                             */
/* ------------------------------------------------------------------ */

export function RentalYieldCalculator() {
  const [price, setPrice] = useState("");
  const [rent, setRent] = useState("");
  const [expenses, setExpenses] = useState("");
  const [months, setMonths] = useState("12");

  const outcome = useMemo(() => {
    if (!price.trim() || !rent.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateRentalYield({
          propertyPrice: numberValue(price),
          monthlyRent: numberValue(rent),
          annualExpenses: optionalNumber(expenses, 0),
          monthsOccupied: optionalNumber(months, 12),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate rental yield.",
      };
    }
  }, [expenses, months, price, rent]);

  const report = outcome.result
    ? `Property price: ${rupees(Number(price))}\nAnnual rent: ${rupees(outcome.result.annualRent)}\nGross yield: ${fmt(outcome.result.grossYieldPercent)}%\nNet yield: ${fmt(outcome.result.netYieldPercent)}%\nNet annual income: ${rupees(outcome.result.netAnnualIncome)}${outcome.result.paybackYears !== null ? `\nPayback: ${fmt(outcome.result.paybackYears)} years` : ""}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="yield-price" className={labelClass}>Property price (₹)</label>
          <input id="yield-price" type="number" inputMode="decimal" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="yield-rent" className={labelClass}>Monthly rent (₹)</label>
          <input id="yield-rent" type="number" inputMode="decimal" min="0" value={rent} onChange={(e) => setRent(e.target.value)} placeholder="25000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="yield-expenses" className={labelClass}>Annual expenses (₹, optional)</label>
          <input id="yield-expenses" type="number" inputMode="decimal" min="0" value={expenses} onChange={(e) => setExpenses(e.target.value)} placeholder="60000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="yield-months" className={labelClass}>Months occupied per year</label>
          <input id="yield-months" type="number" inputMode="decimal" min="0" max="12" value={months} onChange={(e) => setMonths(e.target.value)} placeholder="12" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the property price and monthly rent to see gross and net rental yield.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Rental yield"
          headline={`${fmt(outcome.result.grossYieldPercent)}% gross`}
          summary={`${fmt(outcome.result.netYieldPercent)}% net after expenses · ${rupees(outcome.result.netAnnualIncome)} net income per year`}
          report={report}
          fileName="rental-yield-result.txt"
        >
          <StatBox label="Annual rent" value={rupees(outcome.result.annualRent)} />
          <StatBox label="Net yield" value={`${fmt(outcome.result.netYieldPercent)}%`} />
          <StatBox label="Net annual income" value={rupees(outcome.result.netAnnualIncome)} />
          <StatBox
            label="Payback period"
            value={outcome.result.paybackYears !== null ? `${fmt(outcome.result.paybackYears)} years` : "Not recovered"}
          />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Price per Square Foot Calculator                                    */
/* ------------------------------------------------------------------ */

export function PricePerSquareFootCalculator() {
  const [price, setPrice] = useState("");
  const [area, setArea] = useState("");
  const [unit, setUnit] = useState<AreaUnit>("sqft");

  const outcome = useMemo(() => {
    if (!price.trim() || !area.trim()) return { result: null, error: null };
    try {
      return {
        result: calculatePricePerArea({
          price: numberValue(price),
          area: numberValue(area),
          unit,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate price per unit area.",
      };
    }
  }, [area, price, unit]);

  const report = outcome.result
    ? `Price: ${rupees(Number(price))}\nArea: ${fmt(outcome.result.areaSqft)} sq ft\nPer sq ft: ${rupees(outcome.result.pricePerSqft, 2)}\nPer sq yd: ${rupees(outcome.result.pricePerSqyd, 2)}\nPer sq m: ${rupees(outcome.result.pricePerSqm, 2)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="pricearea-price" className={labelClass}>Property price (₹)</label>
          <input id="pricearea-price" type="number" inputMode="decimal" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="6000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pricearea-area" className={labelClass}>Area</label>
          <input id="pricearea-area" type="number" inputMode="decimal" min="0.01" value={area} onChange={(e) => setArea(e.target.value)} placeholder="1500" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pricearea-unit" className={labelClass}>Area unit</label>
          <select id="pricearea-unit" value={unit} onChange={(e) => setUnit(e.target.value as AreaUnit)} className={selectClass}>
            {(Object.keys(AREA_UNIT_LABELS) as AreaUnit[]).map((key) => (
              <option key={key} value={key}>{AREA_UNIT_LABELS[key]}</option>
            ))}
          </select>
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the total price and built-up area to compare rates per square foot, yard and metre.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Price per unit area"
          headline={`${rupees(outcome.result.pricePerSqft, 2)} / sq ft`}
          summary={`${fmt(outcome.result.areaSqft)} sq ft total area (${fmt(Number(area))} ${AREA_UNIT_LABELS[unit].toLowerCase()})`}
          report={report}
          fileName="price-per-square-foot.txt"
        >
          <StatBox label="Per square foot" value={rupees(outcome.result.pricePerSqft, 2)} />
          <StatBox label="Per square yard" value={rupees(outcome.result.pricePerSqyd, 2)} />
          <StatBox label="Per square metre" value={rupees(outcome.result.pricePerSqm, 2)} />
          <StatBox label="Total area" value={`${fmt(outcome.result.areaSqft)} sq ft`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rent vs Buy Calculator                                              */
/* ------------------------------------------------------------------ */

export function RentVsBuyCalculator() {
  const [rent, setRent] = useState("");
  const [rentIncrease, setRentIncrease] = useState("");
  const [homePrice, setHomePrice] = useState("");
  const [downPayment, setDownPayment] = useState("");
  const [rate, setRate] = useState("");
  const [tenure, setTenure] = useState("");
  const [horizon, setHorizon] = useState("");
  const [appreciation, setAppreciation] = useState("");
  const [maintenance, setMaintenance] = useState("");

  const outcome = useMemo(() => {
    if (
      !rent.trim() ||
      !homePrice.trim() ||
      !downPayment.trim() ||
      !rate.trim() ||
      !tenure.trim() ||
      !horizon.trim()
    ) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateRentVsBuy({
          monthlyRent: numberValue(rent),
          annualRentIncreasePercent: optionalNumber(rentIncrease, 0),
          homePrice: numberValue(homePrice),
          downPayment: numberValue(downPayment),
          annualInterestRate: numberValue(rate),
          tenureYears: numberValue(tenure),
          horizonYears: numberValue(horizon),
          annualAppreciationPercent: optionalNumber(appreciation, 0),
          annualMaintenancePercent: optionalNumber(maintenance, 0),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not compare renting and buying.",
      };
    }
  }, [appreciation, downPayment, homePrice, horizon, maintenance, rate, rent, rentIncrease, tenure]);

  const report = outcome.result
    ? `Comparison period: ${outcome.result.horizonYears} years\nTotal rent paid: ${rupees(outcome.result.totalRentPaid)}\nNet cost of buying: ${rupees(outcome.result.netBuyCost)}\nCheaper option: ${outcome.result.cheaperOption} by ${rupees(outcome.result.difference)}\nEstimated home value: ${rupees(outcome.result.estimatedHomeValue)}\nRemaining loan: ${rupees(outcome.result.remainingLoan)}`
    : "";

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        A simplified comparison. Buying costs include the down payment, EMIs paid during the period and maintenance, minus the estimated sale value after repaying the remaining loan. It excludes taxes, registration, brokerage and renters&apos; insurance.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-rent" className={labelClass}>Monthly rent (₹)</label>
          <input id="rentbuy-rent" type="number" inputMode="decimal" min="0" value={rent} onChange={(e) => setRent(e.target.value)} placeholder="25000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-increase" className={labelClass}>Annual rent increase (%, optional)</label>
          <input id="rentbuy-increase" type="number" inputMode="decimal" value={rentIncrease} onChange={(e) => setRentIncrease(e.target.value)} placeholder="5" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-price" className={labelClass}>Home price (₹)</label>
          <input id="rentbuy-price" type="number" inputMode="decimal" min="1" value={homePrice} onChange={(e) => setHomePrice(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-down" className={labelClass}>Down payment (₹)</label>
          <input id="rentbuy-down" type="number" inputMode="decimal" min="0" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} placeholder="1000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-rate" className={labelClass}>Loan interest rate (%)</label>
          <input id="rentbuy-rate" type="number" inputMode="decimal" min="0" max="30" step="0.05" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="8.5" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-tenure" className={labelClass}>Loan tenure (years)</label>
          <input id="rentbuy-tenure" type="number" inputMode="decimal" min="1" max="40" value={tenure} onChange={(e) => setTenure(e.target.value)} placeholder="20" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-horizon" className={labelClass}>Compare over (years)</label>
          <input id="rentbuy-horizon" type="number" inputMode="numeric" min="1" max="50" value={horizon} onChange={(e) => setHorizon(e.target.value)} placeholder="10" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-appreciation" className={labelClass}>Annual home appreciation (%, optional)</label>
          <input id="rentbuy-appreciation" type="number" inputMode="decimal" value={appreciation} onChange={(e) => setAppreciation(e.target.value)} placeholder="6" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rentbuy-maintenance" className={labelClass}>Annual maintenance (%, optional)</label>
          <input id="rentbuy-maintenance" type="number" inputMode="decimal" min="0" value={maintenance} onChange={(e) => setMaintenance(e.target.value)} placeholder="1" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Fill in rent, home price, down payment, loan terms and a comparison period to estimate which option costs less.</p>
      )}
      {outcome.result && (
        <ResultCard
          title={`Rent vs buy over ${outcome.result.horizonYears} years`}
          headline={`${outcome.result.cheaperOption === "rent" ? "Renting" : "Buying"} costs less`}
          summary={`By about ${rupees(outcome.result.difference)} over ${outcome.result.horizonYears} years under these assumptions.`}
          report={report}
          fileName="rent-vs-buy-result.txt"
        >
          <StatBox label="Total rent paid" value={rupees(outcome.result.totalRentPaid)} />
          <StatBox label="Net cost of buying" value={rupees(outcome.result.netBuyCost)} />
          <StatBox label="Total EMIs paid" value={rupees(outcome.result.totalEmiPaid)} />
          <StatBox label="Maintenance paid" value={rupees(outcome.result.maintenancePaid)} />
          <StatBox label="Estimated home value" value={rupees(outcome.result.estimatedHomeValue)} />
          <StatBox label="Remaining loan balance" value={rupees(outcome.result.remainingLoan)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Home Affordability Calculator                                       */
/* ------------------------------------------------------------------ */

export function HomeAffordabilityCalculator() {
  const [income, setIncome] = useState("");
  const [debts, setDebts] = useState("");
  const [downPayment, setDownPayment] = useState("");
  const [rate, setRate] = useState("");
  const [tenure, setTenure] = useState("");
  const [foir, setFoir] = useState("40");

  const outcome = useMemo(() => {
    if (
      !income.trim() ||
      !downPayment.trim() ||
      !rate.trim() ||
      !tenure.trim()
    ) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateHomeAffordability({
          monthlyIncome: numberValue(income),
          monthlyDebts: optionalNumber(debts, 0),
          downPayment: numberValue(downPayment),
          annualInterestRate: numberValue(rate),
          tenureYears: numberValue(tenure),
          foirPercent: optionalNumber(foir, 40),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate affordability.",
      };
    }
  }, [debts, downPayment, foir, income, rate, tenure]);

  const report = outcome.result
    ? `Affordable monthly EMI: ${rupees(outcome.result.maxMonthlyEmi)}\nMaximum loan: ${rupees(outcome.result.maxLoanAmount)}\nMaximum property price: ${rupees(outcome.result.maxPropertyPrice)}\nDown payment share: ${fmt(outcome.result.downPaymentPercent)}%`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="afford-income" className={labelClass}>Net monthly income (₹)</label>
          <input id="afford-income" type="number" inputMode="decimal" min="1" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="100000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="afford-debts" className={labelClass}>Existing monthly EMIs (₹, optional)</label>
          <input id="afford-debts" type="number" inputMode="decimal" min="0" value={debts} onChange={(e) => setDebts(e.target.value)} placeholder="10000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="afford-down" className={labelClass}>Down payment available (₹)</label>
          <input id="afford-down" type="number" inputMode="decimal" min="0" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} placeholder="1000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="afford-rate" className={labelClass}>Expected interest rate (%)</label>
          <input id="afford-rate" type="number" inputMode="decimal" min="0" max="30" step="0.05" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="8.5" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="afford-tenure" className={labelClass}>Loan tenure (years)</label>
          <input id="afford-tenure" type="number" inputMode="decimal" min="1" max="40" value={tenure} onChange={(e) => setTenure(e.target.value)} placeholder="20" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="afford-foir" className={labelClass}>FOIR limit (%)</label>
          <input id="afford-foir" type="number" inputMode="decimal" min="10" max="70" value={foir} onChange={(e) => setFoir(e.target.value)} placeholder="40" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter income, down payment and loan terms to estimate a comfortable property budget using your FOIR limit.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Estimated property budget"
          headline={rupees(outcome.result.maxPropertyPrice)}
          summary={`Maximum loan ${rupees(outcome.result.maxLoanAmount)} · EMI capped at ${rupees(outcome.result.maxMonthlyEmi)}/month`}
          report={report}
          fileName="home-affordability-result.txt"
        >
          <StatBox label="Maximum EMI" value={rupees(outcome.result.maxMonthlyEmi)} />
          <StatBox label="Maximum loan" value={rupees(outcome.result.maxLoanAmount)} />
          <StatBox label="Maximum property price" value={rupees(outcome.result.maxPropertyPrice)} />
          <StatBox label="Down payment share" value={`${fmt(outcome.result.downPaymentPercent)}%`} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Property Appreciation Calculator                                    */
/* ------------------------------------------------------------------ */

export function PropertyAppreciationCalculator() {
  const [value, setValue] = useState("");
  const [rate, setRate] = useState("");
  const [years, setYears] = useState("");
  const [inflation, setInflation] = useState("");

  const outcome = useMemo(() => {
    if (!value.trim() || !rate.trim() || !years.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculatePropertyAppreciation({
          currentValue: numberValue(value),
          annualRatePercent: numberValue(rate),
          years: numberValue(years),
          inflationPercent: inflation.trim() ? numberValue(inflation) : undefined,
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate appreciation.",
      };
    }
  }, [inflation, rate, value, years]);

  const report = outcome.result
    ? `Current value: ${rupees(Number(value))}\nFuture value: ${rupees(outcome.result.futureValue)}\nTotal gain: ${rupees(outcome.result.totalGain)}\nGain: ${fmt(outcome.result.gainPercent)}%${outcome.result.realValue !== null ? `\nInflation-adjusted value: ${rupees(outcome.result.realValue)}` : ""}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="appr-value" className={labelClass}>Current property value (₹)</label>
          <input id="appr-value" type="number" inputMode="decimal" min="1" value={value} onChange={(e) => setValue(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="appr-rate" className={labelClass}>Expected annual growth (%)</label>
          <input id="appr-rate" type="number" inputMode="decimal" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="8" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="appr-years" className={labelClass}>Years to project</label>
          <input id="appr-years" type="number" inputMode="decimal" min="0.5" max="60" value={years} onChange={(e) => setYears(e.target.value)} placeholder="10" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="appr-inflation" className={labelClass}>Inflation rate (%, optional)</label>
          <input id="appr-inflation" type="number" inputMode="decimal" min="0" max="30" value={inflation} onChange={(e) => setInflation(e.target.value)} placeholder="5" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the current value, expected annual growth and number of years to project future value.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Projected property value"
          headline={rupees(outcome.result.futureValue)}
          summary={`${rupees(outcome.result.totalGain)} estimated gain (${fmt(outcome.result.gainPercent)}%) over ${years} years`}
          report={report}
          fileName="property-appreciation.txt"
        >
          <StatBox label="Total gain" value={rupees(outcome.result.totalGain)} />
          <StatBox label="Gain percentage" value={`${fmt(outcome.result.gainPercent)}%`} />
          {outcome.result.realValue !== null && (
            <StatBox label="Inflation-adjusted value" value={rupees(outcome.result.realValue)} />
          )}
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stamp Duty Calculator                                               */
/* ------------------------------------------------------------------ */

export function StampDutyCalculator() {
  const [value, setValue] = useState("");
  const [dutyRate, setDutyRate] = useState("");
  const [regRate, setRegRate] = useState("");
  const [surchargeRate, setSurchargeRate] = useState("");
  const [otherCharges, setOtherCharges] = useState("");

  const outcome = useMemo(() => {
    if (!value.trim() || !dutyRate.trim() || !regRate.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateStampDuty({
          propertyValue: numberValue(value),
          stampDutyPercent: numberValue(dutyRate),
          registrationPercent: numberValue(regRate),
          surchargePercent: optionalNumber(surchargeRate, 0),
          otherCharges: optionalNumber(otherCharges, 0),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate stamp duty.",
      };
    }
  }, [dutyRate, otherCharges, regRate, surchargeRate, value]);

  const report = outcome.result
    ? `Property value: ${rupees(Number(value))}\nStamp duty: ${rupees(outcome.result.stampDuty)}\nRegistration fee: ${rupees(outcome.result.registrationFee)}\nSurcharge: ${rupees(outcome.result.surcharge)}\nOther charges: ${rupees(outcome.result.otherCharges)}\nTotal charges: ${rupees(outcome.result.totalCharges)}\nTotal cost: ${rupees(outcome.result.totalCost)}`
    : "";

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Stamp duty and registration rates vary by state, property type and buyer category. Enter the rates that apply to your transaction.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="stamp-value" className={labelClass}>Property value (₹)</label>
          <input id="stamp-value" type="number" inputMode="decimal" min="1" value={value} onChange={(e) => setValue(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="stamp-duty" className={labelClass}>Stamp duty rate (%)</label>
          <input id="stamp-duty" type="number" inputMode="decimal" min="0" max="30" step="0.1" value={dutyRate} onChange={(e) => setDutyRate(e.target.value)} placeholder="6" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="stamp-reg" className={labelClass}>Registration rate (%)</label>
          <input id="stamp-reg" type="number" inputMode="decimal" min="0" max="30" step="0.1" value={regRate} onChange={(e) => setRegRate(e.target.value)} placeholder="1" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="stamp-surcharge" className={labelClass}>Surcharge (%, optional)</label>
          <input id="stamp-surcharge" type="number" inputMode="decimal" min="0" max="30" value={surchargeRate} onChange={(e) => setSurchargeRate(e.target.value)} placeholder="0" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="stamp-other" className={labelClass}>Other charges (₹, optional)</label>
          <input id="stamp-other" type="number" inputMode="decimal" min="0" value={otherCharges} onChange={(e) => setOtherCharges(e.target.value)} placeholder="50000" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the property value and applicable rates to estimate stamp duty, registration and total acquisition cost.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Total acquisition cost"
          headline={rupees(outcome.result.totalCost)}
          summary={`${rupees(outcome.result.totalCharges)} in duties, registration and other charges`}
          report={report}
          fileName="stamp-duty-result.txt"
        >
          <StatBox label="Stamp duty" value={rupees(outcome.result.stampDuty)} />
          <StatBox label="Registration fee" value={rupees(outcome.result.registrationFee)} />
          <StatBox label="Surcharge" value={rupees(outcome.result.surcharge)} />
          <StatBox label="Other charges" value={rupees(outcome.result.otherCharges)} />
        </ResultCard>
      )}
    </div>
  );
}
