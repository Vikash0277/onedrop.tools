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
  rupees,
} from "@/components/tools/Phase5Ui";
import {
  calculateCapRate,
  calculateCashOnCashReturn,
  calculateDownPayment,
  calculateHomeEquity,
  calculateLoanToValue,
  calculateRealEstateCommission,
} from "@/lib/engines/realEstatePhase2";

function optionalNumber(value: string, fallback: number): number {
  return value.trim() === "" ? fallback : Number(value);
}

/* ------------------------------------------------------------------ */
/* Cap Rate Calculator                                                 */
/* ------------------------------------------------------------------ */

export function CapRateCalculator() {
  const [price, setPrice] = useState("");
  const [income, setIncome] = useState("");
  const [expenses, setExpenses] = useState("");

  const outcome = useMemo(() => {
    if (!price.trim() || !income.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateCapRate({
          propertyPrice: numberValue(price),
          grossAnnualIncome: numberValue(income),
          annualOperatingExpenses: optionalNumber(expenses, 0),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the cap rate.",
      };
    }
  }, [expenses, income, price]);

  const report = outcome.result
    ? `Property price: ${rupees(numberValue(price))}\nGross annual income: ${rupees(numberValue(income))}\nOperating expenses: ${rupees(optionalNumber(expenses, 0))}\nNet operating income: ${rupees(outcome.result.netOperatingIncome)}\nCap rate: ${fmt(outcome.result.capRatePercent)}%\nExpense ratio: ${fmt(outcome.result.expenseRatioPercent)}%`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="cap-price" className={labelClass}>Property price (₹)</label>
          <input id="cap-price" type="number" inputMode="decimal" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cap-income" className={labelClass}>Gross annual income (₹)</label>
          <input id="cap-income" type="number" inputMode="decimal" min="1" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="360000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cap-expenses" className={labelClass}>Operating expenses (₹/year)</label>
          <input id="cap-expenses" type="number" inputMode="decimal" min="0" value={expenses} onChange={(e) => setExpenses(e.target.value)} placeholder="60000" className={inputClass} />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Operating expenses include taxes, insurance, maintenance and management, but not mortgage interest or principal. Leave expenses blank to treat them as zero.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the property price and gross annual income to see net operating income and cap rate.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Capitalization rate"
          headline={`${fmt(outcome.result.capRatePercent)}% cap rate`}
          summary={`Net operating income ${rupees(outcome.result.netOperatingIncome)} per year · expense ratio ${fmt(outcome.result.expenseRatioPercent)}%`}
          report={report}
          fileName="cap-rate.txt"
        >
          <StatBox label="Net operating income" value={rupees(outcome.result.netOperatingIncome)} />
          <StatBox label="Cap rate" value={`${fmt(outcome.result.capRatePercent)}%`} />
          <StatBox label="Expense ratio" value={`${fmt(outcome.result.expenseRatioPercent)}%`} />
          <StatBox label="Annual expenses" value={rupees(optionalNumber(expenses, 0))} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cash on Cash Return Calculator                                      */
/* ------------------------------------------------------------------ */

export function CashOnCashReturnCalculator() {
  const [cashFlow, setCashFlow] = useState("");
  const [invested, setInvested] = useState("");

  const outcome = useMemo(() => {
    if (!cashFlow.trim() || !invested.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateCashOnCashReturn({
          annualCashFlow: numberValue(cashFlow),
          totalCashInvested: numberValue(invested),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate cash-on-cash return.",
      };
    }
  }, [cashFlow, invested]);

  const report = outcome.result
    ? `Annual pre-tax cash flow: ${rupees(outcome.result.annualCashFlow)}\nTotal cash invested: ${rupees(outcome.result.totalCashInvested)}\nCash-on-cash return: ${fmt(outcome.result.cashOnCashPercent)}%`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="coc-cashflow" className={labelClass}>Annual pre-tax cash flow (₹)</label>
          <input id="coc-cashflow" type="number" inputMode="decimal" value={cashFlow} onChange={(e) => setCashFlow(e.target.value)} placeholder="120000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="coc-invested" className={labelClass}>Total cash invested (₹)</label>
          <input id="coc-invested" type="number" inputMode="decimal" min="1" value={invested} onChange={(e) => setInvested(e.target.value)} placeholder="1500000" className={inputClass} />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Cash invested usually includes the down payment, closing costs and initial repairs. Cash flow is rental income minus operating expenses and mortgage payments; a negative value is allowed.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the annual cash flow and total cash invested to measure the cash-on-cash return.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Cash-on-cash return"
          headline={`${fmt(outcome.result.cashOnCashPercent)}%`}
          summary={`${rupees(outcome.result.annualCashFlow)} annual cash flow on ${rupees(outcome.result.totalCashInvested)} invested`}
          report={report}
          fileName="cash-on-cash-return.txt"
        >
          <StatBox label="Cash-on-cash return" value={`${fmt(outcome.result.cashOnCashPercent)}%`} />
          <StatBox label="Annual cash flow" value={rupees(outcome.result.annualCashFlow)} />
          <StatBox label="Cash invested" value={rupees(outcome.result.totalCashInvested)} />
          <StatBox label="Monthly cash flow" value={rupees(outcome.result.annualCashFlow / 12)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Down Payment Calculator                                             */
/* ------------------------------------------------------------------ */

export function DownPaymentCalculator() {
  const [price, setPrice] = useState("");
  const [percent, setPercent] = useState("20");
  const [rate, setRate] = useState("8.5");
  const [years, setYears] = useState("20");

  const outcome = useMemo(() => {
    if (!price.trim() || !percent.trim() || !rate.trim() || !years.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateDownPayment({
          homePrice: numberValue(price),
          downPaymentPercent: numberValue(percent),
          annualInterestRate: numberValue(rate),
          tenureYears: numberValue(years),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the down payment.",
      };
    }
  }, [percent, price, rate, years]);

  const report = outcome.result
    ? `Home price: ${rupees(numberValue(price))}\nDown payment (${fmt(numberValue(percent), 2)}%): ${rupees(outcome.result.downPayment)}\nLoan amount: ${rupees(outcome.result.loanAmount)}\nMonthly EMI: ${rupees(outcome.result.monthlyEmi)}\nTotal interest: ${rupees(outcome.result.totalInterest)}\nTotal payment: ${rupees(outcome.result.totalPayment)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="downprice-price" className={labelClass}>Home price (₹)</label>
          <input id="downprice-price" type="number" inputMode="decimal" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="downprice-percent" className={labelClass}>Down payment (%)</label>
          <input id="downprice-percent" type="number" inputMode="decimal" min="0" max="100" step="0.5" value={percent} onChange={(e) => setPercent(e.target.value)} placeholder="20" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="downprice-rate" className={labelClass}>Interest rate (% p.a.)</label>
          <input id="downprice-rate" type="number" inputMode="decimal" min="0" max="30" step="0.05" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="8.5" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="downprice-years" className={labelClass}>Loan tenure (years)</label>
          <input id="downprice-years" type="number" inputMode="decimal" min="1" max="40" step="0.5" value={years} onChange={(e) => setYears(e.target.value)} placeholder="20" className={inputClass} />
        </div>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter a home price to see the down payment, loan amount and monthly EMI.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Down payment and home loan"
          headline={`${rupees(outcome.result.downPayment)} down payment`}
          summary={`${rupees(outcome.result.loanAmount)} loan · ${rupees(outcome.result.monthlyEmi)} monthly EMI · ${rupees(outcome.result.totalInterest)} total interest`}
          report={report}
          fileName="down-payment.txt"
        >
          <StatBox label="Down payment" value={rupees(outcome.result.downPayment)} />
          <StatBox label="Loan amount" value={rupees(outcome.result.loanAmount)} />
          <StatBox label="Monthly EMI" value={rupees(outcome.result.monthlyEmi)} />
          <StatBox label="Total interest" value={rupees(outcome.result.totalInterest)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Home Equity Calculator                                              */
/* ------------------------------------------------------------------ */

export function HomeEquityCalculator() {
  const [value, setValue] = useState("");
  const [balance, setBalance] = useState("");

  const outcome = useMemo(() => {
    if (!value.trim() || !balance.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateHomeEquity({
          homeValue: numberValue(value),
          mortgageBalance: numberValue(balance),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate home equity.",
      };
    }
  }, [balance, value]);

  const report = outcome.result
    ? `Home value: ${rupees(numberValue(value))}\nMortgage balance: ${rupees(numberValue(balance))}\nHome equity: ${rupees(outcome.result.equity)}\nEquity share: ${fmt(outcome.result.equityPercent)}%\nLoan-to-value: ${fmt(outcome.result.loanToValuePercent)}%\nBorrowable at 80% LTV: ${rupees(outcome.result.borrowableAt80)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="equity-value" className={labelClass}>Estimated home value (₹)</label>
          <input id="equity-value" type="number" inputMode="decimal" min="1" value={value} onChange={(e) => setValue(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="equity-balance" className={labelClass}>Mortgage balance remaining (₹)</label>
          <input id="equity-balance" type="number" inputMode="decimal" min="0" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="3000000" className={inputClass} />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Home equity is the home value minus what you still owe. The borrowable figure is an estimate of how much you could access while keeping a 20% equity cushion.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter your home value and remaining mortgage balance to see your equity and LTV.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Home equity estimate"
          headline={`${rupees(outcome.result.equity)} home equity`}
          summary={`${fmt(outcome.result.equityPercent)}% equity · ${fmt(outcome.result.loanToValuePercent)}% loan-to-value · up to ${rupees(outcome.result.borrowableAt80)} borrowable at 80% LTV`}
          report={report}
          fileName="home-equity.txt"
        >
          <StatBox label="Home equity" value={rupees(outcome.result.equity)} />
          <StatBox label="Equity share" value={`${fmt(outcome.result.equityPercent)}%`} />
          <StatBox label="Loan-to-value" value={`${fmt(outcome.result.loanToValuePercent)}%`} />
          <StatBox label="Borrowable at 80% LTV" value={rupees(outcome.result.borrowableAt80)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Real Estate Commission Calculator                                   */
/* ------------------------------------------------------------------ */

export function RealEstateCommissionCalculator() {
  const [price, setPrice] = useState("");
  const [commission, setCommission] = useState("3");
  const [split, setSplit] = useState("50");

  const outcome = useMemo(() => {
    if (!price.trim() || !commission.trim() || !split.trim()) {
      return { result: null, error: null };
    }
    try {
      return {
        result: calculateRealEstateCommission({
          salePrice: numberValue(price),
          commissionPercent: numberValue(commission),
          listingAgentSharePercent: numberValue(split),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate the commission.",
      };
    }
  }, [commission, price, split]);

  const report = outcome.result
    ? `Sale price: ${rupees(numberValue(price))}\nCommission rate: ${fmt(numberValue(commission), 2)}%\nTotal commission: ${rupees(outcome.result.totalCommission)}\nListing agent share (${fmt(outcome.result.listingSharePercent, 2)}%): ${rupees(outcome.result.listingAgentShare)}\nCo-agent share (${fmt(outcome.result.coAgentSharePercent, 2)}%): ${rupees(outcome.result.coAgentShare)}\nSeller proceeds before other costs: ${rupees(outcome.result.netSellerProceeds)}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="commission-price" className={labelClass}>Sale price (₹)</label>
          <input id="commission-price" type="number" inputMode="decimal" min="1" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="10000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="commission-rate" className={labelClass}>Total commission (%)</label>
          <input id="commission-rate" type="number" inputMode="decimal" min="0" max="20" step="0.1" value={commission} onChange={(e) => setCommission(e.target.value)} placeholder="3" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="commission-split" className={labelClass}>Listing agent share (%)</label>
          <input id="commission-split" type="number" inputMode="decimal" min="0" max="100" step="1" value={split} onChange={(e) => setSplit(e.target.value)} placeholder="50" className={inputClass} />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        The listing agent share is the part of the total commission kept by the agent representing the seller. The rest goes to the co-agent. Taxes and other closing costs are not deducted.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter a sale price to see the total commission and how it splits between agents.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Real estate commission"
          headline={`${rupees(outcome.result.totalCommission)} total commission`}
          summary={`${rupees(outcome.result.listingAgentShare)} listing agent · ${rupees(outcome.result.coAgentShare)} co-agent · seller receives ${rupees(outcome.result.netSellerProceeds)} before other costs`}
          report={report}
          fileName="real-estate-commission.txt"
        >
          <StatBox label="Total commission" value={rupees(outcome.result.totalCommission)} />
          <StatBox label="Listing agent share" value={rupees(outcome.result.listingAgentShare)} />
          <StatBox label="Co-agent share" value={rupees(outcome.result.coAgentShare)} />
          <StatBox label="Seller proceeds before other costs" value={rupees(outcome.result.netSellerProceeds)} />
        </ResultCard>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loan to Value Calculator                                            */
/* ------------------------------------------------------------------ */

export function LoanToValueCalculator() {
  const [loan, setLoan] = useState("");
  const [value, setValue] = useState("");

  const outcome = useMemo(() => {
    if (!loan.trim() || !value.trim()) return { result: null, error: null };
    try {
      return {
        result: calculateLoanToValue({
          loanAmount: numberValue(loan),
          propertyValue: numberValue(value),
        }),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Could not calculate loan-to-value.",
      };
    }
  }, [loan, value]);

  const report = outcome.result
    ? `Loan amount: ${rupees(numberValue(loan))}\nProperty value: ${rupees(numberValue(value))}\nLoan-to-value: ${fmt(outcome.result.ltvPercent)}%\nDown payment: ${rupees(outcome.result.downPayment)}\nRisk band: ${outcome.result.category}`
    : "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="ltv-loan" className={labelClass}>Loan amount (₹)</label>
          <input id="ltv-loan" type="number" inputMode="decimal" min="1" value={loan} onChange={(e) => setLoan(e.target.value)} placeholder="4000000" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ltv-value" className={labelClass}>Property value (₹)</label>
          <input id="ltv-value" type="number" inputMode="decimal" min="1" value={value} onChange={(e) => setValue(e.target.value)} placeholder="5000000" className={inputClass} />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        LTV is the loan amount divided by the property value. Up to 80% is generally treated as low risk, up to 90% moderate and above 90% high; lender rules vary.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      {!outcome.result && !outcome.error && (
        <p className="text-sm text-[var(--text-muted)]">Enter the loan amount and property value to calculate LTV and the implied down payment.</p>
      )}
      {outcome.result && (
        <ResultCard
          title="Loan-to-value ratio"
          headline={`${fmt(outcome.result.ltvPercent)}% LTV`}
          summary={`${outcome.result.category} · implied down payment ${rupees(outcome.result.downPayment)}`}
          report={report}
          fileName="loan-to-value.txt"
        >
          <StatBox label="Loan-to-value" value={`${fmt(outcome.result.ltvPercent)}%`} />
          <StatBox label="Risk band" value={outcome.result.category} />
          <StatBox label="Implied down payment" value={rupees(outcome.result.downPayment)} />
          <StatBox label="Loan amount" value={rupees(numberValue(loan))} />
        </ResultCard>
      )}
    </div>
  );
}
