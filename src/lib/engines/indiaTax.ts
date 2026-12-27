export const INDIA_TAX_DATA = {
  financialYear: "2025-26",
  lastUpdated: "2025-02-01",
  standardDeduction: { new: 75000, old: 50000 },
  section80C: 150000,
  section80D: { individual: 25000, seniorCitizen: 50000 },
  epfEmployeeRate: 12,
  epfEmployerRate: 12,
  npsAdditionalDeduction80CCD1B: 50000,
  schemes: {
    vpf: { maxAnnualRate: 12, label: "VPF" },
    atalPension: { maxMonthlyPension: 5000, label: "APY" },
    ssy: { annualRate: 8.2, maturityYears: 21, label: "Sukanya Samriddhi Yojana" },
    nsc: { annualRate: 7.7, maturityYears: 5, label: "NSC" },
    kvp: { annualRate: 7.5, maturityYears: 10.0, label: "Kisan Vikas Patra" },
    scss: { annualRate: 8.2, maturityYears: 5, label: "Senior Citizen Savings Scheme" },
    mis: { annualRate: 7.4, maturityMonths: 60, label: "Post Office MIS" },
    td: { annualRate: 7.5, maturityYears: 5, label: "Post Office TD" },
    rd: { annualRate: 6.7, maturityYears: 5, label: "Post Office RD" },
  },
} as const;

function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`Enter a valid ${label}.`);
  return value;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export interface SavingsResult {
  principal: number;
  annualRate: number;
  years: number;
  maturity: number;
  interest: number;
  annualContribution: number;
}

export function calculateIndianSavings(
  principal: number,
  annualContribution: number,
  years: number,
  annualRate: number
): SavingsResult {
  finite(principal, "opening amount");
  finite(annualContribution, "annual contribution");
  finite(years, "period");
  finite(annualRate, "interest rate");
  if (principal < 0 || annualContribution < 0) throw new Error("Amounts cannot be negative.");
  if (years <= 0 || years > 100) throw new Error("Period must be between 1 and 100 years.");
  if (annualRate < 0 || annualRate > 100) throw new Error("Interest rate must be between 0% and 100%.");

  let balance = principal;
  for (let year = 0; year < Math.floor(years); year += 1) {
    balance = (balance + annualContribution) * (1 + annualRate / 100);
  }
  const maturity = round(balance);
  return {
    principal: round(principal),
    annualRate,
    years,
    maturity,
    interest: round(maturity - principal - annualContribution * Math.floor(years)),
    annualContribution: round(annualContribution),
  };
}

export function calculateTaxLimit(
  grossIncome: number,
  claimedAmount: number,
  limit: number
): { grossIncome: number; claimedAmount: number; limit: number; eligibleAmount: number; taxableReduction: number } {
  if (!Number.isFinite(grossIncome) || grossIncome < 0) throw new Error("Enter a valid gross income.");
  if (!Number.isFinite(claimedAmount) || claimedAmount < 0) throw new Error("Enter a valid claimed amount.");
  if (!Number.isFinite(limit) || limit < 0) throw new Error("Enter a valid section limit.");
  const eligibleAmount = Math.min(claimedAmount, limit);
  return {
    grossIncome: round(grossIncome),
    claimedAmount: round(claimedAmount),
    limit: round(limit),
    eligibleAmount: round(eligibleAmount),
    taxableReduction: round(eligibleAmount),
  };
}

export interface SalaryEstimate {
  grossAnnual: number;
  deductions: number;
  taxableAnnual: number;
  monthlyGross: number;
  monthlyTakeHome: number;
  annualTaxEstimate: number;
  financialYear: string;
}

export function calculateSalaryEstimate(
  grossMonthly: number,
  deductionsMonthly: number,
  taxMonthlyEstimate: number
): SalaryEstimate {
  if (!Number.isFinite(grossMonthly) || grossMonthly < 0) throw new Error("Enter a valid monthly salary.");
  if (!Number.isFinite(deductionsMonthly) || deductionsMonthly < 0) throw new Error("Enter valid monthly deductions.");
  if (!Number.isFinite(taxMonthlyEstimate) || taxMonthlyEstimate < 0) throw new Error("Enter a valid monthly tax.");
  const grossAnnual = grossMonthly * 12;
  const deductions = deductionsMonthly * 12;
  const taxableAnnual = Math.max(0, grossAnnual - deductions);
  const annualTaxEstimate = taxMonthlyEstimate * 12;
  return {
    grossAnnual: round(grossAnnual),
    deductions: round(deductions),
    taxableAnnual: round(taxableAnnual),
    monthlyGross: round(grossMonthly),
    monthlyTakeHome: round(grossMonthly - deductionsMonthly - taxMonthlyEstimate),
    annualTaxEstimate: round(annualTaxEstimate),
    financialYear: INDIA_TAX_DATA.financialYear,
  };
}

export function calculateProfessionalTax(
  monthlySalary: number,
  state: "maharashtra" | "karnataka" | "west-bengal" | "telangana" | "gujarat"
): number {
  if (!Number.isFinite(monthlySalary) || monthlySalary < 0) throw new Error("Enter a valid monthly salary.");
  if (state === "maharashtra") return monthlySalary <= 7500 ? 0 : 200;
  if (state === "karnataka") return monthlySalary <= 15000 ? 0 : 200;
  if (state === "west-bengal") {
    if (monthlySalary <= 10000) return 0;
    if (monthlySalary <= 15000) return 110;
    if (monthlySalary <= 25000) return 130;
    return 200;
  }
  if (state === "telangana") return monthlySalary > 20000 ? 200 : monthlySalary > 15000 ? 150 : 0;
  return monthlySalary > 12000 ? 200 : 0;
}

export function calculateTdsOnRent(
  annualRent: number,
  section: "194ib" | "194m"
): { annualRent: number; threshold: number; applicable: boolean; tds: number } {
  if (!Number.isFinite(annualRent) || annualRent < 0) throw new Error("Enter a valid annual rent.");
  const threshold = section === "194ib" ? 50000 * 12 : 500000;
  const applicable = annualRent > threshold;
  const tds = applicable ? round(annualRent * (section === "194ib" ? 0.02 : 0.05)) : 0;
  return { annualRent: round(annualRent), threshold, applicable, tds };
}

export function financialYearFromDate(dateIso: string): { financialYear: string; assessmentYear: string } {
  const date = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date.");
  const year = date.getFullYear();
  const startYear = date.getMonth() + 1 >= 4 ? year : year - 1;
  return {
    financialYear: `${startYear}-${String(startYear + 1).slice(-2)}`,
    assessmentYear: `${startYear + 1}-${String(startYear + 2).slice(-2)}`,
  };
}
