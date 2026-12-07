"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Plus, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import {
  GST_RATES,
  INDIAN_STATES,
  formatIndianCurrency,
  numberToIndianWords,
  validateGstin,
} from "@/lib/indianGst";
import {
  BusinessDocKind,
  BusinessLineItem,
  generateBusinessPdf,
} from "@/lib/businessPdf";

interface GstDocumentBuilderProps {
  kind: BusinessDocKind;
}

const DOC_CONFIG: Record<
  BusinessDocKind,
  {
    prefix: string;
    dueLabel: string;
    dueDefault: string;
    reasonLabel: string;
    reasonDefault: string;
    downloadName: string;
    primaryBtn: string;
  }
> = {
  invoice: {
    prefix: "INV-2026-001",
    dueLabel: "Due Date",
    dueDefault: "Due on receipt",
    reasonLabel: "Place of Supply / Payment Terms",
    reasonDefault: "Net 15 days · Bank Transfer / UPI",
    downloadName: "gst-tax-invoice.pdf",
    primaryBtn: "Download Tax Invoice PDF",
  },
  quotation: {
    prefix: "QTN-2026-001",
    dueLabel: "Valid Until",
    dueDefault: "Valid for 30 days",
    reasonLabel: "Scope / Terms",
    reasonDefault: "50% advance on confirmation, 50% on delivery",
    downloadName: "gst-quotation.pdf",
    primaryBtn: "Download Quotation PDF",
  },
  challan: {
    prefix: "DC-2026-001",
    dueLabel: "Vehicle / LR No.",
    dueDefault: "MH-01-AB-1234",
    reasonLabel: "Challan Reason",
    reasonDefault: "Job work / Supply on approval (Not for sale)",
    downloadName: "delivery-challan.pdf",
    primaryBtn: "Download Delivery Challan PDF",
  },
  "credit-note": {
    prefix: "CN-2026-001",
    dueLabel: "Original Invoice Ref",
    dueDefault: "Against INV-2026-001",
    reasonLabel: "Reason for Credit Note",
    reasonDefault: "Sales return / Post-supply discount adjustment",
    downloadName: "gst-credit-note.pdf",
    primaryBtn: "Download Credit Note PDF",
  },
};

export function GstDocumentBuilder({ kind }: GstDocumentBuilderProps) {
  const cfg = DOC_CONFIG[kind];
  const [docNumber, setDocNumber] = useState(cfg.prefix);
  const [docDate, setDocDate] = useState("");
  const [dueDateOrRef, setDueDateOrRef] = useState(cfg.dueDefault);

  useEffect(() => {
    queueMicrotask(() => {
      setDocDate((prev) => prev || new Date().toISOString().slice(0, 10));
    });
  }, []);
  const [reasonOrTerms, setReasonOrTerms] = useState(cfg.reasonDefault);

  const [sellerName, setSellerName] = useState("Acme Tech Solutions Pvt Ltd");
  const [sellerGstin, setSellerGstin] = useState("27AABCU9603R1ZM");
  const [sellerAddress, setSellerAddress] = useState("Andheri East, Mumbai, Maharashtra");
  const [sellerStateCode, setSellerStateCode] = useState("27");

  const [buyerName, setBuyerName] = useState("Bharat Retail Enterprises");
  const [buyerGstin, setBuyerGstin] = useState("27AAACB2894G1Z1");
  const [buyerAddress, setBuyerAddress] = useState("Baner Road, Pune, Maharashtra");
  const [buyerStateCode, setBuyerStateCode] = useState("27");

  const [notes, setNotes] = useState("Thank you for your business. Subject to local jurisdiction.");
  const [generating, setGenerating] = useState(false);

  const [items, setItems] = useState<BusinessLineItem[]>([
    {
      id: "1",
      description: "Web Application Development & GST Integration",
      hsnSac: "998314",
      qty: 1,
      rate: 25000,
      gstRate: 18,
      discountPct: 0,
    },
    {
      id: "2",
      description: "Cloud Setup & Annual Maintenance",
      hsnSac: "998313",
      qty: 1,
      rate: 5000,
      gstRate: 18,
      discountPct: 0,
    },
  ]);

  const supplyType: "intra" | "inter" =
    sellerStateCode === buyerStateCode ? "intra" : "inter";

  const sellerGstinCheck = useMemo(
    () => (sellerGstin.trim() ? validateGstin(sellerGstin) : null),
    [sellerGstin]
  );
  const buyerGstinCheck = useMemo(
    () => (buyerGstin.trim() ? validateGstin(buyerGstin) : null),
    [buyerGstin]
  );

  const totals = useMemo(() => {
    let taxable = 0;
    let tax = 0;
    for (const item of items) {
      const gross = (item.qty || 0) * (item.rate || 0);
      const disc = gross * ((item.discountPct || 0) / 100);
      const lineTaxable = Math.max(0, gross - disc);
      const lineTax = lineTaxable * ((item.gstRate || 0) / 100);
      taxable += lineTaxable;
      tax += lineTax;
    }
    return {
      taxable,
      tax,
      cgst: supplyType === "intra" ? tax / 2 : 0,
      sgst: supplyType === "intra" ? tax / 2 : 0,
      igst: supplyType === "inter" ? tax : 0,
      grandTotal: taxable + tax,
    };
  }, [items, supplyType]);

  const updateItem = (id: string, patch: Partial<BusinessLineItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        description: "",
        hsnSac: "998314",
        qty: 1,
        rate: 1000,
        gstRate: 18,
        discountPct: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDownloadPdf = async () => {
    setGenerating(true);
    try {
      const bytes = await generateBusinessPdf({
        kind,
        docNumber,
        docDate,
        dueDateOrRef,
        reasonOrTerms,
        sellerName,
        sellerGstin,
        sellerAddress,
        sellerStateCode,
        buyerName,
        buyerGstin,
        buyerAddress,
        buyerStateCode,
        supplyType,
        items,
        notes,
      });
      const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docNumber || cfg.downloadName}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Document Metadata Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Document Number
          </label>
          <input
            type="text"
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Date
          </label>
          <input
            type="date"
            value={docDate}
            onChange={(e) => setDocDate(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            {cfg.dueLabel}
          </label>
          <input
            type="text"
            value={dueDateOrRef}
            onChange={(e) => setDueDateOrRef(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            {cfg.reasonLabel}
          </label>
          <input
            type="text"
            value={reasonOrTerms}
            onChange={(e) => setReasonOrTerms(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      {/* Seller & Buyer Details */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Supplier (From)
          </div>
          <input
            type="text"
            value={sellerName}
            onChange={(e) => setSellerName(e.target.value)}
            placeholder="Business / Legal Name"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <input
                type="text"
                value={sellerGstin}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setSellerGstin(val);
                  if (val.length >= 2 && INDIAN_STATES.some((s) => s.code === val.slice(0, 2))) {
                    setSellerStateCode(val.slice(0, 2));
                  }
                }}
                placeholder="Seller GSTIN (15 chars)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {sellerGstinCheck && (
                <div className="mt-1 flex items-center gap-1 text-[11px]">
                  {sellerGstinCheck.isValid ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Valid · {sellerGstinCheck.stateName}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                      Check GSTIN format
                    </span>
                  )}
                </div>
              )}
            </div>
            <select
              value={sellerStateCode}
              onChange={(e) => setSellerStateCode(e.target.value)}
              aria-label="Supplier State"
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={sellerAddress}
            onChange={(e) => setSellerAddress(e.target.value)}
            placeholder="Supplier Address"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recipient (Bill To)
            </span>
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-primary)]">
              {supplyType === "intra" ? "Intra-State (CGST + SGST)" : "Inter-State (IGST)"}
            </span>
          </div>
          <input
            type="text"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder="Customer / Company Name"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <input
                type="text"
                value={buyerGstin}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setBuyerGstin(val);
                  if (val.length >= 2 && INDIAN_STATES.some((s) => s.code === val.slice(0, 2))) {
                    setBuyerStateCode(val.slice(0, 2));
                  }
                }}
                placeholder="Buyer GSTIN (optional for B2C)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {buyerGstinCheck && (
                <div className="mt-1 flex items-center gap-1 text-[11px]">
                  {buyerGstinCheck.isValid ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Valid · {buyerGstinCheck.stateName}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                      Check GSTIN format
                    </span>
                  )}
                </div>
              )}
            </div>
            <select
              value={buyerStateCode}
              onChange={(e) => setBuyerStateCode(e.target.value)}
              aria-label="Place of Supply State"
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={buyerAddress}
            onChange={(e) => setBuyerAddress(e.target.value)}
            placeholder="Buyer Address"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      {/* Line Items Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Line Items
          </h3>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </div>

        <div className="space-y-2">
          {items.map((item) => {
            const gross = (item.qty || 0) * (item.rate || 0);
            const disc = gross * ((item.discountPct || 0) / 100);
            const taxable = Math.max(0, gross - disc);
            const lineTotal = taxable * (1 + (item.gstRate || 0) / 100);

            return (
              <div
                key={item.id}
                className="grid grid-cols-12 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
              >
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  placeholder="Item or service description"
                  className="col-span-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none md:col-span-4"
                />
                <input
                  type="text"
                  value={item.hsnSac}
                  onChange={(e) => updateItem(item.id, { hsnSac: e.target.value })}
                  placeholder="HSN/SAC"
                  className="col-span-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none md:col-span-2"
                />
                <input
                  type="number"
                  min={0}
                  value={item.qty}
                  onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) })}
                  placeholder="Qty"
                  aria-label="Quantity"
                  className="col-span-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none md:col-span-1"
                />
                <input
                  type="number"
                  min={0}
                  value={item.rate}
                  onChange={(e) => updateItem(item.id, { rate: Number(e.target.value) })}
                  placeholder="Rate"
                  aria-label="Unit rate"
                  className="col-span-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none md:col-span-2"
                />
                <select
                  value={item.gstRate}
                  onChange={(e) => updateItem(item.id, { gstRate: Number(e.target.value) })}
                  aria-label="GST rate"
                  className="col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none md:col-span-1"
                >
                  {GST_RATES.map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
                <div className="col-span-5 text-right font-mono text-xs font-semibold text-[var(--text-primary)] md:col-span-1">
                  {formatIndianCurrency(lineTotal)}
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  disabled={items.length <= 1}
                  aria-label="Remove line item"
                  className="col-span-2 flex justify-end text-[var(--text-muted)] hover:text-red-500 disabled:opacity-30 md:col-span-1"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Totals + Amount in Words + Download PDF */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 lg:col-span-7">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Amount in Words
            </div>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              {numberToIndianWords(totals.grandTotal)}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Notes / Bank Details
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 lg:col-span-5">
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Taxable Value</span>
              <span className="font-mono">{formatIndianCurrency(totals.taxable)}</span>
            </div>
            {supplyType === "intra" ? (
              <>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>CGST</span>
                  <span className="font-mono">{formatIndianCurrency(totals.cgst)}</span>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>SGST</span>
                  <span className="font-mono">{formatIndianCurrency(totals.sgst)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>IGST</span>
                <span className="font-mono">{formatIndianCurrency(totals.igst)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-base font-bold text-[var(--text-primary)]">
              <span>Grand Total</span>
              <span className="font-mono text-[var(--accent-primary)]">
                {formatIndianCurrency(totals.grandTotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={generating}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{generating ? "Generating PDF..." : cfg.primaryBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function GstInvoiceGenerator() {
  return <GstDocumentBuilder kind="invoice" />;
}

export function QuotationEstimateGenerator() {
  return <GstDocumentBuilder kind="quotation" />;
}

export function DeliveryChallanGenerator() {
  return <GstDocumentBuilder kind="challan" />;
}

export function CreditNoteGenerator() {
  return <GstDocumentBuilder kind="credit-note" />;
}
