"use client";

import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import {
  cashFlow,
  commissionCalculator,
  creditCardInterest,
  dividendYield,
  emergencyFund,
  expenseTrackerReport,
  formatBudget,
  formatCashFlow,
  formatDebtPayoff,
  formatFire,
  formatGrossMargin,
  formatHomeLoanTaxBenefit,
  formatRetirement,
  irr,
  loanEligibility,
  netWorth,
  npv,
  parseNumberList,
  parseXirrInput,
  roi,
  salesTax,
  savingsGoal,
  stockAverage,
  xirr,
  type BudgetInput,
} from "@/lib/engines/phase28";

function tool(slug: string, config: FormToolConfig) {
  return <ConfigFormTool slug={slug} config={config} />;
}

function money(n: number): string {
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function BudgetPlanner() {
  return tool("budget-planner", {
    fields: [
      { id: "income", label: "Monthly income", type: "number", defaultValue: "80000", min: 0 },
      { id: "housing", label: "Housing / rent", type: "number", defaultValue: "22000", min: 0 },
      { id: "food", label: "Food and groceries", type: "number", defaultValue: "10000", min: 0 },
      { id: "transport", label: "Transport", type: "number", defaultValue: "5000", min: 0 },
      { id: "utilities", label: "Utilities and bills", type: "number", defaultValue: "4000", min: 0 },
      { id: "savings", label: "Planned savings", type: "number", defaultValue: "16000", min: 0 },
      { id: "other", label: "Other spending", type: "number", defaultValue: "8000", min: 0 },
    ],
    run: (v) => formatBudget({
      income: Number(v.income), housing: Number(v.housing), food: Number(v.food), transport: Number(v.transport),
      utilities: Number(v.utilities), savings: Number(v.savings), other: Number(v.other),
    } as BudgetInput),
    outputLabel: "Monthly budget summary",
    fileName: "budget-plan.txt",
  });
}

export function CashFlowCalculator() {
  return tool("cash-flow-calculator", {
    fields: [
      { id: "salary", label: "Monthly income", type: "number", defaultValue: "75000", min: 0 },
      { id: "otherIncome", label: "Other monthly income", type: "number", defaultValue: "5000", min: 0 },
      { id: "fixedExpenses", label: "Fixed expenses (rent, bills)", type: "number", defaultValue: "26000", min: 0 },
      { id: "variableExpenses", label: "Variable expenses", type: "number", defaultValue: "14000", min: 0 },
      { id: "debtPayments", label: "Debt payments", type: "number", defaultValue: "9000", min: 0 },
    ],
    run: (v) => formatCashFlow({ salary: Number(v.salary), otherIncome: Number(v.otherIncome), fixedExpenses: Number(v.fixedExpenses), variableExpenses: Number(v.variableExpenses), debtPayments: Number(v.debtPayments) }),
    outputLabel: "Monthly cash flow",
    fileName: "cash-flow.txt",
  });
}

export function CommissionCalculator() {
  return tool("commission-calculator", {
    fields: [
      { id: "sales", label: "Sales amount", type: "number", defaultValue: "250000", min: 0 },
      { id: "rate", label: "Commission rate (%)", type: "number", defaultValue: "5", min: 0, max: 100, step: 0.1 },
      { id: "base", label: "Base salary (optional)", type: "number", defaultValue: "0", min: 0 },
    ],
    run: (v) => {
      const r = commissionCalculator(Number(v.sales), Number(v.rate), Number(v.base));
      return `Sales: ${money(Number(v.sales))}\nCommission rate: ${v.rate}%\nCommission: ${money(r.commission)}\nBase salary: ${money(Number(v.base))}\nTotal earnings: ${money(r.total)}`;
    },
    outputLabel: "Commission breakdown",
    fileName: "commission.txt",
  });
}

export function CreditCardInterestCalculator() {
  return tool("credit-card-interest-calculator", {
    fields: [
      { id: "balance", label: "Card balance", type: "number", defaultValue: "50000", min: 0 },
      { id: "apr", label: "Annual interest rate (%)", type: "number", defaultValue: "42", min: 0, step: 0.1 },
      { id: "payment", label: "Monthly payment", type: "number", defaultValue: "5000", min: 0 },
    ],
    run: (v) => {
      const balance = Number(v.balance);
      const apr = Number(v.apr);
      const payment = Number(v.payment);
      const r = creditCardInterest(balance, apr, payment);
      return `Starting balance: ${money(balance)}\nAPR: ${apr}%\nMonthly payment: ${money(payment)}\nMonths to clear: ${r.months} (${(r.months / 12).toFixed(1)} years)\nTotal interest: ${money(r.totalInterest)}\nTotal paid: ${money(balance + r.totalInterest)}`;
    },
    outputLabel: "Payoff estimate",
    fileName: "credit-card-payoff.txt",
  });
}

export function DebtPayoffCalculator() {
  return tool("debt-payoff-calculator", {
    fields: [
      { id: "balance", label: "Debt balance", type: "number", defaultValue: "200000", min: 0 },
      { id: "apr", label: "Interest rate (%)", type: "number", defaultValue: "14", min: 0, step: 0.1 },
      { id: "payment", label: "Monthly payment", type: "number", defaultValue: "8000", min: 0 },
      { id: "extra", label: "Extra monthly payment", type: "number", defaultValue: "2000", min: 0 },
    ],
    run: (v) => formatDebtPayoff(Number(v.balance), Number(v.apr), Number(v.payment), Number(v.extra)),
    outputLabel: "Debt payoff plan",
    fileName: "debt-payoff.txt",
  });
}

export function DividendYieldCalculator() {
  return tool("dividend-yield-calculator", {
    fields: [
      { id: "dividend", label: "Annual dividend per share", type: "number", defaultValue: "18", min: 0, step: 0.01 },
      { id: "price", label: "Share price", type: "number", defaultValue: "360", min: 0, step: 0.01 },
      { id: "shares", label: "Shares owned", type: "number", defaultValue: "100", min: 0, step: 1 },
    ],
    run: (v) => {
      const r = dividendYield(Number(v.dividend), Number(v.price), Number(v.shares));
      return `Annual dividend per share: ${money(Number(v.dividend))}\nShare price: ${money(Number(v.price))}\nDividend yield: ${r.yieldPercent.toFixed(2)}%\nAnnual dividend income: ${money(r.annualIncome)}\nInvestment value: ${money(Number(v.price) * Number(v.shares))}`;
    },
    outputLabel: "Dividend yield",
    fileName: "dividend-yield.txt",
  });
}

export function EmergencyFundCalculator() {
  return tool("emergency-fund-calculator", {
    fields: [
      { id: "expenses", label: "Monthly essential expenses", type: "number", defaultValue: "45000", min: 0 },
      { id: "months", label: "Months of cover", type: "number", defaultValue: "6", min: 1, max: 60 },
      { id: "saved", label: "Current emergency savings", type: "number", defaultValue: "50000", min: 0 },
    ],
    run: (v) => {
      const r = emergencyFund(Number(v.expenses), Number(v.months), Number(v.saved));
      return `Monthly expenses: ${money(Number(v.expenses))}\nTarget cover: ${v.months} months\nEmergency fund target: ${money(r.target)}\nCurrent savings: ${money(Number(v.saved))}\nStill needed: ${money(r.gap)}\nProgress: ${(r.progress * 100).toFixed(1)}%`;
    },
    outputLabel: "Emergency fund plan",
    fileName: "emergency-fund.txt",
  });
}

export function ExpenseTracker() {
  return tool("expense-tracker", {
    fields: [
      { id: "entries", label: "Expenses — one per line: description, amount, category", type: "textarea", defaultValue: "Groceries, 4200, Food\nMetro card, 800, Transport\nElectricity, 1500, Utilities\nDinner out, 1800, Food", rows: 9, wide: true },
    ],
    run: (v) => expenseTrackerReport(v.entries),
    outputLabel: "Expense summary",
    fileName: "expenses.txt",
    submitLabel: "Total expenses",
  });
}

export function FireCalculator() {
  return tool("fire-calculator", {
    fields: [
      { id: "expenses", label: "Annual expenses", type: "number", defaultValue: "720000", min: 0 },
      { id: "rate", label: "Safe withdrawal rate (%)", type: "number", defaultValue: "4", min: 0.1, max: 20, step: 0.1 },
      { id: "current", label: "Current investments", type: "number", defaultValue: "1500000", min: 0 },
      { id: "annual", label: "Annual savings", type: "number", defaultValue: "600000", min: 0 },
      { id: "returns", label: "Expected annual return (%)", type: "number", defaultValue: "10", step: 0.1 },
    ],
    run: (v) => formatFire([Number(v.expenses), Number(v.rate), Number(v.current), Number(v.annual), Number(v.returns)]),
    outputLabel: "FIRE projection",
    fileName: "fire-plan.txt",
  });
}

export function GrossMarginCalculator() {
  return tool("gross-margin-calculator", {
    fields: [
      { id: "revenue", label: "Revenue", type: "number", defaultValue: "500000", min: 0 },
      { id: "cogs", label: "Cost of goods sold", type: "number", defaultValue: "300000", min: 0 },
    ],
    run: (v) => formatGrossMargin(Number(v.revenue), Number(v.cogs)),
    outputLabel: "Gross margin",
    fileName: "gross-margin.txt",
  });
}

export function HomeLoanTaxBenefitCalculator() {
  return tool("home-loan-tax-benefit-calculator", {
    fields: [
      { id: "loan", label: "Home loan amount", type: "number", defaultValue: "4000000", min: 0 },
      { id: "rate", label: "Annual interest rate (%)", type: "number", defaultValue: "8.5", min: 0, step: 0.05 },
      { id: "years", label: "Loan tenure (years)", type: "number", defaultValue: "20", min: 1, max: 40 },
      { id: "bracket", label: "Marginal tax bracket (%)", type: "number", defaultValue: "30", min: 0, max: 50 },
    ],
    run: (v) => formatHomeLoanTaxBenefit(Number(v.loan), Number(v.rate), Number(v.years), Number(v.bracket)),
    outputLabel: "Estimated tax benefit",
    fileName: "home-loan-tax-benefit.txt",
  });
}

export function IrrCalculator() {
  return tool("irr-calculator", {
    fields: [
      { id: "flows", label: "Cash flows (separated by spaces or commas)", type: "text", defaultValue: "-100000, 25000, 30000, 35000, 40000" },
    ],
    run: (v) => {
      const flows = parseNumberList(v.flows);
      return `Cash flows: ${flows.join(", ")}\nIRR: ${irr(flows).toFixed(4)}%`;
    },
    outputLabel: "Internal rate of return",
    fileName: "irr.txt",
  });
}

export function LoanEligibilityCalculator() {
  return tool("loan-eligibility-calculator", {
    fields: [
      { id: "income", label: "Net monthly income", type: "number", defaultValue: "100000", min: 0 },
      { id: "emi", label: "Existing monthly EMIs", type: "number", defaultValue: "10000", min: 0 },
      { id: "rate", label: "Interest rate (% p.a.)", type: "number", defaultValue: "9", min: 0, step: 0.1 },
      { id: "years", label: "Tenure (years)", type: "number", defaultValue: "20", min: 1, max: 40 },
      { id: "foir", label: "FOIR limit (%)", type: "number", defaultValue: "50", min: 1, max: 100 },
    ],
    run: (v) => {
      const r = loanEligibility(Number(v.income), Number(v.emi), Number(v.rate), Number(v.years), Number(v.foir));
      return `Eligible EMI: ${money(r.maxEmi)}\nEstimated maximum loan: ${money(r.maxLoan)}\nTotal interest over tenure: ${money(r.totalInterest)}\n\nLenders apply their own credit and risk checks; this is an estimate only.`;
    },
    outputLabel: "Estimated loan eligibility",
    fileName: "loan-eligibility.txt",
  });
}

export function NetWorthCalculator() {
  return tool("net-worth-calculator", {
    fields: [
      { id: "cash", label: "Cash and bank balances", type: "number", defaultValue: "200000", min: 0 },
      { id: "investments", label: "Investments", type: "number", defaultValue: "1500000", min: 0 },
      { id: "property", label: "Property value", type: "number", defaultValue: "4000000", min: 0 },
      { id: "otherAssets", label: "Other assets", type: "number", defaultValue: "100000", min: 0 },
      { id: "homeLoan", label: "Home loan outstanding", type: "number", defaultValue: "2500000", min: 0 },
      { id: "otherDebt", label: "Other debts", type: "number", defaultValue: "150000", min: 0 },
    ],
    run: (v) => {
      const r = netWorth([Number(v.cash), Number(v.investments), Number(v.property), Number(v.otherAssets)], [Number(v.homeLoan), Number(v.otherDebt)]);
      return `Total assets: ${money(r.totalAssets)}\nTotal liabilities: ${money(r.totalLiabilities)}\nNet worth: ${money(r.net)}`;
    },
    outputLabel: "Net worth statement",
    fileName: "net-worth.txt",
  });
}

export function NpvCalculator() {
  return tool("npv-calculator", {
    fields: [
      { id: "rate", label: "Discount rate (%)", type: "number", defaultValue: "10", step: 0.1 },
      { id: "flows", label: "Cash flows (t=0, t=1, …)", type: "text", defaultValue: "-100000, 30000, 35000, 40000, 45000" },
    ],
    run: (v) => {
      const flows = parseNumberList(v.flows);
      const rate = Number(v.rate);
      return `Discount rate: ${rate}%\nCash flows: ${flows.join(", ")}\nNPV: ${money(npv(rate, flows))}`;
    },
    outputLabel: "Net present value",
    fileName: "npv.txt",
  });
}

export function RetirementCalculator() {
  return tool("retirement-calculator", {
    fields: [
      { id: "age", label: "Current age", type: "number", defaultValue: "30", min: 15, max: 100 },
      { id: "retireAge", label: "Retirement age", type: "number", defaultValue: "60", min: 16, max: 100 },
      { id: "expense", label: "Current monthly expenses", type: "number", defaultValue: "50000", min: 0 },
      { id: "inflation", label: "Inflation (%)", type: "number", defaultValue: "6", step: 0.1 },
      { id: "savings", label: "Current savings", type: "number", defaultValue: "1000000", min: 0 },
      { id: "monthly", label: "Monthly investment", type: "number", defaultValue: "20000", min: 0 },
      { id: "returns", label: "Expected return (%)", type: "number", defaultValue: "10", step: 0.1 },
    ],
    run: (v) => formatRetirement(Number(v.age), Number(v.retireAge), Number(v.expense), Number(v.inflation), Number(v.savings), Number(v.monthly), Number(v.returns)),
    outputLabel: "Retirement projection",
    fileName: "retirement-plan.txt",
  });
}

export function RoiCalculator() {
  return tool("roi-calculator", {
    fields: [
      { id: "initial", label: "Initial investment", type: "number", defaultValue: "100000", min: 0 },
      { id: "final", label: "Final value", type: "number", defaultValue: "180000", min: 0 },
      { id: "years", label: "Holding period (years)", type: "number", defaultValue: "5", min: 0.1, step: 0.1 },
    ],
    run: (v) => {
      const r = roi(Number(v.initial), Number(v.final), Number(v.years));
      return `Initial investment: ${money(Number(v.initial))}\nFinal value: ${money(Number(v.final))}\nProfit: ${money(r.profit)}\nReturn on investment: ${r.roiPercent.toFixed(2)}%\nAnnualized return (CAGR): ${r.annualizedPercent.toFixed(2)}%`;
    },
    outputLabel: "ROI analysis",
    fileName: "roi.txt",
  });
}

export function SalesTaxCalculator() {
  return tool("sales-tax-calculator", {
    fields: [
      { id: "amount", label: "Amount", type: "number", defaultValue: "1000", min: 0 },
      { id: "rate", label: "Sales tax rate (%)", type: "number", defaultValue: "8", min: 0, step: 0.01 },
      { id: "mode", label: "Calculation", type: "select", defaultValue: "add", options: [{ value: "add", label: "Add tax to amount" }, { value: "remove", label: "Remove tax from total" }] },
    ],
    run: (v) => {
      const r = salesTax(Number(v.amount), Number(v.rate), v.mode as "add" | "remove");
      return `Net amount: ${money(r.net)}\nSales tax: ${money(r.tax)}\nGross total: ${money(r.gross)}`;
    },
    outputLabel: "Sales tax breakdown",
    fileName: "sales-tax.txt",
  });
}

export function SavingsGoalCalculator() {
  return tool("savings-goal-calculator", {
    fields: [
      { id: "goal", label: "Savings goal", type: "number", defaultValue: "500000", min: 0 },
      { id: "current", label: "Current savings", type: "number", defaultValue: "50000", min: 0 },
      { id: "months", label: "Months to goal", type: "number", defaultValue: "24", min: 1, max: 1200 },
      { id: "returns", label: "Expected annual return (%)", type: "number", defaultValue: "6", step: 0.1 },
    ],
    run: (v) => {
      const r = savingsGoal(Number(v.goal), Number(v.current), Number(v.months), Number(v.returns));
      return `Goal: ${money(Number(v.goal))}\nTime: ${v.months} months\nMonthly saving needed: ${money(r.monthlyNeeded)}\nTotal contributions: ${money(r.totalContributions)}\nInvestment growth: ${money(Math.max(0, r.growth))}`;
    },
    outputLabel: "Monthly savings target",
    fileName: "savings-goal.txt",
  });
}

export function StockAverageCalculator() {
  return tool("stock-average-calculator", {
    fields: [
      { id: "existingShares", label: "Existing shares", type: "number", defaultValue: "50", min: 0, step: 1 },
      { id: "existingPrice", label: "Existing average price", type: "number", defaultValue: "120", min: 0, step: 0.01 },
      { id: "newShares", label: "New shares bought", type: "number", defaultValue: "25", min: 0, step: 1 },
      { id: "newPrice", label: "New purchase price", type: "number", defaultValue: "96", min: 0, step: 0.01 },
    ],
    run: (v) => {
      const r = stockAverage(Number(v.existingShares), Number(v.existingPrice), Number(v.newShares), Number(v.newPrice));
      return `Total shares: ${r.totalShares}\nTotal invested: ${money(r.totalInvested)}\nNew average price: ${money(r.averagePrice)}`;
    },
    outputLabel: "Averaged stock position",
    fileName: "stock-average.txt",
  });
}

export function VatCalculator() {
  return tool("vat-calculator", {
    fields: [
      { id: "amount", label: "Amount", type: "number", defaultValue: "10000", min: 0 },
      { id: "rate", label: "VAT rate (%)", type: "number", defaultValue: "20", min: 0, step: 0.01 },
      { id: "mode", label: "Calculation", type: "select", defaultValue: "add", options: [{ value: "add", label: "Add VAT to amount" }, { value: "remove", label: "Remove VAT from total" }] },
    ],
    run: (v) => {
      const r = salesTax(Number(v.amount), Number(v.rate), v.mode as "add" | "remove");
      return `Net amount: ${money(r.net)}\nVAT: ${money(r.tax)}\nGross total: ${money(r.gross)}`;
    },
    outputLabel: "VAT breakdown",
    fileName: "vat.txt",
  });
}

export function XirrCalculator() {
  return tool("xirr-calculator", {
    fields: [
      { id: "flows", label: "Cash flows — one per line: date, amount", type: "textarea", defaultValue: "2021-01-01, -100000\n2021-07-01, -25000\n2023-01-01, 30000\n2025-01-01, 120000", rows: 8, wide: true },
    ],
    run: (v) => `XIRR: ${xirr(parseXirrInput(v.flows)).toFixed(4)}%\nFlows: ${parseXirrInput(v.flows).length}`,
    outputLabel: "Extended internal rate of return",
    fileName: "xirr.txt",
  });
}

export { cashFlow as computeCashFlow };
