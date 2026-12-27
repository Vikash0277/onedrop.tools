import { INDIAN_STATES, GST_RATES } from "@/lib/indianGst";

export const INDIA_BUSINESS_DATA = {
  financialYear: "2025-26",
  lastUpdated: "2025-02-01",
  gstRates: [...GST_RATES],
  states: INDIAN_STATES,
  msmeThreshold: 45000000,
  msmeCompoundInterestAnnual: 1.12,
  pfEmployeeRate: 12,
  pfEmployerRate: 12,
  esiEmployeeRate: 0.75,
  esiEmployerRate: 3.25,
};

function requireAmount(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0) throw new Error(`Enter a valid ${label}.`);
  return value;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateReverseChargeGst(baseAmount: number, gstRate: number): {
  baseAmount: number; gstRate: number; gstAmount: number; totalPayable: number;
} {
  const amount = requireAmount(baseAmount, "taxable value");
  const rate = requireAmount(gstRate, "GST rate");
  const gstAmount = round(amount * rate / 100);
  return { baseAmount: round(amount), gstRate: round(rate), gstAmount, totalPayable: round(amount + gstAmount) };
}

export function calculateInvoiceDueDate(issueDateIso: string, dueDays: number): {
  issueDate: string; dueDate: string; dueDays: number;
} {
  const date = new Date(`${issueDateIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid invoice date.");
  if (!Number.isInteger(dueDays) || dueDays < 0 || dueDays > 365) throw new Error("Due days must be between 0 and 365.");
  date.setUTCDate(date.getUTCDate() + dueDays);
  return {
    issueDate: issueDateIso,
    dueDate: date.toISOString().slice(0, 10),
    dueDays,
  };
}

export function calculateMsmeLateInterest(
  overdueAmount: number,
  overdueDays: number,
  annualRate = INDIA_BUSINESS_DATA.msmeCompoundInterestAnnual * 100
): { overdueAmount: number; overdueDays: number; annualRate: number; interest: number } {
  const amount = requireAmount(overdueAmount, "overdue amount");
  if (!Number.isInteger(overdueDays) || overdueDays < 0) throw new Error("Enter valid overdue days.");
  if (!Number.isFinite(annualRate) || annualRate < 0) throw new Error("Enter a valid annual rate.");
  const interest = round(amount * (annualRate / 100) * (overdueDays / 365));
  return { overdueAmount: round(amount), overdueDays, annualRate: round(annualRate), interest };
}

export function calculatePayrollContribution(
  grossMonthly: number,
  kind: "pf" | "esi"
): { grossMonthly: number; employeeContribution: number; employerContribution: number; totalContribution: number } {
  const amount = requireAmount(grossMonthly, "monthly salary");
  const employeeContribution =
    kind === "pf" ? amount * INDIA_BUSINESS_DATA.pfEmployeeRate / 100 : amount * INDIA_BUSINESS_DATA.esiEmployeeRate / 100;
  const employerContribution =
    kind === "pf" ? amount * INDIA_BUSINESS_DATA.pfEmployerRate / 100 : amount * INDIA_BUSINESS_DATA.esiEmployerRate / 100;
  return {
    grossMonthly: round(amount),
    employeeContribution: round(employeeContribution),
    employerContribution: round(employerContribution),
    totalContribution: round(employeeContribution + employerContribution),
  };
}

export function calculateBonus(salary: number, months: number, eligiblePercent: number): number {
  const monthly = requireAmount(salary, "monthly salary");
  if (!Number.isFinite(months) || months < 0 || months > 12) throw new Error("Months must be between 0 and 12.");
  if (!Number.isFinite(eligiblePercent) || eligiblePercent < 0 || eligiblePercent > 100) throw new Error("Eligible percent must be between 0 and 100.");
  return round(monthly * (months / 12) * (eligiblePercent / 100));
}

export function calculateOvertime(hourlyRate: number, overtimeHours: number, multiplier = 2): number {
  const rate = requireAmount(hourlyRate, "hourly rate");
  if (!Number.isFinite(overtimeHours) || overtimeHours < 0) throw new Error("Enter valid overtime hours.");
  if (!Number.isFinite(multiplier) || multiplier < 1) throw new Error("Enter a valid overtime multiplier.");
  return round(rate * overtimeHours * multiplier);
}

export function calculateLeaveEncashment(monthlySalary: number, unusedLeaveDays: number, leaveDaysPerMonth = 30): number {
  const salary = requireAmount(monthlySalary, "monthly salary");
  if (!Number.isFinite(unusedLeaveDays) || unusedLeaveDays < 0) throw new Error("Enter valid unused leave days.");
  if (!Number.isFinite(leaveDaysPerMonth) || leaveDaysPerMonth <= 0) throw new Error("Enter valid leave days per month.");
  return round(salary / leaveDaysPerMonth * unusedLeaveDays);
}

export function calculateNoticePeriod(lastWorkingDateIso: string, noticeDays: number): { lastWorkingDate: string; noticeEndDate: string } {
  const date = new Date(`${lastWorkingDateIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid start date.");
  if (!Number.isInteger(noticeDays) || noticeDays < 0 || noticeDays > 365) throw new Error("Notice days must be between 0 and 365.");
  date.setUTCDate(date.getUTCDate() + noticeDays);
  return { lastWorkingDate: lastWorkingDateIso, noticeEndDate: date.toISOString().slice(0, 10) };
}

export function generateInvoiceNumber(prefix: string, sequence: number): string {
  if (!prefix.trim()) throw new Error("Enter an invoice prefix.");
  if (!Number.isInteger(sequence) || sequence < 1) throw new Error("Sequence must be a positive integer.");
  return `${prefix.trim().replace(/[^a-zA-Z0-9-_]/g, "")}-${String(sequence).padStart(5, "0")}`;
}
