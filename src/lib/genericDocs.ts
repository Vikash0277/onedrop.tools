import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";
import { formatIndianCurrency, numberToIndianWords } from "@/lib/indianGst";
import { formatMonthLabel } from "@/lib/engines/dateTools";

export interface GenericDocItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface GenericDocTotals {
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateDocumentTotals(
  items: readonly GenericDocItem[],
  discountPct = 0,
  taxPct = 0
): GenericDocTotals {
  if (!Number.isFinite(discountPct) || discountPct < 0 || discountPct > 100) {
    throw new Error("Discount must be between 0% and 100%.");
  }
  if (!Number.isFinite(taxPct) || taxPct < 0 || taxPct > 100) {
    throw new Error("Tax rate must be between 0% and 100%.");
  }
  let subtotal = 0;
  for (const item of items) {
    if (!Number.isFinite(item.qty) || item.qty < 0) {
      throw new Error("Item quantities must be valid non-negative numbers.");
    }
    if (!Number.isFinite(item.rate) || item.rate < 0) {
      throw new Error("Item rates must be valid non-negative numbers.");
    }
    subtotal += item.qty * item.rate;
  }
  const discount = subtotal * (discountPct / 100);
  const taxable = subtotal - discount;
  const tax = taxable * (taxPct / 100);
  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    taxable: round2(taxable),
    tax: round2(tax),
    total: round2(taxable + tax),
  };
}

export type GenericDocKind = "invoice" | "quotation";

export interface GenericDocData {
  kind: GenericDocKind;
  docNumber: string;
  docDate: string;
  dueLabel: string;
  dueValue: string;
  fromName: string;
  fromEmail: string;
  fromPhone: string;
  fromAddress: string;
  toName: string;
  toEmail: string;
  toAddress: string;
  items: GenericDocItem[];
  discountPct: number;
  taxPct: number;
  notes: string;
}

export interface ReceiptData {
  receiptNumber: string;
  date: string;
  receivedFrom: string;
  receivedBy: string;
  amount: number;
  paymentMode: string;
  reference: string;
  purpose: string;
  place: string;
  notes: string;
}

export interface RentReceiptData {
  receiptNumber: string;
  month: string;
  paidOn: string;
  landlordName: string;
  landlordPan: string;
  tenantName: string;
  tenantPan: string;
  propertyAddress: string;
  rentAmount: number;
  paymentMode: string;
  place: string;
  notes: string;
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/₹/g, "Rs. ")
    .replace(/[—–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E\n]/g, " ");
}

function wrapText(text: string, maxChars: number, maxLines?: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= maxChars) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (word.length > maxChars) {
          let remaining = word;
          while (remaining.length > maxChars) {
            lines.push(remaining.slice(0, maxChars));
            remaining = remaining.slice(maxChars);
          }
          current = remaining;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  if (maxLines !== undefined && lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    const last = clipped[maxLines - 1] ?? "";
    clipped[maxLines - 1] = `${last.slice(0, Math.max(0, maxChars - 1))}…`.replace("…", "...");
    return clipped;
  }
  return lines;
}

const PDF_COLORS = {
  dark: rgb(0.08, 0.08, 0.12),
  muted: rgb(0.4, 0.4, 0.48),
  accent: rgb(0.31, 0.27, 0.9),
  line: rgb(0.86, 0.86, 0.9),
  soft: rgb(0.95, 0.95, 0.98),
  white: rgb(1, 1, 1),
};

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 46;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function pdfMoney(value: number): string {
  return sanitizePdfText(formatIndianCurrency(value));
}

function dateLabel(value: string): string {
  return value || "—";
}

function drawWrapped(
  page: PDFPage,
  text: string,
  options: {
    x: number;
    y: number;
    maxChars: number;
    maxLines?: number;
    size: number;
    font: PDFFont;
    color: ReturnType<typeof rgb>;
    lineHeight: number;
  }
): number {
  const lines = wrapText(sanitizePdfText(text), options.maxChars, options.maxLines);
  let y = options.y;
  for (const line of lines) {
    page.drawText(line, {
      x: options.x,
      y,
      size: options.size,
      font: options.font,
      color: options.color,
    });
    y -= options.lineHeight;
  }
  return y;
}

export async function generateGenericDocPdf(data: GenericDocData): Promise<Uint8Array> {
  if (!data.fromName.trim()) throw new Error("Add your business or sender name first.");
  if (!data.toName.trim()) throw new Error("Add the client or recipient name first.");
  if (data.items.length === 0) throw new Error("Add at least one line item.");

  const totals = calculateDocumentTotals(data.items, data.discountPct, data.taxPct);
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - 54;

  const addPage = () => {
    page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - 54;
    page.drawText(`${data.kind === "invoice" ? "INVOICE" : "QUOTATION"} (CONTINUED)`, {
      x: MARGIN,
      y,
      size: 11,
      font: fontBold,
      color: PDF_COLORS.accent,
    });
    y -= 20;
  };

  const title = data.kind === "invoice" ? "INVOICE" : "QUOTATION";
  page.drawText(title, {
    x: MARGIN,
    y,
    size: 22,
    font: fontBold,
    color: PDF_COLORS.accent,
  });

  const numberText = `#${data.docNumber.trim() || (data.kind === "invoice" ? "INV-001" : "QTN-001")}`;
  const numberWidth = fontBold.widthOfTextAtSize(numberText, 12);
  page.drawText(sanitizePdfText(numberText), {
    x: PAGE_WIDTH - MARGIN - numberWidth,
    y: y + 8,
    size: 12,
    font: fontBold,
    color: PDF_COLORS.dark,
  });

  y -= 22;
  const metaRight = `Date: ${dateLabel(data.docDate)}${data.dueValue ? `  ·  ${data.dueLabel}: ${data.dueValue}` : ""}`;
  const metaWidth = fontRegular.widthOfTextAtSize(sanitizePdfText(metaRight), 9.5);
  page.drawText(sanitizePdfText(metaRight), {
    x: PAGE_WIDTH - MARGIN - metaWidth,
    y,
    size: 9.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });

  y -= 18;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_WIDTH - MARGIN, y },
    thickness: 1,
    color: PDF_COLORS.line,
  });

  y -= 22;
  const rightColumnX = PAGE_WIDTH / 2 + 12;
  page.drawText("FROM", {
    x: MARGIN,
    y,
    size: 8,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  page.drawText(data.kind === "invoice" ? "BILL TO" : "PREPARED FOR", {
    x: rightColumnX,
    y,
    size: 8,
    font: fontBold,
    color: PDF_COLORS.muted,
  });

  y -= 15;
  const leftYAfterName = y;
  page.drawText(sanitizePdfText(data.fromName.slice(0, 34)), {
    x: MARGIN,
    y,
    size: 10.5,
    font: fontBold,
    color: PDF_COLORS.dark,
  });
  page.drawText(sanitizePdfText(data.toName.slice(0, 34)), {
    x: rightColumnX,
    y,
    size: 10.5,
    font: fontBold,
    color: PDF_COLORS.dark,
  });

  y -= 14;
  let leftY = y;
  const fromContact = [data.fromEmail, data.fromPhone].filter(Boolean).join(" · ");
  if (fromContact) {
    leftY = drawWrapped(page, fromContact, {
      x: MARGIN,
      y: leftY,
      maxChars: 42,
      maxLines: 2,
      size: 8.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 11,
    });
  }
  if (data.fromAddress) {
    leftY = drawWrapped(page, data.fromAddress, {
      x: MARGIN,
      y: leftY,
      maxChars: 42,
      maxLines: 3,
      size: 8.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 11,
    });
  }

  let rightY = y;
  if (data.toEmail) {
    rightY = drawWrapped(page, data.toEmail, {
      x: rightColumnX,
      y: rightY,
      maxChars: 42,
      maxLines: 2,
      size: 8.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 11,
    });
  }
  if (data.toAddress) {
    rightY = drawWrapped(page, data.toAddress, {
      x: rightColumnX,
      y: rightY,
      maxChars: 42,
      maxLines: 3,
      size: 8.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 11,
    });
  }

  y = Math.min(leftY, rightY, leftYAfterName) - 18;

  // Table header
  const drawTableHeader = () => {
    page.drawRectangle({
      x: MARGIN,
      y: y - 6,
      width: CONTENT_WIDTH,
      height: 22,
      color: PDF_COLORS.soft,
    });
    page.drawText("DESCRIPTION", {
      x: MARGIN + 8,
      y,
      size: 8,
      font: fontBold,
      color: PDF_COLORS.dark,
    });
    page.drawText("QTY", {
      x: MARGIN + 330,
      y,
      size: 8,
      font: fontBold,
      color: PDF_COLORS.dark,
    });
    page.drawText("RATE", {
      x: MARGIN + 380,
      y,
      size: 8,
      font: fontBold,
      color: PDF_COLORS.dark,
    });
    page.drawText("AMOUNT", {
      x: MARGIN + 440,
      y,
      size: 8,
      font: fontBold,
      color: PDF_COLORS.dark,
    });
    y -= 24;
  };
  drawTableHeader();

  for (const item of data.items) {
    if (y < 170) {
      addPage();
      drawTableHeader();
    }
    const descriptionLines = wrapText(
      sanitizePdfText(item.description.trim() || "Item"),
      48,
      2
    );
    page.drawText(descriptionLines[0] ?? "Item", {
      x: MARGIN + 8,
      y,
      size: 9,
      font: fontRegular,
      color: PDF_COLORS.dark,
    });
    if (descriptionLines[1]) {
      page.drawText(descriptionLines[1], {
        x: MARGIN + 8,
        y: y - 11,
        size: 8,
        font: fontRegular,
        color: PDF_COLORS.muted,
      });
    }
    page.drawText(String(item.qty), {
      x: MARGIN + 330,
      y,
      size: 9,
      font: fontRegular,
      color: PDF_COLORS.dark,
    });
    page.drawText(pdfMoney(item.rate), {
      x: MARGIN + 380,
      y,
      size: 9,
      font: fontRegular,
      color: PDF_COLORS.dark,
    });
    const amount = pdfMoney(item.qty * item.rate);
    const amountWidth = fontBold.widthOfTextAtSize(amount, 9);
    page.drawText(amount, {
      x: PAGE_WIDTH - MARGIN - amountWidth,
      y,
      size: 9,
      font: fontBold,
      color: PDF_COLORS.dark,
    });
    y -= descriptionLines.length > 1 ? 28 : 19;
    page.drawLine({
      start: { x: MARGIN, y: y + 8 },
      end: { x: PAGE_WIDTH - MARGIN, y: y + 8 },
      thickness: 0.5,
      color: PDF_COLORS.line,
    });
  }

  if (y < 210) addPage();

  // Totals block
  const labelX = PAGE_WIDTH - MARGIN - 220;
  const valueRight = PAGE_WIDTH - MARGIN;
  const drawTotalRow = (label: string, value: string, bold = false, accent = false) => {
    const font = bold ? fontBold : fontRegular;
    const size = bold ? 11 : 9;
    page.drawText(label, {
      x: labelX,
      y,
      size,
      font,
      color: accent ? PDF_COLORS.accent : PDF_COLORS.muted,
    });
    const width = font.widthOfTextAtSize(value, size);
    page.drawText(value, {
      x: valueRight - width,
      y,
      size,
      font,
      color: accent ? PDF_COLORS.accent : PDF_COLORS.dark,
    });
    y -= bold ? 20 : 16;
  };

  y -= 4;
  drawTotalRow("Subtotal", pdfMoney(totals.subtotal));
  if (totals.discount > 0) {
    drawTotalRow(`Discount (${data.discountPct}%)`, `- ${pdfMoney(totals.discount)}`);
  }
  if (totals.tax > 0) {
    drawTotalRow(`Tax (${data.taxPct}%)`, pdfMoney(totals.tax));
  }
  page.drawLine({
    start: { x: labelX, y: y + 8 },
    end: { x: valueRight, y: y + 8 },
    thickness: 0.75,
    color: PDF_COLORS.line,
  });
  drawTotalRow(data.kind === "invoice" ? "Amount Due" : "Estimated Total", pdfMoney(totals.total), true, true);

  y -= 6;
  page.drawText("Amount in words", {
    x: MARGIN,
    y,
    size: 8,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  y -= 13;
  y = drawWrapped(page, numberToIndianWords(totals.total), {
    x: MARGIN,
    y,
    maxChars: 88,
    maxLines: 3,
    size: 9,
    font: fontRegular,
    color: PDF_COLORS.dark,
    lineHeight: 12,
  });

  if (data.notes.trim()) {
    y -= 12;
    page.drawText("Notes / Terms", {
      x: MARGIN,
      y,
      size: 8,
      font: fontBold,
      color: PDF_COLORS.muted,
    });
    y -= 13;
    drawWrapped(page, data.notes, {
      x: MARGIN,
      y,
      maxChars: 90,
      maxLines: 4,
      size: 8.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 12,
    });
  }

  page.drawText("Generated locally in your browser", {
    x: MARGIN,
    y: 30,
    size: 7.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });

  return pdfDoc.save();
}

export async function generateReceiptPdf(data: ReceiptData): Promise<Uint8Array> {
  if (!Number.isFinite(data.amount) || data.amount <= 0) {
    throw new Error("Receipt amount must be greater than zero.");
  }
  if (!data.receivedFrom.trim()) throw new Error("Add the payer name first.");
  if (!data.receivedBy.trim()) throw new Error("Add the payee or receiver name first.");

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let y = PAGE_HEIGHT - 64;
  page.drawText("PAYMENT RECEIPT", {
    x: MARGIN,
    y,
    size: 20,
    font: fontBold,
    color: PDF_COLORS.accent,
  });
  const numberText = `#${data.receiptNumber.trim() || "RCPT-001"}`;
  const numberWidth = fontBold.widthOfTextAtSize(numberText, 11);
  page.drawText(sanitizePdfText(numberText), {
    x: PAGE_WIDTH - MARGIN - numberWidth,
    y: y + 3,
    size: 11,
    font: fontBold,
    color: PDF_COLORS.dark,
  });
  y -= 20;
  page.drawText(sanitizePdfText(`Date: ${dateLabel(data.date)}`), {
    x: MARGIN,
    y,
    size: 9.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });
  y -= 18;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_WIDTH - MARGIN, y },
    thickness: 1,
    color: PDF_COLORS.line,
  });

  y -= 30;
  page.drawText("Received with thanks from", {
    x: MARGIN,
    y,
    size: 9,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  y -= 20;
  y = drawWrapped(page, data.receivedFrom, {
    x: MARGIN,
    y,
    maxChars: 70,
    maxLines: 2,
    size: 15,
    font: fontBold,
    color: PDF_COLORS.dark,
    lineHeight: 18,
  });

  y -= 14;
  page.drawRectangle({
    x: MARGIN,
    y: y - 62,
    width: CONTENT_WIDTH,
    height: 76,
    color: PDF_COLORS.soft,
  });
  page.drawText("AMOUNT RECEIVED", {
    x: MARGIN + 16,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  page.drawText(pdfMoney(data.amount), {
    x: MARGIN + 16,
    y: y - 52,
    size: 24,
    font: fontBold,
    color: PDF_COLORS.accent,
  });

  y -= 92;
  page.drawText("Amount in words", {
    x: MARGIN,
    y,
    size: 8.5,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  y -= 16;
  y = drawWrapped(page, numberToIndianWords(data.amount), {
    x: MARGIN,
    y,
    maxChars: 86,
    maxLines: 3,
    size: 10,
    font: fontRegular,
    color: PDF_COLORS.dark,
    lineHeight: 14,
  });

  const details: [string, string][] = [
    ["Payment method", data.paymentMode],
    ["Reference / Transaction ID", data.reference],
    ["Towards", data.purpose],
    ["Received by", data.receivedBy],
    ["Place", data.place],
  ].filter((entry): entry is [string, string] => Boolean(entry[1] && entry[1].trim()));

  y -= 18;
  for (const [label, value] of details) {
    page.drawText(label, {
      x: MARGIN,
      y,
      size: 8.5,
      font: fontBold,
      color: PDF_COLORS.muted,
    });
    y -= 14;
    y = drawWrapped(page, value, {
      x: MARGIN,
      y,
      maxChars: 86,
      maxLines: 3,
      size: 10,
      font: fontRegular,
      color: PDF_COLORS.dark,
      lineHeight: 13,
    });
    y -= 10;
  }

  if (data.notes.trim()) {
    y -= 4;
    page.drawText("Notes", {
      x: MARGIN,
      y,
      size: 8.5,
      font: fontBold,
      color: PDF_COLORS.muted,
    });
    y -= 14;
    y = drawWrapped(page, data.notes, {
      x: MARGIN,
      y,
      maxChars: 86,
      maxLines: 4,
      size: 9.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 13,
    });
  }

  const signatureY = Math.max(110, Math.min(y - 40, 180));
  page.drawLine({
    start: { x: PAGE_WIDTH - MARGIN - 180, y: signatureY },
    end: { x: PAGE_WIDTH - MARGIN, y: signatureY },
    thickness: 0.75,
    color: PDF_COLORS.line,
  });
  page.drawText("Authorised signature", {
    x: PAGE_WIDTH - MARGIN - 180,
    y: signatureY - 14,
    size: 8.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });

  page.drawText("Generated locally in your browser", {
    x: MARGIN,
    y: 30,
    size: 7.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });

  return pdfDoc.save();
}

export async function generateRentReceiptPdf(data: RentReceiptData): Promise<Uint8Array> {
  if (!Number.isFinite(data.rentAmount) || data.rentAmount <= 0) {
    throw new Error("Rent amount must be greater than zero.");
  }
  if (!data.landlordName.trim()) throw new Error("Add the landlord name first.");
  if (!data.tenantName.trim()) throw new Error("Add the tenant name first.");
  if (!data.propertyAddress.trim()) throw new Error("Add the rented property address first.");

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let y = PAGE_HEIGHT - 64;
  page.drawText("RENT RECEIPT", {
    x: MARGIN,
    y,
    size: 20,
    font: fontBold,
    color: PDF_COLORS.accent,
  });
  const numberText = `#${data.receiptNumber.trim() || "RENT-001"}`;
  const numberWidth = fontBold.widthOfTextAtSize(numberText, 11);
  page.drawText(sanitizePdfText(numberText), {
    x: PAGE_WIDTH - MARGIN - numberWidth,
    y: y + 3,
    size: 11,
    font: fontBold,
    color: PDF_COLORS.dark,
  });

  y -= 20;
  page.drawText(sanitizePdfText(`Paid on: ${dateLabel(data.paidOn)}`), {
    x: MARGIN,
    y,
    size: 9.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });
  y -= 18;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_WIDTH - MARGIN, y },
    thickness: 1,
    color: PDF_COLORS.line,
  });

  y -= 30;
  page.drawText("Received from (Tenant)", {
    x: MARGIN,
    y,
    size: 8.5,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  y -= 17;
  y = drawWrapped(page, data.tenantName, {
    x: MARGIN,
    y,
    maxChars: 80,
    maxLines: 2,
    size: 13,
    font: fontBold,
    color: PDF_COLORS.dark,
    lineHeight: 16,
  });

  y -= 12;
  page.drawText("Towards rent for the month of", {
    x: MARGIN,
    y,
    size: 8.5,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  y -= 17;
  page.drawText(sanitizePdfText(formatMonthLabel(data.month)), {
    x: MARGIN,
    y,
    size: 12,
    font: fontBold,
    color: PDF_COLORS.dark,
  });

  y -= 26;
  page.drawRectangle({
    x: MARGIN,
    y: y - 62,
    width: CONTENT_WIDTH,
    height: 76,
    color: PDF_COLORS.soft,
  });
  page.drawText("RENT AMOUNT", {
    x: MARGIN + 16,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  page.drawText(pdfMoney(data.rentAmount), {
    x: MARGIN + 16,
    y: y - 52,
    size: 24,
    font: fontBold,
    color: PDF_COLORS.accent,
  });

  y -= 90;
  page.drawText("Amount in words", {
    x: MARGIN,
    y,
    size: 8.5,
    font: fontBold,
    color: PDF_COLORS.muted,
  });
  y -= 15;
  y = drawWrapped(page, numberToIndianWords(data.rentAmount), {
    x: MARGIN,
    y,
    maxChars: 86,
    maxLines: 3,
    size: 10,
    font: fontRegular,
    color: PDF_COLORS.dark,
    lineHeight: 14,
  });

  const details: [string, string][] = [
    ["Property address", data.propertyAddress],
    ["Payment method", data.paymentMode],
    ["Landlord", data.landlordName],
    ["Landlord PAN", data.landlordPan],
    ["Tenant PAN", data.tenantPan],
    ["Place", data.place],
  ].filter((entry): entry is [string, string] => Boolean(entry[1] && entry[1].trim()));

  y -= 16;
  for (const [label, value] of details) {
    page.drawText(label, {
      x: MARGIN,
      y,
      size: 8.5,
      font: fontBold,
      color: PDF_COLORS.muted,
    });
    y -= 14;
    y = drawWrapped(page, value, {
      x: MARGIN,
      y,
      maxChars: 86,
      maxLines: 3,
      size: 10,
      font: fontRegular,
      color: PDF_COLORS.dark,
      lineHeight: 13,
    });
    y -= 8;
  }

  if (data.notes.trim()) {
    page.drawText("Notes", {
      x: MARGIN,
      y,
      size: 8.5,
      font: fontBold,
      color: PDF_COLORS.muted,
    });
    y -= 14;
    drawWrapped(page, data.notes, {
      x: MARGIN,
      y,
      maxChars: 86,
      maxLines: 4,
      size: 9.5,
      font: fontRegular,
      color: PDF_COLORS.muted,
      lineHeight: 13,
    });
  }

  const signatureY = 150;
  page.drawLine({
    start: { x: PAGE_WIDTH - MARGIN - 180, y: signatureY },
    end: { x: PAGE_WIDTH - MARGIN, y: signatureY },
    thickness: 0.75,
    color: PDF_COLORS.line,
  });
  page.drawText("Landlord signature", {
    x: PAGE_WIDTH - MARGIN - 180,
    y: signatureY - 14,
    size: 8.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });

  page.drawText("Generated locally in your browser", {
    x: MARGIN,
    y: 30,
    size: 7.5,
    font: fontRegular,
    color: PDF_COLORS.muted,
  });

  return pdfDoc.save();
}
