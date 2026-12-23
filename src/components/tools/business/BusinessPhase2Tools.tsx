"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Printer, XCircle } from "lucide-react";
import {
  calculateSalarySlipTotals,
  validatePanNumber,
} from "@/lib/engines/phase2Batch4";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function PanNumberValidator() {
  const [pan, setPan] = useState("");
  const res = pan.trim() ? validatePanNumber(pan) : null;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="pan-input" className={labelClass}>
          10-character Permanent Account Number (PAN)
        </label>
        <input
          id="pan-input"
          type="text"
          maxLength={10}
          value={pan}
          onChange={(e) => setPan(e.target.value.toUpperCase())}
          placeholder="AAACB2894G"
          className={`${inputClass} font-mono text-lg font-bold tracking-wider uppercase`}
        />
      </div>

      {res && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            res.isValid
              ? "border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]"
              : "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]"
          }`}
        >
          {res.isValid ? (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          )}
          <div className="space-y-1 text-sm">
            <p className="font-semibold">
              {res.isValid ? "Valid PAN structure" : "Invalid PAN format"}
            </p>
            <p>
              {res.isValid
                ? `Entity category (4th letter): ${res.entityType}`
                : res.error}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function SalarySlipGenerator() {
  const [company, setCompany] = useState("Acme Technologies Pvt Ltd");
  const [employee, setEmployee] = useState("Rohan Sharma");
  const [designation, setDesignation] = useState("Software Engineer");
  const [month, setMonth] = useState("December 2026");
  const [basic, setBasic] = useState("45000");
  const [hra, setHra] = useState("22500");
  const [special, setSpecial] = useState("12500");
  const [pf, setPf] = useState("1800");
  const [pt, setPt] = useState("200");
  const [tds, setTds] = useState("2500");

  const totals = useMemo(
    () =>
      calculateSalarySlipTotals({
        basic: Number(basic) || 0,
        hra: Number(hra) || 0,
        specialAllowance: Number(special) || 0,
        pfDeduction: Number(pf) || 0,
        professionalTax: Number(pt) || 0,
        tds: Number(tds) || 0,
      }),
    [basic, hra, special, pf, pt, tds]
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5"><label htmlFor="ss-co" className={labelClass}>Company</label><input id="ss-co" type="text" value={company} onChange={(e) => setCompany(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-emp" className={labelClass}>Employee name</label><input id="ss-emp" type="text" value={employee} onChange={(e) => setEmployee(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-des" className={labelClass}>Designation</label><input id="ss-des" type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-mo" className={labelClass}>Pay month</label><input id="ss-mo" type="text" value={month} onChange={(e) => setMonth(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-bas" className={labelClass}>Basic (₹)</label><input id="ss-bas" type="number" value={basic} onChange={(e) => setBasic(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-hra" className={labelClass}>HRA (₹)</label><input id="ss-hra" type="number" value={hra} onChange={(e) => setHra(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-sp" className={labelClass}>Special Allowance (₹)</label><input id="ss-sp" type="number" value={special} onChange={(e) => setSpecial(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-pf" className={labelClass}>EPF Deduction (₹)</label><input id="ss-pf" type="number" value={pf} onChange={(e) => setPf(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-pt" className={labelClass}>Prof. Tax (₹)</label><input id="ss-pt" type="number" value={pt} onChange={(e) => setPt(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="ss-tds" className={labelClass}>TDS (₹)</label><input id="ss-tds" type="number" value={tds} onChange={(e) => setTds(e.target.value)} className={`${inputClass} font-mono`} /></div>
      </div>

      <div className={`${cardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <p className="text-base font-semibold text-[var(--text-primary)]">{company}</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Payslip for {month} · {employee} ({designation})
            </p>
          </div>
          <button type="button" onClick={() => window.print()} className={primaryButton}>
            <Printer className="size-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><p className={labelClass}>Gross earnings</p><p className="font-mono text-xl font-semibold text-[var(--text-primary)]">₹{totals.grossEarnings.toLocaleString("en-IN")}</p></div>
          <div><p className={labelClass}>Total deductions</p><p className="font-mono text-xl font-semibold text-[var(--text-primary)]">₹{totals.totalDeductions.toLocaleString("en-IN")}</p></div>
          <div><p className={labelClass}>Net take-home pay</p><p className="font-mono text-xl font-semibold text-[var(--accent-primary)]">₹{totals.netPay.toLocaleString("en-IN")}</p></div>
        </div>
      </div>
    </div>
  );
}

export function PurchaseOrderGenerator() {
  const [poNumber, setPoNumber] = useState("PO-2026-041");
  const [buyer, setBuyer] = useState("Northstar Retail Pvt Ltd");
  const [vendor, setVendor] = useState("Apex Office Supplies");
  const [itemDesc, setItemDesc] = useState("Ergonomic Desk Chairs");
  const [qty, setQty] = useState("10");
  const [unitPrice, setUnitPrice] = useState("8500");
  const [gstRate, setGstRate] = useState("18");

  const subtotal = (Number(qty) || 0) * (Number(unitPrice) || 0);
  const tax = (subtotal * (Number(gstRate) || 0)) / 100;
  const total = subtotal + tax;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5"><label htmlFor="po-num" className={labelClass}>PO Number</label><input id="po-num" type="text" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="po-buy" className={labelClass}>Buyer / Issued by</label><input id="po-buy" type="text" value={buyer} onChange={(e) => setBuyer(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="po-ven" className={labelClass}>Vendor / Supplier</label><input id="po-ven" type="text" value={vendor} onChange={(e) => setVendor(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="po-item" className={labelClass}>Item description</label><input id="po-item" type="text" value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="po-qty" className={labelClass}>Quantity</label><input id="po-qty" type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="po-rate" className={labelClass}>Unit price (₹)</label><input id="po-rate" type="number" min={0} value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5"><label htmlFor="po-gst" className={labelClass}>GST %</label><input id="po-gst" type="number" min={0} max={28} value={gstRate} onChange={(e) => setGstRate(e.target.value)} className={`${inputClass} font-mono`} /></div>
      </div>

      <div className={`${cardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">{poNumber}</p>
            <p className="text-xs text-[var(--text-secondary)]">
              From {buyer} to {vendor} · {itemDesc} × {qty}
            </p>
          </div>
          <button type="button" onClick={() => window.print()} className={primaryButton}>
            <Printer className="size-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><p className={labelClass}>Subtotal</p><p className="font-mono text-xl font-semibold text-[var(--text-primary)]">₹{subtotal.toLocaleString("en-IN")}</p></div>
          <div><p className={labelClass}>GST ({gstRate}%)</p><p className="font-mono text-xl font-semibold text-[var(--text-primary)]">₹{tax.toLocaleString("en-IN")}</p></div>
          <div><p className={labelClass}>Total PO Value</p><p className="font-mono text-xl font-semibold text-[var(--accent-primary)]">₹{total.toLocaleString("en-IN")}</p></div>
        </div>
      </div>
    </div>
  );
}
