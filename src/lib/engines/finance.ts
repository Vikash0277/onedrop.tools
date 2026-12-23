function requireFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`Enter a valid ${label}.`);
  return value;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface EmiResult {
  principal: number;
  annualRate: number;
  months: number;
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
}

export function calculateEmi(
  principal: number,
  annualRate: number,
  months: number
): EmiResult {
  requireFinite(principal, "loan amount");
  requireFinite(annualRate, "interest rate");
  requireFinite(months, "loan tenure");
  if (principal <= 0) throw new Error("Loan amount must be greater than zero.");
  if (annualRate < 0 || annualRate > 100) {
    throw new Error("Interest rate must be between 0% and 100%.");
  }
  if (!Number.isInteger(months) || months < 1 || months > 600) {
    throw new Error("Loan tenure must be between 1 and 600 months.");
  }

  const monthlyRate = annualRate / 1200;
  const monthlyEmi =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1);
  const totalPayment = monthlyEmi * months;

  return {
    principal,
    annualRate,
    months,
    monthlyEmi,
    totalPayment,
    totalInterest: totalPayment - principal,
  };
}

export interface LoanResult extends EmiResult {
  extraMonthly: number;
  actualMonths: number;
  interestSaved: number;
  monthsSaved: number;
  payoffDateMonths: number;
}

function simulateLoanPayoff(
  principal: number,
  monthlyRate: number,
  emi: number,
  extraMonthly: number,
  maxMonths: number
): { months: number; totalInterest: number; totalPaid: number } {
  let balance = principal;
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;

  while (balance > 0.005 && month < maxMonths) {
    month += 1;
    const interest = balance * monthlyRate;
    const payment = Math.min(balance + interest, emi + extraMonthly);
    const principalPaid = payment - interest;
    balance -= principalPaid;
    totalInterest += interest;
    totalPaid += payment;
  }

  return { months: month, totalInterest, totalPaid };
}

export function calculateLoan(
  principal: number,
  annualRate: number,
  months: number,
  extraMonthly = 0
): LoanResult {
  const base = calculateEmi(principal, annualRate, months);
  requireFinite(extraMonthly, "extra monthly payment");
  if (extraMonthly < 0) throw new Error("Extra monthly payment cannot be negative.");

  const monthlyRate = annualRate / 1200;
  const baseRun = simulateLoanPayoff(
    principal,
    monthlyRate,
    base.monthlyEmi,
    0,
    months + 24
  );
  const extraRun =
    extraMonthly > 0
      ? simulateLoanPayoff(
          principal,
          monthlyRate,
          base.monthlyEmi,
          extraMonthly,
          months + 24
        )
      : baseRun;

  return {
    ...base,
    extraMonthly,
    actualMonths: extraRun.months,
    totalInterest: extraRun.totalInterest,
    totalPayment: extraRun.totalPaid,
    interestSaved: Math.max(0, baseRun.totalInterest - extraRun.totalInterest),
    monthsSaved: Math.max(0, baseRun.months - extraRun.months),
    payoffDateMonths: extraRun.months,
  };
}

export interface SipResult {
  monthlyInvestment: number;
  annualRate: number;
  years: number;
  months: number;
  invested: number;
  futureValue: number;
  gains: number;
}

export function calculateSip(
  monthlyInvestment: number,
  annualRate: number,
  years: number
): SipResult {
  requireFinite(monthlyInvestment, "monthly investment");
  requireFinite(annualRate, "expected return");
  requireFinite(years, "investment period");
  if (monthlyInvestment <= 0) throw new Error("Monthly investment must be greater than zero.");
  if (annualRate < 0 || annualRate > 100) {
    throw new Error("Expected return must be between 0% and 100%.");
  }
  if (years <= 0 || years > 60) {
    throw new Error("Investment period must be greater than 0 and up to 60 years.");
  }

  const months = Math.max(1, Math.round(years * 12));
  const monthlyRate = annualRate / 1200;
  const futureValue =
    monthlyRate === 0
      ? monthlyInvestment * months
      : monthlyInvestment *
        ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
        (1 + monthlyRate);
  const invested = monthlyInvestment * months;

  return {
    monthlyInvestment,
    annualRate,
    years: months / 12,
    months,
    invested,
    futureValue,
    gains: futureValue - invested,
  };
}

export interface CompoundingResult {
  principal: number;
  annualRate: number;
  years: number;
  compoundingPerYear: number;
  maturity: number;
  interest: number;
  effectiveAnnualRate: number;
}

function validateCompounding(compoundingPerYear: number): void {
  if (
    !Number.isInteger(compoundingPerYear) ||
    ![1, 2, 4, 12, 365].includes(compoundingPerYear)
  ) {
    throw new Error("Choose a valid compounding frequency.");
  }
}

export function calculateCompoundInterest(
  principal: number,
  annualRate: number,
  years: number,
  compoundingPerYear = 1
): CompoundingResult {
  requireFinite(principal, "principal amount");
  requireFinite(annualRate, "interest rate");
  requireFinite(years, "time period");
  if (principal <= 0) throw new Error("Principal amount must be greater than zero.");
  if (annualRate < 0 || annualRate > 100) {
    throw new Error("Interest rate must be between 0% and 100%.");
  }
  if (years <= 0 || years > 100) {
    throw new Error("Time period must be greater than 0 and up to 100 years.");
  }
  validateCompounding(compoundingPerYear);

  const periods = compoundingPerYear * years;
  const periodRate = annualRate / 100 / compoundingPerYear;
  const maturity = principal * Math.pow(1 + periodRate, periods);

  return {
    principal,
    annualRate,
    years,
    compoundingPerYear,
    maturity,
    interest: maturity - principal,
    effectiveAnnualRate: (Math.pow(1 + periodRate, compoundingPerYear) - 1) * 100,
  };
}

export function calculateFd(
  principal: number,
  annualRate: number,
  years: number,
  compoundingPerYear = 4
): CompoundingResult {
  const result = calculateCompoundInterest(
    principal,
    annualRate,
    years,
    compoundingPerYear
  );
  return {
    ...result,
    maturity: round2(result.maturity),
    interest: round2(result.interest),
  };
}

export function calculateSimpleInterest(
  principal: number,
  annualRate: number,
  years: number
): { principal: number; annualRate: number; years: number; interest: number; total: number } {
  requireFinite(principal, "principal amount");
  requireFinite(annualRate, "interest rate");
  requireFinite(years, "time period");
  if (principal <= 0) throw new Error("Principal amount must be greater than zero.");
  if (annualRate < 0 || annualRate > 100) {
    throw new Error("Interest rate must be between 0% and 100%.");
  }
  if (years <= 0 || years > 100) {
    throw new Error("Time period must be greater than 0 and up to 100 years.");
  }
  const interest = (principal * annualRate * years) / 100;
  return {
    principal,
    annualRate,
    years,
    interest,
    total: principal + interest,
  };
}

export interface CagrResult {
  initialValue: number;
  finalValue: number;
  years: number;
  cagrPercent: number;
  absoluteGain: number;
  multiple: number;
}

export function calculateCagr(
  initialValue: number,
  finalValue: number,
  years: number
): CagrResult {
  requireFinite(initialValue, "initial value");
  requireFinite(finalValue, "final value");
  requireFinite(years, "number of years");
  if (initialValue <= 0) throw new Error("Initial value must be greater than zero.");
  if (finalValue <= 0) throw new Error("Final value must be greater than zero.");
  if (years <= 0 || years > 100) {
    throw new Error("Number of years must be greater than 0 and up to 100.");
  }
  const multiple = finalValue / initialValue;
  return {
    initialValue,
    finalValue,
    years,
    cagrPercent: (Math.pow(multiple, 1 / years) - 1) * 100,
    absoluteGain: finalValue - initialValue,
    multiple,
  };
}

export interface RdResult {
  monthlyDeposit: number;
  annualRate: number;
  months: number;
  invested: number;
  maturity: number;
  interest: number;
}

export function calculateRd(
  monthlyDeposit: number,
  annualRate: number,
  months: number
): RdResult {
  requireFinite(monthlyDeposit, "monthly deposit");
  requireFinite(annualRate, "interest rate");
  requireFinite(months, "tenure");
  if (monthlyDeposit <= 0) throw new Error("Monthly deposit must be greater than zero.");
  if (annualRate < 0 || annualRate > 100) {
    throw new Error("Interest rate must be between 0% and 100%.");
  }
  if (!Number.isInteger(months) || months < 1 || months > 600) {
    throw new Error("RD tenure must be between 1 and 600 months.");
  }

  // Convert the quarterly compounding rate into an equivalent monthly rate.
  const quarterlyRate = annualRate / 400;
  const monthlyRate = Math.pow(1 + quarterlyRate, 1 / 3) - 1;
  const maturity =
    monthlyRate === 0
      ? monthlyDeposit * months
      : monthlyDeposit * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  const invested = monthlyDeposit * months;

  return {
    monthlyDeposit,
    annualRate,
    months,
    invested,
    maturity,
    interest: maturity - invested,
  };
}

export interface LumpsumResult {
  principal: number;
  annualRate: number;
  years: number;
  maturity: number;
  gains: number;
}

export function calculateLumpsum(
  principal: number,
  annualRate: number,
  years: number
): LumpsumResult {
  requireFinite(principal, "investment amount");
  requireFinite(annualRate, "expected return");
  requireFinite(years, "investment period");
  if (principal <= 0) throw new Error("Investment amount must be greater than zero.");
  if (annualRate < 0 || annualRate > 100) {
    throw new Error("Expected return must be between 0% and 100%.");
  }
  if (years <= 0 || years > 60) {
    throw new Error("Investment period must be greater than 0 and up to 60 years.");
  }
  const maturity = principal * Math.pow(1 + annualRate / 100, years);
  return {
    principal,
    annualRate,
    years,
    maturity,
    gains: maturity - principal,
  };
}

export interface PpfResult {
  yearlyDeposit: number;
  annualRate: number;
  years: number;
  invested: number;
  maturity: number;
  interest: number;
}

export function calculatePpf(
  yearlyDeposit: number,
  annualRate: number,
  years: number
): PpfResult {
  requireFinite(yearlyDeposit, "yearly deposit");
  requireFinite(annualRate, "interest rate");
  requireFinite(years, "number of years");
  if (yearlyDeposit <= 0) throw new Error("Yearly deposit must be greater than zero.");
  if (yearlyDeposit > 150000) {
    throw new Error("PPF yearly contribution is capped at ₹1,50,000.");
  }
  if (annualRate < 0 || annualRate > 30) {
    throw new Error("Interest rate must be between 0% and 30%.");
  }
  if (!Number.isInteger(years) || years < 1 || years > 50) {
    throw new Error("PPF period must be between 1 and 50 whole years.");
  }

  const rate = annualRate / 100;
  let balance = 0;
  for (let year = 0; year < years; year += 1) {
    balance = (balance + yearlyDeposit) * (1 + rate);
  }
  const invested = yearlyDeposit * years;
  return {
    yearlyDeposit,
    annualRate,
    years,
    invested,
    maturity: balance,
    interest: balance - invested,
  };
}

export type TaxRegime = "new" | "old";

export interface IncomeTaxInput {
  grossIncome: number;
  regime: TaxRegime;
  salaried: boolean;
  deductions?: number;
}

export interface TaxSlabRow {
  label: string;
  ratePercent: number;
  income: number;
  tax: number;
}

export interface IncomeTaxResult {
  regime: TaxRegime;
  grossIncome: number;
  standardDeduction: number;
  otherDeductions: number;
  taxableIncome: number;
  slabs: TaxSlabRow[];
  taxBeforeRebate: number;
  rebate: number;
  taxAfterRebate: number;
  cess: number;
  totalTax: number;
  effectiveRate: number;
  monthlyTax: number;
  takeHome: number;
}

interface SlabDefinition {
  min: number;
  max: number;
  rate: number;
  label: string;
}

const NEW_REGIME_SLABS: SlabDefinition[] = [
  { min: 0, max: 400000, rate: 0, label: "Up to ₹4L" },
  { min: 400000, max: 800000, rate: 0.05, label: "₹4L – ₹8L" },
  { min: 800000, max: 1200000, rate: 0.1, label: "₹8L – ₹12L" },
  { min: 1200000, max: 1600000, rate: 0.15, label: "₹12L – ₹16L" },
  { min: 1600000, max: 2000000, rate: 0.2, label: "₹16L – ₹20L" },
  { min: 2000000, max: 2400000, rate: 0.25, label: "₹20L – ₹24L" },
  { min: 2400000, max: Number.POSITIVE_INFINITY, rate: 0.3, label: "Above ₹24L" },
];

const OLD_REGIME_SLABS: SlabDefinition[] = [
  { min: 0, max: 250000, rate: 0, label: "Up to ₹2.5L" },
  { min: 250000, max: 500000, rate: 0.05, label: "₹2.5L – ₹5L" },
  { min: 500000, max: 1000000, rate: 0.2, label: "₹5L – ₹10L" },
  { min: 1000000, max: Number.POSITIVE_INFINITY, rate: 0.3, label: "Above ₹10L" },
];

export function calculateIncomeTaxIndia(input: IncomeTaxInput): IncomeTaxResult {
  const grossIncome = requireFinite(input.grossIncome, "gross income");
  if (grossIncome < 0) throw new Error("Gross income cannot be negative.");
  if (input.regime !== "new" && input.regime !== "old") {
    throw new Error("Choose a valid tax regime.");
  }
  const deductions = input.deductions ?? 0;
  requireFinite(deductions, "deductions");
  if (deductions < 0) throw new Error("Deductions cannot be negative.");

  const isNew = input.regime === "new";
  const standardDeduction = input.salaried
    ? Math.min(grossIncome, isNew ? 75000 : 50000)
    : 0;
  const otherDeductions = isNew ? 0 : Math.min(deductions, grossIncome);
  const taxableIncome = Math.max(
    0,
    grossIncome - standardDeduction - otherDeductions
  );

  const slabs = isNew ? NEW_REGIME_SLABS : OLD_REGIME_SLABS;
  const rows: TaxSlabRow[] = [];
  let taxBeforeRebate = 0;

  for (const slab of slabs) {
    const income = Math.max(
      0,
      Math.min(taxableIncome, slab.max) - Math.min(taxableIncome, slab.min)
    );
    if (income <= 0) continue;
    const tax = income * slab.rate;
    taxBeforeRebate += tax;
    rows.push({
      label: slab.label,
      ratePercent: slab.rate * 100,
      income: round2(income),
      tax: round2(tax),
    });
  }

  let rebate = 0;
  if (isNew && taxableIncome <= 1200000) {
    rebate = Math.min(taxBeforeRebate, 60000);
  } else if (!isNew && taxableIncome <= 500000) {
    rebate = Math.min(taxBeforeRebate, 12500);
  }

  const taxAfterRebate = Math.max(0, taxBeforeRebate - rebate);
  const cess = taxAfterRebate * 0.04;
  const totalTax = taxAfterRebate + cess;

  return {
    regime: input.regime,
    grossIncome: round2(grossIncome),
    standardDeduction: round2(standardDeduction),
    otherDeductions: round2(otherDeductions),
    taxableIncome: round2(taxableIncome),
    slabs: rows,
    taxBeforeRebate: round2(taxBeforeRebate),
    rebate: round2(rebate),
    taxAfterRebate: round2(taxAfterRebate),
    cess: round2(cess),
    totalTax: round2(totalTax),
    effectiveRate: grossIncome > 0 ? round2((totalTax / grossIncome) * 100) : 0,
    monthlyTax: round2(totalTax / 12),
    takeHome: round2(grossIncome - totalTax),
  };
}

export interface ProfitMarginResult {
  costPrice: number;
  sellingPrice: number;
  profit: number;
  marginPercent: number;
  markupPercent: number;
  isLoss: boolean;
}

export function calculateProfitMargin(
  costPrice: number,
  sellingPrice: number
): ProfitMarginResult {
  requireFinite(costPrice, "cost price");
  requireFinite(sellingPrice, "selling price");
  if (costPrice <= 0) throw new Error("Cost price must be greater than zero.");
  if (sellingPrice <= 0) throw new Error("Selling price must be greater than zero.");
  const profit = sellingPrice - costPrice;
  return {
    costPrice,
    sellingPrice,
    profit,
    marginPercent: (profit / sellingPrice) * 100,
    markupPercent: (profit / costPrice) * 100,
    isLoss: profit < 0,
  };
}

export interface MarkupResult {
  costPrice: number;
  markupPercent: number;
  sellingPrice: number;
  profit: number;
  marginPercent: number;
}

export function calculateMarkup(
  costPrice: number,
  markupPercent: number
): MarkupResult {
  requireFinite(costPrice, "cost price");
  requireFinite(markupPercent, "markup percentage");
  if (costPrice <= 0) throw new Error("Cost price must be greater than zero.");
  if (markupPercent < 0 || markupPercent > 100000) {
    throw new Error("Markup must be between 0% and 100000%.");
  }
  const profit = costPrice * (markupPercent / 100);
  const sellingPrice = costPrice + profit;
  return {
    costPrice,
    markupPercent,
    sellingPrice,
    profit,
    marginPercent: (profit / sellingPrice) * 100,
  };
}
