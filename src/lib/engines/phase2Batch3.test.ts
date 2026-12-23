import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBreakEven,
  calculateBmr,
  calculateDailyCalories,
  calculateFraction,
  calculateGcdLcmList,
  calculateGratuity,
  calculateHraExemption,
  calculateInHandSalaryIndia,
  calculateInflation,
  calculateMortgage,
  calculatePermComb,
  calculateStdDev,
  calculateTds,
  calculateWaterIntake,
  calculateWeightedGrade,
  checkPrimeNumber,
  convertAcresToSqFt,
  convertCookingVolume,
  convertShoeSize,
  convertSpeed,
  convertSqFtToSqM,
  convertTime,
  cupsToGrams,
  percentageToCgpa,
  solveQuadratic,
} from "./phase2Batch3";

test("phase 2 batch 3 converters work accurately", () => {
  assert.ok(Math.abs(convertSpeed(100, "kmh", "mph") - 62.1371) < 0.01);
  assert.equal(convertTime(2, "hr", "min"), 120);
  assert.ok(Math.abs(convertCookingVolume(1, "tbsp", "tsp") - 3) < 0.01);
  assert.equal(cupsToGrams(2, "all-purpose-flour").grams, 240);
  assert.equal(convertShoeSize(10, "men").uk, 9);
  assert.equal(convertAcresToSqFt(1, "acres-to-sqft"), 43560);
  assert.ok(Math.abs(convertSqFtToSqM(100, "sqft-to-sqm") - 9.2903) < 0.001);
});

test("phase 2 batch 3 calculators and math helpers work", () => {
  const frac = calculateFraction(1, 2, 1, 3, "add");
  assert.equal(frac.numerator, 5);
  assert.equal(frac.denominator, 6);

  const grade = calculateWeightedGrade([
    { label: "Exam", score: 90, weight: 60 },
    { label: "Lab", score: 80, weight: 40 },
  ]);
  assert.equal(grade.weightedAverage, 86);
  assert.equal(grade.letterGrade, "A");

  assert.equal(percentageToCgpa(95, 10, 9.5), 10);

  const { bmr } = calculateBmr({ weightKg: 70, heightCm: 175, age: 30, sex: "male" });
  assert.equal(bmr, 1649);
  assert.ok(calculateDailyCalories(bmr, "moderate").maintenance > 2400);
  assert.equal(calculateWaterIntake(70, 0).ml, 2450);

  assert.equal(checkPrimeNumber(29).isPrime, true);
  assert.equal(checkPrimeNumber(28).isPrime, false);

  assert.deepEqual(calculateGcdLcmList("12, 18, 24"), { gcd: 6, lcm: 72, count: 3 });

  const quad = solveQuadratic(1, -5, 6);
  assert.deepEqual(quad.roots, ["3", "2"]);

  const stats = calculateStdDev("2, 4, 4, 4, 5, 5, 7, 9", "population");
  assert.equal(stats.mean, 5);
  assert.equal(stats.stdDev, 2);

  assert.deepEqual(calculatePermComb(5, 2), { permutations: "20", combinations: "10" });
});

test("phase 2 batch 3 finance helpers work", () => {
  const mortgage = calculateMortgage({
    homePrice: 500000,
    downPayment: 100000,
    annualRate: 6,
    years: 30,
  });
  assert.equal(mortgage.loanAmount, 400000);
  assert.ok(mortgage.monthlyPrincipalInterest > 2300);

  const inf = calculateInflation(10000, 6, 10);
  assert.ok(inf.futureCost > 17900);
  assert.ok(inf.purchasingPower < 5600);

  const hra = calculateHraExemption({
    basicSalaryMonthly: 50000,
    hraReceivedMonthly: 25000,
    rentPaidMonthly: 22000,
    isMetro: true,
  });
  assert.equal(hra.exemptMonthly, 17000);

  const grat = calculateGratuity(52000, 5.4, true);
  assert.equal(grat.gratuity, 150000);

  const salary = calculateInHandSalaryIndia({ annualCtc: 1200000 });
  assert.equal(salary.grossMonthly, 100000);
  assert.ok(salary.inHandMonthly > 90000);

  assert.equal(calculateTds(100000, 10, true).tdsAmount, 10000);
  assert.equal(calculateTds(100000, 10, false).tdsAmount, 20000);

  assert.equal(calculateBreakEven(50000, 100, 60).breakEvenUnits, 1250);
});
