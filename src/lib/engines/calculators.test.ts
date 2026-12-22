import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAge,
  calculateBmi,
  calculateDiscount,
  calculatePercentage,
  calculateStatistics,
  calculateTip,
  dateDifference,
  parseNumberList,
  percentageChange,
} from "./calculators";

test("percentage calculator handles all three modes", () => {
  assert.equal(calculatePercentage("of", 20, 450).value, 90);
  assert.equal(calculatePercentage("ratio", 45, 450).value, 10);
  assert.equal(calculatePercentage("change", 10, 200).value, 220);
  assert.equal(calculatePercentage("change", -10, 200).value, 180);
  assert.throws(() => calculatePercentage("ratio", 1, 0), /cannot be zero/);
});

test("percentage change reports direction and rejects zero base", () => {
  const increase = percentageChange(80, 100);
  assert.equal(increase.percent, 25);
  assert.equal(increase.direction, "increase");
  assert.equal(percentageChange(100, 80).direction, "decrease");
  assert.equal(percentageChange(100, 100).direction, "none");
  assert.throws(() => percentageChange(0, 10), /cannot be zero/);
});

test("number list parsing and statistics", () => {
  assert.deepEqual(parseNumberList("1, 2 3\n4;5"), [1, 2, 3, 4, 5]);
  const stats = calculateStatistics([2, 4, 4, 4, 5, 7, 9]);
  assert.equal(stats.count, 7);
  assert.equal(stats.sum, 35);
  assert.equal(stats.mean, 5);
  assert.equal(stats.median, 4);
  assert.deepEqual(stats.mode, [4]);
  assert.equal(stats.range, 7);
  assert.equal(calculateStatistics([1, 2, 3]).median, 2);
  assert.deepEqual(calculateStatistics([1, 2, 3]).mode, []);
  assert.throws(() => parseNumberList("1, nope"), /numbers separated/);
});

test("discount and tip calculators compute totals", () => {
  const discount = calculateDiscount(1200, 25);
  assert.equal(discount.savings, 300);
  assert.equal(discount.finalPrice, 900);
  assert.throws(() => calculateDiscount(-10, 10), /valid price/);
  assert.throws(() => calculateDiscount(100, 150), /between 0 and 100/);

  const tip = calculateTip(2000, 10, 4);
  assert.equal(tip.tip, 200);
  assert.equal(tip.total, 2200);
  assert.equal(tip.perPerson, 550);
  assert.throws(() => calculateTip(100, 10, 0), /at least 1/);
});

test("BMI calculator classifies values", () => {
  assert.deepEqual(calculateBmi(60, 170), { bmi: 20.8, category: "Healthy weight" });
  assert.equal(calculateBmi(45, 170).category, "Underweight");
  assert.equal(calculateBmi(80, 170).category, "Overweight");
  assert.equal(calculateBmi(100, 170).category, "Obesity");
  assert.throws(() => calculateBmi(70, 0), /height/);
});

test("age calculator handles leap days and birthdays", () => {
  const age = calculateAge("2000-01-15", "2026-12-22");
  assert.equal(age.years, 26);
  assert.equal(age.months, 11);
  assert.equal(age.days, 7);
  assert.equal(age.nextBirthdayDays, 24);
  const birthdayToday = calculateAge("2000-12-22", "2026-12-22");
  assert.equal(birthdayToday.nextBirthdayDays, 0);
  const leap = calculateAge("2000-02-29", "2026-12-22");
  assert.equal(leap.years, 26);
  assert.throws(() => calculateAge("2027-01-01", "2026-12-22"), /on or after/);
  assert.throws(() => calculateAge("bad-date", "2026-12-22"), /YYYY-MM-DD/);
});

test("date difference returns breakdown, weeks and business days", () => {
  const diff = dateDifference("2026-01-01", "2026-01-31");
  assert.equal(diff.totalDays, 30);
  assert.equal(diff.months, 0);
  assert.equal(diff.days, 30);
  assert.equal(diff.weeks, 4.29);
  assert.equal(diff.businessDays, 22);
  assert.throws(() => dateDifference("2026-02-01", "2026-01-01"), /on or after/);
  assert.throws(() => dateDifference("2026-02-30", "2026-03-01"), /start date/);
});
