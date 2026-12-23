import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import { formatIndianCurrency, numberToIndianWords } from "@/lib/indianGst";

export type BusinessDocKind =
  | "invoice"
  | "quotation"
  | "challan"
  | "credit-note";

export interface BusinessLineItem {
  id: string;
  description: string;
  hsnSac: string;
  qty: number;
  rate: number;
  gstRate: number;
  discountPct: number;
}

export interface BusinessDocData {
  kind: BusinessDocKind;
  docNumber: string;
  docDate: string;
  dueDateOrRef: string;
  reasonOrTerms: string;
  sellerName: string;
  sellerGstin: string;
  sellerAddress: string;
  sellerStateCode: string;
  buyerName: string;
  buyerGstin: string;
  buyerAddress: string;
  buyerStateCode: string;
  supplyType: "intra" | "inter";
  items: BusinessLineItem[];
  notes: string;
}

const DOC_TITLES: Record<BusinessDocKind, string> = {
  invoice: "TAX INVOICE",
  quotation: "QUOTATION / ESTIMATE",
  challan: "DELIVERY CHALLAN",
  "credit-note": "CREDIT NOTE",
};

function sanitizePdfText(text: string): string {
  // Standard Helvetica in pdf-lib uses WinAnsi; replace ₹ with Rs. for crisp rendering
  return text.replace(/₹/g, "Rs. ").replace(/[^\x20-\x7E]/g, " ");
}

export async function generateBusinessPdf(data: BusinessDocData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 40;
  const pageWidth = 595.28;
  let y = 795;

  const dark = rgb(0.08, 0.08, 0.12);
  const muted = rgb(0.4, 0.4, 0.48);
  const accent = rgb(0.31, 0.27, 0.9);
  const lineGray = rgb(0.86, 0.86, 0.9);
  const softBg = rgb(0.95, 0.95, 0.98);

  // Header Banner
  page.drawText(DOC_TITLES[data.kind], {
    x: margin,
    y,
    size: 18,
    font: fontBold,
    color: accent,
  });

  page.drawText(sanitizePdfText(`#${data.docNumber}`), {
    x: pageWidth - margin - 140,
    y: y + 2,
    size: 12,
    font: fontBold,
    color: dark,
  });

  y -= 18;
  page.drawText(sanitizePdfText(`Date: ${data.docDate}`), {
    x: pageWidth - margin - 140,
    y,
    size: 9.5,
    font: fontRegular,
    color: muted,
  });

  if (data.dueDateOrRef) {
    page.drawText(sanitizePdfText(data.dueDateOrRef), {
      x: margin,
      y,
      size: 9.5,
      font: fontRegular,
      color: muted,
    });
  }

  y -= 16;
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 1,
    color: lineGray,
  });

  // Seller & Buyer Columns
  y -= 20;
  const colRight = pageWidth / 2 + 10;

  page.drawText("FROM (SUPPLIER)", {
    x: margin,
    y,
    size: 8,
    font: fontBold,
    color: muted,
  });
  page.drawText("TO (RECIPIENT)", {
    x: colRight,
    y,
    size: 8,
    font: fontBold,
    color: muted,
  });

  y -= 14;
  page.drawText(sanitizePdfText(data.sellerName || "Supplier Name"), {
    x: margin,
    y,
    size: 10.5,
    font: fontBold,
    color: dark,
  });
  page.drawText(sanitizePdfText(data.buyerName || "Customer Name"), {
    x: colRight,
    y,
    size: 10.5,
    font: fontBold,
    color: dark,
  });

  y -= 13;
  if (data.sellerGstin) {
    page.drawText(sanitizePdfText(`GSTIN: ${data.sellerGstin}`), {
      x: margin,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
  }
  if (data.buyerGstin) {
    page.drawText(sanitizePdfText(`GSTIN: ${data.buyerGstin}`), {
      x: colRight,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
  }

  y -= 13;
  page.drawText(sanitizePdfText(data.sellerAddress.slice(0, 48)), {
    x: margin,
    y,
    size: 8.5,
    font: fontRegular,
    color: muted,
  });
  page.drawText(sanitizePdfText(data.buyerAddress.slice(0, 48)), {
    x: colRight,
    y,
    size: 8.5,
    font: fontRegular,
    color: muted,
  });

  if (data.reasonOrTerms) {
    y -= 16;
    page.drawText(sanitizePdfText(data.reasonOrTerms), {
      x: margin,
      y,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
  }

  // Table Header
  y -= 24;
  page.drawRectangle({
    x: margin,
    y: y - 6,
    width: pageWidth - margin * 2,
    height: 22,
    color: softBg,
  });

  const cols = {
    item: margin + 6,
    hsn: margin + 200,
    qty: margin + 260,
    rate: margin + 305,
    gst: margin + 380,
    total: margin + 435,
  };

  page.drawText("Item / Description", { x: cols.item, y, size: 8.5, font: fontBold, color: dark });
  page.drawText("HSN/SAC", { x: cols.hsn, y, size: 8.5, font: fontBold, color: dark });
  page.drawText("Qty", { x: cols.qty, y, size: 8.5, font: fontBold, color: dark });
  page.drawText("Rate", { x: cols.rate, y, size: 8.5, font: fontBold, color: dark });
  page.drawText("GST", { x: cols.gst, y, size: 8.5, font: fontBold, color: dark });
  page.drawText("Amount", { x: cols.total, y, size: 8.5, font: fontBold, color: dark });

  y -= 22;
  let subtotal = 0;
  let totalTax = 0;

  for (const item of data.items) {
    if (y < 140) break;
    const gross = item.qty * item.rate;
    const disc = gross * ((item.discountPct || 0) / 100);
    const taxable = Math.max(0, gross - disc);
    const tax = taxable * ((item.gstRate || 0) / 100);
    const lineTotal = taxable + tax;
    subtotal += taxable;
    totalTax += tax;

    page.drawText(sanitizePdfText(item.description.slice(0, 34) || "Item"), {
      x: cols.item,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
    page.drawText(sanitizePdfText(item.hsnSac || "-"), {
      x: cols.hsn,
      y,
      size: 9,
      font: fontRegular,
      color: muted,
    });
    page.drawText(String(item.qty), {
      x: cols.qty,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
    page.drawText(sanitizePdfText(formatIndianCurrency(item.rate, false)), {
      x: cols.rate,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
    page.drawText(`${item.gstRate}%`, {
      x: cols.gst,
      y,
      size: 9,
      font: fontRegular,
      color: muted,
    });
    page.drawText(sanitizePdfText(formatIndianCurrency(lineTotal, false)), {
      x: cols.total,
      y,
      size: 9,
      font: fontBold,
      color: dark,
    });

    y -= 18;
    page.drawLine({
      start: { x: margin, y: y + 6 },
      end: { x: pageWidth - margin, y: y + 6 },
      thickness: 0.5,
      color: lineGray,
    });
  }

  // Totals Summary
  y -= 14;
  const grandTotal = subtotal + totalTax;
  const labelX = pageWidth - margin - 190;
  const valX = pageWidth - margin - 80;

  page.drawText("Taxable Value:", { x: labelX, y, size: 9, font: fontRegular, color: muted });
  page.drawText(sanitizePdfText(formatIndianCurrency(subtotal)), {
    x: valX,
    y,
    size: 9,
    font: fontRegular,
    color: dark,
  });

  y -= 15;
  if (data.supplyType === "intra") {
    page.drawText("CGST:", { x: labelX, y, size: 9, font: fontRegular, color: muted });
    page.drawText(sanitizePdfText(formatIndianCurrency(totalTax / 2)), {
      x: valX,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
    y -= 15;
    page.drawText("SGST:", { x: labelX, y, size: 9, font: fontRegular, color: muted });
    page.drawText(sanitizePdfText(formatIndianCurrency(totalTax / 2)), {
      x: valX,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
  } else {
    page.drawText("IGST:", { x: labelX, y, size: 9, font: fontRegular, color: muted });
    page.drawText(sanitizePdfText(formatIndianCurrency(totalTax)), {
      x: valX,
      y,
      size: 9,
      font: fontRegular,
      color: dark,
    });
  }

  y -= 18;
  page.drawText("Grand Total:", { x: labelX, y, size: 11, font: fontBold, color: accent });
  page.drawText(sanitizePdfText(formatIndianCurrency(grandTotal)), {
    x: valX,
    y,
    size: 11,
    font: fontBold,
    color: accent,
  });

  // Amount in Words
  y -= 28;
  const words = numberToIndianWords(grandTotal);
  page.drawText("Amount in Words:", { x: margin, y, size: 8.5, font: fontBold, color: muted });
  y -= 13;
  page.drawText(sanitizePdfText(words.slice(0, 92)), {
    x: margin,
    y,
    size: 9,
    font: fontRegular,
    color: dark,
  });

  if (data.notes) {
    y -= 24;
    page.drawText("Notes / Terms:", { x: margin, y, size: 8.5, font: fontBold, color: muted });
    y -= 13;
    page.drawText(sanitizePdfText(data.notes.slice(0, 96)), {
      x: margin,
      y,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
  }

  return pdfDoc.save();
}
