import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBodyFat,
  calculateHeartRateZones,
  calculateIdealWeight,
  calculateOvulation,
  calculatePregnancyDueDate,
  calculateProteinIntake,
} from "./health";
import {
  calculateAttendance,
  calculateExamScore,
  calculateFinalExamGrade,
  calculateMarksPercentage,
  calculateSemesterGpa,
  calculateStudyPlan,
} from "./students";
import {
  calculateHomeAffordability,
  calculatePricePerArea,
  calculatePropertyAppreciation,
  calculateRentalYield,
  calculateRentVsBuy,
  calculateStampDuty,
} from "./realEstate";
import {
  generateFreelanceContract,
  generateLegalNotice,
  generateNda,
  generatePrivacyPolicy,
  generateRentAgreement,
  generateTermsAndConditions,
} from "./legal";

function approx(actual: number, expected: number, tolerance = 0.2) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

test("body fat uses the US Navy formula and validates measurements", () => {
  const male = calculateBodyFat({
    gender: "male",
    heightCm: 180,
    waistCm: 85,
    neckCm: 38,
    weightKg: 75,
  });
  approx(male.bodyFatPercent, 16.1, 0.5);
  assert.equal(male.category, "Fitness");
  approx(male.fatMassKg ?? 0, 12.1, 0.5);
  approx(male.leanMassKg ?? 0, 62.9, 0.5);

  const female = calculateBodyFat({
    gender: "female",
    heightCm: 165,
    waistCm: 72,
    neckCm: 32,
    hipCm: 96,
  });
  assert.ok(female.bodyFatPercent > 20 && female.bodyFatPercent < 35);
  assert.equal(female.fatMassKg, null);

  assert.throws(
    () =>
      calculateBodyFat({
        gender: "male",
        heightCm: 175,
        waistCm: 38,
        neckCm: 38,
      }),
    /Waist must be larger/
  );
  assert.throws(
    () =>
      calculateBodyFat({
        gender: "female",
        heightCm: 165,
        waistCm: 72,
        neckCm: 32,
      }),
    /hip measurement/
  );
});

test("ideal weight returns all four formulas and healthy BMI range", () => {
  const male = calculateIdealWeight({ gender: "male", heightCm: 180 });
  approx(male.devineKg, 75, 0.2);
  approx(male.robinsonKg, 72.6, 0.2);
  approx(male.millerKg, 71.5, 0.2);
  approx(male.hamwiKg, 77.3, 0.2);
  approx(male.healthyMinKg, 59.9, 0.2);
  approx(male.healthyMaxKg, 80.7, 0.2);

  const female = calculateIdealWeight({ gender: "female", heightCm: 160 });
  assert.ok(female.devineKg > 50 && female.devineKg < 60);
  assert.throws(
    () => calculateIdealWeight({ gender: "female", heightCm: 80 }),
    /between 120 and 230/
  );
});

test("protein intake scales with activity and validates weight", () => {
  const moderate = calculateProteinIntake(70, "moderate");
  assert.equal(moderate.gramsPerKg, 1.2);
  assert.equal(moderate.grams, 84);
  assert.equal(moderate.calories, 336);
  assert.equal(moderate.lowGrams, 70);
  assert.equal(moderate.highGrams, 98);

  assert.equal(calculateProteinIntake(60, "sedentary").grams, 48);
  assert.equal(calculateProteinIntake(50, "athlete").grams, 100);
  assert.throws(() => calculateProteinIntake(0, "light"), /greater than zero/);
  assert.throws(() => calculateProteinIntake(70, "invalid" as "light"), /valid activity/);
});

test("pregnancy due date adjusts for cycle length and tracks gestation", () => {
  const result = calculatePregnancyDueDate({
    lmp: "2026-01-01",
    cycleLength: 28,
    today: "2026-03-01",
  });
  assert.equal(result.dueDate, "2026-10-08");
  assert.equal(result.gestationalDays, 59);
  assert.equal(result.gestationalWeeks, 8);
  assert.equal(result.extraDays, 3);
  assert.equal(result.trimester, "First trimester");
  assert.equal(result.daysRemaining, 221);

  const longer = calculatePregnancyDueDate({
    lmp: "2026-01-01",
    cycleLength: 35,
    today: "2026-03-01",
  });
  assert.equal(longer.dueDate, "2026-10-15");

  assert.throws(
    () =>
      calculatePregnancyDueDate({
        lmp: "2026-03-02",
        today: "2026-03-01",
      }),
    /cannot be after today/
  );
  assert.throws(
    () => calculatePregnancyDueDate({ lmp: "not-a-date" }),
    /valid date/
  );
});

test("ovulation calculator returns the fertile window and next period", () => {
  const result = calculateOvulation({ lmp: "2026-01-01", cycleLength: 28 });
  assert.equal(result.nextPeriodDate, "2026-01-29");
  assert.equal(result.ovulationDate, "2026-01-15");
  assert.equal(result.fertileStart, "2026-01-10");
  assert.equal(result.fertileEnd, "2026-01-16");
  assert.throws(
    () => calculateOvulation({ lmp: "2026-01-01", cycleLength: 10 }),
    /between 20 and 45/
  );
});

test("heart rate zones use max HR and Karvonen when resting HR is given", () => {
  const basic = calculateHeartRateZones(30);
  assert.equal(basic.maxHeartRate, 190);
  assert.equal(basic.method, "max");
  assert.equal(basic.zones[0].low, 95);
  assert.equal(basic.zones[0].high, 114);
  assert.equal(basic.zones[4].high, 190);

  const karvonen = calculateHeartRateZones(30, 60);
  assert.equal(karvonen.method, "karvonen");
  assert.equal(karvonen.zones[0].low, 125);
  assert.equal(karvonen.zones[0].high, 138);
  assert.equal(karvonen.zones[4].high, 190);
  assert.throws(() => calculateHeartRateZones(5), /between 10 and 100/);
  assert.throws(() => calculateHeartRateZones(100, 120), /below your estimated maximum/);
});

test("final exam grade calculator finds the required exam score", () => {
  const result = calculateFinalExamGrade({
    currentGrade: 80,
    targetGrade: 85,
    examWeightPercent: 50,
  });
  assert.equal(result.requiredExamPercent, 90);
  assert.equal(result.possible, true);

  const already = calculateFinalExamGrade({
    currentGrade: 95,
    targetGrade: 80,
    examWeightPercent: 10,
  });
  assert.equal(already.possible, true);
  assert.ok(already.requiredExamPercent < 0);
  assert.match(already.message, /already secured/);

  const impossible = calculateFinalExamGrade({
    currentGrade: 40,
    targetGrade: 90,
    examWeightPercent: 20,
  });
  assert.equal(impossible.possible, false);
  assert.match(impossible.message, /not reachable/);

  assert.throws(
    () => calculateFinalExamGrade({ currentGrade: 80, targetGrade: 85, examWeightPercent: 0 }),
    /greater than 0 and less than 100/
  );
});

test("semester GPA calculates weighted 4.0 and 10-point scales", () => {
  const gpa4 = calculateSemesterGpa([
    { name: "Math", grade: "A", credits: 3 },
    { name: "Physics", grade: "B+", credits: 4 },
    { name: "English", grade: "A-", credits: 3 },
  ]);
  assert.equal(gpa4.gpa, 3.63);
  assert.equal(gpa4.totalCredits, 10);
  assert.equal(gpa4.totalGradePoints, 36.3);
  assert.equal(gpa4.courseCount, 3);

  const gpa10 = calculateSemesterGpa(
    [
      { name: "Math", grade: "O", credits: 4 },
      { name: "Lab", grade: "A", credits: 2 },
    ],
    "10"
  );
  assert.equal(gpa10.gpa, 9.5);
  assert.throws(() => calculateSemesterGpa([]), /at least one course/);
  assert.throws(
    () => calculateSemesterGpa([{ name: "Math", grade: "Z", credits: 3 }]),
    /not valid/
  );
  assert.throws(
    () => calculateSemesterGpa([{ name: "Math", grade: "A", credits: 0 }]),
    /credits between/
  );
});

test("attendance calculator reports needed classes and safe absences", () => {
  const below = calculateAttendance({
    totalClasses: 100,
    attendedClasses: 70,
    targetPercent: 75,
  });
  assert.equal(below.currentPercent, 70);
  assert.equal(below.classesNeeded, 20);
  assert.equal(below.status, "below");
  assert.equal(below.classesCanMiss, 0);

  const above = calculateAttendance({
    totalClasses: 100,
    attendedClasses: 85,
    targetPercent: 75,
  });
  assert.equal(above.status, "above");
  assert.equal(above.classesNeeded, 0);
  assert.equal(above.classesCanMiss, 13);

  const exact = calculateAttendance({
    totalClasses: 80,
    attendedClasses: 60,
    targetPercent: 75,
  });
  assert.equal(exact.status, "on-target");
  assert.equal(exact.classesCanMiss, 0);

  assert.throws(
    () => calculateAttendance({ totalClasses: 100, attendedClasses: 101, targetPercent: 75 }),
    /between 0 and total/
  );
});

test("study planner divides available hours across topics", () => {
  const plan = calculateStudyPlan({
    examDate: "2026-01-31",
    today: "2026-01-01",
    topics: 5,
    hoursPerDay: 2,
    daysPerWeek: 6,
  });
  assert.equal(plan.daysUntilExam, 30);
  assert.equal(plan.studyDays, 25);
  assert.equal(plan.totalHours, 50);
  assert.equal(plan.hoursPerTopic, 10);
  assert.equal(plan.minutesPerTopic, 600);
  assert.equal(plan.dailyTopics, 0.2);

  assert.throws(
    () =>
      calculateStudyPlan({
        examDate: "2026-01-01",
        today: "2026-01-02",
        topics: 5,
        hoursPerDay: 2,
        daysPerWeek: 5,
      }),
    /today or later/
  );
});

test("marks percentage and exam score handle grades and negative marking", () => {
  const marks = calculateMarksPercentage(450, 500);
  assert.equal(marks.percentage, 90);
  assert.equal(marks.fraction, 0.9);
  assert.equal(marks.grade, "A1");
  assert.equal(marks.marksLost, 50);

  const score = calculateExamScore({
    correct: 40,
    wrong: 10,
    unanswered: 10,
    marksPerCorrect: 1,
    negativeMarksPerWrong: 0.25,
  });
  assert.equal(score.totalQuestions, 60);
  assert.equal(score.attempted, 50);
  assert.equal(score.score, 37.5);
  assert.equal(score.maxScore, 60);
  assert.equal(score.percentage, 62.5);
  assert.equal(score.accuracyPercent, 80);

  assert.throws(() => calculateMarksPercentage(600, 500), /between 0 and total/);
  assert.throws(
    () =>
      calculateExamScore({
        correct: 0,
        wrong: 0,
        unanswered: 0,
        marksPerCorrect: 1,
      }),
    /at least one question/
  );
});

test("rental yield calculates gross, net and payback", () => {
  const result = calculateRentalYield({
    propertyPrice: 5000000,
    monthlyRent: 25000,
    annualExpenses: 60000,
  });
  assert.equal(result.annualRent, 300000);
  assert.equal(result.grossYieldPercent, 6);
  assert.equal(result.netAnnualIncome, 240000);
  assert.equal(result.netYieldPercent, 4.8);
  approx(result.paybackYears ?? 0, 20.83, 0.02);
  assert.equal(
    calculateRentalYield({
      propertyPrice: 5000000,
      monthlyRent: 10000,
      annualExpenses: 200000,
    }).paybackYears,
    null
  );
  assert.throws(
    () => calculateRentalYield({ propertyPrice: 0, monthlyRent: 1000 }),
    /greater than zero/
  );
});

test("price per area converts sq ft, sq yd and sq m correctly", () => {
  const sqft = calculatePricePerArea({
    price: 6000000,
    area: 1500,
    unit: "sqft",
  });
  assert.equal(sqft.areaSqft, 1500);
  assert.equal(sqft.pricePerSqft, 4000);
  assert.equal(sqft.pricePerSqyd, 36000);
  approx(sqft.pricePerSqm, 43055.64, 1);

  const sqm = calculatePricePerArea({ price: 6000000, area: 139.35456, unit: "sqm" });
  approx(sqm.areaSqft, 1500, 0.5);
  approx(sqm.pricePerSqft, 4000, 1);
  assert.throws(
    () => calculatePricePerArea({ price: 1000, area: 0, unit: "sqft" }),
    /Area must be greater than zero/
  );
});

test("rent vs buy compares total rent against net ownership cost", () => {
  const zeroInterest = calculateRentVsBuy({
    monthlyRent: 10000,
    homePrice: 1200000,
    downPayment: 1200000,
    annualInterestRate: 0,
    tenureYears: 20,
    horizonYears: 1,
    annualAppreciationPercent: 0,
    annualMaintenancePercent: 0,
  });
  assert.equal(zeroInterest.totalRentPaid, 120000);
  assert.equal(zeroInterest.netBuyCost, 0);
  assert.equal(zeroInterest.cheaperOption, "buy");
  assert.equal(zeroInterest.difference, 120000);

  const withLoan = calculateRentVsBuy({
    monthlyRent: 25000,
    annualRentIncreasePercent: 5,
    homePrice: 5000000,
    downPayment: 1000000,
    annualInterestRate: 8.5,
    tenureYears: 20,
    horizonYears: 10,
    annualAppreciationPercent: 6,
    annualMaintenancePercent: 1,
  });
  assert.ok(withLoan.totalRentPaid > 3700000 && withLoan.totalRentPaid < 3800000);
  assert.ok(withLoan.totalEmiPaid > 3000000);
  assert.ok(withLoan.estimatedHomeValue > 8000000);
  assert.ok(withLoan.remainingLoan > 2500000);
  assert.ok(Number.isFinite(withLoan.netBuyCost));
  assert.ok(["rent", "buy"].includes(withLoan.cheaperOption));

  assert.throws(
    () =>
      calculateRentVsBuy({
        monthlyRent: 1000,
        homePrice: 1000000,
        downPayment: 1200000,
        annualInterestRate: 8,
        tenureYears: 10,
        horizonYears: 5,
      }),
    /Down payment must be between/
  );
});

test("home affordability derives safe EMI and property budget", () => {
  const result = calculateHomeAffordability({
    monthlyIncome: 100000,
    monthlyDebts: 10000,
    downPayment: 1000000,
    annualInterestRate: 8.5,
    tenureYears: 20,
    foirPercent: 40,
  });
  assert.equal(result.maxMonthlyEmi, 30000);
  assert.ok(result.maxLoanAmount > 3400000 && result.maxLoanAmount < 3500000);
  assert.ok(result.maxPropertyPrice > 4400000 && result.maxPropertyPrice < 4500000);
  assert.ok(result.downPaymentPercent > 22 && result.downPaymentPercent < 23);

  assert.throws(
    () =>
      calculateHomeAffordability({
        monthlyIncome: 20000,
        monthlyDebts: 10000,
        downPayment: 0,
        annualInterestRate: 8,
        tenureYears: 20,
        foirPercent: 40,
      }),
    /exceed the affordable EMI/
  );
});

test("property appreciation supports nominal and inflation-adjusted values", () => {
  const result = calculatePropertyAppreciation({
    currentValue: 1000,
    annualRatePercent: 10,
    years: 2,
    inflationPercent: 0,
  });
  assert.equal(result.futureValue, 1210);
  assert.equal(result.totalGain, 210);
  assert.equal(result.gainPercent, 21);
  assert.equal(result.realValue, 1210);

  const real = calculatePropertyAppreciation({
    currentValue: 5000000,
    annualRatePercent: 8,
    years: 10,
    inflationPercent: 5,
  });
  assert.ok(real.realValue && real.realValue < real.futureValue);
  assert.throws(
    () =>
      calculatePropertyAppreciation({
        currentValue: 5000000,
        annualRatePercent: 8,
        years: 0,
      }),
    /between 0.5 and 60/
  );
});

test("stamp duty totals purchase charges", () => {
  const result = calculateStampDuty({
    propertyValue: 5000000,
    stampDutyPercent: 6,
    registrationPercent: 1,
    surchargePercent: 0,
    otherCharges: 50000,
  });
  assert.equal(result.stampDuty, 300000);
  assert.equal(result.registrationFee, 50000);
  assert.equal(result.surcharge, 0);
  assert.equal(result.totalCharges, 400000);
  assert.equal(result.totalCost, 5400000);
  assert.throws(
    () => calculateStampDuty({ propertyValue: 0, stampDutyPercent: 5, registrationPercent: 1 }),
    /greater than zero/
  );
});

test("legal generators produce complete templates and validate inputs", () => {
  const nda = generateNda({
    agreementType: "mutual",
    disclosingParty: "Acme Pvt Ltd",
    receivingParty: "Beta LLP",
    effectiveDate: "2026-02-01",
    termYears: 3,
    jurisdiction: "Delhi, India",
    purpose: "evaluating a software integration",
  });
  assert.match(nda, /Mutual Non-Disclosure Agreement/);
  assert.match(nda, /Acme Pvt Ltd/);
  assert.match(nda, /1 February 2026/);
  assert.match(nda, /3 years/);
  assert.match(nda, /Delhi, India/);

  const oneWay = generateNda({
    agreementType: "one-way",
    disclosingParty: "Acme",
    receivingParty: "Beta",
    effectiveDate: "2026-02-01",
    termYears: 1,
    jurisdiction: "Mumbai",
  });
  assert.match(oneWay, /One-Way Non-Disclosure Agreement/);
  assert.throws(
    () =>
      generateNda({
        agreementType: "mutual",
        disclosingParty: "",
        receivingParty: "Beta",
        effectiveDate: "2026-02-01",
        termYears: 2,
        jurisdiction: "Delhi",
      }),
    /Disclosing party is required/
  );

  const privacy = generatePrivacyPolicy({
    siteName: "Example Notes",
    companyName: "Example Labs",
    contactEmail: "privacy@example.com",
    websiteUrl: "https://example.com",
    effectiveDate: "2026-01-01",
    usesCookies: true,
    usesAnalytics: true,
    hasContactForms: true,
    usesPayments: false,
  });
  assert.match(privacy, /Privacy Policy for Example Notes/);
  assert.match(privacy, /cookies/i);
  assert.match(privacy, /analytics/i);
  assert.doesNotMatch(privacy, /Payment and billing details/);
  assert.throws(
    () =>
      generatePrivacyPolicy({
        siteName: "Example",
        companyName: "Example Labs",
        contactEmail: "not-an-email",
        websiteUrl: "https://example.com",
        effectiveDate: "2026-01-01",
      }),
    /valid contact email/
  );

  const terms = generateTermsAndConditions({
    siteName: "Example Notes",
    companyName: "Example Labs",
    contactEmail: "legal@example.com",
    websiteUrl: "https://example.com",
    effectiveDate: "2026-01-01",
    jurisdiction: "India",
    sellsProducts: true,
    allowsUserContent: true,
  });
  assert.match(terms, /Terms and Conditions for Example Notes/);
  assert.match(terms, /User Content/);
  assert.match(terms, /Paid features/);

  const rent = generateRentAgreement({
    landlordName: "Ramesh Kumar",
    tenantName: "Priya Sharma",
    propertyAddress: "Flat 4B, Lake View",
    city: "Bengaluru",
    monthlyRent: 28000,
    deposit: 150000,
    startDate: "2026-03-01",
    durationMonths: 11,
    noticeDays: 60,
  });
  assert.match(rent, /Ramesh Kumar/);
  assert.match(rent, /Priya Sharma/);
  assert.match(rent, /₹28,000/);
  assert.match(rent, /31 January 2027/);
  assert.match(rent, /60 days/);
  assert.throws(
    () =>
      generateRentAgreement({
        landlordName: "A",
        tenantName: "B",
        propertyAddress: "C",
        city: "D",
        monthlyRent: 0,
        deposit: 1000,
        startDate: "2026-03-01",
        durationMonths: 11,
        noticeDays: 30,
      }),
    /Monthly rent must be greater than zero/
  );

  const freelance = generateFreelanceContract({
    freelancerName: "Asha Rao",
    clientName: "Nova Foods",
    projectScope: "design a landing page",
    deliverables: "Figma file and responsive HTML",
    totalFee: 80000,
    advancePercent: 50,
    startDate: "2026-01-10",
    deliveryDate: "2026-02-10",
    jurisdiction: "Bengaluru",
    revisionRounds: 3,
  });
  assert.match(freelance, /Asha Rao/);
  assert.match(freelance, /₹40,000/);
  assert.match(freelance, /3 rounds/);
  assert.throws(
    () =>
      generateFreelanceContract({
        freelancerName: "A",
        clientName: "B",
        projectScope: "Work",
        deliverables: "File",
        totalFee: 1000,
        advancePercent: 50,
        startDate: "2026-02-10",
        deliveryDate: "2026-01-10",
        jurisdiction: "India",
      }),
    /cannot be before the start date/
  );

  const notice = generateLegalNotice({
    senderName: "Neha Verma",
    senderAddress: "12 Park Street, Pune",
    recipientName: "Orbit Traders",
    recipientAddress: "45 Market Road, Pune",
    subject: "Recovery of overdue invoice payment",
    facts: "Invoice INV-204 dated 1 December 2025 for ₹75,000 remains unpaid.",
    demand: "pay ₹75,000 along with interest within the stated period",
    responseDays: 15,
    noticeDate: "2026-01-05",
    advocateName: "Adv. R. Mehta",
  });
  assert.match(notice, /Recovery of overdue invoice payment/);
  assert.match(notice, /Neha Verma/);
  assert.match(notice, /Orbit Traders/);
  assert.match(notice, /15 days/);
  assert.match(notice, /Adv\. R\. Mehta/);
  assert.throws(
    () =>
      generateLegalNotice({
        senderName: "A",
        senderAddress: "B",
        recipientName: "C",
        recipientAddress: "D",
        subject: "E",
        facts: "F",
        demand: "G",
        responseDays: 0,
        noticeDate: "2026-01-05",
      }),
    /between 1 and 60 days/
  );
});
