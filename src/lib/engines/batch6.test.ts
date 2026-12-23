import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCagr,
  calculateCompoundInterest,
  calculateEmi,
  calculateFd,
  calculateIncomeTaxIndia,
  calculateLoan,
  calculateLumpsum,
  calculateMarkup,
  calculatePpf,
  calculateProfitMargin,
  calculateRd,
  calculateSimpleInterest,
  calculateSip,
} from "./finance";
import {
  evaluateExpression,
  formatScientificNumber,
} from "./scientific";
import {
  addDaysToDate,
  calculateDaysBetween,
  formatMonthLabel,
} from "./dateTools";
import {
  cgpaToPercentage,
  parseRatioInput,
  simplifyRatio,
  solveProportion,
} from "./mathTools";
import { buildGradientCss, GRADIENT_PRESETS, normalizeHexColor } from "./gradient";
import { decodeBase64Image, sniffImageType } from "../base64Image";
import { calculateDocumentTotals } from "../genericDocs";

function approx(actual: number, expected: number, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

test("EMI, loan prepayment and simple interest calculations", () => {
  const emi = calculateEmi(100000, 12, 12);
  approx(emi.monthlyEmi, 8884.878867, 1e-4);
  approx(emi.totalPayment, 106618.5464, 1e-3);
  approx(emi.totalInterest, 6618.5464, 1e-3);
  assert.throws(() => calculateEmi(0, 10, 12));
  assert.throws(() => calculateEmi(1000, -1, 12));
  assert.throws(() => calculateEmi(1000, 10, 0));
  assert.throws(() => calculateEmi(1000, 10, 12.5));

  const zeroInterest = calculateEmi(12000, 0, 12);
  approx(zeroInterest.monthlyEmi, 1000);

  const loan = calculateLoan(500000, 9, 60, 2000);
  const baseLoan = calculateLoan(500000, 9, 60);
  assert.equal(baseLoan.actualMonths, 60);
  assert.ok(loan.actualMonths < 60);
  assert.ok(loan.interestSaved > 0);
  assert.ok(loan.monthsSaved > 0);
  assert.throws(() => calculateLoan(500000, 9, 60, -5));

  const simple = calculateSimpleInterest(10000, 8, 3);
  assert.equal(simple.interest, 2400);
  assert.equal(simple.total, 12400);
  assert.throws(() => calculateSimpleInterest(10000, 8, 0));
});

test("SIP, FD, compound, CAGR, RD, lumpsum, PPF and markup", () => {
  const sip = calculateSip(5000, 12, 1);
  assert.equal(sip.months, 12);
  assert.equal(sip.invested, 60000);
  approx(sip.futureValue, 64046.64, 0.02);
  approx(sip.gains, 4046.64, 0.02);
  assert.throws(() => calculateSip(0, 12, 1));
  assert.throws(() => calculateSip(5000, 12, 0));
  const zeroSip = calculateSip(1000, 0, 1);
  assert.equal(zeroSip.futureValue, 12000);

  const fd = calculateFd(100000, 7.1, 5, 4);
  approx(fd.maturity, 100000 * Math.pow(1 + 0.071 / 4, 20), 0.02);
  assert.ok(fd.effectiveAnnualRate > 7.1);
  assert.throws(() => calculateFd(100000, 7, 5, 3));

  const compound = calculateCompoundInterest(1000, 10, 2, 12);
  approx(compound.maturity, 1000 * Math.pow(1 + 0.1 / 12, 24));
  approx(compound.interest, compound.maturity - 1000);

  const cagr = calculateCagr(100, 200, 5);
  approx(cagr.cagrPercent, 14.869835, 1e-4);
  assert.equal(cagr.absoluteGain, 100);
  assert.throws(() => calculateCagr(0, 200, 5));
  assert.throws(() => calculateCagr(100, 200, 0));

  const rd = calculateRd(5000, 8, 12);
  assert.equal(rd.invested, 60000);
  assert.ok(rd.maturity > rd.invested);
  assert.ok(rd.maturity < 66000);
  assert.throws(() => calculateRd(5000, 8, 1.5));

  const lumpsum = calculateLumpsum(100000, 12, 10);
  approx(lumpsum.maturity, 100000 * Math.pow(1.12, 10), 1e-3);
  asserts(lumpsum.gains > 0);
  assert.throws(() => calculateLumpsum(100000, 12, 0));

  const ppf = calculatePpf(150000, 7.1, 15);
  assert.equal(ppf.invested, 2250000);
  assert.ok(ppf.maturity > ppf.invested);
  assert.throws(() => calculatePpf(200000, 7.1, 15));
  assert.throws(() => calculatePpf(150000, 7.1, 15.5));

  const markup = calculateMarkup(100, 25);
  assert.equal(markup.sellingPrice, 125);
  assert.equal(markup.profit, 25);
  approx(markup.marginPercent, 20);
  assert.throws(() => calculateMarkup(0, 25));
});

function asserts(condition: boolean) {
  assert.ok(condition);
}

test("profit margin handles profit and loss", () => {
  const profit = calculateProfitMargin(60, 100);
  assert.equal(profit.profit, 40);
  assert.equal(profit.marginPercent, 40);
  approx(profit.markupPercent, 66.666667, 1e-4);
  assert.equal(profit.isLoss, false);

  const loss = calculateProfitMargin(100, 80);
  assert.equal(loss.profit, -20);
  assert.equal(loss.marginPercent, -25);
  assert.equal(loss.isLoss, true);
  assert.throws(() => calculateProfitMargin(0, 80));
  assert.throws(() => calculateProfitMargin(80, 0));
});

test("Indian income tax supports new and old regime slabs and rebates", () => {
  const newZero = calculateIncomeTaxIndia({
    grossIncome: 1200000,
    regime: "new",
    salaried: false,
  });
  assert.equal(newZero.taxableIncome, 1200000);
  assert.equal(newZero.taxBeforeRebate, 60000);
  assert.equal(newZero.rebate, 60000);
  assert.equal(newZero.totalTax, 0);

  const newTaxable = calculateIncomeTaxIndia({
    grossIncome: 1500000,
    regime: "new",
    salaried: true,
  });
  assert.equal(newTaxable.standardDeduction, 75000);
  assert.equal(newTaxable.taxableIncome, 1425000);
  assert.equal(newTaxable.taxBeforeRebate, 93750);
  assert.equal(newTaxable.cess, 3750);
  assert.equal(newTaxable.totalTax, 97500);
  assert.equal(newTaxable.monthlyTax, 8125);
  assert.ok(newTaxable.slabs.length >= 4);

  const oldTaxable = calculateIncomeTaxIndia({
    grossIncome: 1500000,
    regime: "old",
    salaried: true,
    deductions: 150000,
  });
  assert.equal(oldTaxable.standardDeduction, 50000);
  assert.equal(oldTaxable.otherDeductions, 150000);
  assert.equal(oldTaxable.taxableIncome, 1300000);
  assert.equal(oldTaxable.taxBeforeRebate, 202500);
  assert.equal(oldTaxable.totalTax, 210600);

  const oldRebate = calculateIncomeTaxIndia({
    grossIncome: 500000,
    regime: "old",
    salaried: true,
  });
  assert.equal(oldRebate.taxableIncome, 450000);
  assert.equal(oldRebate.taxBeforeRebate, 10000);
  assert.equal(oldRebate.rebate, 10000);
  assert.equal(oldRebate.totalTax, 0);

  const newIgnoresDeductions = calculateIncomeTaxIndia({
    grossIncome: 1500000,
    regime: "new",
    salaried: true,
    deductions: 150000,
  });
  assert.equal(newIgnoresDeductions.otherDeductions, 0);
  assert.throws(() => calculateIncomeTaxIndia({ grossIncome: -1, regime: "new", salaried: false }));
});

test("scientific expression parser handles precedence, functions and errors", () => {
  assert.equal(evaluateExpression("2 + 3 * 4"), 14);
  assert.equal(evaluateExpression("(2 + 3) * 4"), 20);
  assert.equal(evaluateExpression("2^3^2"), 512);
  assert.equal(evaluateExpression("-2^2"), -4);
  assert.equal(evaluateExpression("5!"), 120);
  assert.equal(evaluateExpression("50%"), 0.5);
  approx(evaluateExpression("2pi"), Math.PI * 2);
  approx(evaluateExpression("sin(30)"), 0.5);
  approx(evaluateExpression("cos(60)"), 0.5);
  approx(evaluateExpression("sin(pi/2)", { angleMode: "rad" }), 1);
  assert.equal(evaluateExpression("log(1000)"), 3);
  assert.equal(evaluateExpression("ln(e)"), 1);
  assert.equal(evaluateExpression("sqrt(16)"), 4);
  assert.equal(evaluateExpression("sqrt(9) + abs(-2)"), 5);
  assert.equal(evaluateExpression("2(3+4)"), 14);
  assert.equal(evaluateExpression("1e3 / 10"), 100);

  assert.throws(() => evaluateExpression("1 / 0"));
  assert.throws(() => evaluateExpression("(-1)!"), /Factorial/);
  assert.throws(() => evaluateExpression("(2 + 3"));
  assert.throws(() => evaluateExpression("sqrt(-4)"));
  assert.throws(() => evaluateExpression("foo(2)"));
  assert.throws(() => evaluateExpression("2 +"));
  assert.throws(() => evaluateExpression(""));
  assert.throws(() => evaluateExpression("tan(90)"), /undefined/);

  assert.equal(formatScientificNumber(0.1 + 0.2), "0.3");
  assert.equal(formatScientificNumber(-0), "0");
  assert.equal(formatScientificNumber(1234567.891), "1234567.891");
  assert.match(formatScientificNumber(1e15), /e\+/);
});

test("date helpers count ranges and add days", () => {
  const range = calculateDaysBetween("2026-01-01", "2026-01-31");
  assert.equal(range.calendarDays, 30);
  assert.equal(range.totalDays, 30);
  assert.equal(range.weeks, 4);
  assert.equal(range.extraDays, 2);
  assert.equal(range.weekdays, 22);
  assert.equal(range.weekendDays, 8);
  assert.match(range.startFormatted, /Thu/);
  assert.match(range.endFormatted, /Sat/);

  const inclusive = calculateDaysBetween("2026-01-01", "2026-01-31", true);
  assert.equal(inclusive.totalDays, 31);
  assert.equal(inclusive.weekdays, 22);
  assert.equal(inclusive.weekendDays, 9);

  const sameDay = calculateDaysBetween("2026-01-01", "2026-01-01");
  assert.equal(sameDay.totalDays, 0);
  assert.equal(sameDay.weekdays, 0);
  assert.throws(() => calculateDaysBetween("2026-01-31", "2026-01-01"));
  assert.throws(() => calculateDaysBetween("2026-02-30", "2026-03-01"));

  const added = addDaysToDate("2026-01-31", 1);
  assert.equal(added.resultDate, "2026-02-01");
  assert.equal(added.weekday, "Sunday");
  assert.equal(added.isWeekend, true);
  assert.equal(addDaysToDate("2026-03-01", -1).resultDate, "2026-02-28");
  assert.equal(addDaysToDate("2024-03-01", -1).resultDate, "2024-02-29");
  assert.throws(() => addDaysToDate("2026-01-01", 1.5));
  assert.throws(() => addDaysToDate("bad", 1));
  assert.equal(formatMonthLabel("2026-01"), "January 2026");
});

test("CGPA and ratio helpers", () => {
  const cgpa = cgpaToPercentage(8.2);
  assert.equal(cgpa.percentage, 77.9);
  assert.equal(cgpa.formula, "8.2 × 9.5");
  assert.throws(() => cgpaToPercentage(11));
  assert.throws(() => cgpaToPercentage(-1));
  assert.throws(() => cgpaToPercentage(10, 20));

  const ratio = simplifyRatio([1920, 1080]);
  assert.deepEqual(ratio.parts, [16, 9]);
  assert.equal(ratio.text, "16 : 9");
  const decimals = simplifyRatio([1.5, 2]);
  assert.deepEqual(decimals.parts, [3, 4]);
  assert.equal(decimals.convertedToIntegers, true);
  assert.deepEqual(parseRatioInput("4:3"), [4, 3]);
  assert.deepEqual(parseRatioInput("1.5 / 2"), [1.5, 2]);
  assert.throws(() => simplifyRatio([1, 0]));
  assert.throws(() => simplifyRatio([1]));
  assert.throws(() => parseRatioInput("4:abc"));

  const proportion = solveProportion(2, 3, 4);
  assert.equal(proportion.x, 6);
  assert.match(proportion.equation, /2 : 3 = 4 : 6/);
  assert.throws(() => solveProportion(0, 3, 4));
});

test("gradient CSS builder normalises stops and validates input", () => {
  assert.equal(normalizeHexColor("#ABC"), "#aabbcc");
  assert.equal(normalizeHexColor("167E62"), "#167e62");
  assert.equal(normalizeHexColor("nope"), null);

  assert.equal(
    buildGradientCss("linear", 135, [
      { color: "#2563eb", position: 100 },
      { color: "#167e62", position: 0 },
    ]),
    "linear-gradient(135deg, #167e62 0%, #2563eb 100%)"
  );
  assert.equal(
    buildGradientCss("radial", 0, [
      { color: "#000", position: 0 },
      { color: "#aaa", position: 100 },
    ]),
    "radial-gradient(circle at 50% 50%, #000000 0%, #aaaaaa 100%)"
  );
  assert.equal(
    buildGradientCss("conic", -90, [
      { color: "#167e62", position: 10 },
      { color: "#2563eb", position: 90 },
    ]),
    "conic-gradient(from 270deg at 50% 50%, #167e62 10%, #2563eb 90%)"
  );
  assert.throws(() =>
    buildGradientCss("linear", 45, [{ color: "#167e62", position: 0 }])
  );
  assert.throws(() =>
    buildGradientCss("linear", 45, [
      { color: "not-a-color", position: 0 },
      { color: "#167e62", position: 100 },
    ])
  );
  assert.throws(() =>
    buildGradientCss("linear", 45, [
      { color: "#167e62", position: 0 },
      { color: "#2563eb", position: 120 },
    ])
  );
  assert.ok(GRADIENT_PRESETS.length >= 4);
});

test("base64 image decoder sniffs formats and rejects invalid data", () => {
  const pngBase64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  const decoded = decodeBase64Image(`data:image/png;base64,${pngBase64}`);
  assert.equal(decoded.mime, "image/png");
  assert.equal(decoded.extension, "png");
  assert.equal(decoded.fromDataUrl, true);
  assert.ok(decoded.byteLength > 0);
  assert.match(decoded.dataUrl, /^data:image\/png;base64,/);
  assert.equal(decoded.declaredMime, "image/png");

  const raw = decodeBase64Image(pngBase64.replace(/\s+/g, ""));
  assert.equal(raw.mime, "image/png");
  assert.equal(raw.fromDataUrl, false);

  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'
  ).toString("base64");
  const svgDecoded = decodeBase64Image(svg);
  assert.equal(svgDecoded.mime, "image/svg+xml");
  assert.equal(svgDecoded.extension, "svg");

  const declaredOnly = decodeBase64Image(
    `data:image/jpg;base64,${Buffer.from("not really an image").toString("base64")}`
  );
  assert.equal(declaredOnly.mime, "image/jpeg");
  assert.equal(declaredOnly.extension, "jpg");

  assert.deepEqual(
    sniffImageType(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])),
    { mime: "image/gif", extension: "gif" }
  );
  assert.deepEqual(
    sniffImageType(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1])),
    { mime: "image/gif", extension: "gif" }
  );
  assert.equal(sniffImageType(new Uint8Array()), null);

  assert.throws(() => decodeBase64Image(""));
  assert.throws(() => decodeBase64Image("not valid base64!!!"));
  assert.throws(() => decodeBase64Image(Buffer.from("hello world").toString("base64")));
  assert.throws(() => decodeBase64Image("data:text/plain;base64,aGVsbG8="));
  assert.throws(() => decodeBase64Image("data:image/svg+xml,<svg/>"));
});

test("generic document totals apply discount and tax in order", () => {
  const totals = calculateDocumentTotals(
    [
      { id: "1", description: "Design", qty: 2, rate: 100 },
      { id: "2", description: "Hosting", qty: 1, rate: 50 },
    ],
    10,
    18
  );
  assert.equal(totals.subtotal, 250);
  assert.equal(totals.discount, 25);
  assert.equal(totals.taxable, 225);
  assert.equal(totals.tax, 40.5);
  assert.equal(totals.total, 265.5);
  assert.throws(() =>
    calculateDocumentTotals(
      [{ id: "1", description: "Item", qty: 1, rate: 100 }],
      120,
      18
    )
  );
  assert.throws(() =>
    calculateDocumentTotals(
      [{ id: "1", description: "Item", qty: -1, rate: 100 }],
      0,
      18
    )
  );
});
