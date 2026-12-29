/* ── Formatting helpers ──────────────────────────────────────────────────── */

function money(n: number, currency = "₹"): string {
  if (!Number.isFinite(n)) return "—";
  return `${currency}${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function pct(n: number): string {
  return `${(n * 100).toFixed(2)}%`;
}

/* ── Budget planner ──────────────────────────────────────────────────────── */

export interface BudgetInput {
  income: number;
  housing: number;
  food: number;
  transport: number;
  utilities: number;
  savings: number;
  other: number;
}

export function budgetPlanner(input: BudgetInput): { totalExpenses: number; remaining: number; savingsRate: number; needs: number; wants: number } {
  const { income } = input;
  if (!Number.isFinite(income) || income <= 0) throw new Error("Enter a monthly income greater than zero.");
  for (const [key, value] of Object.entries(input)) {
    if (!Number.isFinite(value) || value < 0) throw new Error(`Invalid value for ${key}.`);
  }
  const needs = input.housing + input.food + input.transport + input.utilities;
  const wants = input.other;
  const totalExpenses = needs + wants + input.savings;
  const remaining = income - totalExpenses;
  return { totalExpenses, remaining, savingsRate: (input.savings + Math.max(0, remaining)) / income, needs, wants };
}

export function formatBudget(input: BudgetInput): string {
  const r = budgetPlanner(input);
  return [
    `Monthly income:    ${money(input.income)}`,
    `Needs (50% guide):  ${money(r.needs)} (${pct(r.needs / input.income)})`,
    `Wants (30% guide):  ${money(r.wants)} (${pct(r.wants / input.income)})`,
    `Savings (20% guide):${money(input.savings)} (${pct(input.savings / input.income)})`,
    `Total allocated:   ${money(r.totalExpenses)}`,
    `Unallocated:       ${money(r.remaining)}`,
    `Savings rate:      ${pct(r.savingsRate)}`,
    "",
    "The 50/30/20 split is a starting guide, not a rule. Adjust categories to your own goals.",
  ].join("\n");
}

/* ── Cash flow ───────────────────────────────────────────────────────────── */

export interface CashFlowInput {
  salary: number;
  otherIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  debtPayments: number;
}

export function cashFlow(input: CashFlowInput): { inflow: number; outflow: number; net: number; annualNet: number } {
  for (const value of Object.values(input)) if (!Number.isFinite(value) || value < 0) throw new Error("Enter non-negative numbers for cash flow.");
  const inflow = input.salary + input.otherIncome;
  const outflow = input.fixedExpenses + input.variableExpenses + input.debtPayments;
  if (inflow === 0 && outflow === 0) throw new Error("Enter at least one income or expense amount.");
  const net = inflow - outflow;
  return { inflow, outflow, net, annualNet: net * 12 };
}

export function formatCashFlow(input: CashFlowInput): string {
  const r = cashFlow(input);
  return [
    `Monthly inflow:   ${money(r.inflow)}`,
    `Monthly outflow:  ${money(r.outflow)}`,
    `Net cash flow:    ${money(r.net)}`,
    `Annual net:       ${money(r.annualNet)}`,
    r.net >= 0 ? "You have a monthly surplus." : "You are spending more than you earn each month.",
  ].join("\n");
}

/* ── Commission ──────────────────────────────────────────────────────────── */

export function commissionCalculator(sales: number, ratePercent: number, baseSalary = 0): { commission: number; total: number } {
  if (!Number.isFinite(sales) || sales < 0) throw new Error("Sales must be zero or greater.");
  if (!Number.isFinite(ratePercent) || ratePercent < 0 || ratePercent > 100) throw new Error("Commission rate must be between 0 and 100.");
  if (!Number.isFinite(baseSalary) || baseSalary < 0) throw new Error("Base salary must be zero or greater.");
  const commission = sales * (ratePercent / 100);
  return { commission, total: commission + baseSalary };
}

/* ── Credit card interest ────────────────────────────────────────────────── */

export function creditCardInterest(balance: number, aprPercent: number, monthlyPayment: number): { months: number; totalInterest: number } {
  if (!Number.isFinite(balance) || balance <= 0) throw new Error("Balance must be greater than zero.");
  if (!Number.isFinite(aprPercent) || aprPercent < 0) throw new Error("APR must be zero or greater.");
  if (!Number.isFinite(monthlyPayment) || monthlyPayment <= 0) throw new Error("Monthly payment must be greater than zero.");
  const rate = aprPercent / 100 / 12;
  const firstInterest = balance * rate;
  if (monthlyPayment <= firstInterest) throw new Error("Monthly payment must exceed the monthly interest charge.");
  let remaining = balance;
  let interest = 0;
  let months = 0;
  while (remaining > 0.005 && months < 1200) {
    const charge = remaining * rate;
    interest += charge;
    remaining = remaining + charge - monthlyPayment;
    months += 1;
  }
  return { months, totalInterest: interest };
}

export function formatCreditCardInterest(balance: number, aprPercent: number, monthlyPayment: number): string {
  const r = creditCardInterest(balance, aprPercent, monthlyPayment);
  const totalPaid = balance + r.totalInterest;
  return [
    `Starting balance: ${money(balance)}`,
    `APR:              ${aprPercent.toFixed(2)}%`,
    `Monthly payment:  ${money(monthlyPayment)}`,
    `Months to clear:  ${r.months} (about ${(r.months / 12).toFixed(1)} years)`,
    `Total interest:   ${money(r.totalInterest)}`,
    `Total paid:       ${money(totalPaid)}`,
    "",
    "Paying more than the minimum shortens the payoff and reduces interest.",
  ].join("\n");
}

/* ── Debt payoff ─────────────────────────────────────────────────────────── */

export function debtPayoff(balance: number, aprPercent: number, monthlyPayment: number, extraPayment = 0): { months: number; totalInterest: number; totalPaid: number } {
  if (!Number.isFinite(balance) || balance <= 0) throw new Error("Debt balance must be greater than zero.");
  if (!Number.isFinite(aprPercent) || aprPercent < 0) throw new Error("Interest rate must be zero or greater.");
  const payment = monthlyPayment + extraPayment;
  if (!Number.isFinite(payment) || payment <= 0) throw new Error("Monthly payment must be greater than zero.");
  const rate = aprPercent / 100 / 12;
  if (payment <= balance * rate) throw new Error("Payment must be larger than the monthly interest.");
  let remaining = balance;
  let interest = 0;
  let months = 0;
  while (remaining > 0.005 && months < 1200) {
    const charge = remaining * rate;
    interest += charge;
    remaining = remaining + charge - payment;
    months += 1;
  }
  return { months, totalInterest: interest, totalPaid: balance + interest };
}

export function formatDebtPayoff(balance: number, aprPercent: number, monthlyPayment: number, extraPayment = 0): string {
  const base = debtPayoff(balance, aprPercent, monthlyPayment, 0);
  const withExtra = debtPayoff(balance, aprPercent, monthlyPayment, extraPayment);
  return [
    `Balance: ${money(balance)} at ${aprPercent.toFixed(2)}% APR`,
    `Payment: ${money(monthlyPayment + extraPayment)} per month`,
    `Payoff time:      ${withExtra.months} months (${(withExtra.months / 12).toFixed(1)} years)`,
    `Total interest:   ${money(withExtra.totalInterest)}`,
    `Total repaid:     ${money(withExtra.totalPaid)}`,
    extraPayment > 0 ? `Extra payment saves ${money(base.totalInterest - withExtra.totalInterest)} and ${base.months - withExtra.months} months.` : "Add an extra payment to see how much time and interest you save.",
  ].join("\n");
}

/* ── Dividend yield ──────────────────────────────────────────────────────── */

export function dividendYield(annualDividend: number, sharePrice: number, shares = 1): { yieldPercent: number; annualIncome: number } {
  if (!Number.isFinite(annualDividend) || annualDividend < 0) throw new Error("Annual dividend must be zero or greater.");
  if (!Number.isFinite(sharePrice) || sharePrice <= 0) throw new Error("Share price must be greater than zero.");
  if (!Number.isFinite(shares) || shares < 0) throw new Error("Shares must be zero or greater.");
  return { yieldPercent: (annualDividend / sharePrice) * 100, annualIncome: annualDividend * shares };
}

/* ── Emergency fund ──────────────────────────────────────────────────────── */

export function emergencyFund(monthlyExpenses: number, months: number, currentSavings = 0): { target: number; gap: number; progress: number } {
  if (!Number.isFinite(monthlyExpenses) || monthlyExpenses < 0) throw new Error("Monthly expenses must be zero or greater.");
  if (!Number.isFinite(months) || months < 1 || months > 60) throw new Error("Choose between 1 and 60 months of expenses.");
  const target = monthlyExpenses * months;
  const gap = Math.max(0, target - currentSavings);
  return { target, gap, progress: target > 0 ? Math.min(1, currentSavings / target) : 1 };
}

/* ── Expense tracker ─────────────────────────────────────────────────────── */

export function expenseTrackerReport(input: string): string {
  const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("Add at least one expense line: description, amount, category.");
  const byCategory = new Map<string, number>();
  const entries: { label: string; amount: number; category: string }[] = [];
  let total = 0;
  for (const [index, line] of lines.entries()) {
    const parts = line.split(/[,;\t]+/).map((p) => p.trim());
    if (parts.length < 2) throw new Error(`Line ${index + 1} needs a description and amount.`);
    const amount = Number(parts[1].replace(/[₹$,\s]/g, ""));
    if (!Number.isFinite(amount) || amount < 0) throw new Error(`Line ${index + 1} has an invalid amount.`);
    const category = parts[2] || "Other";
    entries.push({ label: parts[0], amount, category });
    total += amount;
    byCategory.set(category, (byCategory.get(category) ?? 0) + amount);
  }
  const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const share = (amount: number) => total > 0 ? ((amount / total) * 100).toFixed(1) : "0.0";
  return [
    `Expenses (${entries.length}):`,
    ...entries.map((e) => `  ${e.label.padEnd(24)} ${money(e.amount).padStart(14)}  ${e.category}`),
    "",
    "By category:",
    ...categories.map(([category, amount]) => `  ${category.padEnd(20)} ${money(amount).padStart(14)}  ${share(amount)}%`),
    "",
    `Total: ${money(total)}`,
  ].join("\n");
}

/* ── FIRE calculator ─────────────────────────────────────────────────────── */

export function fireCalculator(annualExpenses: number, withdrawalRate: number, currentSavings: number, annualSavings: number, returnPercent: number): { fireNumber: number; years: number | null; projectedAtTarget: number } {
  if (!Number.isFinite(annualExpenses) || annualExpenses <= 0) throw new Error("Annual expenses must be greater than zero.");
  if (!Number.isFinite(withdrawalRate) || withdrawalRate <= 0 || withdrawalRate > 20) throw new Error("Withdrawal rate must be between 0 and 20 percent.");
  if (!Number.isFinite(currentSavings) || currentSavings < 0) throw new Error("Current savings must be zero or greater.");
  if (!Number.isFinite(annualSavings) || annualSavings < 0) throw new Error("Annual savings must be zero or greater.");
  const fireNumber = annualExpenses / (withdrawalRate / 100);
  if (currentSavings >= fireNumber) return { fireNumber, years: 0, projectedAtTarget: currentSavings };
  const rate = returnPercent / 100;
  let balance = currentSavings;
  let years = 0;
  while (balance < fireNumber && years < 200) {
    balance = balance * (1 + rate) + annualSavings;
    years += 1;
  }
  return { fireNumber, years: balance >= fireNumber ? years : null, projectedAtTarget: balance };
}

export function formatFire(input: Parameters<typeof fireCalculator>): string {
  const [expenses, rate, savings, annual, ret] = input;
  const r = fireCalculator(expenses, rate, savings, annual, ret);
  return [
    `FIRE number:      ${money(r.fireNumber)}`,
    `Withdrawal rate:  ${rate}%`,
    `Current savings:  ${money(savings)}`,
    `Annual savings:   ${money(annual)}`,
    `Assumed return:   ${ret}%`,
    r.years === null ? "At this savings rate the target is not reached within 200 years." : r.years === 0 ? "You have already reached your FIRE number." : `Estimated time:   ${r.years} years`,
  ].join("\n");
}

/* ── Gross margin ────────────────────────────────────────────────────────── */

export function grossMargin(revenue: number, cogs: number): { grossProfit: number; marginPercent: number; markupPercent: number } {
  if (!Number.isFinite(revenue) || revenue <= 0) throw new Error("Revenue must be greater than zero.");
  if (!Number.isFinite(cogs) || cogs < 0) throw new Error("Cost of goods sold must be zero or greater.");
  const grossProfit = revenue - cogs;
  return { grossProfit, marginPercent: (grossProfit / revenue) * 100, markupPercent: cogs > 0 ? (grossProfit / cogs) * 100 : Infinity };
}

export function formatGrossMargin(revenue: number, cogs: number): string {
  const r = grossMargin(revenue, cogs);
  return [
    `Revenue:        ${money(revenue)}`,
    `COGS:           ${money(cogs)}`,
    `Gross profit:   ${money(r.grossProfit)}`,
    `Gross margin:   ${r.marginPercent.toFixed(2)}%`,
    `Markup:         ${Number.isFinite(r.markupPercent) ? `${r.markupPercent.toFixed(2)}%` : "—"}`,
  ].join("\n");
}

/* ── Home loan tax benefit (India) ───────────────────────────────────────── */

export function homeLoanTaxBenefit(loanAmount: number, annualRatePercent: number, tenureYears: number, taxBracketPercent: number): { firstYearInterest: number; interestDeduction: number; principalDeduction: number; taxSaved: number } {
  if (!Number.isFinite(loanAmount) || loanAmount <= 0) throw new Error("Loan amount must be greater than zero.");
  if (!Number.isFinite(tenureYears) || tenureYears <= 0) throw new Error("Tenure must be greater than zero.");
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) throw new Error("Interest rate must be zero or greater.");
  if (!Number.isFinite(taxBracketPercent) || taxBracketPercent < 0 || taxBracketPercent > 50) throw new Error("Tax bracket must be between 0 and 50 percent.");
  const monthlyRate = annualRatePercent / 100 / 12;
  const months = Math.round(tenureYears * 12);
  const emi = monthlyRate === 0 ? loanAmount / months : (loanAmount * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1);
  let balance = loanAmount;
  let firstYearInterest = 0;
  let firstYearPrincipal = 0;
  for (let m = 0; m < Math.min(12, months); m += 1) {
    const interest = balance * monthlyRate;
    const principal = emi - interest;
    firstYearInterest += interest;
    firstYearPrincipal += principal;
    balance -= principal;
  }
  const interestDeduction = Math.min(firstYearInterest, 200000);
  const principalDeduction = Math.min(firstYearPrincipal, 150000);
  const taxSaved = (interestDeduction + principalDeduction) * (taxBracketPercent / 100);
  return { firstYearInterest, interestDeduction, principalDeduction, taxSaved };
}

export function formatHomeLoanTaxBenefit(...input: Parameters<typeof homeLoanTaxBenefit>): string {
  const [loan, rate, years, bracket] = input;
  const r = homeLoanTaxBenefit(loan, rate, years, bracket);
  return [
    `Loan: ${money(loan)} at ${rate}% for ${years} years`,
    `First-year interest:       ${money(r.firstYearInterest)}`,
    "Old-regime limits assumed: Section 24(b) ₹2,00,000; Section 80C ₹1,50,000.",
    `Eligible interest deduction: ${money(r.interestDeduction)}`,
    `Eligible principal (80C):    ${money(r.principalDeduction)}`,
    `Estimated tax saved at ${bracket}%: ${money(r.taxSaved)}`,
    "",
    "Estimate only, not tax advice. Limits and eligibility depend on the property, regime and year.",
  ].join("\n");
}

/* ── IRR / NPV / XIRR ────────────────────────────────────────────────────── */

export function parseNumberList(input: string): number[] {
  const parts = input.split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) throw new Error("Enter at least one number.");
  const values = parts.map((p) => Number(p));
  if (values.some((v) => !Number.isFinite(v))) throw new Error("Every cash flow must be a number.");
  return values;
}

export function npv(ratePercent: number, cashFlows: number[]): number {
  if (cashFlows.length === 0) throw new Error("Enter at least one cash flow.");
  if (!Number.isFinite(ratePercent) || ratePercent <= -100) throw new Error("Discount rate must be greater than -100%.");
  const r = ratePercent / 100;
  return cashFlows.reduce((sum, cf, t) => sum + cf / (1 + r) ** t, 0);
}

function solveRate(fn: (rate: number) => number): number {
  let low = -0.9999;
  let high = 10;
  let fLow = fn(low);
  let fHigh = fn(high);
  for (let i = 0; i < 200 && !Number.isFinite(fLow); i += 1) { low = (low - 1) / 2; fLow = fn(low); }
  if (fLow * fHigh > 0) {
    low = -0.9999;
    high = 100;
    fLow = fn(low);
    fHigh = fn(high);
    if (fLow * fHigh > 0) throw new Error("Could not find an internal rate of return with these cash flows.");
  }
  for (let i = 0; i < 200; i += 1) {
    const mid = (low + high) / 2;
    const fMid = fn(mid);
    if (Math.abs(fMid) < 1e-9) return mid;
    if (fLow * fMid <= 0) { high = mid; fHigh = fMid; }
    else { low = mid; fLow = fMid; }
  }
  return (low + high) / 2;
}

export function irr(cashFlows: number[]): number {
  if (cashFlows.length < 2) throw new Error("IRR needs at least two cash flows.");
  const hasPositive = cashFlows.some((v) => v > 0);
  const hasNegative = cashFlows.some((v) => v < 0);
  if (!hasPositive || !hasNegative) throw new Error("Cash flows need at least one negative and one positive value.");
  return solveRate((r) => cashFlows.reduce((sum, cf, t) => sum + cf / (1 + r) ** t, 0)) * 100;
}

export function xirr(flows: { date: string; amount: number }[]): number {
  if (flows.length < 2) throw new Error("XIRR needs at least two dated cash flows.");
  const parsed = flows.map((f) => {
    const time = Date.parse(f.date);
    if (Number.isNaN(time)) throw new Error(`Invalid date: ${f.date}`);
    if (!Number.isFinite(f.amount)) throw new Error("Every amount must be a number.");
    return { time, amount: f.amount };
  });
  const start = parsed[0].time;
  const hasPositive = parsed.some((f) => f.amount > 0);
  const hasNegative = parsed.some((f) => f.amount < 0);
  if (!hasPositive || !hasNegative) throw new Error("Cash flows need at least one negative and one positive amount.");
  return solveRate((r) =>
    parsed.reduce((sum, f) => sum + f.amount / (1 + r) ** ((f.time - start) / (365 * 24 * 3600 * 1000)), 0)
  ) * 100;
}

export function parseXirrInput(text: string): { date: string; amount: number }[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error("Enter at least two lines of date, amount.");
  return lines.map((line) => {
    const parts = line.split(/[,;\t]+/).map((p) => p.trim());
    if (parts.length !== 2) throw new Error(`Each line needs a date and amount: "${line}"`);
    const amount = Number(parts[1]);
    if (!Number.isFinite(amount)) throw new Error(`Invalid amount in line: "${line}"`);
    if (Number.isNaN(Date.parse(parts[0]))) throw new Error(`Invalid date in line: "${line}"`);
    return { date: parts[0], amount };
  });
}

/* ── Loan eligibility ────────────────────────────────────────────────────── */

export function loanEligibility(monthlyIncome: number, existingEmi: number, annualRatePercent: number, tenureYears: number, foirPercent: number): { maxEmi: number; maxLoan: number; totalInterest: number } {
  if (!Number.isFinite(monthlyIncome) || monthlyIncome <= 0) throw new Error("Monthly income must be greater than zero.");
  if (!Number.isFinite(existingEmi) || existingEmi < 0) throw new Error("Existing EMI must be zero or greater.");
  if (!Number.isFinite(foirPercent) || foirPercent <= 0 || foirPercent > 100) throw new Error("FOIR must be between 0 and 100 percent.");
  if (!Number.isFinite(tenureYears) || tenureYears <= 0) throw new Error("Tenure must be greater than zero.");
  const maxEmi = Math.max(0, monthlyIncome * (foirPercent / 100) - existingEmi);
  const r = annualRatePercent / 100 / 12;
  const n = Math.round(tenureYears * 12);
  const maxLoan = r === 0 ? maxEmi * n : (maxEmi * ((1 + r) ** n - 1)) / (r * (1 + r) ** n);
  return { maxEmi, maxLoan, totalInterest: maxEmi * n - maxLoan };
}

/* ── Net worth ───────────────────────────────────────────────────────────── */

export function netWorth(assets: number[], liabilities: number[]): { totalAssets: number; totalLiabilities: number; net: number } {
  for (const v of [...assets, ...liabilities]) if (!Number.isFinite(v) || v < 0) throw new Error("All amounts must be zero or greater.");
  const totalAssets = assets.reduce((a, b) => a + b, 0);
  const totalLiabilities = liabilities.reduce((a, b) => a + b, 0);
  return { totalAssets, totalLiabilities, net: totalAssets - totalLiabilities };
}

/* ── Retirement ──────────────────────────────────────────────────────────── */

export function retirementCalculator(currentAge: number, retirementAge: number, monthlyExpense: number, inflationPercent: number, currentSavings: number, monthlyInvestment: number, returnPercent: number): { corpusNeeded: number; projectedCorpus: number; gap: number; years: number } {
  if (!Number.isFinite(currentAge) || currentAge < 15 || currentAge > 100) throw new Error("Current age must be between 15 and 100.");
  if (!Number.isFinite(retirementAge) || retirementAge <= currentAge || retirementAge > 100) throw new Error("Retirement age must be greater than current age.");
  if (!Number.isFinite(monthlyExpense) || monthlyExpense <= 0) throw new Error("Monthly expenses must be greater than zero.");
  const years = Math.round(retirementAge - currentAge);
  const annualReturn = returnPercent / 100 / 12;
  const monthlyInflation = inflationPercent / 100 / 12;
  const expenseAtRetirement = monthlyExpense * (1 + monthlyInflation) ** (years * 12);
  // 25x annual expenses in today's money, inflated to retirement.
  const corpusNeeded = expenseAtRetirement * 12 * 25;
  const months = years * 12;
  const fvCurrent = currentSavings * (1 + annualReturn) ** months;
  const fvContrib = annualReturn === 0 ? monthlyInvestment * months : monthlyInvestment * (((1 + annualReturn) ** months - 1) / annualReturn);
  const projectedCorpus = fvCurrent + fvContrib;
  return { corpusNeeded, projectedCorpus, gap: corpusNeeded - projectedCorpus, years };
}

export function formatRetirement(...input: Parameters<typeof retirementCalculator>): string {
  const [age, retireAge, expense, inflation, savings, invest, ret] = input;
  const r = retirementCalculator(age, retireAge, expense, inflation, savings, invest, ret);
  return [
    `Years to retirement: ${r.years}`,
    `Monthly expense at retirement: ${money(expense * (1 + inflation / 100 / 12) ** (r.years * 12))}`,
    `Corpus needed (25x annual): ${money(r.corpusNeeded)}`,
    `Projected corpus: ${money(r.projectedCorpus)}`,
    r.gap > 0 ? `Shortfall: ${money(r.gap)}` : `Surplus: ${money(-r.gap)}`,
    "",
    "Assumes expenses continue at the same rate and uses a 25x annual expense target. Actual returns vary.",
  ].join("\n");
}

/* ── ROI ─────────────────────────────────────────────────────────────────── */

export function roi(initial: number, finalValue: number, years: number): { profit: number; roiPercent: number; annualizedPercent: number } {
  if (!Number.isFinite(initial) || initial <= 0) throw new Error("Initial investment must be greater than zero.");
  if (!Number.isFinite(finalValue) || finalValue < 0) throw new Error("Final value must be zero or greater.");
  if (!Number.isFinite(years) || years <= 0) throw new Error("Holding period must be greater than zero.");
  const profit = finalValue - initial;
  return {
    profit,
    roiPercent: (profit / initial) * 100,
    annualizedPercent: ((finalValue / initial) ** (1 / years) - 1) * 100,
  };
}

/* ── Sales tax / VAT ─────────────────────────────────────────────────────── */

export function salesTax(amount: number, ratePercent: number, mode: "add" | "remove"): { tax: number; net: number; gross: number } {
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Amount must be zero or greater.");
  if (!Number.isFinite(ratePercent) || ratePercent < 0) throw new Error("Tax rate must be zero or greater.");
  if (mode === "add") {
    const tax = amount * (ratePercent / 100);
    return { tax, net: amount, gross: amount + tax };
  }
  const net = amount / (1 + ratePercent / 100);
  return { tax: amount - net, net, gross: amount };
}

/* ── Savings goal ────────────────────────────────────────────────────────── */

export function savingsGoal(goal: number, currentSavings: number, months: number, annualReturnPercent: number): { monthlyNeeded: number; totalContributions: number; growth: number } {
  if (!Number.isFinite(goal) || goal <= 0) throw new Error("Goal amount must be greater than zero.");
  if (!Number.isFinite(currentSavings) || currentSavings < 0) throw new Error("Current savings must be zero or greater.");
  if (!Number.isFinite(months) || months < 1 || months > 1200) throw new Error("Months must be between 1 and 1200.");
  const r = annualReturnPercent / 100 / 12;
  const target = Math.max(0, goal - currentSavings * (1 + r) ** months);
  const monthlyNeeded = r === 0 ? target / months : (target * r) / ((1 + r) ** months - 1);
  const totalContributions = monthlyNeeded * months;
  return { monthlyNeeded, totalContributions, growth: goal - currentSavings - totalContributions };
}

/* ── Stock average ───────────────────────────────────────────────────────── */

export function stockAverage(existingShares: number, existingPrice: number, newShares: number, newPrice: number): { totalShares: number; averagePrice: number; totalInvested: number } {
  if (![existingShares, existingPrice, newShares, newPrice].every((n) => Number.isFinite(n) && n >= 0)) throw new Error("Enter non-negative numbers.");
  const totalShares = existingShares + newShares;
  if (totalShares <= 0) throw new Error("Total shares must be greater than zero.");
  const totalInvested = existingShares * existingPrice + newShares * newPrice;
  return { totalShares, averagePrice: totalInvested / totalShares, totalInvested };
}

/* ── 2048 helpers ────────────────────────────────────────────────────────── */

export type Direction = "up" | "down" | "left" | "right";

export function slideRow(row: number[]): { row: number[]; gained: number } {
  const compact = row.filter((n) => n !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < compact.length; i += 1) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      out.push(merged);
      gained += merged;
      i += 1;
    } else out.push(compact[i]);
  }
  while (out.length < row.length) out.push(0);
  return { row: out, gained };
}

export function moveBoard(board: number[][], direction: Direction): { board: number[][]; moved: boolean; gained: number } {
  const size = board.length;
  const rotated: number[][] = Array.from({ length: size }, () => Array<number>(size).fill(0));
  const copy = board.map((row) => [...row]);
  let source: number[][];
  if (direction === "left") source = copy;
  else if (direction === "right") source = copy.map((row) => [...row].reverse());
  else if (direction === "up") {
    source = Array.from({ length: size }, (_, c) => copy.map((row) => row[c]));
  } else {
    source = Array.from({ length: size }, (_, c) => copy.map((row) => row[c]).reverse());
  }
  let gained = 0;
  const slid = source.map((row) => {
    const r = slideRow(row);
    gained += r.gained;
    return r.row;
  });
  if (direction === "right") {
    source = slid.map((row) => [...row].reverse());
  } else if (direction === "left") source = slid;
  else if (direction === "up") {
    for (let c = 0; c < size; c += 1) for (let r = 0; r < size; r += 1) rotated[r][c] = slid[c][r];
  } else {
    for (let c = 0; c < size; c += 1) for (let r = 0; r < size; r += 1) rotated[size - 1 - r][c] = slid[c][r];
  }
  if (direction === "left" || direction === "right") {
    const result = source;
    const moved = JSON.stringify(result) !== JSON.stringify(board);
    return { board: result, moved, gained };
  }
  const moved = JSON.stringify(rotated) !== JSON.stringify(board);
  return { board: rotated, moved, gained };
}

export function spawnTile(board: number[][], rng: () => number = Math.random): number[][] {
  const empty: [number, number][] = [];
  for (let r = 0; r < board.length; r += 1) for (let c = 0; c < board[r].length; c += 1) if (board[r][c] === 0) empty.push([r, c]);
  if (empty.length === 0) return board.map((row) => [...row]);
  const [r, c] = empty[Math.min(empty.length - 1, Math.floor(rng() * empty.length))];
  const next = board.map((row) => [...row]);
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function hasMoves(board: number[][]): boolean {
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      if (board[r][c] === 0) return true;
      if (c + 1 < board[r].length && board[r][c] === board[r][c + 1]) return true;
      if (r + 1 < board.length && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

/* ── Bingo card ──────────────────────────────────────────────────────────── */

export function generateBingoCard(words: string[], size = 5, rng: () => number = Math.random): (string | null)[][] {
  if (!Number.isInteger(size) || size < 3 || size > 5) throw new Error("Choose a bingo card size from 3x3 to 5x5.");
  const unique = Array.from(new Set(words.map((w) => w.trim()).filter(Boolean)));
  const required = size % 2 === 1 ? size * size - 1 : size * size;
  if (unique.length < required) throw new Error(`Add at least ${required} unique entries for a ${size}x${size} card.`);
  const pool = [...unique];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const card: (string | null)[][] = [];
  let idx = 0;
  for (let r = 0; r < size; r += 1) {
    const row: (string | null)[] = [];
    for (let c = 0; c < size; c += 1) {
      if (size % 2 === 1 && r === Math.floor(size / 2) && c === Math.floor(size / 2)) row.push(null);
      else row.push(pool[idx++]);
    }
    card.push(row);
  }
  return card;
}
