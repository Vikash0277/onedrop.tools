"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  INDIA_BUSINESS_DATA,
  calculateBonus,
  calculateInvoiceDueDate,
  calculateLeaveEncashment,
  calculateMsmeLateInterest,
  calculateNoticePeriod,
  calculateOvertime,
  calculatePayrollContribution,
  calculateReverseChargeGst,
  generateInvoiceNumber,
} from "@/lib/engines/indiaBusiness";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

export function IndiaBusinessCalculator({ slug }: { slug: string }) {
  const [primary, setPrimary] = useState("");
  const [secondary, setSecondary] = useState("");
  const [date, setDate] = useState("2025-04-01");
  const [kind, setKind] = useState<"pf" | "esi">("pf");

  const outcome = useMemo(() => {
    try {
      if (slug === "invoice-number-generator") {
        if (!primary.trim() || !secondary.trim()) return null;
        return { invoiceNumber: generateInvoiceNumber(primary, Number(secondary)) };
      }
      if (slug === "invoice-due-date-calculator") {
        return calculateInvoiceDueDate(date, Number(secondary || 30));
      }
      if (slug === "notice-period-calculator") {
        return calculateNoticePeriod(date, Number(secondary || 30));
      }
      if (slug === "reverse-charge-gst-calculator") {
        if (!primary.trim()) return null;
        return calculateReverseChargeGst(Number(primary), Number(secondary || 18));
      }
      if (slug === "msme-late-payment-interest-calculator") {
        if (!primary.trim()) return null;
        return calculateMsmeLateInterest(Number(primary), Number(secondary || 0));
      }
      if (slug === "pf-calculator" || slug === "esi-calculator") {
        if (!primary.trim()) return null;
        return calculatePayrollContribution(Number(primary), slug === "pf-calculator" ? "pf" : "esi");
      }
      if (slug === "bonus-calculator") {
        if (!primary.trim()) return null;
        return { bonus: calculateBonus(Number(primary), Number(secondary || 12), 8.33) };
      }
      if (slug === "overtime-calculator") {
        if (!primary.trim()) return null;
        return { overtimePay: calculateOvertime(Number(primary), Number(secondary || 0), 2) };
      }
      if (slug === "leave-encashment-calculator") {
        if (!primary.trim()) return null;
        return { encashment: calculateLeaveEncashment(Number(primary), Number(secondary || 0), 30) };
      }
      if (slug === "gst-rate-finder") {
        if (!primary.trim()) return { gstRates: INDIA_BUSINESS_DATA.gstRates };
        const amount = Number(primary);
        if (!Number.isFinite(amount) || amount < 0) throw new Error("Enter a valid taxable amount.");
        return { amount, gstRates: INDIA_BUSINESS_DATA.gstRates };
      }
      if (slug === "gst-state-code-list") {
        return { states: INDIA_BUSINESS_DATA.states };
      }
      if (slug === "gst-late-fee-calculator") {
        if (!primary.trim()) return null;
        const days = Number(secondary || 0);
        if (!Number.isFinite(days) || days < 0) throw new Error("Enter valid late days.");
        const feePerDay = 25;
        return { daysLate: days, lateFee: Math.min(Number(primary) * 0.1, days * feePerDay) };
      }
      if (slug === "gst-interest-calculator") {
        if (!primary.trim()) return null;
        const days = Number(secondary || 0);
        if (!Number.isFinite(days) || days < 0) throw new Error("Enter valid late days.");
        return { taxOutstanding: Number(primary), interest: Number(primary) * 0.18 * days / 365 };
      }
      if (slug === "composition-scheme-gst-calculator") {
        if (!primary.trim()) return null;
        const turnover = Number(primary);
        const rate = Number(secondary || 1);
        return { turnover, compositionTax: turnover * rate / 100 };
      }
      if (slug === "freelance-invoice-generator-india") {
        if (!primary.trim()) return null;
        const amount = Number(primary);
        const gstRate = Number(secondary || 18);
        return { subtotal: amount, gst: amount * gstRate / 100, total: amount * (1 + gstRate / 100) };
      }
      if (slug === "tax-invoice-generator" || slug === "proforma-invoice-generator" ||
          slug === "bill-of-supply-generator" || slug === "debit-note-generator" ||
          slug === "packing-list-generator") {
        if (!primary.trim()) return null;
        const amount = Number(primary);
        const gstRate = Number(secondary || 18);
        return { documentType: slug, subtotal: amount, gst: amount * gstRate / 100, total: amount * (1 + gstRate / 100) };
      }
      return null;
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Could not calculate this result." };
    }
  }, [date, primary, secondary, slug]);

  const report = outcome ? JSON.stringify(outcome, null, 2) : "";
  const needsAmount = !["invoice-number-generator","invoice-due-date-calculator","notice-period-calculator","gst-state-code-list","gst-rate-finder"].includes(slug);

  return (
    <div className="space-y-5">
      {slug === "invoice-due-date-calculator" || slug === "notice-period-calculator" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="business-date" className={labelClass}>{slug === "invoice-due-date-calculator" ? "Invoice date" : "Notice start date"}</label>
            <input id="business-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="business-secondary" className={labelClass}>Days</label>
            <input id="business-secondary" type="number" inputMode="numeric" min="0" max="365" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="30" className={inputClass} />
          </div>
        </div>
      ) : slug === "invoice-number-generator" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="business-prefix" className={labelClass}>Invoice prefix</label>
            <input id="business-prefix" value={primary} onChange={(event) => setPrimary(event.target.value)} placeholder="INV-2025" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="business-sequence" className={labelClass}>Sequence</label>
            <input id="business-sequence" type="number" inputMode="numeric" min="1" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="42" className={inputClass} />
          </div>
        </div>
      ) : needsAmount ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="business-primary" className={labelClass}>
              {slug.includes("gst") || slug.includes("invoice") ? "Taxable amount (₹)" :
               slug.includes("salary") || slug === "pf-calculator" || slug === "esi-calculator" || slug.includes("bonus") || slug.includes("leave") ? "Monthly salary (₹)" :
               "Amount (₹)"}
            </label>
            <input id="business-primary" type="number" inputMode="decimal" min="0" step="any" value={primary} onChange={(event) => setPrimary(event.target.value)} placeholder="100000" className={inputClass} />
          </div>
          {["reverse-charge-gst-calculator","freelance-invoice-generator-india","tax-invoice-generator","proforma-invoice-generator","bill-of-supply-generator","debit-note-generator","packing-list-generator","composition-scheme-gst-calculator"].includes(slug) ? (
            <div className="space-y-1.5">
              <label htmlFor="business-rate" className={labelClass}>GST rate (%)</label>
              <input id="business-rate" type="number" inputMode="decimal" min="0" max="100" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="18" className={inputClass} />
            </div>
          ) : slug === "msme-late-payment-interest-calculator" || slug === "gst-late-fee-calculator" || slug === "gst-interest-calculator" ? (
            <div className="space-y-1.5">
              <label htmlFor="business-days" className={labelClass}>Late days</label>
              <input id="business-days" type="number" inputMode="numeric" min="0" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="30" className={inputClass} />
            </div>
          ) : slug === "pf-calculator" || slug === "esi-calculator" ? (
            <div className="space-y-1.5">
              <label htmlFor="business-kind" className={labelClass}>Contribution preset</label>
              <select id="business-kind" value={kind} onChange={(event) => setKind(event.target.value as "pf" | "esi")} className={inputClass}>
                <option value="pf">Provident Fund</option>
                <option value="esi">ESI</option>
              </select>
            </div>
          ) : slug === "overtime-calculator" || slug === "bonus-calculator" || slug === "leave-encashment-calculator" ? (
            <div className="space-y-1.5">
              <label htmlFor="business-secondary" className={labelClass}>{slug === "overtime-calculator" ? "Overtime hours" : slug === "bonus-calculator" ? "Months worked" : "Unused leave days"}</label>
              <input id="business-secondary" type="number" inputMode="decimal" min="0" value={secondary} onChange={(event) => setSecondary(event.target.value)} placeholder="30" className={inputClass} />
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-[var(--text-secondary)]">GST state codes and reference data are available locally.</p>
      )}

      {outcome && "error" in outcome ? (
        <p role="alert" className="text-sm text-[var(--danger)]">{outcome.error}</p>
      ) : outcome ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-start justify-between gap-3">
            <pre className="break-words whitespace-pre-wrap font-mono text-base text-[var(--text-primary)]">{report}</pre>
            <ResultActions value={report} fileName="india-business-result.txt" />
          </div>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            Rates and thresholds reference FY {INDIA_BUSINESS_DATA.financialYear}; reviewed {INDIA_BUSINESS_DATA.lastUpdated}. For general information only, not tax or legal advice.
          </p>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">Enter the required details to calculate or generate the result.</p>
      )}
    </div>
  );
}
