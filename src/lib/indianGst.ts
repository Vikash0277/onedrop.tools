export interface IndianState {
  code: string;
  name: string;
}

export const INDIAN_STATES: IndianState[] = [
  { code: "01", name: "Jammu & Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "25", name: "Daman & Diu" },
  { code: "26", name: "Dadra & Nagar Haveli and Daman & Diu" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman & Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
  { code: "97", name: "Other Territory" },
];

export const GST_RATES = [0, 3, 5, 12, 18, 28] as const;

export function formatIndianCurrency(amount: number, withSymbol = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return withSymbol ? `₹${formatted}` : formatted;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitsToWords(rest));
  return parts.join(" ");
}

export function integerToIndianWords(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return "Zero";

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));

  return parts.join(" ");
}

export function numberToIndianWords(
  amount: number,
  options: { includeRupeesPrefix?: boolean; includeOnlySuffix?: boolean } = {}
): string {
  const { includeRupeesPrefix = true, includeOnlySuffix = true } = options;
  if (!Number.isFinite(amount) || amount < 0) return "";

  const rounded = Math.round(amount * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  const rupeeWords = integerToIndianWords(rupees);
  const prefix = includeRupeesPrefix ? "Rupees " : "";
  const paisePart =
    paise > 0 ? ` and ${twoDigitsToWords(paise)} Paise` : "";
  const suffix = includeOnlySuffix ? " Only" : "";

  return `${prefix}${rupeeWords}${paisePart}${suffix}`.trim();
}

export interface GstCalculationResult {
  baseAmount: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
}

export function calculateGst(
  amount: number,
  rate: number,
  mode: "exclusive" | "inclusive",
  supplyType: "intra" | "inter" = "intra"
): GstCalculationResult {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const safeRate = Number.isFinite(rate) && rate >= 0 ? rate : 0;

  let baseAmount = safeAmount;
  let totalAmount = safeAmount;

  if (mode === "exclusive") {
    baseAmount = safeAmount;
    totalAmount = safeAmount * (1 + safeRate / 100);
  } else {
    totalAmount = safeAmount;
    baseAmount = safeRate === 0 ? safeAmount : safeAmount / (1 + safeRate / 100);
  }

  const gstAmount = totalAmount - baseAmount;
  const cgst = supplyType === "intra" ? gstAmount / 2 : 0;
  const sgst = supplyType === "intra" ? gstAmount / 2 : 0;
  const igst = supplyType === "inter" ? gstAmount : 0;

  return {
    baseAmount,
    gstAmount,
    cgst,
    sgst,
    igst,
    totalAmount,
  };
}

const GSTIN_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function computeGstinCheckChar(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const codePoint = GSTIN_CHARSET.indexOf(first14[i]);
    if (codePoint === -1) return "";
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    const quotient = Math.floor(product / 36);
    const remainder = product % 36;
    sum += quotient + remainder;
  }
  const checkCodePoint = (36 - (sum % 36)) % 36;
  return GSTIN_CHARSET[checkCodePoint];
}

export interface GstinValidationResult {
  normalized: string;
  validFormat: boolean;
  validState: boolean;
  checksumValid: boolean;
  isValid: boolean;
  stateCode: string;
  stateName: string | null;
  pan: string;
  entityNumber: string;
  defaultChar: string;
  actualCheckChar: string;
  expectedCheckChar: string;
  errors: string[];
}

export function validateGstin(raw: string): GstinValidationResult {
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, "");
  const errors: string[] = [];

  if (normalized.length !== 15) {
    errors.push(`Expected 15 characters (got ${normalized.length}).`);
  }

  const formatRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  const validFormat = formatRegex.test(normalized);
  if (normalized.length === 15 && !validFormat) {
    errors.push("Does not match standard GSTIN pattern (2 digits + 10-char PAN + 1 entity + Z + 1 check char).");
  }

  const stateCode = normalized.slice(0, 2);
  const stateObj = INDIAN_STATES.find((s) => s.code === stateCode);
  const validState = Boolean(stateObj);
  if (normalized.length >= 2 && !validState) {
    errors.push(`Unknown Indian state/UT code "${stateCode}".`);
  }

  const pan = normalized.slice(2, 12);
  const entityNumber = normalized.slice(12, 13);
  const defaultChar = normalized.slice(13, 14);
  const actualCheckChar = normalized.slice(14, 15);
  const expectedCheckChar =
    normalized.length >= 14 ? computeGstinCheckChar(normalized.slice(0, 14)) : "";

  const checksumValid =
    validFormat &&
    expectedCheckChar !== "" &&
    actualCheckChar === expectedCheckChar;

  if (validFormat && !checksumValid) {
    errors.push(
      `Checksum mismatch: 15th character is "${actualCheckChar}", expected "${expectedCheckChar}".`
    );
  }

  return {
    normalized,
    validFormat,
    validState,
    checksumValid,
    isValid: validFormat && validState && checksumValid,
    stateCode,
    stateName: stateObj?.name ?? null,
    pan,
    entityNumber,
    defaultChar,
    actualCheckChar,
    expectedCheckChar,
    errors,
  };
}

export interface HsnSacEntry {
  code: string;
  type: "HSN" | "SAC";
  gstRate: number;
  category: string;
  description: string;
}

export const HSN_SAC_DATABASE: HsnSacEntry[] = [
  { code: "998314", type: "SAC", gstRate: 18, category: "IT & Software", description: "IT design, software development, and web application services" },
  { code: "998313", type: "SAC", gstRate: 18, category: "IT & Software", description: "IT consulting, system integration, and support services" },
  { code: "998311", type: "SAC", gstRate: 18, category: "Consulting", description: "Management consulting and business advisory services" },
  { code: "998221", type: "SAC", gstRate: 18, category: "Finance", description: "Accounting, auditing, and bookkeeping services" },
  { code: "998211", type: "SAC", gstRate: 18, category: "Legal", description: "Legal advisory and representation services" },
  { code: "998361", type: "SAC", gstRate: 18, category: "Marketing", description: "Advertising, digital marketing, and media planning services" },
  { code: "998391", type: "SAC", gstRate: 18, category: "Design", description: "Specialty design, graphic design, and UI/UX services" },
  { code: "996511", type: "SAC", gstRate: 5, category: "Logistics", description: "Road freight transport services (GTA)" },
  { code: "996812", type: "SAC", gstRate: 18, category: "Logistics", description: "Courier and express parcel delivery services" },
  { code: "997212", type: "SAC", gstRate: 18, category: "Real Estate", description: "Rental or leasing services of commercial property" },
  { code: "995411", type: "SAC", gstRate: 18, category: "Construction", description: "General construction services of residential or commercial buildings" },
  { code: "996331", type: "SAC", gstRate: 5, category: "Hospitality", description: "Restaurant and food catering services (non-AC/regular)" },
  { code: "999293", type: "SAC", gstRate: 18, category: "Education", description: "Commercial training, coaching, and skill development" },
  { code: "8471", type: "HSN", gstRate: 18, category: "Electronics", description: "Laptops, desktops, servers, and automatic data processing machines" },
  { code: "8517", type: "HSN", gstRate: 18, category: "Electronics", description: "Smartphones, routers, modems, and telecom equipment" },
  { code: "8528", type: "HSN", gstRate: 18, category: "Electronics", description: "Computer monitors and display projectors" },
  { code: "4901", type: "HSN", gstRate: 0, category: "Publishing", description: "Printed books, brochures, and educational manuals" },
  { code: "4820", type: "HSN", gstRate: 12, category: "Stationery", description: "Notebooks, registers, account books, and diaries" },
  { code: "4819", type: "HSN", gstRate: 12, category: "Packaging", description: "Corrugated cartons, shipping boxes, and paper packing cases" },
  { code: "3923", type: "HSN", gstRate: 18, category: "Packaging", description: "Plastic packing containers, pouches, and bottles" },
  { code: "6109", type: "HSN", gstRate: 5, category: "Apparel", description: "T-shirts, singlets, and knitted garments (under ₹1,000)" },
  { code: "6205", type: "HSN", gstRate: 12, category: "Apparel", description: "Men's or boys' woven shirts (above ₹1,000)" },
  { code: "6403", type: "HSN", gstRate: 18, category: "Footwear", description: "Footwear with leather uppers (above ₹1,000)" },
  { code: "9403", type: "HSN", gstRate: 18, category: "Furniture", description: "Office furniture, desks, cabinets, and wooden furniture" },
  { code: "9401", type: "HSN", gstRate: 18, category: "Furniture", description: "Ergonomic office chairs and seating" },
  { code: "1006", type: "HSN", gstRate: 0, category: "Food", description: "Rice (unbranded / non-prepackaged)" },
  { code: "0902", type: "HSN", gstRate: 5, category: "Food", description: "Tea, packaged or loose leaf" },
  { code: "2106", type: "HSN", gstRate: 18, category: "Food", description: "Packaged food preparations and dietary supplements" },
  { code: "3004", type: "HSN", gstRate: 12, category: "Pharma", description: "Medicaments and pharmaceutical formulations" },
  { code: "3304", type: "HSN", gstRate: 18, category: "Cosmetics", description: "Skincare, beauty, and personal care preparations" },
  { code: "8703", type: "HSN", gstRate: 28, category: "Automotive", description: "Passenger motor vehicles" },
  { code: "7113", type: "HSN", gstRate: 3, category: "Jewellery", description: "Gold, silver, and precious metal jewellery" },
];
