import {
  PDFDocument,
  PDFName,
  StandardFonts,
  extractPageContents,
  rgb,
  type PDFFont,
  type PDFPage,
} from "@cantoo/pdf-lib";
import { parsePageRanges } from "./pdfTools";
import type { PdfAsset } from "@cantoo/pdf-lib";

const PAGE_SIZES: Record<"a4" | "letter" | "legal" | "a3", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
  a3: [841.89, 1190.55],
};

export type ResizePageSize = keyof typeof PAGE_SIZES;
export type PageOrientation = "portrait" | "landscape" | "auto";
export type FitMode = "contain" | "stretch";
export type SignPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center";

async function loadPdf(bytes: Uint8Array, password?: string): Promise<PDFDocument> {
  if (!bytes || bytes.byteLength === 0) throw new Error("The PDF file is empty.");
  try {
    return await PDFDocument.load(bytes, {
      updateMetadata: false,
      password,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/password|encrypt/i.test(message)) {
      if (password) {
        throw new Error("Incorrect password. Check the open password and try again.");
      }
      throw new Error("This PDF is password-protected. Enter its open password first.");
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

export interface PdfMetadata {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
}

function toDateInput(date: Date | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadata> {
  const doc = await loadPdf(bytes);
  return {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
    creator: doc.getCreator() ?? "",
    producer: doc.getProducer() ?? "",
    creationDate: toDateInput(doc.getCreationDate()),
    modificationDate: toDateInput(doc.getModificationDate()),
  };
}

function parseMetadataKeywords(value: string): string[] {
  return value
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export async function editPdfMetadata(
  bytes: Uint8Array,
  metadata: Partial<PdfMetadata>
): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);

  if (metadata.title !== undefined) doc.setTitle(metadata.title.trim());
  if (metadata.author !== undefined) doc.setAuthor(metadata.author.trim());
  if (metadata.subject !== undefined) doc.setSubject(metadata.subject.trim());
  if (metadata.keywords !== undefined) {
    doc.setKeywords(parseMetadataKeywords(metadata.keywords));
  }
  if (metadata.creator !== undefined) doc.setCreator(metadata.creator.trim());
  if (metadata.producer !== undefined) doc.setProducer(metadata.producer.trim());

  for (const key of ["creationDate", "modificationDate"] as const) {
    const raw = metadata[key];
    if (!raw) continue;
    const parsed = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error("Enter valid dates in YYYY-MM-DD format.");
    }
    if (key === "creationDate") doc.setCreationDate(parsed);
    else doc.setModificationDate(parsed);
  }

  return savePdf(doc);
}

export async function removePdfMetadata(bytes: Uint8Array): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const clean = await PDFDocument.create({ updateMetadata: false });
  const copied = await clean.copyPages(source, source.getPageIndices());
  copied.forEach((page) => clean.addPage(page));
  return clean.save({ useObjectStreams: true });
}

export interface CropMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export async function cropPdfPages(
  bytes: Uint8Array,
  margins: CropMargins,
  pagesInput?: string
): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  const targets = pagesInput?.trim()
    ? parsePageRanges(pagesInput, pageCount)
    : Array.from({ length: pageCount }, (_, index) => index + 1);

  for (const key of Object.keys(margins) as (keyof CropMargins)[]) {
    const value = margins[key];
    if (!Number.isFinite(value) || value < 0) {
      throw new Error("Crop margins must be zero or positive numbers.");
    }
  }

  for (const pageNumber of targets) {
    const page = doc.getPage(pageNumber - 1);
    const box = page.getCropBox();
    const width = box.width - margins.left - margins.right;
    const height = box.height - margins.top - margins.bottom;
    if (width < 18 || height < 18) {
      throw new Error(`Margins are too large for page ${pageNumber}; keep at least 18 pt of content.`);
    }
    page.setCropBox(
      box.x + margins.left,
      box.y + margins.bottom,
      width,
      height
    );
  }

  return savePdf(doc);
}

export interface ResizePdfOptions {
  pageSize: ResizePageSize;
  orientation?: PageOrientation;
  fit?: FitMode;
  margin?: number;
}

export async function resizePdfPages(
  bytes: Uint8Array,
  options: ResizePdfOptions
): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const [shortSide, longSide] = PAGE_SIZES[options.pageSize];
  if (!shortSide || !longSide) throw new Error("Choose a supported page size.");
  const orientation = options.orientation ?? "auto";
  const fit = options.fit ?? "contain";
  const margin = Number.isFinite(options.margin) ? Math.max(0, options.margin ?? 0) : 0;
  if (margin > 100) throw new Error("Keep margins at 100 pt or less.");

  const output = await PDFDocument.create();
  const sourcePages = source.getPages();
  const embedded = await output.embedPages(sourcePages);

  sourcePages.forEach((sourcePage, index) => {
    const sourceBox = sourcePage.getSize();
    let landscape: boolean;
    if (orientation === "landscape") landscape = true;
    else if (orientation === "portrait") landscape = false;
    else landscape = sourceBox.width > sourceBox.height;

    const pageWidth = landscape ? longSide : shortSide;
    const pageHeight = landscape ? shortSide : longSide;
    const page = output.addPage([pageWidth, pageHeight]);
    const maxWidth = Math.max(1, pageWidth - margin * 2);
    const maxHeight = Math.max(1, pageHeight - margin * 2);

    if (fit === "stretch") {
      page.drawPage(embedded[index], {
        x: margin,
        y: margin,
        width: maxWidth,
        height: maxHeight,
      });
      return;
    }

    const scale = Math.min(maxWidth / sourceBox.width, maxHeight / sourceBox.height);
    const drawWidth = sourceBox.width * scale;
    const drawHeight = sourceBox.height * scale;
    page.drawPage(embedded[index], {
      x: (pageWidth - drawWidth) / 2,
      y: (pageHeight - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });
  });

  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  return savePdf(output);
}

export interface FlattenPdfResult {
  bytes: Uint8Array;
  formFields: number;
}

export async function flattenPdf(
  bytes: Uint8Array,
  options: { removeAnnotations?: boolean } = {}
): Promise<FlattenPdfResult> {
  const doc = await loadPdf(bytes);
  const form = doc.getForm();
  const fieldCount = form.getFields().length;
  if (fieldCount > 0) form.flatten();

  if (options.removeAnnotations) {
    for (const page of doc.getPages()) {
      page.node.delete(PDFName.of("Annots"));
    }
  }

  const out = await savePdf(doc);
  return { bytes: out, formFields: fieldCount };
}

export interface ProtectPdfOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrinting?: boolean;
  allowCopying?: boolean;
}

export async function protectPdf(
  bytes: Uint8Array,
  options: ProtectPdfOptions
): Promise<Uint8Array> {
  const userPassword = options.userPassword;
  if (userPassword.length < 4) {
    throw new Error("Use an open password of at least 4 characters.");
  }
  const doc = await loadPdf(bytes);
  if (doc.getPageCount() === 0) throw new Error("This PDF has no pages to protect.");

  doc.encrypt({
    userPassword,
    ownerPassword: options.ownerPassword?.trim() || userPassword,
    algorithm: "AES-256",
    permissions: {
      printing: (options.allowPrinting ?? true) ? "highResolution" : false,
      copying: options.allowCopying ?? true,
      modifying: false,
      annotating: false,
      fillingForms: false,
      contentAccessibility: true,
      documentAssembly: false,
    },
  });

  return savePdf(doc);
}

export async function unlockPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  if (!bytes || bytes.byteLength === 0) throw new Error("The PDF file is empty.");

  let probe: PDFDocument;
  try {
    probe = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    throw new Error("This file is not a valid PDF, or it is damaged.");
  }

  if (!probe.isEncrypted) {
    throw new Error("This PDF is not password-protected.");
  }
  if (!password) {
    throw new Error("Enter the open password for this PDF.");
  }

  const source = await loadPdf(bytes, password);
  const clean = await PDFDocument.create({ updateMetadata: false });
  const copied = await clean.copyPages(source, source.getPageIndices());
  copied.forEach((page) => clean.addPage(page));
  return clean.save({ useObjectStreams: true });
}

export interface ExtractedPdfImage {
  page: number;
  index: number;
  width: number;
  height: number;
  mimeType: "image/jpeg" | "image/png";
  bytes: Uint8Array;
}

export async function extractPdfImages(bytes: Uint8Array): Promise<ExtractedPdfImage[]> {
  const doc = await loadPdf(bytes);
  const results: ExtractedPdfImage[] = [];
  let index = 0;

  doc.getPages().forEach((page, pageIndex) => {
    const assets = extractPageContents(page.node);
    for (const asset of assets) {
      if (asset.kind !== "image") continue;
      index += 1;
      results.push({
        page: pageIndex + 1,
        index,
        width: asset.width,
        height: asset.height,
        mimeType: asset.mimeType,
        bytes: asset.getBytes(),
      });
    }
  });

  return results;
}

export interface ExtractedPdfTextPage {
  page: number;
  text: string;
}

interface TextPiece {
  text: string;
  x: number;
  y: number;
  fontSize: number;
}

function buildPageText(assets: PdfAsset[]): string {
  const pieces: TextPiece[] = [];
  for (const asset of assets) {
    if (asset.kind !== "text") continue;
    const text = asset.getText().replace(/\r/g, "").replace(/\n+$/g, "");
    if (!text.trim()) continue;
    pieces.push({ text, x: asset.x, y: asset.y, fontSize: asset.fontSize || 10 });
  }
  if (pieces.length === 0) return "";

  pieces.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { y: number; pieces: TextPiece[] }[] = [];
  for (const piece of pieces) {
    const tolerance = Math.max(2, piece.fontSize * 0.45);
    const line = lines.find((candidate) => Math.abs(candidate.y - piece.y) <= tolerance);
    if (line) line.pieces.push(piece);
    else lines.push({ y: piece.y, pieces: [piece] });
  }
  lines.sort((a, b) => b.y - a.y);

  return lines
    .map((line) =>
      line.pieces
        .sort((a, b) => a.x - b.x)
        .map((piece) => piece.text.trimEnd())
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim()
    )
    .join("\n");
}

export async function extractPdfText(
  bytes: Uint8Array,
  pagesInput?: string
): Promise<ExtractedPdfTextPage[]> {
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  const targets = pagesInput?.trim()
    ? parsePageRanges(pagesInput, pageCount)
    : Array.from({ length: pageCount }, (_, index) => index + 1);

  return targets.map((pageNumber) => {
    const assets = extractPageContents(doc.getPage(pageNumber - 1).node);
    return { page: pageNumber, text: buildPageText(assets) };
  });
}

export function formatExtractedPdfText(
  pages: ExtractedPdfTextPage[],
  pageMarkers = true
): string {
  return pages
    .map((page) =>
      pageMarkers ? `--- Page ${page.page} ---\n${page.text}` : page.text
    )
    .join("\n\n")
    .trim();
}

export interface CombinePagesOptions {
  perSheet: 2 | 4 | 6 | 9;
  pageSize: "a4" | "letter";
  orientation: PageOrientation;
  margin?: number;
  gap?: number;
}

function gridFor(perSheet: CombinePagesOptions["perSheet"], portrait: boolean): {
  cols: number;
  rows: number;
} {
  switch (perSheet) {
    case 2:
      return portrait ? { cols: 1, rows: 2 } : { cols: 2, rows: 1 };
    case 4:
      return { cols: 2, rows: 2 };
    case 6:
      return portrait ? { cols: 2, rows: 3 } : { cols: 3, rows: 2 };
    case 9:
    default:
      return { cols: 3, rows: 3 };
  }
}

export async function combinePdfPagesOnOneSheet(
  bytes: Uint8Array,
  options: CombinePagesOptions
): Promise<Uint8Array> {
  const source = await loadPdf(bytes);
  const sourcePages = source.getPages();
  if (sourcePages.length === 0) throw new Error("This PDF has no pages.");
  if (![2, 4, 6, 9].includes(options.perSheet)) {
    throw new Error("Choose 2, 4, 6 or 9 pages per sheet.");
  }

  const [shortSide, longSide] = PAGE_SIZES[options.pageSize];
  const sourceSize = sourcePages[0].getSize();
  const portrait =
    options.orientation === "portrait"
      ? true
      : options.orientation === "landscape"
        ? false
        : sourceSize.height >= sourceSize.width;
  const sheetWidth = portrait ? shortSide : longSide;
  const sheetHeight = portrait ? longSide : shortSide;
  const margin = Math.max(0, Math.min(options.margin ?? 18, 72));
  const gap = Math.max(0, Math.min(options.gap ?? 8, 36));
  const { cols, rows } = gridFor(options.perSheet, portrait);
  const cellWidth = (sheetWidth - margin * 2 - gap * (cols - 1)) / cols;
  const cellHeight = (sheetHeight - margin * 2 - gap * (rows - 1)) / rows;
  if (cellWidth < 20 || cellHeight < 20) {
    throw new Error("The margins and gaps leave too little room for pages.");
  }

  const output = await PDFDocument.create();
  const embedded = await output.embedPages(sourcePages);

  for (let start = 0; start < sourcePages.length; start += options.perSheet) {
    const sheet = output.addPage([sheetWidth, sheetHeight]);
    const batch = embedded.slice(start, start + options.perSheet);
    batch.forEach((embeddedPage, cellIndex) => {
      const col = cellIndex % cols;
      const row = Math.floor(cellIndex / cols);
      const cellX = margin + col * (cellWidth + gap);
      const cellY = sheetHeight - margin - (row + 1) * cellHeight - row * gap;
      const pageSize = sourcePages[start + cellIndex].getSize();
      const scale = Math.min(cellWidth / pageSize.width, cellHeight / pageSize.height);
      const drawWidth = pageSize.width * scale;
      const drawHeight = pageSize.height * scale;
      sheet.drawPage(embeddedPage, {
        x: cellX + (cellWidth - drawWidth) / 2,
        y: cellY + (cellHeight - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });
    });
  }

  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  return savePdf(output);
}

export interface SignPdfOptions {
  signature:
    | { kind: "image"; bytes: Uint8Array; mimeType: "image/png" | "image/jpeg" }
    | { kind: "text"; text: string };
  pageTarget?: "last" | "first" | "all" | string;
  position?: SignPosition;
  widthPercent?: number;
  signerName?: string;
  date?: string;
}

function drawCaption(
  page: PDFPage,
  font: PDFFont,
  caption: string,
  x: number,
  y: number,
  width: number,
  align: "left" | "right" | "center"
): void {
  const safe = caption.trim();
  if (!safe) return;
  const size = 9;
  const textWidth = font.widthOfTextAtSize(safe, size);
  const drawX =
    align === "right" ? x + width - textWidth : align === "center" ? x + (width - textWidth) / 2 : x;
  page.drawText(safe, {
    x: Math.max(12, drawX),
    y: Math.max(12, y),
    size,
    font,
    color: rgb(0.25, 0.27, 0.3),
  });
}

export async function signPdf(bytes: Uint8Array, options: SignPdfOptions): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const pageCount = doc.getPageCount();
  if (pageCount === 0) throw new Error("This PDF has no pages to sign.");

  const target = options.pageTarget ?? "last";
  const pageNumbers =
    target === "last"
      ? [pageCount]
      : target === "first"
        ? [1]
        : target === "all"
          ? Array.from({ length: pageCount }, (_, index) => index + 1)
          : parsePageRanges(target, pageCount);

  const widthPercent = Math.min(Math.max(options.widthPercent ?? 30, 10), 70);
  const position = options.position ?? "bottom-right";
  const caption = [options.signerName?.trim(), options.date?.trim()]
    .filter(Boolean)
    .join(" · ");

  if (options.signature.kind === "image") {
    let embedded;
    try {
      embedded =
        options.signature.mimeType === "image/png"
          ? await doc.embedPng(options.signature.bytes)
          : await doc.embedJpg(options.signature.bytes);
    } catch {
      throw new Error("Could not read this signature image. Use a PNG or JPG.");
    }

    for (const pageNumber of pageNumbers) {
      const page = doc.getPage(pageNumber - 1);
      const { width, height } = page.getSize();
      const targetWidth = (width * widthPercent) / 100;
      const targetHeight = targetWidth * (embedded.height / embedded.width);
      const margin = 32;
      const x =
        position === "center"
          ? (width - targetWidth) / 2
          : position.endsWith("right")
            ? width - margin - targetWidth
            : margin;
      const top = position.startsWith("top");
      const y = position === "center" ? (height - targetHeight) / 2 : top ? height - margin - targetHeight : margin;
      page.drawImage(embedded, { x, y, width: targetWidth, height: targetHeight });
      if (caption) {
        drawCaption(
          page,
          await doc.embedFont(StandardFonts.Helvetica),
          caption,
          x,
          y - 12,
          targetWidth,
          position.endsWith("right") ? "right" : position === "center" ? "center" : "left"
        );
      }
    }
  } else {
    const text = options.signature.text.trim();
    if (!text) throw new Error("Enter a typed signature or draw/upload one.");
    if (text.length > 80) throw new Error("Keep the typed signature under 80 characters.");
    const font = await doc.embedFont(StandardFonts.HelveticaOblique);
    const captionFont = await doc.embedFont(StandardFonts.Helvetica);

    for (const pageNumber of pageNumbers) {
      const page = doc.getPage(pageNumber - 1);
      const { width, height } = page.getSize();
      const targetWidth = (width * widthPercent) / 100;
      let fontSize = 34;
      const rawWidth = font.widthOfTextAtSize(text, fontSize);
      if (rawWidth > targetWidth) fontSize *= targetWidth / rawWidth;
      fontSize = Math.min(Math.max(fontSize, 9), 48);
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      const margin = 32;
      const x =
        position === "center"
          ? (width - textWidth) / 2
          : position.endsWith("right")
            ? width - margin - textWidth
            : margin;
      const top = position.startsWith("top");
      const y = position === "center" ? height / 2 : top ? height - margin - fontSize - 10 : margin + 24;

      page.drawText(text, { x, y, size: fontSize, font, color: rgb(0.08, 0.12, 0.3) });
      page.drawLine({
        start: { x, y: y - 4 },
        end: { x: x + textWidth, y: y - 4 },
        thickness: 1.2,
        color: rgb(0.2, 0.23, 0.28),
      });
      if (caption) {
        drawCaption(
          page,
          captionFont,
          caption,
          x,
          y - 18,
          textWidth,
          position.endsWith("right") ? "right" : position === "center" ? "center" : "left"
        );
      }
    }
  }

  return savePdf(doc);
}
