"use client";

import { useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import {
  calculateDocumentTotals,
  generateGenericDocPdf,
  generateReceiptPdf,
  generateRentReceiptPdf,
  type GenericDocItem,
} from "@/lib/genericDocs";
import { formatIndianCurrency, numberToIndianWords } from "@/lib/indianGst";
import { formatMonthLabel } from "@/lib/engines/dateTools";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const monoInputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const panelClass =
  "space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function toAmount(value: string): number {
  return value.trim() === "" ? 0 : Number(value);
}

function toOptional(value: string): number {
  return value.trim() === "" ? 0 : Number(value);
}

function safeFileName(name: string, fallback: string): string {
  const cleaned = name.trim().replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "");
  return `${cleaned || fallback}.pdf`;
}

function downloadPdf(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice & Quotation Builder                                         */
/* ------------------------------------------------------------------ */

interface DocItemState {
  id: string;
  description: string;
  qty: string;
  rate: string;
}

interface GenericDocBuilderProps {
  kind: "invoice" | "quotation";
}

function parseDocItems(items: DocItemState[]): GenericDocItem[] {
  return items.map((item) => ({
    id: item.id,
    description: item.description,
    qty: toAmount(item.qty),
    rate: toAmount(item.rate),
  }));
}

function GenericDocBuilder({ kind }: GenericDocBuilderProps) {
  const [docNumber, setDocNumber] = useState("");
  const [docDate, setDocDate] = useState("");
  const [dueValue, setDueValue] = useState("");
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [fromPhone, setFromPhone] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [toName, setToName] = useState("");
  const [toEmail, setToEmail] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [discountPct, setDiscountPct] = useState("");
  const [taxPct, setTaxPct] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DocItemState[]>([
    { id: "item-1", description: "", qty: "", rate: "" },
  ]);
  const [nextItemId, setNextItemId] = useState(2);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isInvoice = kind === "invoice";
  const title = isInvoice ? "Invoice" : "Quotation";
  const dueLabel = isInvoice ? "Due date / payment terms" : "Valid until / terms";

  const totalsOutcome = useMemo(() => {
    const hasAnyItem = items.some(
      (item) => item.description.trim() || item.qty.trim() || item.rate.trim()
    );
    if (!hasAnyItem) return { totals: null, error: null as string | null };
    try {
      return {
        totals: calculateDocumentTotals(
          parseDocItems(items),
          toOptional(discountPct),
          toOptional(taxPct)
        ),
        error: null as string | null,
      };
    } catch (err) {
      return {
        totals: null,
        error: err instanceof Error ? err.message : "Could not calculate document totals.",
      };
    }
  }, [items, discountPct, taxPct]);

  const totals = totalsOutcome.totals;

  const updateItem = (id: string, patch: Partial<DocItemState>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `item-${nextItemId}`, description: "", qty: "", rate: "" },
    ]);
    setNextItemId((id) => id + 1);
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)));
  };

  const reset = () => {
    setDocNumber("");
    setDocDate("");
    setDueValue("");
    setFromName("");
    setFromEmail("");
    setFromPhone("");
    setFromAddress("");
    setToName("");
    setToEmail("");
    setToAddress("");
    setDiscountPct("");
    setTaxPct("");
    setNotes("");
    setItems([{ id: "item-1", description: "", qty: "", rate: "" }]);
    setNextItemId(2);
    setError(null);
  };

  const summary =
    totals && (fromName.trim() || toName.trim())
      ? [
          `${isInvoice ? "Invoice" : "Quotation"}${docNumber.trim() ? ` #${docNumber.trim()}` : ""}`,
          fromName.trim() ? `From: ${fromName.trim()}` : "",
          toName.trim() ? `To: ${toName.trim()}` : "",
          docDate ? `Date: ${docDate}` : "",
          `Subtotal: ${formatIndianCurrency(totals.subtotal)}`,
          totals.discount > 0 ? `Discount: ${formatIndianCurrency(totals.discount)}` : "",
          `Tax: ${formatIndianCurrency(totals.tax)}`,
          `Total: ${formatIndianCurrency(totals.total)}`,
          `Amount in words: ${numberToIndianWords(totals.total)}`,
        ]
          .filter(Boolean)
          .join("\n")
      : "";

  const download = async () => {
    setGenerating(true);
    setError(null);
    try {
      const bytes = await generateGenericDocPdf({
        kind,
        docNumber,
        docDate,
        dueLabel,
        dueValue,
        fromName,
        fromEmail,
        fromPhone,
        fromAddress,
        toName,
        toEmail,
        toAddress,
        items: parseDocItems(items),
        discountPct: toOptional(discountPct),
        taxPct: toOptional(taxPct),
        notes,
      });
      downloadPdf(
        bytes,
        safeFileName(docNumber, isInvoice ? "invoice" : "quotation")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Could not generate the ${title.toLowerCase()} PDF.`
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor={`${kind}-number`} className={labelClass}>
            Document number
          </label>
          <input
            id={`${kind}-number`}
            type="text"
            value={docNumber}
            onChange={(event) => setDocNumber(event.target.value)}
            placeholder={isInvoice ? "INV-001" : "QTN-001"}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${kind}-date`} className={labelClass}>
            Document date
          </label>
          <input
            id={`${kind}-date`}
            type="date"
            value={docDate}
            onChange={(event) => setDocDate(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor={`${kind}-due`} className={labelClass}>
            {dueLabel}
          </label>
          <input
            id={`${kind}-due`}
            type="text"
            value={dueValue}
            onChange={(event) => setDueValue(event.target.value)}
            placeholder={isInvoice ? "Due on receipt" : "Valid for 30 days"}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Your business (From)
          </div>
          <input
            type="text"
            aria-label="Your business or sender name"
            value={fromName}
            onChange={(event) => setFromName(event.target.value)}
            placeholder="Business or your name"
            className={inputClass}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="email"
              aria-label="Sender email"
              value={fromEmail}
              onChange={(event) => setFromEmail(event.target.value)}
              placeholder="Email (optional)"
              className={inputClass}
            />
            <input
              type="tel"
              aria-label="Sender phone"
              value={fromPhone}
              onChange={(event) => setFromPhone(event.target.value)}
              placeholder="Phone (optional)"
              className={inputClass}
            />
          </div>
          <textarea
            aria-label="Sender address"
            rows={2}
            value={fromAddress}
            onChange={(event) => setFromAddress(event.target.value)}
            placeholder="Address (optional)"
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {isInvoice ? "Bill to (Client)" : "Prepared for (Client)"}
          </div>
          <input
            type="text"
            aria-label="Client name"
            value={toName}
            onChange={(event) => setToName(event.target.value)}
            placeholder="Client or company name"
            className={inputClass}
          />
          <input
            type="email"
            aria-label="Client email"
            value={toEmail}
            onChange={(event) => setToEmail(event.target.value)}
            placeholder="Client email (optional)"
            className={inputClass}
          />
          <textarea
            aria-label="Client address"
            rows={2}
            value={toAddress}
            onChange={(event) => setToAddress(event.target.value)}
            placeholder="Client address (optional)"
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Line items
          </h3>
          <button
            type="button"
            onClick={addItem}
            disabled={items.length >= 20}
            className={secondaryButton}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add item</span>
          </button>
        </div>

        {items.map((item, index) => {
          const qty = toAmount(item.qty);
          const rate = toAmount(item.rate);
          const amount = Number.isFinite(qty) && Number.isFinite(rate) ? qty * rate : Number.NaN;
          return (
            <div
              key={item.id}
              className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:grid-cols-[minmax(0,1fr)_5.5rem_7rem_7.5rem_auto] sm:items-center"
            >
              <input
                type="text"
                aria-label={`Item ${index + 1} description`}
                value={item.description}
                onChange={(event) => updateItem(item.id, { description: event.target.value })}
                placeholder="Description"
                className={inputClass}
              />
              <input
                type="number"
                min={0}
                step="any"
                aria-label={`Item ${index + 1} quantity`}
                value={item.qty}
                onChange={(event) => updateItem(item.id, { qty: event.target.value })}
                placeholder="Qty"
                className={`${inputClass} font-mono`}
              />
              <input
                type="number"
                min={0}
                step="any"
                aria-label={`Item ${index + 1} rate`}
                value={item.rate}
                onChange={(event) => updateItem(item.id, { rate: event.target.value })}
                placeholder="Rate"
                className={`${inputClass} font-mono`}
              />
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-right font-mono text-sm text-[var(--text-primary)]">
                {Number.isFinite(amount) ? formatIndianCurrency(amount) : "—"}
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                disabled={items.length <= 1}
                aria-label={`Remove item ${index + 1}`}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={panelClass}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`${kind}-discount`} className={labelClass}>
                Discount (%)
              </label>
              <input
                id={`${kind}-discount`}
                type="number"
                min={0}
                max={100}
                step="any"
                value={discountPct}
                onChange={(event) => setDiscountPct(event.target.value)}
                placeholder="0"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`${kind}-tax`} className={labelClass}>
                Tax rate (%)
              </label>
              <input
                id={`${kind}-tax`}
                type="number"
                min={0}
                max={100}
                step="any"
                value={taxPct}
                onChange={(event) => setTaxPct(event.target.value)}
                placeholder="0"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${kind}-notes`} className={labelClass}>
              Notes or terms
            </label>
            <textarea
              id={`${kind}-notes`}
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={
                isInvoice
                  ? "Payment details, bank info or late-fee terms"
                  : "Scope, delivery timeline or payment terms"
              }
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>

        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Live totals
          </div>
          {totalsOutcome.error && <ErrorAlert message={totalsOutcome.error} />}
          {!totals && !totalsOutcome.error && (
            <p className="text-sm text-[var(--text-secondary)]">
              Add line item quantities and rates to see subtotal, discount, tax and total.
            </p>
          )}
          {totals && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3 text-[var(--text-secondary)]">
                <span>Subtotal</span>
                <span className="font-mono text-[var(--text-primary)]">
                  {formatIndianCurrency(totals.subtotal)}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between gap-3 text-[var(--text-secondary)]">
                  <span>Discount</span>
                  <span className="font-mono text-[var(--text-primary)]">
                    − {formatIndianCurrency(totals.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-3 text-[var(--text-secondary)]">
                <span>Tax</span>
                <span className="font-mono text-[var(--text-primary)]">
                  {formatIndianCurrency(totals.tax)}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-t border-[var(--border-subtle)] pt-2 text-base font-semibold text-[var(--text-primary)]">
                <span>{isInvoice ? "Amount due" : "Estimated total"}</span>
                <span className="font-mono text-[var(--accent-primary)]">
                  {formatIndianCurrency(totals.total)}
                </span>
              </div>
              <p className="break-words text-xs leading-relaxed text-[var(--text-secondary)]">
                {numberToIndianWords(totals.total)}
              </p>
            </div>
          )}
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void download()}
            disabled={generating}
            className={primaryButton}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{generating ? "Generating PDF…" : `Download ${title} PDF`}</span>
          </button>
          <button type="button" onClick={reset} className={secondaryButton}>
            Reset form
          </button>
        </div>
        {summary && (
          <ResultActions
            value={summary}
            fileName={`${kind}-summary.txt`}
          />
        )}
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        Fill in sender and client names, add at least one line item, then download a clean PDF.
        Everything is generated in your browser and never uploaded.
      </p>
    </div>
  );
}

export function InvoiceGenerator() {
  return <GenericDocBuilder kind="invoice" />;
}

export function QuotationGenerator() {
  return <GenericDocBuilder kind="quotation" />;
}

/* ------------------------------------------------------------------ */
/* Receipt Generator                                                   */
/* ------------------------------------------------------------------ */

const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card", "Other"];

export function ReceiptGenerator() {
  const [receiptNumber, setReceiptNumber] = useState("");
  const [date, setDate] = useState("");
  const [receivedFrom, setReceivedFrom] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [reference, setReference] = useState("");
  const [purpose, setPurpose] = useState("");
  const [place, setPlace] = useState("");
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = toAmount(amount);
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const words = validAmount ? numberToIndianWords(parsedAmount) : "";

  const reset = () => {
    setReceiptNumber("");
    setDate("");
    setReceivedFrom("");
    setReceivedBy("");
    setAmount("");
    setPaymentMode("UPI");
    setReference("");
    setPurpose("");
    setPlace("");
    setNotes("");
    setError(null);
  };

  const download = async () => {
    setGenerating(true);
    setError(null);
    try {
      const bytes = await generateReceiptPdf({
        receiptNumber,
        date,
        receivedFrom,
        receivedBy,
        amount: parsedAmount,
        paymentMode,
        reference,
        purpose,
        place,
        notes,
      });
      downloadPdf(bytes, safeFileName(receiptNumber, "receipt"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the receipt PDF.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="receipt-number" className={labelClass}>
            Receipt number
          </label>
          <input
            id="receipt-number"
            type="text"
            value={receiptNumber}
            onChange={(event) => setReceiptNumber(event.target.value)}
            placeholder="RCPT-001"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="receipt-date" className={labelClass}>
            Payment date
          </label>
          <input
            id="receipt-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="receipt-amount" className={labelClass}>
            Amount received (₹)
          </label>
          <input
            id="receipt-amount"
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="5000"
            className={monoInputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="receipt-mode" className={labelClass}>
            Payment method
          </label>
          <select
            id="receipt-mode"
            value={paymentMode}
            onChange={(event) => setPaymentMode(event.target.value)}
            className={selectClass}
          >
            {PAYMENT_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Payment parties
          </div>
          <div className="space-y-1.5">
            <label htmlFor="receipt-from" className={labelClass}>
              Received from (payer)
            </label>
            <input
              id="receipt-from"
              type="text"
              value={receivedFrom}
              onChange={(event) => setReceivedFrom(event.target.value)}
              placeholder="Payer name"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="receipt-by" className={labelClass}>
              Received by (payee)
            </label>
            <input
              id="receipt-by"
              type="text"
              value={receivedBy}
              onChange={(event) => setReceivedBy(event.target.value)}
              placeholder="Payee or business name"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="receipt-purpose" className={labelClass}>
              Purpose of payment
            </label>
            <input
              id="receipt-purpose"
              type="text"
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="Invoice settlement, advance, consultation"
              className={inputClass}
            />
          </div>
        </div>

        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Payment reference
          </div>
          <div className="space-y-1.5">
            <label htmlFor="receipt-reference" className={labelClass}>
              Reference or transaction ID
            </label>
            <input
              id="receipt-reference"
              type="text"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="UPI / UTR / cheque number"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="receipt-place" className={labelClass}>
              Place
            </label>
            <input
              id="receipt-place"
              type="text"
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              placeholder="City"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="receipt-notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="receipt-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional note for the receipt"
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Receipt preview
        </div>
        {validAmount ? (
          <>
            <div className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
              {formatIndianCurrency(parsedAmount)}
            </div>
            <p className="mt-1 break-words text-sm text-[var(--text-secondary)]">{words}</p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {receivedFrom.trim() ? `From ${receivedFrom.trim()}` : "Payer not added yet"}
              {" · "}
              {receivedBy.trim() ? `Received by ${receivedBy.trim()}` : "Payee not added yet"}
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter the amount received to preview it in figures and Indian Rupee words.
          </p>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void download()}
          disabled={generating}
          className={primaryButton}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{generating ? "Generating PDF…" : "Download Receipt PDF"}</span>
        </button>
        <button type="button" onClick={reset} className={secondaryButton}>
          Reset form
        </button>
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        The PDF includes the amount in words, payment details and a signature line. Generated
        locally in your browser.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rent Receipt Generator                                              */
/* ------------------------------------------------------------------ */

export function RentReceiptGenerator() {
  const [receiptNumber, setReceiptNumber] = useState("");
  const [month, setMonth] = useState("");
  const [paidOn, setPaidOn] = useState("");
  const [landlordName, setLandlordName] = useState("");
  const [landlordPan, setLandlordPan] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [tenantPan, setTenantPan] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [rentAmount, setRentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Bank Transfer");
  const [place, setPlace] = useState("");
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedRent = toAmount(rentAmount);
  const validRent = Number.isFinite(parsedRent) && parsedRent > 0;
  const words = validRent ? numberToIndianWords(parsedRent) : "";

  const reset = () => {
    setReceiptNumber("");
    setMonth("");
    setPaidOn("");
    setLandlordName("");
    setLandlordPan("");
    setTenantName("");
    setTenantPan("");
    setPropertyAddress("");
    setRentAmount("");
    setPaymentMode("Bank Transfer");
    setPlace("");
    setNotes("");
    setError(null);
  };

  const download = async () => {
    setGenerating(true);
    setError(null);
    try {
      const bytes = await generateRentReceiptPdf({
        receiptNumber,
        month,
        paidOn,
        landlordName,
        landlordPan,
        tenantName,
        tenantPan,
        propertyAddress,
        rentAmount: parsedRent,
        paymentMode,
        place,
        notes,
      });
      downloadPdf(bytes, safeFileName(receiptNumber, "rent-receipt"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the rent receipt PDF.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="rent-number" className={labelClass}>
            Receipt number
          </label>
          <input
            id="rent-number"
            type="text"
            value={receiptNumber}
            onChange={(event) => setReceiptNumber(event.target.value)}
            placeholder="RENT-001"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rent-month" className={labelClass}>
            Rent month
          </label>
          <input
            id="rent-month"
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rent-paid-on" className={labelClass}>
            Paid on
          </label>
          <input
            id="rent-paid-on"
            type="date"
            value={paidOn}
            onChange={(event) => setPaidOn(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rent-amount" className={labelClass}>
            Rent amount (₹)
          </label>
          <input
            id="rent-amount"
            type="number"
            min={0}
            step="any"
            value={rentAmount}
            onChange={(event) => setRentAmount(event.target.value)}
            placeholder="18000"
            className={monoInputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Landlord and property
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rent-landlord" className={labelClass}>
              Landlord name
            </label>
            <input
              id="rent-landlord"
              type="text"
              value={landlordName}
              onChange={(event) => setLandlordName(event.target.value)}
              placeholder="Landlord full name"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rent-landlord-pan" className={labelClass}>
              Landlord PAN (optional)
            </label>
            <input
              id="rent-landlord-pan"
              type="text"
              value={landlordPan}
              onChange={(event) => setLandlordPan(event.target.value.toUpperCase())}
              placeholder="ABCDE1234F"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rent-address" className={labelClass}>
              Rented property address
            </label>
            <textarea
              id="rent-address"
              rows={2}
              value={propertyAddress}
              onChange={(event) => setPropertyAddress(event.target.value)}
              placeholder="Flat, building, street, city"
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>

        <div className={panelClass}>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Tenant and payment
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rent-tenant" className={labelClass}>
              Tenant name
            </label>
            <input
              id="rent-tenant"
              type="text"
              value={tenantName}
              onChange={(event) => setTenantName(event.target.value)}
              placeholder="Tenant full name"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rent-tenant-pan" className={labelClass}>
              Tenant PAN (optional)
            </label>
            <input
              id="rent-tenant-pan"
              type="text"
              value={tenantPan}
              onChange={(event) => setTenantPan(event.target.value.toUpperCase())}
              placeholder="ABCDE1234F"
              className={`${inputClass} font-mono`}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="rent-mode" className={labelClass}>
                Payment method
              </label>
              <select
                id="rent-mode"
                value={paymentMode}
                onChange={(event) => setPaymentMode(event.target.value)}
                className={selectClass}
              >
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rent-place" className={labelClass}>
                Place
              </label>
              <input
                id="rent-place"
                type="text"
                value={place}
                onChange={(event) => setPlace(event.target.value)}
                placeholder="City"
                className={inputClass}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rent-notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="rent-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional note for the receipt"
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Rent receipt preview
        </div>
        {validRent ? (
          <>
            <div className="mt-1 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
              {formatIndianCurrency(parsedRent)}
            </div>
            <p className="mt-1 break-words text-sm text-[var(--text-secondary)]">{words}</p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {month ? formatMonthLabel(month) : "Rent month not selected"}
              {" · "}
              {tenantName.trim() ? `Tenant: ${tenantName.trim()}` : "Tenant name not added yet"}
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter the rent amount to preview it in figures and Indian Rupee words with the selected
            month.
          </p>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void download()}
          disabled={generating}
          className={primaryButton}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{generating ? "Generating PDF…" : "Download Rent Receipt PDF"}</span>
        </button>
        <button type="button" onClick={reset} className={secondaryButton}>
          Reset form
        </button>
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        Add landlord, tenant, property and rent details to create a printable rent receipt PDF in
        your browser. Nothing is uploaded.
      </p>
    </div>
  );
}
