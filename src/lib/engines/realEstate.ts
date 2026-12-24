export interface RentalYieldInput {
  propertyPrice: number;
  monthlyRent: number;
  annualExpenses?: number;
  monthsOccupied?: number;
}

export interface RentalYieldResult {
  annualRent: number;
  grossYieldPercent: number;
  netYieldPercent: number;
  netAnnualIncome: number;
  paybackYears: number | null;
}

export function calculateRentalYield(
  input: RentalYieldInput
): RentalYieldResult {
  const { propertyPrice, monthlyRent } = input;
  const annualExpenses = input.annualExpenses ?? 0;
  const monthsOccupied = input.monthsOccupied ?? 12;
  if (!Number.isFinite(propertyPrice) || propertyPrice <= 0) {
    throw new Error("Property price must be greater than zero.");
  }
  if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
    throw new Error("Monthly rent cannot be negative.");
  }
  if (!Number.isFinite(annualExpenses) || annualExpenses < 0) {
    throw new Error("Annual expenses cannot be negative.");
  }
  if (!Number.isFinite(monthsOccupied) || monthsOccupied < 0 || monthsOccupied > 12) {
    throw new Error("Occupied months must be between 0 and 12.");
  }
  const annualRent = monthlyRent * monthsOccupied;
  const netAnnualIncome = annualRent - annualExpenses;
  return {
    annualRent: Math.round(annualRent * 100) / 100,
    grossYieldPercent: Math.round((annualRent / propertyPrice) * 10000) / 100,
    netYieldPercent: Math.round((netAnnualIncome / propertyPrice) * 10000) / 100,
    netAnnualIncome: Math.round(netAnnualIncome * 100) / 100,
    paybackYears:
      netAnnualIncome > 0
        ? Math.round((propertyPrice / netAnnualIncome) * 100) / 100
        : null,
  };
}

export type AreaUnit = "sqft" | "sqyd" | "sqm" | "cent" | "acre";

const SQFT_PER_UNIT: Record<AreaUnit, number> = {
  sqft: 1,
  sqyd: 9,
  sqm: 10.7639104167,
  cent: 435.6,
  acre: 43560,
};

export const AREA_UNIT_LABELS: Record<AreaUnit, string> = {
  sqft: "Square feet",
  sqyd: "Square yards",
  sqm: "Square metres",
  cent: "Cents",
  acre: "Acres",
};

export interface PricePerAreaInput {
  price: number;
  area: number;
  unit: AreaUnit;
}

export interface PricePerAreaResult {
  areaSqft: number;
  pricePerSqft: number;
  pricePerSqyd: number;
  pricePerSqm: number;
}

export function calculatePricePerArea(
  input: PricePerAreaInput
): PricePerAreaResult {
  const { price, area, unit } = input;
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Property price must be greater than zero.");
  }
  if (!Number.isFinite(area) || area <= 0) {
    throw new Error("Area must be greater than zero.");
  }
  const factor = SQFT_PER_UNIT[unit];
  if (factor === undefined) {
    throw new Error("Choose a valid area unit.");
  }
  const areaSqft = area * factor;
  const pricePerSqft = price / areaSqft;
  return {
    areaSqft: Math.round(areaSqft * 100) / 100,
    pricePerSqft: Math.round(pricePerSqft * 100) / 100,
    pricePerSqyd: Math.round(pricePerSqft * 9 * 100) / 100,
    pricePerSqm: Math.round(pricePerSqft * SQFT_PER_UNIT.sqm * 100) / 100,
  };
}

export interface RentVsBuyInput {
  monthlyRent: number;
  annualRentIncreasePercent?: number;
  homePrice: number;
  downPayment: number;
  annualInterestRate: number;
  tenureYears: number;
  horizonYears: number;
  annualAppreciationPercent?: number;
  annualMaintenancePercent?: number;
}

export interface RentVsBuyResult {
  horizonYears: number;
  totalRentPaid: number;
  totalEmiPaid: number;
  maintenancePaid: number;
  remainingLoan: number;
  estimatedHomeValue: number;
  netBuyCost: number;
  cheaperOption: "rent" | "buy";
  difference: number;
}

function monthlyLoanPayment(
  principal: number,
  annualRate: number,
  months: number
): number {
  if (months <= 0) return 0;
  const rate = annualRate / 12 / 100;
  if (rate === 0) return principal / months;
  return (
    (principal * rate * Math.pow(1 + rate, months)) /
    (Math.pow(1 + rate, months) - 1)
  );
}

function loanBalanceAfter(
  principal: number,
  annualRate: number,
  months: number,
  paidMonths: number
): number {
  if (paidMonths >= months || principal <= 0) return 0;
  const rate = annualRate / 12 / 100;
  if (rate === 0) return principal - (principal / months) * paidMonths;
  const balance =
    principal * Math.pow(1 + rate, paidMonths) -
    monthlyLoanPayment(principal, annualRate, months) *
      ((Math.pow(1 + rate, paidMonths) - 1) / rate);
  return Math.max(0, balance);
}

export function calculateRentVsBuy(input: RentVsBuyInput): RentVsBuyResult {
  const {
    monthlyRent,
    homePrice,
    downPayment,
    annualInterestRate,
    tenureYears,
    horizonYears,
  } = input;
  const rentIncrease = input.annualRentIncreasePercent ?? 0;
  const appreciation = input.annualAppreciationPercent ?? 0;
  const maintenanceRate = input.annualMaintenancePercent ?? 0;

  if (!Number.isFinite(monthlyRent) || monthlyRent < 0) {
    throw new Error("Monthly rent cannot be negative.");
  }
  if (!Number.isFinite(homePrice) || homePrice <= 0) {
    throw new Error("Home price must be greater than zero.");
  }
  if (
    !Number.isFinite(downPayment) ||
    downPayment < 0 ||
    downPayment > homePrice
  ) {
    throw new Error("Down payment must be between zero and the home price.");
  }
  if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0 || annualInterestRate > 30) {
    throw new Error("Interest rate must be between 0 and 30%.");
  }
  if (!Number.isFinite(tenureYears) || tenureYears <= 0 || tenureYears > 40) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }
  if (!Number.isFinite(horizonYears) || horizonYears <= 0 || horizonYears > 50) {
    throw new Error("Comparison period must be between 1 and 50 years.");
  }
  if (!Number.isFinite(rentIncrease) || rentIncrease < -10 || rentIncrease > 30) {
    throw new Error("Annual rent increase must be between -10 and 30%.");
  }
  if (!Number.isFinite(appreciation) || appreciation < -10 || appreciation > 30) {
    throw new Error("Annual appreciation must be between -10 and 30%.");
  }
  if (!Number.isFinite(maintenanceRate) || maintenanceRate < 0 || maintenanceRate > 20) {
    throw new Error("Annual maintenance must be between 0 and 20%.");
  }

  const years = Math.round(horizonYears);
  const tenureMonths = Math.round(tenureYears * 12);
  const horizonMonths = years * 12;
  const loan = homePrice - downPayment;
  const emi = monthlyLoanPayment(loan, annualInterestRate, tenureMonths);
  const emiMonths = Math.min(horizonMonths, tenureMonths);
  const totalEmiPaid = emi * emiMonths;
  const remainingLoan = loanBalanceAfter(
    loan,
    annualInterestRate,
    tenureMonths,
    Math.min(horizonMonths, tenureMonths)
  );
  const maintenancePaid = homePrice * (maintenanceRate / 100) * years;
  const monthlyRentFirstYear = monthlyRent * 12;
  const growth = rentIncrease / 100;
  const totalRentPaid =
    Math.abs(growth) < 1e-9
      ? monthlyRentFirstYear * years
      : monthlyRentFirstYear * ((Math.pow(1 + growth, years) - 1) / growth);
  const estimatedHomeValue =
    homePrice * Math.pow(1 + appreciation / 100, years);
  const netBuyCost =
    downPayment + totalEmiPaid + maintenancePaid - (estimatedHomeValue - remainingLoan);
  const difference = netBuyCost - totalRentPaid;

  return {
    horizonYears: years,
    totalRentPaid: Math.round(totalRentPaid),
    totalEmiPaid: Math.round(totalEmiPaid),
    maintenancePaid: Math.round(maintenancePaid),
    remainingLoan: Math.round(remainingLoan),
    estimatedHomeValue: Math.round(estimatedHomeValue),
    netBuyCost: Math.round(netBuyCost),
    cheaperOption: difference <= 0 ? "buy" : "rent",
    difference: Math.round(Math.abs(difference)),
  };
}

export interface HomeAffordabilityInput {
  monthlyIncome: number;
  monthlyDebts?: number;
  downPayment: number;
  annualInterestRate: number;
  tenureYears: number;
  foirPercent?: number;
}

export interface HomeAffordabilityResult {
  maxMonthlyEmi: number;
  maxLoanAmount: number;
  maxPropertyPrice: number;
  downPaymentPercent: number;
}

export function calculateHomeAffordability(
  input: HomeAffordabilityInput
): HomeAffordabilityResult {
  const monthlyDebts = input.monthlyDebts ?? 0;
  const foir = input.foirPercent ?? 40;
  if (!Number.isFinite(input.monthlyIncome) || input.monthlyIncome <= 0) {
    throw new Error("Monthly income must be greater than zero.");
  }
  if (!Number.isFinite(monthlyDebts) || monthlyDebts < 0) {
    throw new Error("Monthly debts cannot be negative.");
  }
  if (!Number.isFinite(input.downPayment) || input.downPayment < 0) {
    throw new Error("Down payment cannot be negative.");
  }
  if (!Number.isFinite(input.annualInterestRate) || input.annualInterestRate < 0 || input.annualInterestRate > 30) {
    throw new Error("Interest rate must be between 0 and 30%.");
  }
  if (!Number.isFinite(input.tenureYears) || input.tenureYears <= 0 || input.tenureYears > 40) {
    throw new Error("Loan tenure must be between 1 and 40 years.");
  }
  if (!Number.isFinite(foir) || foir < 10 || foir > 70) {
    throw new Error("FOIR must be between 10 and 70%.");
  }
  const maxMonthlyEmi = input.monthlyIncome * (foir / 100) - monthlyDebts;
  if (maxMonthlyEmi <= 0) {
    throw new Error("Your debts exceed the affordable EMI limit at this FOIR.");
  }
  const months = Math.round(input.tenureYears * 12);
  const rate = input.annualInterestRate / 12 / 100;
  const maxLoanAmount =
    rate === 0
      ? maxMonthlyEmi * months
      : (maxMonthlyEmi * (1 - Math.pow(1 + rate, -months))) / rate;
  const maxPropertyPrice = input.downPayment + maxLoanAmount;
  return {
    maxMonthlyEmi: Math.round(maxMonthlyEmi),
    maxLoanAmount: Math.round(maxLoanAmount),
    maxPropertyPrice: Math.round(maxPropertyPrice),
    downPaymentPercent:
      maxPropertyPrice > 0
        ? Math.round((input.downPayment / maxPropertyPrice) * 10000) / 100
        : 0,
  };
}

export interface PropertyAppreciationInput {
  currentValue: number;
  annualRatePercent: number;
  years: number;
  inflationPercent?: number;
}

export interface PropertyAppreciationResult {
  futureValue: number;
  totalGain: number;
  gainPercent: number;
  realValue: number | null;
}

export function calculatePropertyAppreciation(
  input: PropertyAppreciationInput
): PropertyAppreciationResult {
  const { currentValue, annualRatePercent, years } = input;
  if (!Number.isFinite(currentValue) || currentValue <= 0) {
    throw new Error("Current property value must be greater than zero.");
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < -20 || annualRatePercent > 50) {
    throw new Error("Annual growth must be between -20 and 50%.");
  }
  if (!Number.isFinite(years) || years <= 0 || years > 60) {
    throw new Error("Years must be between 0.5 and 60.");
  }
  const futureValue = currentValue * Math.pow(1 + annualRatePercent / 100, years);
  const totalGain = futureValue - currentValue;
  const inflation = input.inflationPercent;
  let realValue: number | null = null;
  if (inflation !== undefined) {
    if (!Number.isFinite(inflation) || inflation < 0 || inflation > 30) {
      throw new Error("Inflation must be between 0 and 30%.");
    }
    realValue = currentValue * Math.pow((1 + annualRatePercent / 100) / (1 + inflation / 100), years);
  }
  return {
    futureValue: Math.round(futureValue),
    totalGain: Math.round(totalGain),
    gainPercent: Math.round((totalGain / currentValue) * 10000) / 100,
    realValue: realValue === null ? null : Math.round(realValue),
  };
}

export interface StampDutyInput {
  propertyValue: number;
  stampDutyPercent: number;
  registrationPercent: number;
  surchargePercent?: number;
  otherCharges?: number;
}

export interface StampDutyResult {
  stampDuty: number;
  registrationFee: number;
  surcharge: number;
  otherCharges: number;
  totalCharges: number;
  totalCost: number;
}

export function calculateStampDuty(input: StampDutyInput): StampDutyResult {
  const {
    propertyValue,
    stampDutyPercent,
    registrationPercent,
  } = input;
  const surchargePercent = input.surchargePercent ?? 0;
  const otherCharges = input.otherCharges ?? 0;
  if (!Number.isFinite(propertyValue) || propertyValue <= 0) {
    throw new Error("Property value must be greater than zero.");
  }
  for (const [label, value] of [
    ["Stamp duty", stampDutyPercent],
    ["Registration", registrationPercent],
    ["Surcharge", surchargePercent],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 30) {
      throw new Error(`${label} rate must be between 0 and 30%.`);
    }
  }
  if (!Number.isFinite(otherCharges) || otherCharges < 0) {
    throw new Error("Other charges cannot be negative.");
  }
  const stampDuty = propertyValue * (stampDutyPercent / 100);
  const registrationFee = propertyValue * (registrationPercent / 100);
  const surcharge = propertyValue * (surchargePercent / 100);
  const totalCharges = stampDuty + registrationFee + surcharge + otherCharges;
  return {
    stampDuty: Math.round(stampDuty),
    registrationFee: Math.round(registrationFee),
    surcharge: Math.round(surcharge),
    otherCharges: Math.round(otherCharges),
    totalCharges: Math.round(totalCharges),
    totalCost: Math.round(propertyValue + totalCharges),
  };
}
