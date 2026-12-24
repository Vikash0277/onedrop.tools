import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateMacros,
  calculateOneRepMax,
  calculateRunningPace,
  calculateSleepTimes,
  calculateTdee,
  calculateWaistHipRatio,
} from "./healthPhase2";
import {
  calculateCurvedGrade,
  calculateExamCountdown,
  calculateExamPercentile,
  calculateGpaGoal,
  calculateIeltsBand,
  calculateWeightedGrade,
} from "./studentsPhase2";
import {
  calculateCapRate,
  calculateCashOnCashReturn,
  calculateDownPayment,
  calculateHomeEquity,
  calculateLoanToValue,
  calculateRealEstateCommission,
} from "./realEstatePhase2";
import {
  generateAffidavit,
  generateCeaseAndDesist,
  generateLastWill,
  generateLlcOperatingAgreement,
  generatePartnershipAgreement,
  generatePowerOfAttorney,
} from "./legalPhase2";

function approx(actual: number, expected: number, tolerance = 0.2) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

test("sleep calculator returns three cycle-based bedtimes before wake time", () => {
  const result = calculateSleepTimes({ wakeTime: "07:00", fallAsleepMinutes: 15 });
  assert.equal(result.wakeTimeLabel, "7:00 AM");
  assert.equal(result.bedtimes.length, 3);
  assert.equal(result.bedtimes[0].cycles, 4);
  assert.equal(result.bedtimes[0].bedtime, "00:45");
  assert.equal(result.bedtimes[0].bedtimeLabel, "12:45 AM");
  assert.equal(result.bedtimes[0].hours, 6);
  assert.equal(result.bedtimes[1].bedtime, "23:15");
  assert.equal(result.bedtimes[2].bedtime, "21:45");
  assert.equal(result.bedtimes[2].hours, 9);

  const wrapped = calculateSleepTimes({ wakeTime: "00:30", fallAsleepMinutes: 0 });
  assert.equal(wrapped.bedtimes[0].bedtime, "18:30");
  assert.throws(() => calculateSleepTimes({ wakeTime: "25:00" }), /valid 24-hour time/);
  assert.throws(
    () => calculateSleepTimes({ wakeTime: "07:00", fallAsleepMinutes: 200 }),
    /between 0 and 120/
  );
});

test("macro calculator splits calories into protein, carbs and fat", () => {
  const maintain = calculateMacros({ calories: 2000, weightKg: 70, goal: "maintain" });
  assert.equal(maintain.proteinGrams, 126);
  assert.equal(maintain.fatGrams, 56);
  assert.equal(maintain.carbsGrams, 249);
  approx(maintain.proteinPercent, 25.2, 0.1);
  approx(maintain.fatPercent, 25, 0.1);
  approx(maintain.carbsPercent, 49.8, 0.1);

  const cut = calculateMacros({ calories: 1800, weightKg: 80, goal: "cut" });
  assert.equal(cut.proteinGrams, 160);
  assert.equal(cut.fatGrams, 50);
  assert.ok(cut.carbsGrams > 0);
  assert.throws(
    () => calculateMacros({ calories: 800, weightKg: 150, goal: "cut" }),
    /too low/
  );
  assert.throws(
    () => calculateMacros({ calories: 2000, weightKg: 70, goal: "invalid" as "cut" }),
    /maintain, cut or bulk/
  );
});

test("TDEE calculator uses Mifflin-St Jeor and activity factors", () => {
  const male = calculateTdee({
    gender: "male",
    age: 30,
    heightCm: 180,
    weightKg: 75,
    activity: "moderate",
  });
  assert.equal(male.bmr, 1730);
  assert.equal(male.tdee, 2682);
  assert.equal(male.cutCalories, 2182);
  assert.equal(male.maintainCalories, 2682);
  assert.equal(male.bulkCalories, 2982);

  const female = calculateTdee({
    gender: "female",
    age: 28,
    heightCm: 165,
    weightKg: 60,
    activity: "sedentary",
  });
  assert.ok(female.bmr < male.bmr);
  assert.ok(female.tdee < female.bulkCalories);
  assert.throws(
    () =>
      calculateTdee({
        gender: "male",
        age: 30,
        heightCm: 180,
        weightKg: 75,
        activity: "invalid" as "moderate",
      }),
    /valid activity/
  );
});

test("waist to hip ratio applies gender-specific risk thresholds", () => {
  const low = calculateWaistHipRatio({ gender: "male", waistCm: 76, hipCm: 96 });
  assert.equal(low.ratio, 0.79);
  assert.equal(low.category, "Low risk");

  const moderate = calculateWaistHipRatio({ gender: "female", waistCm: 82, hipCm: 95 });
  assert.equal(moderate.ratio, 0.86);
  assert.equal(moderate.category, "Moderate risk");

  const high = calculateWaistHipRatio({ gender: "male", waistCm: 100, hipCm: 100 });
  assert.equal(high.ratio, 1);
  assert.equal(high.category, "High risk");

  assert.throws(
    () => calculateWaistHipRatio({ gender: "female", waistCm: 20, hipCm: 95 }),
    /Waist must be between 40 and 250/
  );
});

test("running pace calculator returns per-kilometre and per-mile pace", () => {
  const result = calculateRunningPace({ distanceKm: 5, hours: 0, minutes: 25, seconds: 0 });
  assert.equal(result.totalSeconds, 1500);
  assert.equal(result.pacePerKm, "5:00");
  assert.equal(result.pacePerMile, "8:03");
  assert.equal(result.speedKph, 12);
  approx(result.pacePerKmSeconds, 300, 0.01);

  const marathon = calculateRunningPace({ distanceKm: 42.195, hours: 4, minutes: 0, seconds: 0 });
  assert.equal(marathon.pacePerKm, "5:41");
  assert.ok(marathon.speedKph > 10 && marathon.speedKph < 11);

  assert.throws(
    () => calculateRunningPace({ distanceKm: 5, hours: 0, minutes: 0, seconds: 0 }),
    /greater than zero/
  );
  assert.throws(
    () => calculateRunningPace({ distanceKm: 0, hours: 0, minutes: 25, seconds: 0 }),
    /between 0.1 and 500/
  );
});

test("one rep max calculator returns three formulas and training percentages", () => {
  const result = calculateOneRepMax({ weight: 100, reps: 5, unit: "kg" });
  approx(result.epley, 116.7, 0.05);
  approx(result.brzycki, 112.5, 0.05);
  approx(result.lombardi, 117.5, 0.05);
  approx(result.average, 115.5, 0.05);
  assert.equal(result.percentages.length, 5);
  assert.equal(result.percentages[0].percent, 95);
  approx(result.percentages[0].weight, 109.8, 0.05);

  const single = calculateOneRepMax({ weight: 80, reps: 1, unit: "lb" });
  assert.equal(single.epley, 80);
  assert.equal(single.brzycki, 80);
  assert.equal(single.average, 80);
  assert.throws(() => calculateOneRepMax({ weight: 100, reps: 0, unit: "kg" }), /between 1 and 15/);
});

test("weighted grade calculator requires weights to total 100", () => {
  const result = calculateWeightedGrade([
    { name: "Assignments", score: 85, weight: 30 },
    { name: "Midterm", score: 78, weight: 20 },
    { name: "Final", score: 88, weight: 50 },
  ]);
  assert.equal(result.weightedGrade, 85.1);
  assert.equal(result.totalWeight, 100);
  assert.equal(result.letter, "B");
  assert.equal(result.items[0].weightedPoints, 25.5);

  assert.throws(
    () =>
      calculateWeightedGrade([
        { name: "Quiz", score: 80, weight: 20 },
        { name: "Exam", score: 90, weight: 50 },
      ]),
    /must total 100/
  );
  assert.throws(
    () => calculateWeightedGrade([{ name: "Quiz", score: 105, weight: 100 }]),
    /between 0 and 100/
  );
});

test("exam percentile calculator computes rank and percentile", () => {
  const result = calculateExamPercentile({
    score: 580,
    otherScores: [610, 450, 700, 580, 490],
  });
  assert.equal(result.totalCandidates, 6);
  assert.equal(result.rank, 3);
  assert.equal(result.percentile, 50);
  assert.equal(result.topPercent, 50);

  const top = calculateExamPercentile({ score: 700, otherScores: [610, 450, 700] });
  assert.equal(top.rank, 1);
  assert.equal(top.percentile, 75);
  assert.throws(() => calculateExamPercentile({ score: 580, otherScores: [] }), /at least one/);
});

test("curved grade calculator supports scaling, square root and bonus points", () => {
  assert.deepEqual(calculateCurvedGrade({ rawScore: 72, method: "scale", highestScore: 90 }), {
    rawScore: 72,
    curvedScore: 80,
    letter: "B",
    method: "scale",
  });
  const squareRoot = calculateCurvedGrade({ rawScore: 72, method: "sqrt" });
  approx(squareRoot.curvedScore, 84.85, 0.01);
  assert.equal(squareRoot.letter, "B");
  const bonus = calculateCurvedGrade({ rawScore: 72, method: "bonus", bonusPoints: 5 });
  assert.equal(bonus.curvedScore, 77);
  assert.equal(bonus.letter, "C");
  assert.throws(
    () => calculateCurvedGrade({ rawScore: 92, method: "scale", highestScore: 90 }),
    /cannot be lower/
  );
});

test("GPA goal calculator finds the GPA needed next term", () => {
  const possible = calculateGpaGoal({
    currentGpa: 3.2,
    completedCredits: 60,
    targetGpa: 3.4,
    newCredits: 30,
    scale: 4,
  });
  assert.equal(possible.requiredGpa, 3.8);
  assert.equal(possible.possible, true);
  assert.equal(possible.alreadyAchieved, false);
  assert.equal(possible.projectedCredits, 90);

  const impossible = calculateGpaGoal({
    currentGpa: 3.2,
    completedCredits: 60,
    targetGpa: 3.6,
    newCredits: 30,
    scale: 4,
  });
  assert.equal(impossible.requiredGpa, 4.4);
  assert.equal(impossible.possible, false);

  const already = calculateGpaGoal({
    currentGpa: 3.8,
    completedCredits: 90,
    targetGpa: 3.2,
    newCredits: 10,
    scale: 4,
  });
  assert.equal(already.alreadyAchieved, true);
  assert.equal(already.requiredGpa, 0);
  assert.equal(already.possible, true);
});

test("exam countdown calculator counts days and study hours", () => {
  const result = calculateExamCountdown({
    examDate: "2026-03-15",
    today: "2026-03-01",
    dailyHours: 2,
  });
  assert.equal(result.daysLeft, 14);
  assert.equal(result.weeksLeft, 2);
  assert.equal(result.remainingDays, 0);
  assert.equal(result.totalStudyHours, 28);
  assert.equal(result.examWeekday, "Sunday");

  const sameDay = calculateExamCountdown({
    examDate: "2026-03-01",
    today: "2026-03-01",
    dailyHours: 3,
  });
  assert.equal(sameDay.daysLeft, 0);
  assert.equal(sameDay.totalStudyHours, 0);
  assert.throws(
    () =>
      calculateExamCountdown({
        examDate: "2026-02-28",
        today: "2026-03-01",
      }),
    /cannot be in the past/
  );
});

test("IELTS band calculator averages four sections and rounds to half bands", () => {
  const result = calculateIeltsBand({
    listening: 6.5,
    reading: 6.5,
    writing: 5,
    speaking: 7,
  });
  assert.equal(result.average, 6.25);
  assert.equal(result.overallBand, 6.5);
  assert.equal(result.sections.writing, 5);

  const lower = calculateIeltsBand({ listening: 5.5, reading: 5, writing: 4.5, speaking: 5 });
  assert.equal(lower.average, 5);
  assert.equal(lower.overallBand, 5);
  assert.throws(
    () => calculateIeltsBand({ listening: 6.3, reading: 6, writing: 6, speaking: 6 }),
    /steps of 0.5/
  );
});

test("cap rate calculator computes NOI and cap rate", () => {
  const result = calculateCapRate({
    propertyPrice: 5000000,
    grossAnnualIncome: 360000,
    annualOperatingExpenses: 60000,
  });
  assert.equal(result.netOperatingIncome, 300000);
  assert.equal(result.capRatePercent, 6);
  assert.equal(result.expenseRatioPercent, 16.67);
  assert.throws(
    () =>
      calculateCapRate({
        propertyPrice: 5000000,
        grossAnnualIncome: 60000,
        annualOperatingExpenses: 60000,
      }),
    /less than gross annual income/
  );
});

test("cash on cash return calculator handles positive and negative cash flow", () => {
  const positive = calculateCashOnCashReturn({ annualCashFlow: 120000, totalCashInvested: 1500000 });
  assert.equal(positive.cashOnCashPercent, 8);
  const negative = calculateCashOnCashReturn({ annualCashFlow: -12000, totalCashInvested: 200000 });
  assert.equal(negative.cashOnCashPercent, -6);
  assert.throws(
    () => calculateCashOnCashReturn({ annualCashFlow: 1000, totalCashInvested: 0 }),
    /greater than zero/
  );
});

test("down payment calculator computes down payment, loan and EMI", () => {
  const result = calculateDownPayment({
    homePrice: 5000000,
    downPaymentPercent: 20,
    annualInterestRate: 8.5,
    tenureYears: 20,
  });
  assert.equal(result.downPayment, 1000000);
  assert.equal(result.loanAmount, 4000000);
  approx(result.monthlyEmi, 34712.93, 0.02);
  approx(result.totalInterest, 4331103.04, 1);
  assert.equal(result.totalPayment, 8331103.04);

  const full = calculateDownPayment({
    homePrice: 5000000,
    downPaymentPercent: 100,
    annualInterestRate: 8.5,
    tenureYears: 20,
  });
  assert.equal(full.loanAmount, 0);
  assert.equal(full.monthlyEmi, 0);
  assert.throws(
    () =>
      calculateDownPayment({
        homePrice: 5000000,
        downPaymentPercent: 110,
        annualInterestRate: 8.5,
        tenureYears: 20,
      }),
    /between 0 and 100/
  );
});

test("home equity calculator returns equity, LTV and borrowable amount", () => {
  const result = calculateHomeEquity({ homeValue: 5000000, mortgageBalance: 3000000 });
  assert.equal(result.equity, 2000000);
  assert.equal(result.equityPercent, 40);
  assert.equal(result.loanToValuePercent, 60);
  assert.equal(result.borrowableAt80, 1000000);

  const underwater = calculateHomeEquity({ homeValue: 4000000, mortgageBalance: 4500000 });
  assert.equal(underwater.equity, -500000);
  assert.equal(underwater.equityPercent, -12.5);
  assert.equal(underwater.borrowableAt80, 0);
});

test("real estate commission calculator splits the commission", () => {
  const result = calculateRealEstateCommission({
    salePrice: 10000000,
    commissionPercent: 3,
    listingAgentSharePercent: 50,
  });
  assert.equal(result.totalCommission, 300000);
  assert.equal(result.listingAgentShare, 150000);
  assert.equal(result.coAgentShare, 150000);
  assert.equal(result.netSellerProceeds, 9700000);

  const solo = calculateRealEstateCommission({
    salePrice: 5000000,
    commissionPercent: 2,
    listingAgentSharePercent: 100,
  });
  assert.equal(solo.coAgentShare, 0);
  assert.equal(solo.listingAgentShare, 100000);
  assert.throws(
    () =>
      calculateRealEstateCommission({
        salePrice: 5000000,
        commissionPercent: 25,
      }),
    /between 0 and 20/
  );
});

test("loan to value calculator classifies LTV bands", () => {
  const low = calculateLoanToValue({ loanAmount: 4000000, propertyValue: 5000000 });
  assert.equal(low.ltvPercent, 80);
  assert.equal(low.category, "Low risk");
  assert.equal(low.downPayment, 1000000);

  const moderate = calculateLoanToValue({ loanAmount: 4500000, propertyValue: 5000000 });
  assert.equal(moderate.ltvPercent, 90);
  assert.equal(moderate.category, "Moderate risk");

  const above = calculateLoanToValue({ loanAmount: 5100000, propertyValue: 5000000 });
  assert.equal(above.ltvPercent, 102);
  assert.equal(above.category, "Above 100%");
  assert.equal(above.downPayment, 0);
});

test("power of attorney generator supports general, special and medical powers", () => {
  const general = generatePowerOfAttorney({
    principalName: "Anita Rao",
    agentName: "Vikram Rao",
    jurisdiction: "Karnataka, India",
    effectiveDate: "2026-02-01",
    powerType: "general",
  });
  assert.match(general, /^# General Power of Attorney/m);
  assert.match(general, /Anita Rao/);
  assert.match(general, /Vikram Rao/);
  assert.match(general, /Karnataka, India/);
  assert.match(general, /not legal advice/);

  const medical = generatePowerOfAttorney({
    principalName: "Anita Rao",
    agentName: "Vikram Rao",
    jurisdiction: "Karnataka, India",
    effectiveDate: "2026-02-01",
    powerType: "medical",
    expiryDate: "2027-02-01",
  });
  assert.match(medical, /Medical Power of Attorney/);
  assert.match(medical, /expires on 1 February 2027/);

  assert.throws(
    () =>
      generatePowerOfAttorney({
        principalName: "Anita Rao",
        agentName: "Vikram Rao",
        jurisdiction: "Karnataka, India",
        effectiveDate: "2026-02-01",
        powerType: "special",
      }),
    /Specific powers/
  );
  assert.throws(
    () =>
      generatePowerOfAttorney({
        principalName: "Anita Rao",
        agentName: "Vikram Rao",
        jurisdiction: "Karnataka, India",
        effectiveDate: "2026-02-01",
        powerType: "general",
        expiryDate: "2025-01-01",
      }),
    /cannot be before/
  );
});

test("last will generator includes executor, beneficiary and residuary clauses", () => {
  const will = generateLastWill({
    testatorName: "Meera Shah",
    testatorAddress: "12 Lake View, Pune",
    executorName: "Rohan Shah",
    beneficiaryName: "Kavita Shah",
    relationship: "spouse",
    bequest: "my apartment at 12 Lake View, Pune",
    jurisdiction: "Maharashtra, India",
    date: "2026-01-10",
  });
  assert.match(will, /^# Last Will and Testament of Meera Shah/m);
  assert.match(will, /residing at 12 Lake View, Pune/);
  assert.match(will, /I appoint Rohan Shah as the executor/);
  assert.match(will, /my apartment at 12 Lake View, Pune/);
  assert.match(will, /Witness 2 name/);
  assert.throws(
    () =>
      generateLastWill({
        testatorName: "Meera Shah",
        executorName: "Rohan Shah",
        beneficiaryName: "Kavita Shah",
        relationship: "spouse",
        bequest: "",
        jurisdiction: "Maharashtra, India",
        date: "2026-01-10",
      }),
    /Bequest is required/
  );
});

test("affidavit generator numbers facts and adds verification", () => {
  const affidavit = generateAffidavit({
    deponentName: "Neha Verma",
    relationName: "Suresh Verma",
    address: "12 Park Street, Pune",
    purpose: "name correction in records",
    facts: "My name was recorded as Neha S. Verma in my school register.\n\nMy legal name is Neha Verma.",
    place: "Pune",
    date: "2026-01-05",
  });
  assert.match(affidavit, /^# Affidavit for name correction in records/m);
  assert.match(affidavit, /1\. My name was recorded as Neha S\. Verma/);
  assert.match(affidavit, /2\. My legal name is Neha Verma\./);
  assert.match(affidavit, /3\. I make this affidavit for the purpose of name correction/);
  assert.match(affidavit, /4\. The contents of this affidavit are true/);
  assert.match(affidavit, /Solemnly affirmed at\*\* Pune \*\*on\*\* 5 January 2026/);
  assert.throws(
    () =>
      generateAffidavit({
        deponentName: "Neha Verma",
        relationName: "Suresh Verma",
        address: "12 Park Street, Pune",
        purpose: "name correction",
        facts: "",
        place: "Pune",
        date: "2026-01-05",
      }),
    /Facts is required/
  );
});

test("partnership agreement generator splits profit share and validates capital", () => {
  const agreement = generatePartnershipAgreement({
    firmName: "Lakeview Traders",
    partnerAName: "Asha Rao",
    partnerBName: "Mohan Das",
    businessNature: "wholesale grocery distribution",
    jurisdiction: "Karnataka, India",
    startDate: "2026-04-01",
    capitalA: 500000,
    capitalB: 300000,
    profitShareAPercent: 60,
  });
  assert.match(agreement, /^# Partnership Agreement/m);
  assert.match(agreement, /Lakeview Traders/);
  assert.match(agreement, /60% to Asha Rao and 40% to Mohan Das/);
  assert.match(agreement, /total initial capital of 8,00,000/);
  assert.throws(
    () =>
      generatePartnershipAgreement({
        firmName: "Lakeview Traders",
        partnerAName: "Asha Rao",
        partnerBName: "Mohan Das",
        businessNature: "trading",
        jurisdiction: "Karnataka, India",
        startDate: "2026-04-01",
        capitalA: 500000,
        capitalB: 300000,
        profitShareAPercent: 100,
      }),
    /less than 100%/
  );
});

test("LLC operating agreement generator records members and management style", () => {
  const memberManaged = generateLlcOperatingAgreement({
    llcName: "Northstar Studio LLC",
    jurisdiction: "Delaware",
    member1Name: "Asha Rao",
    member2Name: "Dev Patel",
    member1Percent: 60,
    managementType: "member",
    effectiveDate: "2026-03-01",
  });
  assert.match(memberManaged, /^# Operating Agreement of Northstar Studio LLC/m);
  assert.match(memberManaged, /Asha Rao: 60%/);
  assert.match(memberManaged, /Dev Patel: 40%/);
  assert.match(memberManaged, /The Company is member-managed/);
  assert.match(memberManaged, /Delaware/);

  const managerManaged = generateLlcOperatingAgreement({
    llcName: "Northstar Studio LLC",
    jurisdiction: "Delaware",
    member1Name: "Asha Rao",
    member2Name: "Dev Patel",
    member1Percent: 75.5,
    managementType: "manager",
    effectiveDate: "2026-03-01",
  });
  assert.match(managerManaged, /The Company is manager-managed/);
  assert.match(managerManaged, /Asha Rao: 75\.5%/);
  assert.match(managerManaged, /Dev Patel: 24\.5%/);
  assert.throws(
    () =>
      generateLlcOperatingAgreement({
        llcName: "Northstar Studio LLC",
        jurisdiction: "Delaware",
        member1Name: "Asha Rao",
        member2Name: "Dev Patel",
        member1Percent: 0,
        managementType: "member",
        effectiveDate: "2026-03-01",
      }),
    /greater than 0 and less than 100%/
  );
});

test("cease and desist generator produces a dated demand letter", () => {
  const letter = generateCeaseAndDesist({
    senderName: "Neha Verma",
    senderAddress: "12 Park Street, Pune",
    recipientName: "Orbit Traders",
    recipientAddress: "45 Market Road, Pune",
    issueType: "copyright",
    conduct: "using my photograph on your product listing without permission",
    demand: "remove the photograph from all listings and confirm deletion",
    responseDays: 7,
    date: "2026-01-05",
    jurisdiction: "India",
  });
  assert.match(letter, /^5 January 2026/m);
  assert.match(letter, /\*\*Re: Cease and Desist — Copyright Infringement\*\*/);
  assert.match(letter, /remove the photograph from all listings/);
  assert.match(letter, /within 7 days/);
  assert.match(letter, /governed by the laws applicable in India/);
  assert.match(letter, /not legal advice/);
  assert.throws(
    () =>
      generateCeaseAndDesist({
        senderName: "Neha Verma",
        senderAddress: "12 Park Street, Pune",
        recipientName: "Orbit Traders",
        recipientAddress: "45 Market Road, Pune",
        issueType: "harassment",
        conduct: "sending repeated messages",
        demand: "stop contacting me",
        responseDays: 0,
        date: "2026-01-05",
      }),
    /between 1 and 60 days/
  );
});
