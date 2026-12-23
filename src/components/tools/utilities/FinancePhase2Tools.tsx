"use client";

import { useMemo, useState } from "react";
import {
  TDS_SECTIONS,
  calculateBreakEven,
  calculateGratuity,
  calculateHraExemption,
  calculateInHandSalaryIndia,
  calculateInflation,
  calculateMortgage,
  calculateTds,
} from "@/lib/engines/phase2Batch3";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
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

function fmt(n: number): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function MortgageCalculator() {
  const [homePrice, setHomePrice] = useState("450000");
  const [downPayment, setDownPayment] = useState("90000");
  const [rate, setRate] = useState("6.5");
  const [years, setYears] = useState("30");
  const [tax, setTax] = useState("3600");
  const [insurance, setInsurance] = useState("1200");

  const { res, error } = useMemo(() => {
    try {
      return {
        res: calculateMortgage({
          homePrice: Number(homePrice),
          downPayment: Number(downPayment),
          annualRate: Number(rate),
          years: Number(years),
          annualPropertyTax: Number(tax) || 0,
          annualInsurance: Number(insurance) || 0,
        }),
        error: null,
      };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [homePrice, downPayment, rate, years, tax, insurance]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="mort-price" className={labelClass}>Home price</label><input id="mort-price" type="number" value={homePrice} onChange={(e) => setHomePrice(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="mort-down" className={labelClass}>Down payment</label><input id="mort-down" type="number" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="mort-rate" className={labelClass}>Interest rate (% p.a.)</label><input id="mort-rate" type="number" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="mort-yrs" className={labelClass}>Loan term (years)</label><input id="mort-yrs" type="number" value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="mort-tax" className={labelClass}>Annual property tax</label><input id="mort-tax" type="number" value={tax} onChange={(e) => setTax(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="mort-ins" className={labelClass}>Annual home insurance</label><input id="mort-ins" type="number" value={insurance} onChange={(e) => setInsurance(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className={cardClass}><p className={labelClass}>Total monthly payment</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{fmt(res.totalMonthlyPayment)}</p></div>
          <div className={cardClass}><p className={labelClass}>Principal & interest</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{fmt(res.monthlyPrincipalInterest)}</p></div>
          <div className={cardClass}><p className={labelClass}>Loan amount</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{fmt(res.loanAmount)}</p></div>
          <div className={cardClass}><p className={labelClass}>Total interest</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">{fmt(res.totalInterest)}</p></div>
        </div>
      )}
    </div>
  );
}

export function InflationCalculator() {
  const [amount, setAmount] = useState("100000");
  const [rate, setRate] = useState("6");
  const [years, setYears] = useState("10");

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateInflation(Number(amount), Number(rate), Number(years)), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [amount, rate, years]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="inf-amt" className={labelClass}>Current amount</label><input id="inf-amt" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="inf-rate" className={labelClass}>Annual inflation (%)</label><input id="inf-rate" type="number" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="inf-yrs" className={labelClass}>Years</label><input id="inf-yrs" type="number" value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cardClass}><p className={labelClass}>Future equivalent cost</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(res.futureCost)}</p></div>
          <div className={cardClass}><p className={labelClass}>Purchasing power in today&apos;s money</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(res.purchasingPower)}</p></div>
        </div>
      )}
    </div>
  );
}

export function HraCalculator() {
  const [basic, setBasic] = useState("50000");
  const [hra, setHra] = useState("25000");
  const [rent, setRent] = useState("22000");
  const [isMetro, setIsMetro] = useState(true);

  const { res, error } = useMemo(() => {
    try {
      return {
        res: calculateHraExemption({
          basicSalaryMonthly: Number(basic),
          hraReceivedMonthly: Number(hra),
          rentPaidMonthly: Number(rent),
          isMetro,
        }),
        error: null,
      };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [basic, hra, rent, isMetro]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="hra-basic" className={labelClass}>Monthly Basic + DA (₹)</label><input id="hra-basic" type="number" value={basic} onChange={(e) => setBasic(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="hra-rec" className={labelClass}>Monthly HRA received (₹)</label><input id="hra-rec" type="number" value={hra} onChange={(e) => setHra(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="hra-rent" className={labelClass}>Monthly rent paid (₹)</label><input id="hra-rent" type="number" value={rent} onChange={(e) => setRent(e.target.value)} className={inputClass} /></div>
      </div>
      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <input type="checkbox" checked={isMetro} onChange={(e) => setIsMetro(e.target.checked)} />
        <span>Metro city (Delhi, Mumbai, Kolkata or Chennai — 50% limit)</span>
      </label>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Exempt HRA (monthly)</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">₹{fmt(res.exemptMonthly)}</p></div>
          <div className={cardClass}><p className={labelClass}>Taxable HRA (monthly)</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">₹{fmt(res.taxableMonthly)}</p></div>
          <div className={cardClass}><p className={labelClass}>Annual HRA exemption</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">₹{fmt(res.exemptAnnual)}</p></div>
        </div>
      )}
    </div>
  );
}

export function GratuityCalculator() {
  const [wage, setWage] = useState("60000");
  const [years, setYears] = useState("6");
  const [covered, setCovered] = useState(true);

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateGratuity(Number(wage), Number(years), covered), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [wage, years, covered]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="grat-wage" className={labelClass}>Last drawn Basic + DA (₹/month)</label><input id="grat-wage" type="number" value={wage} onChange={(e) => setWage(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="grat-yrs" className={labelClass}>Completed years of service</label><input id="grat-yrs" type="number" step="0.5" value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} /></div>
      </div>
      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <input type="checkbox" checked={covered} onChange={(e) => setCovered(e.target.checked)} />
        <span>Covered under Payment of Gratuity Act (15/26 formula)</span>
      </label>
      {res && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={cardClass}><p className={labelClass}>Estimated gratuity</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">₹{fmt(res.gratuity)}</p></div>
          <div className={cardClass}><p className={labelClass}>Counted service years</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.roundedYears} yrs</p></div>
        </div>
      )}
    </div>
  );
}

export function SalaryCalculatorIndia() {
  const [ctc, setCtc] = useState("1200000");
  const [pf, setPf] = useState("1800");
  const [pt, setPt] = useState("200");
  const [regime, setRegime] = useState<"new" | "old">("new");

  const { res, error } = useMemo(() => {
    try {
      return {
        res: calculateInHandSalaryIndia({
          annualCtc: Number(ctc),
          employeePfMonthly: Number(pf) || 0,
          professionalTaxMonthly: Number(pt) || 0,
          regime,
        }),
        error: null,
      };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [ctc, pf, pt, regime]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="space-y-1.5"><label htmlFor="sal-ctc" className={labelClass}>Annual CTC (₹)</label><input id="sal-ctc" type="number" value={ctc} onChange={(e) => setCtc(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="sal-pf" className={labelClass}>Monthly EPF (₹)</label><input id="sal-pf" type="number" value={pf} onChange={(e) => setPf(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="sal-pt" className={labelClass}>Monthly Prof. Tax (₹)</label><input id="sal-pt" type="number" value={pt} onChange={(e) => setPt(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5">
          <label htmlFor="sal-reg" className={labelClass}>Tax regime</label>
          <select id="sal-reg" value={regime} onChange={(e) => setRegime(e.target.value as "new" | "old")} className={selectClass}>
            <option value="new">New Regime (FY 25-26)</option>
            <option value="old">Old Regime</option>
          </select>
        </div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-4">
          <div className={cardClass}><p className={labelClass}>Monthly in-hand</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">₹{fmt(res.inHandMonthly)}</p></div>
          <div className={cardClass}><p className={labelClass}>Gross monthly</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">₹{fmt(res.grossMonthly)}</p></div>
          <div className={cardClass}><p className={labelClass}>Monthly income tax</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">₹{fmt(res.monthlyIncomeTax)}</p></div>
          <div className={cardClass}><p className={labelClass}>Annual take-home</p><p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)]">₹{fmt(res.inHandAnnual)}</p></div>
        </div>
      )}
    </div>
  );
}

export function TdsCalculator() {
  const [amount, setAmount] = useState("100000");
  const [section, setSection] = useState<keyof typeof TDS_SECTIONS>("194J_prof");
  const [panAvailable, setPanAvailable] = useState(true);

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateTds(Number(amount), TDS_SECTIONS[section].rate, panAvailable), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid amount." };
    }
  }, [amount, section, panAvailable]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="tds-amt" className={labelClass}>Payment amount (₹)</label><input id="tds-amt" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5">
          <label htmlFor="tds-sec" className={labelClass}>TDS section</label>
          <select id="tds-sec" value={section} onChange={(e) => setSection(e.target.value as keyof typeof TDS_SECTIONS)} className={selectClass}>
            {Object.entries(TDS_SECTIONS).map(([key, item]) => (
              <option key={key} value={key}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <input type="checkbox" checked={panAvailable} onChange={(e) => setPanAvailable(e.target.checked)} />
        <span>Recipient PAN available (otherwise 20% higher TDS applies)</span>
      </label>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>TDS deducted ({res.effectiveRate}%)</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">₹{fmt(res.tdsAmount)}</p></div>
          <div className={cardClass}><p className={labelClass}>Net payable</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">₹{fmt(res.netPayable)}</p></div>
          <div className={cardClass}><p className={labelClass}>Effective rate</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{res.effectiveRate}%</p></div>
        </div>
      )}
    </div>
  );
}

export function BreakEvenCalculator() {
  const [fixedCosts, setFixedCosts] = useState("50000");
  const [unitPrice, setUnitPrice] = useState("100");
  const [variableCost, setVariableCost] = useState("60");

  const { res, error } = useMemo(() => {
    try {
      return { res: calculateBreakEven(Number(fixedCosts), Number(unitPrice), Number(variableCost)), error: null };
    } catch (err) {
      return { res: null, error: err instanceof Error ? err.message : "Invalid inputs." };
    }
  }, [fixedCosts, unitPrice, variableCost]);

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="be-fix" className={labelClass}>Fixed costs</label><input id="be-fix" type="number" value={fixedCosts} onChange={(e) => setFixedCosts(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="be-price" className={labelClass}>Selling price per unit</label><input id="be-price" type="number" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="be-var" className={labelClass}>Variable cost per unit</label><input id="be-var" type="number" value={variableCost} onChange={(e) => setVariableCost(e.target.value)} className={inputClass} /></div>
      </div>
      {res && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={cardClass}><p className={labelClass}>Break-even units</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(res.breakEvenUnits)}</p></div>
          <div className={cardClass}><p className={labelClass}>Break-even revenue</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(res.breakEvenRevenue)}</p></div>
          <div className={cardClass}><p className={labelClass}>Contribution margin / unit</p><p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">{fmt(res.contributionMargin)}</p></div>
        </div>
      )}
    </div>
  );
}
