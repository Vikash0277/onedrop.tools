"use client";

import { useMemo, useState } from "react";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

function validAadhaar(value: string): boolean {
  if (!/^\d{12}$/.test(value)) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number(value[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function IndiaRemainingTool({ slug }: { slug: string }) {
  const [text, setText] = useState("");
  const [numberA, setNumberA] = useState("");
  const [numberB, setNumberB] = useState("");
  const [date, setDate] = useState("2026-01-01");

  const result = useMemo(() => {
    const a = Number(numberA);
    const b = Number(numberB);
    if (slug === "aadhaar-number-format-validator") {
      const valid = /^[2-9]\d{11}$/.test(text.replace(/\s/g, ""));
      return { validFormat: valid, checksumHint: validAadhaar(text.replace(/\s/g, "")), notice: "Format and local checksum check only; never stored or sent." };
    }
    if (slug === "ifsc-format-validator") return { validFormat: /^[A-Z]{4}0[A-Z0-9]{6}$/.test(text.trim().toUpperCase()), length: text.trim().length };
    if (slug === "upi-id-format-validator") return { validFormat: /^[a-zA-Z0-Z._-]{2,}@[a-zA-Z]{2,}$/.test(text.trim()) };
    if (slug === "mobile-number-validator-india") return { validFormat: /^(\+91[- ]?)?[6-9]\d{9}$/.test(text.trim()) };
    if (slug === "pin-code-validator") return { validFormat: /^[1-9]\d{5}$/.test(text.trim()) };
    if (slug === "vehicle-number-format-checker") return { validFormat: /^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$/.test(text.replace(/\s/g, "").toUpperCase()) };
    if (slug.includes("percentage") || slug.includes("grade-point") || slug.includes("marks")) {
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= 0) return null;
      return slug.includes("cbse") ? { percentage: a / b * 100, formula: "marks / maximum × 100" } : { result: a / b * 100, formula: "value / maximum × 100" };
    }
    if (slug === "sgpa-calculator") {
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= 0) return null;
      return { result: a / b, formula: "weighted credit points / credits" };
    }
    if (slug === "rank-to-percentile-calculator") {
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= 0) return null;
      return { percentile: Math.max(0, 100 * (1 - a / b)), note: "Reference formula varies by exam." };
    }
    if (slug === "neet-marks-calculator") return { marks: a * 4 - b, maximum: 720, formula: "4 × correct - incorrect" };
    if (slug === "attendance-calculator") {
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= 0) return null;
      const attendance = a / b * 100;
      const needed = Math.max(0, Math.ceil((0.75 * b - a) / 0.25));
      return { attendancePercent: attendance, classesNeededFor75Percent: needed };
    }
    if (slug === "board-exam-countdown") {
      const target = new Date(`${date}T00:00:00Z`);
      if (Number.isNaN(target.getTime())) return null;
      return { targetDate: date, targetTimestamp: target.getTime() };
    }
    if (slug === "study-timer") return { timerMinutes: Number.isFinite(a) ? a : 25, workSeconds: Number.isFinite(a) ? a * 60 : 1500 };
    if (slug === "exam-timetable-maker") return { examDate: date, subject: text || "Subject", durationMinutes: Number.isFinite(a) ? a : 180 };
    if (slug.includes("time") || slug.startsWith("ist-to-") || slug.endsWith("-to-ist") || slug.includes("-to-utc")) {
      const hours = text.trim() ? Number(text.split(":")[0]) : a;
      if (!Number.isFinite(hours)) return null;
      let utc = hours - 5.5;
      if (slug.startsWith("utc-to")) utc = hours + 5.5;
      if (slug.includes("est")) utc += -5 - 5.5;
      if (slug.includes("pst")) utc += -8 - 5.5;
      if (slug.includes("gmt")) utc = utc;
      return { referenceInput: text || String(a), utcOffsetResult: ((utc + 24) % 24).toFixed(2) };
    }
    if (slug === "financial-year-quarter-calculator") {
      const selected = new Date(`${date}T00:00:00Z`);
      if (Number.isNaN(selected.getTime())) return null;
      const month = selected.getUTCMonth();
      const quarter = month >= 3 ? Math.floor((month - 3) / 3) + 1 : Math.floor((month + 9) / 3) + 1;
      return { financialYear: `${selected.getUTCFullYear()}-${String(selected.getUTCFullYear() + 1).slice(-2)}`, quarter: `Q${quarter}` };
    }
    if (slug.includes("fuel-cost") || slug.includes("trip-cost")) {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      return { cost: a * b };
    }
    if (slug === "fuel-efficiency-calculator-kmpl") {
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= 0) return null;
      return { kmpl: a / b };
    }
    if (slug === "electricity-bill-calculator") {
      if (!Number.isFinite(a)) return null;
      return { estimatedBill: a * (Number.isFinite(b) ? b : 8) };
    }
    if (slug === "solar-panel-calculator-india") {
      if (!Number.isFinite(a) || a <= 0) return null;
      return { suggestedKw: Math.max(1, a / 150), estimatedMonthlyUnits: a };
    }
    if (slug === "water-tank-capacity-calculator") {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      return { litres: a * b };
    }
    if (slug === "wedding-budget-calculator" || slug === "festival-budget-planner") {
      if (!Number.isFinite(a)) return null;
      return { plannedBudget: a };
    }
    if (slug.includes("calorie") || slug.includes("protein") || slug.includes("diet")) {
      if (!Number.isFinite(a)) return null;
      return { estimatedValue: a, notice: "General nutrition reference only; not medical advice." };
    }
    if (slug === "bmi-calculator-indian-asian") {
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= 0) return null;
      const bmi = a / ((b / 100) ** 2);
      return { bmi, notice: "General information only; not medical advice." };
    }
    if (slug === "blood-pressure-log") return { systolic: a, diastolic: b, notice: "Record only; not a diagnosis." };
    if (slug.includes("crop-area") || slug.includes("land-to-bigha")) {
      if (!Number.isFinite(a)) return null;
      return { areaSqFt: a, bighaEstimate: a / 27225, notice: "Estimate; local bigha factors vary." };
    }
    if (slug.includes("fertilizer") || slug.includes("seed-rate")) {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      return { estimatedPerAcre: a * b, notice: "Use local crop and soil guidance." };
    }
    if (slug === "irrigation-water-calculator") {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      return { litresEstimate: a * b };
    }
    if (slug === "farm-profit-calculator") {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
      return { profitEstimate: a - b };
    }
    if (slug.includes("upi-payment-link")) {
      const pa = text.trim();
      return { upiLink: pa ? `upi://pay?pa=${encodeURIComponent(pa)}&am=${Number.isFinite(a) ? a : ""}` : "" };
    }
    if (slug === "whatsapp-payment-link-generator") {
      const phone = text.replace(/\D/g, "");
      return { whatsappLink: phone ? `https://wa.me/${phone}?text=${encodeURIComponent("Payment reminder")}` : "" };
    }
    if (slug === "payment-reminder-message-generator") {
      return { message: `Hello ${text || "Customer"}, a payment of ₹${Number.isFinite(a) ? a : 0} is due. Please share the payment confirmation. Thank you.` };
    }
    if (slug.includes("word-counter")) return { words: text.trim() ? text.trim().split(/\s+/).length : 0, characters: text.length };
    if (slug === "hindi-text-to-speech") {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      return { speechLocale: "hi-IN", browserVoice: "Use browser speech support", text };
    }
    return { input: text, valueA: Number.isFinite(a) ? a : null, valueB: Number.isFinite(b) ? b : null, date };
  }, [date, numberA, numberB, slug, text]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="india-remaining-text" className={labelClass}>Text or identifier</label>
          <input id="india-remaining-text" value={text} onChange={(event) => setText(event.target.value)} placeholder="Enter text, ID, UPI ID or phone" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="india-remaining-a" className={labelClass}>Value A</label>
          <input id="india-remaining-a" type="number" inputMode="decimal" value={numberA} onChange={(event) => setNumberA(event.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="india-remaining-b" className={labelClass}>Value B</label>
          <input id="india-remaining-b" type="number" inputMode="decimal" value={numberB} onChange={(event) => setNumberB(event.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="india-remaining-date" className={labelClass}>Date</label>
          <input id="india-remaining-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
        </div>
      </div>
      {result ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <pre className="whitespace-pre-wrap break-words font-mono text-base text-[var(--text-primary)]">{JSON.stringify(result, null, 2)}</pre>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">Enter the required values to calculate or check the result.</p>
      )}
    </div>
  );
}
