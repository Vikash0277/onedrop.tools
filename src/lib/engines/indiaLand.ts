/**
 * indiaLand.ts — Indian land unit converter engine.
 * Pure TypeScript. No React, no Node.js.
 *
 * IMPORTANT: Land unit sizes vary significantly by state and sometimes by district.
 * Default values are the most commonly used reference values. Always display the
 * factor used and let users override it. Never present results as a legal measurement.
 *
 * Sources: Survey of India, state revenue department records (reference only).
 * Last reviewed: 2025-01
 */

export interface LandUnit {
  id: string;
  name: string;
  /** square feet equivalent (default/national reference) */
  sqFt: number;
  /** which states commonly use this unit */
  states: string[];
  /** whether the factor varies by state */
  varies: boolean;
}

/** Master table of land units in sq ft equivalents (national reference values) */
export const LAND_UNITS: LandUnit[] = [
  { id: "sq-ft",    name: "Square Feet (sq ft)",    sqFt: 1,          states: ["all"],                                                          varies: false },
  { id: "sq-m",     name: "Square Metres (sq m)",   sqFt: 10.7639,    states: ["all"],                                                          varies: false },
  { id: "sq-yard",  name: "Square Yards (sq yd)",   sqFt: 9,          states: ["all"],                                                          varies: false },
  { id: "gaj",      name: "Gaj",                    sqFt: 9,          states: ["Haryana", "Punjab", "Delhi", "UP"],                             varies: false },
  { id: "acre",     name: "Acre",                   sqFt: 43560,      states: ["all"],                                                          varies: false },
  { id: "hectare",  name: "Hectare",                sqFt: 107639,     states: ["all"],                                                          varies: false },
  { id: "guntha",   name: "Guntha",                 sqFt: 1089,       states: ["Maharashtra", "Karnataka", "Andhra Pradesh", "Telangana"],      varies: false },
  { id: "cent",     name: "Cent",                   sqFt: 435.6,      states: ["Tamil Nadu", "Kerala", "Karnataka"],                            varies: false },
  { id: "ground",   name: "Ground",                 sqFt: 2400,       states: ["Tamil Nadu"],                                                   varies: false },
  { id: "kanal",    name: "Kanal",                  sqFt: 5445,       states: ["Punjab", "Haryana", "J&K", "Himachal Pradesh"],                 varies: false },
  { id: "marla",    name: "Marla",                  sqFt: 272.25,     states: ["Punjab", "Haryana", "J&K", "Himachal Pradesh"],                 varies: false },
  { id: "are",      name: "Are",                    sqFt: 1076.39,    states: ["all"],                                                          varies: false },
  { id: "aankadam", name: "Aankadam",               sqFt: 72,         states: ["Tamil Nadu"],                                                   varies: false },
  // Variable units — default is pucca bigha (most common reference)
  { id: "bigha",    name: "Bigha",                  sqFt: 27225,      states: ["UP", "Bihar", "Rajasthan", "MP", "Uttarakhand", "Assam", "West Bengal", "Gujarat", "HP", "Punjab"], varies: true },
  { id: "biswa",    name: "Biswa",                  sqFt: 1361.25,    states: ["UP", "Haryana", "Punjab"],                                      varies: true },
  { id: "katha",    name: "Katha",                  sqFt: 1361.25,    states: ["Bihar", "West Bengal", "Assam"],                                varies: true },
  { id: "decimal",  name: "Decimal",                sqFt: 435.6,      states: ["West Bengal", "Bihar", "Assam"],                                varies: false },
  { id: "dhur",     name: "Dhur",                   sqFt: 68.0625,    states: ["Bihar", "Jharkhand"],                                           varies: true },
  { id: "killa",    name: "Killa",                  sqFt: 43560,      states: ["Punjab", "Haryana"],                                            varies: false },
];

/** State-specific bigha values in sq ft */
export const BIGHA_BY_STATE: Record<string, { sqFt: number; note: string }> = {
  "uttar-pradesh": { sqFt: 27225,  note: "Pucca bigha (27,225 sq ft = 20 biswa). Source: UP Revenue Dept." },
  "rajasthan":     { sqFt: 27225,  note: "Pucca bigha (27,225 sq ft). Source: Rajasthan Revenue Dept." },
  "punjab":        { sqFt: 21780,  note: "1 bigha = 4 kanals = 20 biswas (21,780 sq ft). Source: Punjab Revenue Dept." },
  "haryana":       { sqFt: 21780,  note: "1 bigha = 4 kanals (21,780 sq ft). Source: Haryana Revenue Dept." },
  "gujarat":       { sqFt: 17424,  note: "1 bigha ≈ 1,600 sq yd (17,424 sq ft). Source: Gujarat Revenue Dept." },
  "bihar":         { sqFt: 27225,  note: "Pucca bigha (27,225 sq ft). Source: Bihar Revenue Dept." },
  "west-bengal":   { sqFt: 14400,  note: "1 bigha = 20 kathas (14,400 sq ft). Source: WB Revenue Dept." },
  "assam":         { sqFt: 14400,  note: "1 bigha = 5 kathas × 2,880 sq ft (14,400 sq ft). Source: Assam Revenue Dept." },
  "himachal-pradesh": { sqFt: 8712, note: "1 bigha = 20 biswa (8,712 sq ft). Source: HP Revenue Dept." },
  "madhya-pradesh": { sqFt: 12000, note: "1 bigha ≈ 12,000 sq ft (varies by district). Source: MP Revenue Dept." },
  "uttarakhand":   { sqFt: 756,    note: "Kachcha bigha (756 sq ft). Source: Uttarakhand Revenue Dept." },
};

export interface ConversionResult {
  value: number;
  fromUnit: string;
  toUnit: string;
  factorUsed: number;
  note: string;
  isEstimate: boolean;
}

export function convertLandArea(
  value: number,
  fromId: string,
  toId: string,
  customFactorSqFt?: number
): ConversionResult {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Enter a valid non-negative area");
  }
  if (customFactorSqFt !== undefined && (!Number.isFinite(customFactorSqFt) || customFactorSqFt <= 0)) {
    throw new Error("Custom unit factor must be greater than zero");
  }
  const from = LAND_UNITS.find((u) => u.id === fromId);
  const to = LAND_UNITS.find((u) => u.id === toId);

  if (!from || !to) throw new Error(`Unknown land unit: ${fromId} or ${toId}`);
  if (value < 0) throw new Error("Value must be non-negative");

  const fromSqFt = customFactorSqFt ?? from.sqFt;
  const sqFtValue = value * fromSqFt;
  const result = sqFtValue / to.sqFt;

  const varies = from.varies || to.varies;
  const note = varies
    ? `Uses national reference value for ${from.name} (${fromSqFt.toLocaleString("en-IN")} sq ft). Actual value may differ by state — verify with local revenue records.`
    : `Standard conversion. 1 ${from.name} = ${fromSqFt.toLocaleString("en-IN")} sq ft.`;

  return {
    value: parseFloat(result.toFixed(6)),
    fromUnit: from.name,
    toUnit: to.name,
    factorUsed: fromSqFt,
    note,
    isEstimate: varies,
  };
}

export function convertBighaToSqFt(
  bigha: number,
  stateKey: string,
  customSqFt?: number
): ConversionResult {
  const stateData = BIGHA_BY_STATE[stateKey];
  const sqFtPerBigha = customSqFt ?? stateData?.sqFt ?? 27225;
  const note = stateData
    ? stateData.note
    : `Using default pucca bigha (27,225 sq ft). Override with your state value if needed.`;

  return {
    value: parseFloat((bigha * sqFtPerBigha).toFixed(2)),
    fromUnit: "Bigha",
    toUnit: "Square Feet",
    factorUsed: sqFtPerBigha,
    note,
    isEstimate: true,
  };
}

/** General multi-unit converter — converts a value between any two land units */
export function getLandUnitById(id: string): LandUnit | undefined {
  return LAND_UNITS.find((u) => u.id === id);
}

export function getAllLandUnits(): LandUnit[] {
  return LAND_UNITS;
}

/* ── Carpet Area / Super Built-Up Calculator ───────────────────────────── */

export interface CarpetAreaResult {
  carpetArea: number;
  superBuiltUp: number;
  loadingFactor: number;
  builtUpArea: number;
  commonArea: number;
}

/**
 * loadingPct: typical 20–40%. Mumbai: ~30%, NCR: ~25%, Bangalore: ~20%.
 * Not a legal/regulatory figure — show disclaimer.
 */
export function calculateCarpetVsBuiltUp(
  inputArea: number,
  mode: "carpet-to-sbu" | "sbu-to-carpet",
  loadingPct: number
): CarpetAreaResult {
  const factor = 1 + loadingPct / 100;
  const carpetArea = mode === "sbu-to-carpet" ? inputArea / factor : inputArea;
  const superBuiltUp = mode === "carpet-to-sbu" ? inputArea * factor : inputArea;
  const builtUpArea = carpetArea * 1.1; // approx wall thickness
  const commonArea = superBuiltUp - builtUpArea;

  return {
    carpetArea: parseFloat(carpetArea.toFixed(2)),
    superBuiltUp: parseFloat(superBuiltUp.toFixed(2)),
    loadingFactor: loadingPct,
    builtUpArea: parseFloat(builtUpArea.toFixed(2)),
    commonArea: parseFloat(commonArea.toFixed(2)),
  };
}

/* ── House Construction Cost Calculator ───────────────────────────────── */

export interface ConstructionCostResult {
  totalCost: number;
  costPerSqFt: number;
  floors: number;
  area: number;
  qualityLabel: string;
  breakdown: { item: string; pct: number; amount: number }[];
}

type ConstructionQuality = "basic" | "standard" | "premium";

const CONSTRUCTION_RATES: Record<ConstructionQuality, { ratePerSqFt: number; label: string }> = {
  basic:    { ratePerSqFt: 1500, label: "Basic (₹1,200–1,800/sq ft)" },
  standard: { ratePerSqFt: 2200, label: "Standard (₹1,800–2,600/sq ft)" },
  premium:  { ratePerSqFt: 3500, label: "Premium (₹3,000–4,000/sq ft)" },
};

export function calculateConstructionCost(
  areaSqFt: number,
  floors: number,
  quality: ConstructionQuality,
  customRatePerSqFt?: number
): ConstructionCostResult {
  const rate = customRatePerSqFt ?? CONSTRUCTION_RATES[quality].ratePerSqFt;
  const totalArea = areaSqFt * floors;
  const totalCost = totalArea * rate;

  const breakdown = [
    { item: "Civil work (RCC, brickwork, plaster)", pct: 30 },
    { item: "Flooring",                             pct: 10 },
    { item: "Doors and windows",                    pct: 10 },
    { item: "Electrical",                           pct: 8  },
    { item: "Plumbing and sanitation",              pct: 8  },
    { item: "Painting",                             pct: 7  },
    { item: "Woodwork and furniture",               pct: 12 },
    { item: "Miscellaneous and contingency",        pct: 15 },
  ].map((b) => ({ ...b, amount: Math.round((totalCost * b.pct) / 100) }));

  return {
    totalCost: Math.round(totalCost),
    costPerSqFt: rate,
    floors,
    area: totalArea,
    qualityLabel: CONSTRUCTION_RATES[quality].label,
    breakdown,
  };
}

/* ── Home Loan Eligibility Calculator ─────────────────────────────────── */

export interface HomeLoanEligibility {
  maxLoanAmount: number;
  monthlyEmi: number;
  tenure: number;
  rateOfInterest: number;
  netMonthlyIncome: number;
  foir: number; // Fixed Obligation to Income Ratio
  ltvPct: number;
  propertyValueCovered: number;
}

export function calculateHomeLoanEligibility(
  grossMonthlyIncome: number,
  existingEmiObligations: number,
  rateOfInterest: number,
  tenureYears: number,
  propertyValue: number
): HomeLoanEligibility {
  // Most banks allow 50–60% FOIR
  const maxFoir = 0.5;
  const availableEmi = grossMonthlyIncome * maxFoir - existingEmiObligations;
  const monthlyRate = rateOfInterest / 100 / 12;
  const n = tenureYears * 12;

  // Reverse EMI formula to get principal
  const maxLoanByIncome =
    availableEmi * ((Math.pow(1 + monthlyRate, n) - 1) / (monthlyRate * Math.pow(1 + monthlyRate, n)));

  // LTV: typically 75–90% of property value
  const ltvPct = propertyValue <= 3000000 ? 90 : propertyValue <= 7500000 ? 80 : 75;
  const maxLoanByLtv = (propertyValue * ltvPct) / 100;

  const maxLoan = Math.min(maxLoanByIncome, maxLoanByLtv);
  const emi = (maxLoan * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);

  return {
    maxLoanAmount: Math.round(maxLoan),
    monthlyEmi: Math.round(emi),
    tenure: tenureYears,
    rateOfInterest,
    netMonthlyIncome: grossMonthlyIncome,
    foir: maxFoir * 100,
    ltvPct,
    propertyValueCovered: Math.round(maxLoan),
  };
}

/* ── Capital Gains on Property ─────────────────────────────────────────── */

export interface CapitalGainsResult {
  saleValue: number;
  purchaseValue: number;
  indexedCost: number;
  capitalGain: number;
  taxableGain: number;
  taxAmount: number;
  gainType: "short-term" | "long-term";
  taxRate: number;
  note: string;
}

/** CII values — update annually from Income Tax dept notification */
const CII: Record<number, number> = {
  2001: 100, 2002: 105, 2003: 109, 2004: 113, 2005: 117, 2006: 122, 2007: 129,
  2008: 137, 2009: 148, 2010: 167, 2011: 184, 2012: 200, 2013: 220, 2014: 240,
  2015: 254, 2016: 264, 2017: 272, 2018: 280, 2019: 289, 2020: 301, 2021: 317,
  2022: 331, 2023: 348, 2024: 363,
};

/** Financial year as calendar year of April (FY2024-25 → 2024) */
export function calculateCapitalGainsOnProperty(
  saleValue: number,
  purchaseValue: number,
  purchaseYear: number,
  saleYear: number,
  improvementCost = 0,
  section54Exemption = 0
): CapitalGainsResult {
  const holdingYears = saleYear - purchaseYear;
  const isLongTerm = holdingYears >= 2;

  const purchaseCii = CII[purchaseYear] ?? 100;
  const saleCii = CII[saleYear] ?? CII[2024];

  const indexedCost = isLongTerm
    ? Math.round(((purchaseValue + improvementCost) * saleCii) / purchaseCii)
    : purchaseValue + improvementCost;

  const capitalGain = saleValue - indexedCost;
  const taxableGain = Math.max(0, capitalGain - section54Exemption);

  // Post Budget 2024: LTCG on property = 12.5% without indexation OR 20% with indexation
  const taxRate = isLongTerm ? 20 : 30; // STCG added to income, 30% bracket assumed
  const taxAmount = Math.round((taxableGain * taxRate) / 100);

  return {
    saleValue,
    purchaseValue,
    indexedCost,
    capitalGain,
    taxableGain,
    taxAmount,
    gainType: isLongTerm ? "long-term" : "short-term",
    taxRate,
    note: isLongTerm
      ? `Long-term capital gain (held ${holdingYears} years). Indexed cost uses CII ${purchaseCii}→${saleCii}. Rate: 20% with indexation. Post-Budget 2024 also allows 12.5% without indexation — choose the lower tax. For general information, not tax advice.`
      : `Short-term capital gain (held ${holdingYears} year${holdingYears !== 1 ? "s" : ""}). Added to total income and taxed at applicable slab. For general information, not tax advice.`,
  };
}
