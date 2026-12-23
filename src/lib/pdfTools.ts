import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
  type PDFFont,
  type PDFPage,
} from "@cantoo/pdf-lib";

export interface NamedPdfBytes {
  name: string;
  bytes: Uint8Array;
}

export interface SplitResult {
  label: string;
  bytes: Uint8Array;
}

function asPdfError(error: unknown, fallback: string): Error {
  const message = error instanceof Error ? error.message : "";
  if (message.toLowerCase().includes("encrypt") || message.toLowerCase().includes("password")) {
    return new Error(
      "This PDF is password-protected or encrypted. Unlock it before editing."
    );
  }
  if (message.toLowerCase().includes("parse") || message.toLowerCase().includes("header")) {
    return new Error("This file is not a valid PDF, or it is damaged.");
  }
  return new Error(message || fallback);
}

async function loadPdf(bytes: Uint8Array): Promise<PDFDocument> {
  if (!bytes || bytes.byteLength === 0) {
    throw new Error("The PDF file is empty.");
  }
  try {
    return await PDFDocument.load(bytes, { ignoreEncryption: false });
  } catch (error) {
    throw asPdfError(error, "Could not read this PDF.");
  }
}

async function savePdf(doc: PDFDocument): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: true });
}

/**
 * Parse a 1-based page range string such as "1-3, 5, 8-10" into a list of
 * 1-based page numbers in the requested order. Throws on invalid input.
 */
export function parsePageRanges(input: string, pageCount: number): number[] {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Enter at least one page or range.");
  if (pageCount < 1) throw new Error("This PDF has no pages.");

  const pages: number[] = [];
  const seen = new Set<number>();

  for (const rawPart of trimmed.split(/[,\n;]+/)) {
    const part = rawPart.trim();
    if (!part) continue;

    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!match) {
      throw new Error(`"${part}" is not a valid page or range.`);
    }

    const start = Number.parseInt(match[1], 10);
    const end = match[2] ? Number.parseInt(match[2], 10) : start;
    if (start < 1 || end < 1) {
      throw new Error("Page numbers start at 1.");
    }
    if (start > pageCount || end > pageCount) {
      throw new Error(
        `This PDF has ${pageCount} page${pageCount === 1 ? "" : "s"}, so page ${Math.max(
          start,
          end
        )} does not exist.`
      );
    }
    if (end < start) {
      throw new Error(`Range ${start}-${end} is reversed.`);
    }

    for (let page = start; page <= end; page += 1) {
      if (!seen.has(page)) {
        seen.add(page);
        pages.push(page);
      }
    }
  }

  if (pages.length === 0) throw new Error("Enter at least one page or range.");
  return pages;
}

export async function getPdfPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await loadPdf(bytes);
  return doc.getPageCount();
}

export async function mergePdfs(files: NamedPdfBytes[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error("Select at least two PDF files to merge.");
  }
  const merged = await PDFDocument.create();

  for (const file of files) {
    const source = await loadPdf(file.bytes);
    const copied = await merged.copyPages(source, source.getPageIndices());
    copied.forEach((page) => merged.addPage(page));
  }

  merged.setProducer("tooldrop");
  merged.setCreator("tooldrop");
  return savePdf(merged);
}

export async function splitPdfByRanges(
  bytes: Uint8Array,
  rangesInput: string
): Promise<SplitResult[]> {
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  const groups = rangesInput
    .split(/[,\n;]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (groups.length === 0) throw new Error("Enter one or more page ranges.");
  if (groups.length > 200) throw new Error("Split into at most 200 files at once.");

  const results: SplitResult[] = [];
  for (const group of groups) {
    const pages = parsePageRanges(group, pageCount);
    const doc = await PDFDocument.create();
    const copied = await doc.copyPages(
      source,
      pages.map((page) => page - 1)
    );
    copied.forEach((page) => doc.addPage(page));
    results.push({
      label: group.replace(/\s+/g, ""),
      bytes: await savePdf(doc),
    });
  }
  return results;
}

export async function rotatePdf(
  bytes: Uint8Array,
  rotation: 90 | 180 | 270,
  pagesInput?: string
): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  const targets = pagesInput?.trim()
    ? parsePageRanges(pagesInput, pageCount)
    : Array.from({ length: pageCount }, (_, index) => index + 1);

  for (const pageNumber of targets) {
    const page = doc.getPage(pageNumber - 1);
    const current = page.getRotation().angle;
    page.setRotation(degrees((((current + rotation) % 360) + 360) % 360));
  }

  return savePdf(doc);
}

export async function deletePdfPages(
  bytes: Uint8Array,
  pagesInput: string
): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  const toDelete = new Set(parsePageRanges(pagesInput, pageCount));
  if (toDelete.size >= pageCount) {
    throw new Error("Keep at least one page; you selected every page for deletion.");
  }

  const remaining = Array.from({ length: pageCount }, (_, index) => index)
    .filter((index) => !toDelete.has(index + 1));

  const doc = await PDFDocument.create();
  const copied = await doc.copyPages(source, remaining);
  copied.forEach((page) => doc.addPage(page));
  return savePdf(doc);
}

export async function extractPdfPages(
  bytes: Uint8Array,
  pagesInput: string
): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const pages = parsePageRanges(pagesInput, source.getPageCount());
  const doc = await PDFDocument.create();
  const copied = await doc.copyPages(
    source,
    pages.map((page) => page - 1)
  );
  copied.forEach((page) => doc.addPage(page));
  return savePdf(doc);
}

export async function reorderPdfPages(
  bytes: Uint8Array,
  orderInput: string
): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const pageCount = source.getPageCount();
  const tokens = orderInput
    .trim()
    .split(/[^0-9]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error("Enter the new page order, for example 3,1,2.");
  }
  if (tokens.length > 5000) throw new Error("The page order is too long.");

  const order = tokens.map((token) => Number.parseInt(token, 10));
  const unique = new Set(order);
  if (unique.size !== order.length) {
    throw new Error("Each page number can appear only once in the new order.");
  }
  const sorted = [...order].sort((a, b) => a - b);
  const complete =
    sorted.length === pageCount && sorted.every((value, index) => value === index + 1);
  if (!complete) {
    throw new Error(
      `Enter every page number from 1 to ${pageCount} exactly once.`
    );
  }

  const doc = await PDFDocument.create();
  const copied = await doc.copyPages(
    source,
    order.map((page) => page - 1)
  );
  copied.forEach((page) => doc.addPage(page));
  return savePdf(doc);
}

export type PdfPageSize = "a4" | "letter" | "fit";
export type PdfOrientation = "portrait" | "landscape";

export interface ImagesToPdfOptions {
  pageSize?: PdfPageSize;
  orientation?: PdfOrientation;
  margin?: number;
}

export interface ImageForPdf {
  name: string;
  bytes: Uint8Array;
  mime: "image/jpeg" | "image/png";
}

const PAGE_SIZES: Record<"a4" | "letter", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

function clampMargin(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export async function imagesToPdf(
  images: ImageForPdf[],
  options: ImagesToPdfOptions = {}
): Promise<Uint8Array> {
  if (images.length === 0) throw new Error("Add at least one image.");
  const doc = await PDFDocument.create();
  const pageSize = options.pageSize ?? "a4";
  const orientation = options.orientation ?? "portrait";
  const margin = clampMargin(options.margin ?? 24, 0, 120);

  for (const image of images) {
    let embedded;
    try {
      embedded =
        image.mime === "image/png"
          ? await doc.embedPng(image.bytes)
          : await doc.embedJpg(image.bytes);
    } catch {
      throw new Error(`Could not embed "${image.name}". Use a JPG or PNG image.`);
    }

    let pageWidth: number;
    let pageHeight: number;

    if (pageSize === "fit") {
      pageWidth = Math.max(1, embedded.width + margin * 2);
      pageHeight = Math.max(1, embedded.height + margin * 2);
    } else {
      const [shortSide, longSide] = PAGE_SIZES[pageSize];
      pageWidth = orientation === "landscape" ? longSide : shortSide;
      pageHeight = orientation === "landscape" ? shortSide : longSide;
    }

    const page = doc.addPage([pageWidth, pageHeight]);
    const maxWidth = Math.max(1, pageWidth - margin * 2);
    const maxHeight = Math.max(1, pageHeight - margin * 2);
    const scale = Math.min(maxWidth / embedded.width, maxHeight / embedded.height, 1);
    const drawWidth = embedded.width * scale;
    const drawHeight = embedded.height * scale;

    page.drawImage(embedded, {
      x: (pageWidth - drawWidth) / 2,
      y: (pageHeight - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });
  }

  doc.setProducer("tooldrop");
  doc.setCreator("tooldrop");
  return savePdf(doc);
}

export interface TextToPdfOptions {
  pageSize?: "a4" | "letter";
  fontSize?: number;
  margin?: number;
  lineHeight?: number;
}

const WIN_ANSI_MAP: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201A": ",",
  "\u201C": '"',
  "\u201D": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2022": "*",
  "\u2026": "...",
  "\u20AC": "EUR",
  "\u2122": "TM",
  "\u00A0": " ",
};

function sanitizeForWinAnsi(value: string): string {
  let out = "";
  for (const char of value) {
    if (char in WIN_ANSI_MAP) {
      out += WIN_ANSI_MAP[char];
    } else if (char === "\t") {
      out += "    ";
    } else if (char === "\r" || char === "\n") {
      out += char;
    } else {
      const code = char.codePointAt(0) ?? 0;
      out += code >= 32 && code <= 255 ? char : "?";
    }
  }
  return out;
}

function wrapLine(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  if (maxWidth <= 0) return [text];
  const words = text.split(/\s+/);
  if (words.length === 1) {
    // Hard-break very long tokens such as URLs.
    if (font.widthOfTextAtSize(text, fontSize) <= maxWidth) return [text];
    const chunks: string[] = [];
    let chunk = "";
    for (const char of text) {
      if (font.widthOfTextAtSize(chunk + char, fontSize) > maxWidth && chunk) {
        chunks.push(chunk);
        chunk = char;
      } else {
        chunk += char;
      }
    }
    if (chunk) chunks.push(chunk);
    return chunks;
  }

  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        const broken = wrapLine(word, font, fontSize, maxWidth);
        lines.push(...broken.slice(0, -1));
        line = broken[broken.length - 1] ?? "";
      } else {
        line = word;
      }
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function textToPdf(
  text: string,
  options: TextToPdfOptions = {}
): Promise<Uint8Array> {
  if (!text || !text.trim()) throw new Error("Enter some text to convert.");

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pageSize = options.pageSize ?? "a4";
  const fontSize = Math.min(Math.max(options.fontSize ?? 12, 6), 72);
  const margin = clampMargin(options.margin ?? 50, 12, 120);
  const lineHeightFactor = Math.min(Math.max(options.lineHeight ?? 1.45, 1.1), 2.5);
  const [pageWidth, pageHeight] = PAGE_SIZES[pageSize];
  const maxWidth = pageWidth - margin * 2;
  const lineHeight = fontSize * lineHeightFactor;

  const paragraphs = sanitizeForWinAnsi(text.replace(/\r\n?/g, "\n")).split("\n");
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push("");
    } else {
      lines.push(...wrapLine(paragraph.trim(), font, fontSize, maxWidth));
    }
  }

  let page = doc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  const addFreshPage = () => {
    page = doc.addPage([pageWidth, pageHeight]);
    cursorY = pageHeight - margin;
  };

  for (const line of lines) {
    if (cursorY < margin) addFreshPage();
    if (line) {
      page.drawText(line, {
        x: margin,
        y: cursorY - fontSize,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
      });
    }
    cursorY -= lineHeight;
  }

  doc.setProducer("tooldrop");
  doc.setCreator("tooldrop");
  return savePdf(doc);
}

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "top-right";

export interface PageNumberOptions {
  position?: PageNumberPosition;
  format?: "n" | "n-of-total" | "page-n";
  startNumber?: number;
  fontSize?: number;
  margin?: number;
}

export async function addPageNumbers(
  bytes: Uint8Array,
  options: PageNumberOptions = {}
): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const pages = doc.getPages();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontSize = Math.min(Math.max(options.fontSize ?? 11, 6), 48);
  const margin = clampMargin(options.margin ?? 22, 6, 100);
  const position = options.position ?? "bottom-center";
  const startNumber = Math.max(1, Math.floor(options.startNumber ?? 1));
  const format = options.format ?? "n";
  const total = pages.length;

  pages.forEach((page: PDFPage, index: number) => {
    const pageNumber = startNumber + index;
    let label = String(pageNumber);
    if (format === "n-of-total") label = `${pageNumber} of ${total}`;
    if (format === "page-n") label = `Page ${pageNumber}`;

    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, fontSize);
    let x = (width - textWidth) / 2;
    let y = margin;

    if (position.includes("right")) x = width - margin - textWidth;
    if (position.includes("left")) x = margin;
    if (position.startsWith("top")) y = height - margin - fontSize;

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });
  });

  return savePdf(doc);
}

export interface WatermarkOptions {
  text: string;
  opacity?: number;
  fontSize?: number;
  rotation?: number;
  color?: "gray" | "red" | "blue";
  pages?: string;
}

const WATERMARK_COLORS = {
  gray: rgb(0.35, 0.35, 0.35),
  red: rgb(0.82, 0.15, 0.15),
  blue: rgb(0.15, 0.35, 0.82),
};

export async function addWatermark(
  bytes: Uint8Array,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const text = options.text.trim();
  if (!text) throw new Error("Enter the watermark text.");
  if (text.length > 200) throw new Error("Keep the watermark under 200 characters.");

  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  const targets = options.pages?.trim()
    ? new Set(parsePageRanges(options.pages, pageCount))
    : null;
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const opacity = Math.min(Math.max(options.opacity ?? 0.22, 0.02), 1);
  const fontSize = Math.min(Math.max(options.fontSize ?? 54, 8), 200);
  const rotation = Math.min(Math.max(options.rotation ?? -45, -90), 90);
  const color = WATERMARK_COLORS[options.color ?? "gray"];
  const safeText = sanitizeForWinAnsi(text);
  const angle = (rotation * Math.PI) / 180;
  const textWidth = font.widthOfTextAtSize(safeText, fontSize);
  const textHeight = font.heightAtSize(fontSize);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  for (let index = 0; index < pageCount; index += 1) {
    if (targets && !targets.has(index + 1)) continue;
    const page = doc.getPage(index);
    const { width, height } = page.getSize();
    const centerX = width / 2;
    const centerY = height / 2;
    const startX = centerX - (textWidth / 2) * cos + (textHeight / 2) * sin;
    const startY = centerY - (textWidth / 2) * sin - (textHeight / 2) * cos;

    page.drawText(safeText, {
      x: startX,
      y: startY,
      size: fontSize,
      font,
      color,
      opacity,
      rotate: degrees(rotation),
    });
  }

  return savePdf(doc);
}
