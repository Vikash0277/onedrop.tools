import {
  PDFArray,
  PDFCheckBox,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFOptionList,
  PDFRadioGroup,
  PDFRef,
  PDFString,
  PDFTextField,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "@cantoo/pdf-lib";
import { parsePageRanges } from "../pdfTools";

const PAGE_SIZES: Record<"a4" | "letter" | "legal" | "a3", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
  a3: [841.89, 1190.55],
};

function pageHasEmbeddableContent(page: PDFPage): boolean {
  const contents = page.node.Contents();
  if (!contents) return false;
  if (contents instanceof PDFArray) return contents.size() > 0;
  return true;
}

async function embedPageOrSkip(
  output: PDFDocument,
  page: PDFPage
): Promise<Awaited<ReturnType<PDFDocument["embedPage"]>> | null> {
  if (!pageHasEmbeddableContent(page)) return null;
  try {
    return await output.embedPage(page);
  } catch {
    return null;
  }
}

async function loadPdf(bytes: Uint8Array, password?: string): Promise<PDFDocument> {
  if (!bytes || bytes.byteLength === 0) throw new Error("The PDF file is empty.");
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false, password });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/password|encrypt/i.test(message)) {
      if (password) throw new Error("Incorrect password. Check the open password and try again.");
      throw new Error("This PDF is password-protected. Unlock it before editing.");
    }
    if (/parse|header|invalid/i.test(message)) {
      throw new Error("This file is not a valid PDF, or it is damaged.");
    }
    throw new Error(message || "Could not read this PDF.");
  }
}

async function savePdf(doc: PDFDocument): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: true });
}

function resolvePages(pageCount: number, pagesInput?: string): number[] {
  if (!pagesInput?.trim()) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const pages = parsePageRanges(pagesInput, pageCount);
  if (pages.length === 0) throw new Error("Page selection did not match any pages.");
  return pages;
}

export async function reversePdfPages(bytes: Uint8Array): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  if (source.getPageCount() === 0) throw new Error("This PDF has no pages.");
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  const indices = source.getPageIndices().reverse();
  const copied = await output.copyPages(source, indices);
  copied.forEach((page) => output.addPage(page));
  return savePdf(output);
}

export async function interleavePdfs(
  firstBytes: Uint8Array,
  secondBytes: Uint8Array
): Promise<Uint8Array> {
  const first = await loadPdf(firstBytes);
  const second = await loadPdf(secondBytes);
  if (first.getPageCount() === 0 || second.getPageCount() === 0) {
    throw new Error("Both PDFs need at least one page to interleave.");
  }
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  const a = await output.copyPages(first, first.getPageIndices());
  const b = await output.copyPages(second, second.getPageIndices());
  const max = Math.max(a.length, b.length);
  for (let index = 0; index < max; index += 1) {
    if (index < a.length) output.addPage(a[index]);
    if (index < b.length) output.addPage(b[index]);
  }
  return savePdf(output);
}

export async function mergePdfFiles(files: Uint8Array[]): Promise<Uint8Array> {
  if (files.length === 0) throw new Error("Add at least one file.");
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  for (const bytes of files) {
    const source = await loadPdf(bytes);
    const copied = await output.copyPages(source, source.getPageIndices());
    copied.forEach((page) => output.addPage(page));
  }
  return savePdf(output);
}

export type MergeSource =
  | { kind: "pdf"; name: string; bytes: Uint8Array }
  | { kind: "image"; name: string; bytes: Uint8Array; mime: "image/png" | "image/jpeg" };

export interface MergeMixedOptions {
  pageSize?: "a4" | "letter" | "fit";
  orientation?: "portrait" | "landscape";
  margin?: number;
}

export async function mergePdfsAndImages(
  sources: MergeSource[],
  options: MergeMixedOptions = {}
): Promise<Uint8Array> {
  if (sources.length === 0) throw new Error("Add at least one PDF or image.");
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  const pageMargin = Math.max(0, Math.min(options.margin ?? 24, 120));
  const pageSize = options.pageSize ?? "a4";
  const orientation = options.orientation ?? "portrait";

  for (const source of sources) {
    if (source.kind === "pdf") {
      const pdf = await loadPdf(source.bytes);
      const copied = await output.copyPages(pdf, pdf.getPageIndices());
      copied.forEach((page) => output.addPage(page));
      continue;
    }
    let image;
    try {
      image =
        source.mime === "image/png"
          ? await output.embedPng(source.bytes)
          : await output.embedJpg(source.bytes);
    } catch {
      throw new Error(`Could not embed "${source.name}". Use PNG, JPG or WebP images.`);
    }
    let pageWidth: number;
    let pageHeight: number;
    if (pageSize === "fit") {
      pageWidth = Math.max(1, image.width + pageMargin * 2);
      pageHeight = Math.max(1, image.height + pageMargin * 2);
    } else {
      const [shortSide, longSide] = PAGE_SIZES[pageSize];
      pageWidth = orientation === "landscape" ? longSide : shortSide;
      pageHeight = orientation === "landscape" ? shortSide : longSide;
    }
    const page = output.addPage([pageWidth, pageHeight]);
    const maxWidth = Math.max(1, pageWidth - pageMargin * 2);
    const maxHeight = Math.max(1, pageHeight - pageMargin * 2);
    const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    page.drawImage(image, {
      x: (pageWidth - drawWidth) / 2,
      y: (pageHeight - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });
  }
  return savePdf(output);
}

export interface HeaderFooterOptions {
  header?: string;
  footer?: string;
  headerAlign?: "left" | "center" | "right";
  footerAlign?: "left" | "center" | "right";
  fontSize?: number;
  margin?: number;
  pages?: string;
  pageNumbers?: boolean;
}

function toLatin1(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u20AC/g, "EUR")
    .replace(/[^\x00-\xFF]/g, "?");
}

function drawAligned(
  page: PDFPage,
  font: PDFFont,
  text: string,
  y: number,
  size: number,
  align: "left" | "center" | "right",
  margin: number
): void {
  const safe = toLatin1(text).trim();
  if (!safe) return;
  const { width } = page.getSize();
  const textWidth = font.widthOfTextAtSize(safe, size);
  const x =
    align === "center"
      ? Math.max(margin, (width - textWidth) / 2)
      : align === "right"
        ? Math.max(margin, width - margin - textWidth)
        : margin;
  page.drawText(safe, { x, y, size, font, color: rgb(0.2, 0.23, 0.28) });
}

export async function addHeaderFooterToPdf(
  bytes: Uint8Array,
  options: HeaderFooterOptions
): Promise<Uint8Array> {
  const header = options.header?.trim() ?? "";
  const footer = options.footer?.trim() ?? "";
  if (!header && !footer && !options.pageNumbers) {
    throw new Error("Enter header text, footer text or enable page numbers.");
  }
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontSize = Math.min(Math.max(options.fontSize ?? 10, 6), 36);
  const margin = Math.min(Math.max(options.margin ?? 24, 8), 96);
  const targets = new Set(resolvePages(pageCount, options.pages));

  for (let index = 0; index < pageCount; index += 1) {
    const pageNumber = index + 1;
    if (!targets.has(pageNumber)) continue;
    const page = doc.getPage(index);
    const { height } = page.getSize();
    if (header) {
      drawAligned(
        page,
        font,
        header,
        height - margin - fontSize,
        fontSize,
        options.headerAlign ?? "center",
        margin
      );
    }
    const footerText =
      options.pageNumbers && footer
        ? `${footer} · Page ${pageNumber} of ${pageCount}`
        : options.pageNumbers
          ? `Page ${pageNumber} of ${pageCount}`
          : footer;
    if (footerText) {
      drawAligned(
        page,
        font,
        footerText,
        margin,
        fontSize,
        options.footerAlign ?? "center",
        margin
      );
    }
  }
  return savePdf(doc);
}

export type TextPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "middle-center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface AddTextOptions {
  text: string;
  pages?: string;
  position?: TextPosition;
  fontSize?: number;
  color?: string;
  opacity?: number;
  margin?: number;
}

function parseHexColor(value: string | undefined): { r: number; g: number; b: number } {
  const clean = (value ?? "#111827").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error("Enter the text color as a 6-digit hex value, for example #111827.");
  }
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function wrapLines(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const rawLine of toLatin1(text).split(/\r?\n/)) {
    if (!rawLine.trim()) {
      lines.push("");
      continue;
    }
    const words = rawLine.trim().split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function addTextToPdf(
  bytes: Uint8Array,
  options: AddTextOptions
): Promise<Uint8Array> {
  const text = options.text.trim();
  if (!text) throw new Error("Enter the text to add.");
  if (text.length > 5000) throw new Error("Keep added text under 5,000 characters.");
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const targets = new Set(resolvePages(pageCount, options.pages));
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontSize = Math.min(Math.max(options.fontSize ?? 16, 6), 96);
  const opacity = Math.min(Math.max(options.opacity ?? 1, 0.05), 1);
  const margin = Math.min(Math.max(options.margin ?? 32, 8), 120);
  const color = parseHexColor(options.color);
  const position = options.position ?? "top-left";
  const [vertical, horizontal] = position.split("-") as [
    "top" | "middle" | "bottom",
    "left" | "center" | "right",
  ];

  for (let index = 0; index < pageCount; index += 1) {
    const pageNumber = index + 1;
    if (!targets.has(pageNumber)) continue;
    const page = doc.getPage(index);
    const { width, height } = page.getSize();
    const maxWidth = Math.max(20, width - margin * 2);
    const lines = wrapLines(font, text, fontSize, maxWidth);
    const lineHeight = fontSize * 1.25;
    const blockHeight = Math.max(lineHeight, lines.length * lineHeight);
    lines.forEach((line, lineIndex) => {
      if (!line) return;
      const lineWidth = font.widthOfTextAtSize(line, fontSize);
      const x =
        horizontal === "center"
          ? (width - lineWidth) / 2
          : horizontal === "right"
            ? width - margin - lineWidth
            : margin;
      const y =
        vertical === "top"
          ? height - margin - fontSize - lineIndex * lineHeight
          : vertical === "bottom"
            ? margin + blockHeight - fontSize - lineIndex * lineHeight
            : (height - blockHeight) / 2 + blockHeight - fontSize - lineIndex * lineHeight;
      page.drawText(line, {
        x: Math.max(margin, x),
        y,
        size: fontSize,
        font,
        color: rgb(color.r, color.g, color.b),
        opacity,
      });
    });
  }
  return savePdf(doc);
}

export interface AddImageOptions {
  imageBytes: Uint8Array;
  mime: "image/png" | "image/jpeg";
  pages?: string;
  position?: TextPosition;
  widthPercent?: number;
  opacity?: number;
  margin?: number;
}

export async function addImageToPdf(
  bytes: Uint8Array,
  options: AddImageOptions
): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const targets = new Set(resolvePages(pageCount, options.pages));
  let image;
  try {
    image =
      options.mime === "image/png"
        ? await doc.embedPng(options.imageBytes)
        : await doc.embedJpg(options.imageBytes);
  } catch {
    throw new Error("Could not read this image. Use a PNG or JPG file.");
  }
  const widthPercent = Math.min(Math.max(options.widthPercent ?? 30, 5), 100);
  const opacity = Math.min(Math.max(options.opacity ?? 1, 0.05), 1);
  const margin = Math.min(Math.max(options.margin ?? 24, 0), 120);
  const position = options.position ?? "bottom-right";
  const [vertical, horizontal] = position.split("-") as [
    "top" | "middle" | "bottom",
    "left" | "center" | "right",
  ];

  for (let index = 0; index < pageCount; index += 1) {
    if (!targets.has(index + 1)) continue;
    const page = doc.getPage(index);
    const { width, height } = page.getSize();
    const drawWidth = Math.max(16, ((width - margin * 2) * widthPercent) / 100);
    const drawHeight = drawWidth * (image.height / image.width);
    const x =
      horizontal === "center"
        ? (width - drawWidth) / 2
        : horizontal === "right"
          ? width - margin - drawWidth
          : margin;
    const y =
      vertical === "top"
        ? height - margin - drawHeight
        : vertical === "bottom"
          ? margin
          : (height - drawHeight) / 2;
    page.drawImage(image, {
      x: Math.max(0, x),
      y: Math.max(0, y),
      width: drawWidth,
      height: drawHeight,
      opacity,
    });
  }
  return savePdf(doc);
}

export interface MarginOptions {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export async function addMarginsToPdf(
  bytes: Uint8Array,
  margins: MarginOptions
): Promise<Uint8Array> {
  for (const value of [margins.top, margins.right, margins.bottom, margins.left]) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error("Margins must be zero or positive numbers.");
    }
  }
  if (Math.max(margins.top, margins.right, margins.bottom, margins.left) > 300) {
    throw new Error("Keep added margins at 300 pt or less per side.");
  }
  if (![margins.top, margins.right, margins.bottom, margins.left].some((value) => value > 0)) {
    throw new Error("Set at least one margin greater than zero.");
  }
  const source = await loadPdf(bytes);
  const sourcePages = source.getPages();
  if (sourcePages.length === 0) throw new Error("This PDF has no pages.");
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  const embedded = await Promise.all(
    sourcePages.map((sourcePage) => embedPageOrSkip(output, sourcePage))
  );
  sourcePages.forEach((sourcePage, index) => {
    const size = sourcePage.getSize();
    const page = output.addPage([
      size.width + margins.left + margins.right,
      size.height + margins.top + margins.bottom,
    ]);
    const embeddedPage = embedded[index];
    if (embeddedPage) {
      page.drawPage(embeddedPage, {
        x: margins.left,
        y: margins.bottom,
        width: size.width,
        height: size.height,
      });
    }
  });
  return savePdf(output);
}

export type FormFieldKind =
  | "text"
  | "checkbox"
  | "dropdown"
  | "optionList"
  | "radio"
  | "button"
  | "signature"
  | "unknown";

export interface PdfFormFieldInfo {
  name: string;
  kind: FormFieldKind;
  value: string;
  options?: string[];
}

export async function readPdfFormFields(bytes: Uint8Array): Promise<PdfFormFieldInfo[]> {
  const doc = await loadPdf(bytes);
  const fields = doc.getForm().getFields();
  return fields.map((field) => {
    const name = field.getName();
    if (field instanceof PDFTextField) {
      return { name, kind: "text", value: field.getText() ?? "" };
    }
    if (field instanceof PDFCheckBox) {
      return { name, kind: "checkbox", value: field.isChecked() ? "true" : "" };
    }
    if (field instanceof PDFDropdown) {
      return {
        name,
        kind: "dropdown",
        value: field.getSelected()[0] ?? "",
        options: field.getOptions(),
      };
    }
    if (field instanceof PDFOptionList) {
      return {
        name,
        kind: "optionList",
        value: field.getSelected()[0] ?? "",
        options: field.getOptions(),
      };
    }
    if (field instanceof PDFRadioGroup) {
      return {
        name,
        kind: "radio",
        value: field.getSelected() ?? "",
        options: field.getOptions(),
      };
    }
    const ctor = field.constructor?.name ?? "";
    return {
      name,
      kind: ctor === "PDFButton" ? "button" : ctor === "PDFSignature" ? "signature" : "unknown",
      value: "",
    };
  });
}

export async function fillPdfForm(
  bytes: Uint8Array,
  values: Record<string, string>,
  options: { flatten?: boolean } = {}
): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const form = doc.getForm();
  const fields = form.getFields();
  if (fields.length === 0) throw new Error("This PDF does not contain fillable form fields.");
  let changed = 0;

  for (const field of fields) {
    const name = field.getName();
    if (!(name in values)) continue;
    const value = values[name] ?? "";
    if (field instanceof PDFTextField) {
      field.setText(value || undefined);
      changed += 1;
    } else if (field instanceof PDFCheckBox) {
      if (value === "true" || value === "on" || value === "1") field.check();
      else field.uncheck();
      changed += 1;
    } else if (field instanceof PDFDropdown) {
      if (!value) continue;
      if (field.getOptions().includes(value) || field.isEditable()) {
        field.select(value);
        changed += 1;
      }
    } else if (field instanceof PDFOptionList) {
      if (!value) continue;
      if (field.getOptions().includes(value)) {
        field.select(value);
        changed += 1;
      }
    } else if (field instanceof PDFRadioGroup) {
      if (!value) continue;
      if (field.getOptions().includes(value)) {
        field.select(value);
        changed += 1;
      }
    }
  }

  if (changed === 0) throw new Error("Enter at least one form value before filling the PDF.");
  if (options.flatten) {
    form.flatten();
  } else {
    form.updateFieldAppearances();
  }
  return savePdf(doc);
}

export interface RedactionArea {
  /** 0-100 from the left edge of the page. */
  x: number;
  /** 0-100 from the top edge of the page. */
  y: number;
  /** 0-100 of the page width. */
  width: number;
  /** 0-100 of the page height. */
  height: number;
}

export async function redactPdf(
  bytes: Uint8Array,
  areas: RedactionArea[],
  options: { pages?: string } = {}
): Promise<Uint8Array> {
  if (areas.length === 0) throw new Error("Add at least one redaction area.");
  for (const area of areas) {
    if (
      ![area.x, area.y, area.width, area.height].every(Number.isFinite) ||
      area.x < 0 ||
      area.y < 0 ||
      area.width <= 0 ||
      area.height <= 0 ||
      area.x + area.width > 100.001 ||
      area.y + area.height > 100.001
    ) {
      throw new Error("Redaction boxes must fit inside the page (0-100%).");
    }
  }
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const targets = new Set(resolvePages(pageCount, options.pages));
  const form = doc.getForm();
  if (form.getFields().length > 0) {
    try {
      form.flatten();
    } catch {
      // Some documents contain form structures that cannot be flattened; redaction still applies.
    }
  }
  for (let index = 0; index < pageCount; index += 1) {
    if (!targets.has(index + 1)) continue;
    const page = doc.getPage(index);
    const { width, height } = page.getSize();
    for (const area of areas) {
      const x = (area.x / 100) * width;
      const boxWidth = (area.width / 100) * width;
      const boxHeight = (area.height / 100) * height;
      const y = height - (area.y / 100) * height - boxHeight;
      page.drawRectangle({
        x,
        y,
        width: boxWidth,
        height: boxHeight,
        color: rgb(0, 0, 0),
      });
    }
  }
  return savePdf(doc);
}

export interface BookletOptions {
  pageSize?: "a4" | "letter";
  margin?: number;
}

export function bookletPageOrder(pageCount: number): number[] {
  if (pageCount <= 0) throw new Error("This PDF has no pages.");
  const padded = Math.ceil(pageCount / 4) * 4;
  const order: number[] = [];
  for (let sheet = 0; sheet < padded / 4; sheet += 1) {
    const frontLeft = padded - sheet * 2;
    const frontRight = sheet * 2 + 1;
    const backLeft = sheet * 2 + 2;
    const backRight = padded - sheet * 2 - 1;
    order.push(
      frontLeft > pageCount ? 0 : frontLeft,
      frontRight > pageCount ? 0 : frontRight,
      backLeft > pageCount ? 0 : backLeft,
      backRight > pageCount ? 0 : backRight
    );
  }
  return order;
}

export async function makePdfBooklet(
  bytes: Uint8Array,
  options: BookletOptions = {}
): Promise<{ bytes: Uint8Array; sheets: number }> {
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  if (pageCount > 400) throw new Error("Booklet maker supports up to 400 pages per file.");
  const order = bookletPageOrder(pageCount);
  const [shortSide, longSide] = PAGE_SIZES[options.pageSize ?? "a4"];
  const margin = Math.max(0, Math.min(options.margin ?? 18, 72));
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  const embedded = await Promise.all(
    source.getPages().map((sourcePage) => embedPageOrSkip(output, sourcePage))
  );
  const sheetWidth = longSide;
  const sheetHeight = shortSide;
  const cellWidth = (sheetWidth - margin * 2) / 2;
  const cellHeight = sheetHeight - margin * 2;

  for (let index = 0; index < order.length; index += 2) {
    const side = output.addPage([sheetWidth, sheetHeight]);
    const slots = [order[index], order[index + 1]];
    slots.forEach((pageNumber, slotIndex) => {
      if (!pageNumber) return;
      const sourcePage = source.getPage(pageNumber - 1);
      const size = sourcePage.getSize();
      const scale = Math.min(cellWidth / size.width, cellHeight / size.height);
      const drawWidth = size.width * scale;
      const drawHeight = size.height * scale;
      const cellX = margin + slotIndex * cellWidth;
      const cellY = margin;
      const embeddedPage = embedded[pageNumber - 1];
      if (embeddedPage) {
        side.drawPage(embeddedPage, {
          x: cellX + (cellWidth - drawWidth) / 2,
          y: cellY + (cellHeight - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight,
        });
      }
    });
  }
  return { bytes: await savePdf(output), sheets: order.length / 2 };
}

export interface PdfPageSizeInfo {
  page: number;
  width: number;
  height: number;
}

export async function getPdfInfo(bytes: Uint8Array): Promise<{
  pages: number;
  sizes: PdfPageSizeInfo[];
  title: string;
  author: string;
}> {
  const doc = await loadPdf(bytes);
  const sizes = doc.getPages().map((page, index) => {
    const { width, height } = page.getSize();
    return { page: index + 1, width, height };
  });
  return {
    pages: sizes.length,
    sizes,
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
  };
}

export interface PdfBookmark {
  title: string;
  page: number;
}

function decodePdfText(object: unknown): string {
  if (object instanceof PDFHexString || object instanceof PDFString) {
    try {
      return object.decodeText();
    } catch {
      return object.asString();
    }
  }
  return "";
}

function destPageNumber(doc: PDFDocument, object: unknown): number {
  if (!object) return 1;
  let array: PDFArray | undefined;
  if (object instanceof PDFArray) array = object;
  else if (object instanceof PDFDict) {
    const dest = object.lookup(PDFName.of("D"));
    if (dest instanceof PDFArray) array = dest;
  }
  if (!array || array.size() === 0) return 1;
  const first = array.get(0);
  const targetRef =
    first instanceof PDFRef
      ? first
      : first instanceof PDFDict
        ? doc.context.getObjectRef(first)
        : undefined;
  if (!targetRef) return 1;
  const pages = doc.getPages();
  for (let index = 0; index < pages.length; index += 1) {
    const ref = doc.context.getObjectRef(pages[index].node);
    if (ref && ref.toString() === targetRef.toString()) return index + 1;
  }
  return 1;
}

export async function readPdfBookmarks(bytes: Uint8Array): Promise<PdfBookmark[]> {
  const doc = await loadPdf(bytes);
  const catalog = doc.catalog;
  const outlines = catalog.lookupMaybe(PDFName.of("Outlines"), PDFDict);
  if (!outlines) return [];
  const bookmarks: PdfBookmark[] = [];
  const visited = new Set<string>();

  const walk = (start: PDFDict | undefined, depth: number) => {
    let current = start;
    let guard = 0;
    while (current && guard < 5000 && depth < 12) {
      guard += 1;
      const ref = doc.context.getObjectRef(current);
      if (ref) {
        const key = ref.toString();
        if (visited.has(key)) break;
        visited.add(key);
      }
      const title = decodePdfText(current.lookup(PDFName.of("Title")));
      const dest = current.lookup(PDFName.of("Dest"));
      const action = current.lookup(PDFName.of("A"));
      const page = destPageNumber(doc, dest ?? action);
      if (title) bookmarks.push({ title, page });
      const child = current.lookupMaybe(PDFName.of("First"), PDFDict);
      if (child) walk(child, depth + 1);
      current = current.lookupMaybe(PDFName.of("Next"), PDFDict);
    }
  };

  const first = outlines.lookupMaybe(PDFName.of("First"), PDFDict);
  walk(first, 0);
  return bookmarks;
}

export async function writePdfBookmarks(
  bytes: Uint8Array,
  bookmarks: PdfBookmark[]
): Promise<Uint8Array> {
  const clean = bookmarks
    .map((bookmark) => ({ title: bookmark.title.trim(), page: Math.round(bookmark.page) }))
    .filter((bookmark) => bookmark.title.length > 0);
  if (clean.length === 0) throw new Error("Add at least one bookmark with a title.");
  if (clean.length > 500) throw new Error("Keep bookmarks to 500 entries or fewer.");
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  for (const bookmark of clean) {
    if (!Number.isFinite(bookmark.page) || bookmark.page < 1 || bookmark.page > pageCount) {
      throw new Error(`"${bookmark.title}" points to page ${bookmark.page}, but the PDF has ${pageCount} pages.`);
    }
  }

  const root = doc.context.obj({});
  root.set(PDFName.of("Type"), PDFName.of("Outlines"));
  const rootRef = doc.context.register(root);
  const refs: PDFRef[] = [];
  const pageRefs = doc.getPages().map((page) => doc.context.getObjectRef(page.node));

  clean.forEach((bookmark) => {
    const item = doc.context.obj({});
    item.set(PDFName.of("Title"), PDFHexString.fromText(bookmark.title));
    item.set(PDFName.of("Parent"), rootRef);
    const dest = PDFArray.withContext(doc.context);
    const pageRef = pageRefs[bookmark.page - 1];
    if (pageRef) dest.push(pageRef);
    dest.push(PDFName.of("Fit"));
    item.set(PDFName.of("Dest"), dest);
    refs.push(doc.context.register(item));
  });

  refs.forEach((ref, index) => {
    const item = doc.context.lookup(ref, PDFDict);
    if (index > 0) item.set(PDFName.of("Prev"), refs[index - 1]);
    if (index < refs.length - 1) item.set(PDFName.of("Next"), refs[index + 1]);
  });
  root.set(PDFName.of("First"), refs[0]);
  root.set(PDFName.of("Last"), refs[refs.length - 1]);
  root.set(PDFName.of("Count"), PDFNumber.of(refs.length));
  doc.catalog.set(PDFName.of("Outlines"), rootRef);
  doc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
  return savePdf(doc);
}

export interface SplitPdfPart {
  label: string;
  pages: number[];
  bytes: Uint8Array;
}

async function extractPageSubset(source: PDFDocument, pages: number[]): Promise<Uint8Array> {
  const output = await PDFDocument.create({ updateMetadata: false });
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  const copied = await output.copyPages(
    source,
    pages.map((page) => page - 1)
  );
  copied.forEach((page) => output.addPage(page));
  return savePdf(output);
}

export async function splitPdfEveryNPages(
  bytes: Uint8Array,
  pagesPerFile: number
): Promise<SplitPdfPart[]> {
  if (!Number.isInteger(pagesPerFile) || pagesPerFile < 1) {
    throw new Error("Enter a whole number of pages per file (1 or more).");
  }
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  if (pagesPerFile >= pageCount) throw new Error(`This PDF only has ${pageCount} pages; choose a smaller number.`);
  const parts: SplitPdfPart[] = [];
  for (let start = 1; start <= pageCount; start += pagesPerFile) {
    const pages = Array.from(
      { length: Math.min(pagesPerFile, pageCount - start + 1) },
      (_, index) => start + index
    );
    parts.push({
      label: `part-${parts.length + 1}`,
      pages,
      bytes: await extractPageSubset(source, pages),
    });
  }
  return parts;
}

export async function splitPdfBySize(
  bytes: Uint8Array,
  maxBytes: number
): Promise<{ parts: SplitPdfPart[]; oversizedPages: number[] }> {
  if (!Number.isFinite(maxBytes) || maxBytes < 20_000) {
    throw new Error("Enter a target size of at least 20 KB.");
  }
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const parts: SplitPdfPart[] = [];
  const oversizedPages: number[] = [];
  let current: number[] = [];
  let currentBytes = 0;

  const emit = async (pages: number[]) => {
    const out = await extractPageSubset(source, pages);
    parts.push({
      label: `part-${parts.length + 1}`,
      pages: [...pages],
      bytes: out,
    });
  };

  for (let page = 1; page <= pageCount; page += 1) {
    const candidate = [...current, page];
    const out = await extractPageSubset(source, candidate);
    if (out.byteLength <= maxBytes) {
      current = candidate;
      currentBytes = out.byteLength;
      continue;
    }
    if (current.length > 0) {
      await emit(current);
      current = [];
      currentBytes = 0;
    }
    const single = await extractPageSubset(source, [page]);
    if (single.byteLength > maxBytes) {
      oversizedPages.push(page);
      parts.push({
        label: `part-${parts.length + 1}`,
        pages: [page],
        bytes: single,
      });
    } else {
      current = [page];
      currentBytes = single.byteLength;
    }
  }
  if (current.length > 0) await emit(current);
  if (currentBytes < 0) throw new Error("Unexpected split state.");
  return { parts, oversizedPages };
}

export async function keepPdfPages(bytes: Uint8Array, pages: number[]): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const unique = Array.from(new Set(pages)).filter((page) => page >= 1 && page <= pageCount).sort((a, b) => a - b);
  if (unique.length === 0) throw new Error("No pages would remain after removing the selected pages.");
  if (unique.length === pageCount) throw new Error("At least one page must be removed.");
  return extractPageSubset(source, unique);
}

export async function removePdfPages(bytes: Uint8Array, pagesToRemove: number[]): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages.");
  const remove = new Set(pagesToRemove);
  const keep = Array.from({ length: pageCount }, (_, index) => index + 1).filter((page) => !remove.has(page));
  if (keep.length === pageCount) throw new Error("Choose at least one page to remove.");
  if (keep.length === 0) throw new Error("Keep at least one page in the PDF.");
  return extractPageSubset(source, keep);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(input: string): Uint8Array {
  const stripped = input.trim().replace(/^data:application\/pdf;base64,/i, "").replace(/\s+/g, "");
  if (!stripped) throw new Error("Paste Base64 PDF data first.");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(stripped) || stripped.length % 4 === 1) {
    throw new Error("This is not valid Base64 data.");
  }
  let binary: string;
  try {
    binary = atob(stripped.padEnd(Math.ceil(stripped.length / 4) * 4, "="));
  } catch {
    throw new Error("This is not valid Base64 data.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function base64ToPdfBytes(input: string): Uint8Array {
  const bytes = base64ToBytes(input);
  const header = new TextDecoder("latin1").decode(bytes.subarray(0, 5));
  if (header !== "%PDF-") {
    throw new Error("Decoded data does not start with %PDF-. Check that you pasted a PDF file's Base64.");
  }
  return bytes;
}

export function encodeBmp(width: number, height: number, rgba: Uint8Array | Uint8ClampedArray): Uint8Array {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error("BMP width and height must be positive integers.");
  }
  if (rgba.length < width * height * 4) {
    throw new Error("RGBA pixel buffer is smaller than the image dimensions.");
  }
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const pixelBytes = rowSize * height;
  const out = new Uint8Array(54 + pixelBytes);
  const view = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  view.setUint32(2, out.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(30, 0, true);
  view.setUint32(34, pixelBytes, true);
  view.setInt32(38, 2835, true);
  view.setInt32(42, 2835, true);
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);
  for (let y = 0; y < height; y += 1) {
    const sourceRow = height - 1 - y;
    const destRow = 54 + y * rowSize;
    for (let x = 0; x < width; x += 1) {
      const src = (sourceRow * width + x) * 4;
      const dst = destRow + x * 3;
      const alpha = rgba[src + 3] / 255;
      const blend = (channel: number) => Math.round(rgba[src + channel] * alpha + 255 * (1 - alpha));
      out[dst] = blend(2);
      out[dst + 1] = blend(1);
      out[dst + 2] = blend(0);
    }
  }
  return out;
}

let crcTable: Uint32Array | null = null;

function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  crcTable = table;
  return table;
}

export function crc32Bytes(bytes: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index += 1) {
    crc = table[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipStore(files: { name: string; bytes: Uint8Array }[]): Uint8Array {
  if (files.length === 0) throw new Error("No files to zip.");
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const crc = crc32Bytes(file.bytes);
    const size = file.bytes.byteLength;
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    localParts.push(local, file.bytes);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);
    offset += local.length + size;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const total = offset + centralSize + end.length;
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of [...localParts, ...centralParts, end]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}
