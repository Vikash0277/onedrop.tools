import test from "node:test";
import assert from "node:assert/strict";
import {
  INDIA_TAX_DATA,
  calculateIndianSavings,
  calculateProfessionalTax,
  calculateSalaryEstimate,
  calculateTaxLimit,
  calculateTdsOnRent,
  financialYearFromDate,
} from "./indiaTax";

test("tax and savings data includes a review date", () => {
  assert.equal(INDIA_TAX_DATA.financialYear, "2025-26");
  assert.match(INDIA_TAX_DATA.lastUpdated, /^\d{4}-\d{2}-\d{2}$/);
});

test("calculates Indian savings maturity", () => {
  const result = calculateIndianSavings(100000, 50000, 5, 7.1);
  assert.ok(result.maturity > 350000);
  assert.equal(result.interest, result.maturity - 350000);
});

test("caps section deductions at the configured limit", () => {
  const result = calculateTaxLimit(1200000, 200000, INDIA_TAX_DATA.section80C);
  assert.equal(result.eligibleAmount, 150000);
});

test("calculates in-hand salary estimates", () => {
  const result = calculateSalaryEstimate(100000, 10000, 15000);
  assert.equal(result.grossAnnual, 1200000);
  assert.equal(result.monthlyTakeHome, 75000);
});

test("calculates professional and rent TDS estimates", () => {
  assert.equal(calculateProfessionalTax(30000, "maharashtra"), 200);
  assert.deepEqual(calculateTdsOnRent(700000, "194ib"), {
    annualRent: 700000,
    threshold: 600000,
    applicable: true,
    tds: 14000,
  });
});

test("derives financial and assessment years", () => {
  assert.deepEqual(financialYearFromDate("2025-12-01"), {
    financialYear: "2025-26",
    assessmentYear: "2026-27",
  });
  assert.deepEqual(financialYearFromDate("2025-03-31"), {
    financialYear: "2024-25",
    assessmentYear: "2025-26",
  });
});
