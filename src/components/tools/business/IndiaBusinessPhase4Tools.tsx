"use client";

import { useState } from "react";
import { QrCode } from "lucide-react";
import QRCode from "qrcode";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { ErrorAlert, rupees } from "@/components/tools/Phase5Ui";
import { calculateEmi, calculateHourlyToSalary, calculatePpf, calculateSalaryHike, calculateSip } from "@/lib/engines/phase35";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton = "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

const num = (value: string, label: string): number => {
  if (value.trim() === "") throw new Error(`${label} is required.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a number.`);
  return parsed;
};
const fmt = (value: number, digits = 2) => value.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

function IndiaFinanceNotice() {
  return (
    <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
      For general information only, reviewed December 2026 — not financial, tax or investment advice. Enter the rate offered to you; actual interest rates, PPF rates and returns change over time. Consult a qualified adviser before borrowing or investing.
    </p>
  );
}

const EMI_FIELDS = (principal: string) => [
  { id: "principal", label: "Loan amount (₹)", type: "number" as const, defaultValue: principal, min: 0, step: "any" as const },
  { id: "rate", label: "Annual interest rate (%)", type: "number" as const, defaultValue: "9", min: 0, step: "any" as const },
  { id: "years", label: "Loan tenure (years)", type: "number" as const, defaultValue: "7", min: 0, step: "any" as const },
];

function emiRunner(v: Record<string, string>) {
  const r = calculateEmi({ principal: num(v.principal, "Loan amount"), annualRatePercent: num(v.rate, "Interest rate"), years: num(v.years, "Tenure") });
  return `Monthly EMI: ${rupees(r.emi)}\nTotal repayment: ${rupees(r.totalPayment)}\nTotal interest: ${rupees(r.totalInterest)}\nPrincipal: ${rupees(r.principal)}\nTenure: ${r.months} months\n\nEMI = P × r × (1+r)^n / ((1+r)^n − 1), with r as the monthly rate.`;
}

function sipRunner(v: Record<string, string>) {
  const r = calculateSip({ monthlyInvestment: num(v.monthly, "Monthly investment"), annualReturnPercent: num(v.rate, "Expected return"), years: num(v.years, "Duration") });
  return `Estimated maturity value: ${rupees(r.maturity)}\nTotal invested: ${rupees(r.invested)}\nEstimated gains: ${rupees(r.gains)}\nDuration: ${r.months} months (${r.years} years)\n\nFormula assumes monthly compounding and the return stays constant. Market returns are not guaranteed.`;
}

const CONFIGS: Record<string, FormToolConfig> = {
  "car-loan-emi-calculator-for-10-lakh": {
    live: true,
    fields: EMI_FIELDS("1000000"),
    run: emiRunner,
    outputLabel: "Car loan EMI (₹10 lakh example)",
    fileName: "car-loan-emi.txt",
  },
  "home-loan-emi-calculator-for-20-lakh": {
    live: true,
    fields: [
      { id: "principal", label: "Loan amount (₹)", type: "number", defaultValue: "2000000", min: 0, step: "any" },
      { id: "rate", label: "Annual interest rate (%)", type: "number", defaultValue: "8.5", min: 0, step: "any" },
      { id: "years", label: "Loan tenure (years)", type: "number", defaultValue: "20", min: 0, step: "any" },
    ],
    run: emiRunner,
    outputLabel: "Home loan EMI (₹20 lakh example)",
    fileName: "home-loan-emi.txt",
  },
  "hourly-to-salary-calculator": {
    live: true,
    fields: [
      { id: "hourly", label: "Hourly rate", type: "number", defaultValue: "500", min: 0, step: "any" },
      { id: "hours", label: "Hours per week", type: "number", defaultValue: "40", min: 1, max: 168, step: "any" },
      { id: "weeks", label: "Paid weeks per year", type: "number", defaultValue: "52", min: 1, max: 52, step: "any" },
    ],
    run: (v) => {
      const r = calculateHourlyToSalary({ hourlyRate: num(v.hourly, "Hourly rate"), hoursPerWeek: num(v.hours, "Hours per week"), weeksPerYear: num(v.weeks, "Weeks per year") });
      return `Hourly rate: ${fmt(r.hourly, 2)}\nDaily (8 hours): ${fmt(r.daily8h, 2)}\nWeekly: ${fmt(r.weekly, 2)}\nMonthly (annual ÷ 12): ${fmt(r.monthly, 2)}\nAnnual: ${fmt(r.annual, 2)}\nWorking hours per year: ${r.hoursPerYear}\n\nGross pay before tax and deductions. Currency follows your input.`;
    },
    outputLabel: "Hourly to salary",
    fileName: "hourly-to-salary.txt",
  },
  "ppf-calculator-for-1-5-lakh": {
    live: true,
    fields: [
      { id: "deposit", label: "Yearly deposit (₹, max ₹1.5 lakh)", type: "number", defaultValue: "150000", min: 1, max: 150000, step: "any" },
      { id: "rate", label: "PPF interest rate (% per year)", type: "number", defaultValue: "7.1", min: 0, max: 20, step: "any" },
      { id: "years", label: "Duration (years, 1–50)", type: "number", defaultValue: "15", min: 1, max: 50, step: 1 },
    ],
    run: (v) => {
      const r = calculatePpf({ yearlyDeposit: num(v.deposit, "Yearly deposit"), annualRatePercent: num(v.rate, "Interest rate"), years: num(v.years, "Duration") });
      return [
        `Maturity value: ${rupees(r.maturity)}`,
        `Total invested: ${rupees(r.invested)}`,
        `Total interest: ${rupees(r.interest)}`,
        `Duration: ${r.years} years`,
        "",
        "Year-by-year projection:",
        ...r.schedule.map((row) => `Year ${row.year}: deposit ${rupees(row.deposit)} + interest ${rupees(row.interest)} = balance ${rupees(row.balance)}`),
        "",
        `Projection assumes the entered rate (${fmt(num(v.rate, "Rate"), 2)}%) stays constant and deposits are made at the start of each year. The government notifies the PPF rate each quarter.`,
      ].join("\n");
    },
    outputLabel: "PPF projection (₹1.5 lakh yearly example)",
    fileName: "ppf-projection.txt",
  },
  "salary-hike-calculator": {
    live: true,
    fields: [
      { id: "current", label: "Current annual salary", type: "number", defaultValue: "800000", min: 0, step: "any" },
      { id: "hike", label: "Hike percentage (%)", type: "number", defaultValue: "12", step: "any" },
      { id: "next", label: "Or enter new annual salary (optional)", type: "number", defaultValue: "", min: 0, step: "any" },
    ],
    run: (v) => {
      const next = v.next.trim() === "" ? undefined : num(v.next, "New salary");
      const hike = next === undefined ? num(v.hike, "Hike percentage") : undefined;
      const r = calculateSalaryHike({ currentSalary: num(v.current, "Current salary"), hikePercent: hike, newSalary: next });
      return `Current salary: ${fmt(r.currentSalary, 2)}\nNew salary: ${fmt(r.newSalary, 2)}\nIncrease: ${fmt(r.increase, 2)} (${fmt(r.hikePercent, 2)}%)\nNew monthly: ${fmt(r.monthlyNew, 2)}\nMonthly increase: ${fmt(r.monthlyIncrease, 2)}\n\nIf you enter a new salary, the hike percentage is calculated from it.`;
    },
    outputLabel: "Salary hike",
    fileName: "salary-hike.txt",
  },
  "sip-calculator-for-10000-per-month": {
    live: true,
    fields: [
      { id: "monthly", label: "Monthly SIP (₹)", type: "number", defaultValue: "10000", min: 1, step: "any" },
      { id: "rate", label: "Expected annual return (%)", type: "number", defaultValue: "12", min: 0, step: "any" },
      { id: "years", label: "Investment period (years)", type: "number", defaultValue: "10", min: 0.5, step: "any" },
    ],
    run: sipRunner,
    outputLabel: "SIP projection (₹10,000 monthly example)",
    fileName: "sip-projection.txt",
  },
  "sip-calculator-for-5000-per-month": {
    live: true,
    fields: [
      { id: "monthly", label: "Monthly SIP (₹)", type: "number", defaultValue: "5000", min: 1, step: "any" },
      { id: "rate", label: "Expected annual return (%)", type: "number", defaultValue: "12", min: 0, step: "any" },
      { id: "years", label: "Investment period (years)", type: "number", defaultValue: "10", min: 0.5, step: "any" },
    ],
    run: sipRunner,
    outputLabel: "SIP projection (₹5,000 monthly example)",
    fileName: "sip-projection.txt",
  },
};

/* ── Visiting card QR maker ────────────────────────────────────────────── */

function escapeVCard(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function buildVCard(fields: { name: string; title: string; company: string; phone: string; email: string; website: string; address: string }): string {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:;${escapeVCard(fields.name)};;;`, `FN:${escapeVCard(fields.name)}`];
  if (fields.company) lines.push(`ORG:${escapeVCard(fields.company)}`);
  if (fields.title) lines.push(`TITLE:${escapeVCard(fields.title)}`);
  if (fields.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(fields.phone)}`);
  if (fields.email) lines.push(`EMAIL:${escapeVCard(fields.email)}`);
  if (fields.website) lines.push(`URL:${escapeVCard(fields.website)}`);
  if (fields.address) lines.push(`ADR;TYPE=WORK:;;${escapeVCard(fields.address)};;;;`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function VisitingCardQrMaker() {
  const [fields, setFields] = useState({ name: "", title: "", company: "", phone: "", email: "", website: "", address: "" });
  const [imageUrl, setImageUrl] = useState("");
  const [payload, setPayload] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (key: keyof typeof fields, value: string) => setFields((current) => ({ ...current, [key]: value }));

  const generate = async () => {
    setError(null);
    if (!fields.name.trim()) { setError("Enter at least a name for the visiting card."); return; }
    setBusy(true);
    try {
      const vcard = buildVCard({ ...fields, name: fields.name.trim() });
      if (vcard.length > 1800) throw new Error("Too much text for a reliable QR code. Shorten the address or remove optional fields.");
      const nextUrl = await QRCode.toDataURL(vcard, { width: 560, margin: 2, errorCorrectionLevel: "M" });
      setPayload(vcard);
      setImageUrl(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the QR code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          ["name", "Full name *", "Asha Sharma"],
          ["title", "Job title", "Product Designer"],
          ["company", "Company", "Studio North"],
          ["phone", "Phone", "+91 98765 43210"],
          ["email", "Email", "asha@example.com"],
          ["website", "Website", "https://example.com"],
        ] as const).map(([key, label, placeholder]) => (
          <div key={key} className="space-y-1.5">
            <label htmlFor={`vcard-${key}`} className={labelClass}>{label}</label>
            <input id={`vcard-${key}`} value={fields[key]} onChange={(event) => update(key, event.target.value)} placeholder={placeholder} className={inputClass} />
          </div>
        ))}
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="vcard-address" className={labelClass}>Work address (optional)</label>
          <input id="vcard-address" value={fields.address} onChange={(event) => update("address", event.target.value)} placeholder="Office 4, MG Road, Bengaluru" className={inputClass} />
        </div>
      </div>
      <button type="button" onClick={() => void generate()} disabled={busy} className={primaryButton}><QrCode className="h-4 w-4" />{busy ? "Generating…" : "Generate vCard QR code"}</button>
      {error && <ErrorAlert message={error} />}
      {imageUrl && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <p className="mb-3 text-sm text-[var(--text-secondary)]">Scanning this QR code adds your contact details to a phone. Printed cards can include it beside your name.</p>
          <div className="flex flex-wrap items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Visiting card vCard QR code" className="h-48 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
            <div className="min-w-[200px] flex-1 space-y-2">
              <a href={imageUrl} download="visiting-card-qr.png" className={primaryButton}>Download PNG</a>
              <textarea readOnly value={payload} rows={7} aria-label="vCard payload" className={`${inputClass} resize-y leading-relaxed`} />
            </div>
          </div>
        </div>
      )}
      <IndiaFinanceNotice />
    </div>
  );
}

export function IndiaBusinessPhase4Tool({ slug }: { slug: string }) {
  if (slug === "visiting-card-qr-maker") return <VisitingCardQrMaker />;
  const config = CONFIGS[slug];
  if (!config) return null;
  return (
    <div className="space-y-4">
      <ConfigFormTool slug={slug} config={config} />
      <IndiaFinanceNotice />
    </div>
  );
}
