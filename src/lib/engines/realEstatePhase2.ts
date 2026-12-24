export interface CapRateInput {
  propertyPrice: number;
  grossAnnualIncome: number;
  annualOperatingExpenses: number;
}

export interface CapRateResult {
  netOperatingIncome: number;
  capRatePercent: number;
  expenseRatioPercent: number;
}

export function calculateCapRate(input: CapRateInput): CapRateResult {
  const { propertyPrice, grossAnnualIncome, annualOperatingExpenses } = input;
  if (!Number.isFinite(propertyPrice) || propertyPrice <= 0) {
    throw new Error("Property price must be greater than zero.");
  }
  if (!Number.isFinite(grossAnnualIncome) || grossAnnualIncome <= 0) {
    throw new Error("Gross annual income must be greater than zero.");
  }
  if (!Number.isFinite(annualOperatingExpenses) || annualOperatingExpenses < 0) {
    throw new Error("Operating expenses cannot be negative.");
  }
  if (annualOperatingExpenses >= grossAnnualIncome) {
    throw new Error("Operating expenses must be less than gross annual income.");
  }
  const netOperatingIncome = grossAnnualIncome - annualOperatingExpenses;
  return {
    netOperatingIncome: Math.round(netOperatingIncome * 100) / 100,
    capRatePercent: Math.round((netOperatingIncome / propertyPrice) * 10000) / 100,
    expenseRatioPercent: Math.round((annualOperatingExpenses / grossAnnualIncome) * 10000) / 100,
  };
}

export interface CashOnCashInput {
  annualCashFlow: number;
  totalCashInvested: number;
}

export interface CashOnCashResult {
  cashOnCashPercent: number;
  annualCashFlow: number;
  totalCashInvested: number;
}

export function calculateCashOnCashReturn(input: CashOnCashInput): CashOnCashResult {
  const { annualCashFlow, totalCashInvested } = input;
  if (!Number.isFinite(annualCashFlow) || Math.abs(annualCashFlow) > 1e13) {
    throw new Error("Annual cash flow must be a valid amount.");
  }
  if (!Number.isFinite(totalCashInvested) || totalCashInvested <= 0) {
    throw new Error("Total cash invested must be greater than zero.");
  }
  return {
    cashOnCashPercent: Math.round((annualCashFlow / totalCashInvested) * 10000) / 100,
    annualCashFlow,
    totalCashInvested,
  };
}

export interface DownPaymentInput {
  homePrice: number;
  downPaymentPercent: number;
  annualInterestRate: number;
  tenureYears: number;
}

export interface DownPaymentResult {
  downPayment: number;
  loanAmount: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateDownPayment(input: DownPaymentInput): DownPaymentResult {
  const { homePrice, downPaymentPercent, annualInterestRate, tenureYears } = input;
  if (!Number.isFinite(homePrice) || homePrice <= 0) {
    throw new Error("Home price must be greater than zero.");
  }
  if (!Number.isFinite(downPaymentPercent) || downPaymentPercent < 0 || downPaymentPercent > 100) {
    throw new Error("Down payment must be between 0 and 100%.");
  }
  if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0 || annualInterestRate > 30) {
    throw new Error("Interest rate must be between 0 and 30%.");
  }
  if (!Number.isFinite(tenureYears) || tenureYears < 1 || tenureYears > 40) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }
  const downPayment = homePrice * (downPaymentPercent / 100);
  const loanAmount = homePrice - downPayment;
  const months = Math.round(tenureYears * 12);
  let monthlyEmi = 0;
  if (loanAmount > 0) {
    const monthlyRate = annualInterestRate / 12 / 100;
    monthlyEmi =
      monthlyRate === 0
        ? loanAmount / months
        : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) /
          (Math.pow(1 + monthlyRate, months) - 1);
  }
  const totalPayment = monthlyEmi * months;
  return {
    downPayment: roundMoney(downPayment),
    loanAmount: roundMoney(loanAmount),
    monthlyEmi: roundMoney(monthlyEmi),
    totalInterest: roundMoney(totalPayment - loanAmount),
    totalPayment: roundMoney(totalPayment),
  };
}

export interface HomeEquityInput {
  homeValue: number;
  mortgageBalance: number;
}

export interface HomeEquityResult {
  equity: number;
  equityPercent: number;
  loanToValuePercent: number;
  borrowableAt80: number;
}

export function calculateHomeEquity(input: HomeEquityInput): HomeEquityResult {
  const { homeValue, mortgageBalance } = input;
  if (!Number.isFinite(homeValue) || homeValue <= 0) {
    throw new Error("Home value must be greater than zero.");
  }
  if (!Number.isFinite(mortgageBalance) || mortgageBalance < 0) {
    throw new Error("Mortgage balance cannot be negative.");
  }
  const equity = homeValue - mortgageBalance;
  return {
    equity: roundMoney(equity),
    equityPercent: Math.round((equity / homeValue) * 10000) / 100,
    loanToValuePercent: Math.round((mortgageBalance / homeValue) * 10000) / 100,
    borrowableAt80: roundMoney(Math.max(0, homeValue * 0.8 - mortgageBalance)),
  };
}

export interface RealEstateCommissionInput {
  salePrice: number;
  commissionPercent: number;
  listingAgentSharePercent?: number;
}

export interface RealEstateCommissionResult {
  totalCommission: number;
  listingAgentShare: number;
  coAgentShare: number;
  listingSharePercent: number;
  coAgentSharePercent: number;
  netSellerProceeds: number;
}

export function calculateRealEstateCommission(
  input: RealEstateCommissionInput
): RealEstateCommissionResult {
  const { salePrice, commissionPercent } = input;
  const listingShare = input.listingAgentSharePercent ?? 50;
  if (!Number.isFinite(salePrice) || salePrice <= 0) {
    throw new Error("Sale price must be greater than zero.");
  }
  if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 20) {
    throw new Error("Commission rate must be between 0 and 20%.");
  }
  if (!Number.isFinite(listingShare) || listingShare < 0 || listingShare > 100) {
    throw new Error("Listing agent share must be between 0 and 100%.");
  }
  const totalCommission = salePrice * (commissionPercent / 100);
  const listingAgentShare = totalCommission * (listingShare / 100);
  return {
    totalCommission: roundMoney(totalCommission),
    listingAgentShare: roundMoney(listingAgentShare),
    coAgentShare: roundMoney(totalCommission - listingAgentShare),
    listingSharePercent: listingShare,
    coAgentSharePercent: Math.round((100 - listingShare) * 100) / 100,
    netSellerProceeds: roundMoney(salePrice - totalCommission),
  };
}

export interface LoanToValueInput {
  loanAmount: number;
  propertyValue: number;
}

export interface LoanToValueResult {
  ltvPercent: number;
  downPayment: number;
  category: "Low risk" | "Moderate risk" | "High risk" | "Above 100%";
}

export function calculateLoanToValue(input: LoanToValueInput): LoanToValueResult {
  const { loanAmount, propertyValue } = input;
  if (!Number.isFinite(loanAmount) || loanAmount <= 0) {
    throw new Error("Loan amount must be greater than zero.");
  }
  if (!Number.isFinite(propertyValue) || propertyValue <= 0) {
    throw new Error("Property value must be greater than zero.");
  }
  const ltv = (loanAmount / propertyValue) * 100;
  const category: LoanToValueResult["category"] =
    ltv > 100
      ? "Above 100%"
      : ltv <= 80
        ? "Low risk"
        : ltv <= 90
          ? "Moderate risk"
          : "High risk";
  return {
    ltvPercent: Math.round(ltv * 100) / 100,
    downPayment: roundMoney(Math.max(0, propertyValue - loanAmount)),
    category,
  };
}
