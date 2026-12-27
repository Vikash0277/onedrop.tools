import test from "node:test";
import assert from "node:assert/strict";
import {
  INDIA_BUSINESS_DATA,
  calculateInvoiceDueDate,
  calculateMsmeLateInterest,
  calculateNoticePeriod,
  calculatePayrollContribution,
  calculateReverseChargeGst,
  generateInvoiceNumber,
} from "./indiaBusiness";

test("business data has centralized GST and review metadata", () => {
  assert.deepEqual(INDIA_BUSINESS_DATA.gstRates, [0, 3, 5, 12, 18, 28]);
  assert.equal(INDIA_BUSINESS_DATA.states.length, 38);
});

test("calculates reverse-charge GST", () => {
  assert.deepEqual(calculateReverseChargeGst(1000, 18), {
    baseAmount: 1000,
    gstRate: 18,
    gstAmount: 180,
    totalPayable: 1180,
  });
});

test("calculates invoice due dates and notice periods", () => {
  assert.equal(calculateInvoiceDueDate("2025-04-01", 30).dueDate, "2025-05-01");
  assert.equal(calculateNoticePeriod("2025-04-01", 30).noticeEndDate, "2025-05-01");
});

test("calculates MSME and payroll contributions", () => {
  assert.equal(calculateMsmeLateInterest(100000, 365).interest, 112000);
  assert.equal(calculatePayrollContribution(100000, "pf").employeeContribution, 12000);
});

test("generates stable invoice numbers", () => {
  assert.equal(generateInvoiceNumber("INV/2025", 42), "INV2025-00042");
});
