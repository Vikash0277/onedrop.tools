import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import {
  combinePdfPagesOnOneSheet,
  cropPdfPages,
  editPdfMetadata,
  extractPdfImages,
  extractPdfText,
  flattenPdf,
  formatExtractedPdfText,
  protectPdf,
  readPdfMetadata,
  removePdfMetadata,
  resizePdfPages,
  signPdf,
  unlockPdf,
} from "../pdfAdvanced";

const TINY_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lQhZ3wAAAABJRU5ErkJggg==",
    "base64"
  )
);

async function makePdf(pageCount = 3): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let index = 0; index < pageCount; index += 1) {
    const page = doc.addPage([300, 400]);
    page.drawText(`Hello page ${index + 1}`, { x: 20, y: 360, size: 14, font });
    page.drawText(`Second line ${index + 1}`, { x: 20, y: 330, size: 12, font });
  }
  doc.setTitle("Original Title");
  doc.setAuthor("Original Author");
  return doc.save();
}

test("edit, read and remove PDF metadata", async () => {
  const source = await makePdf(1);
  const edited = await editPdfMetadata(source, {
    title: "Updated Title",
    author: "New Author",
    subject: "Summary",
    keywords: "pdf, tools",
    creator: "tooldrop",
    producer: "tooldrop",
    creationDate: "2026-01-02",
    modificationDate: "2026-02-03",
  });
  const meta = await readPdfMetadata(edited);
  assert.equal(meta.title, "Updated Title");
  assert.equal(meta.author, "New Author");
  assert.equal(meta.subject, "Summary");
  assert.equal(meta.keywords, "pdf tools");
  assert.equal(meta.creationDate, "2026-01-02");
  assert.equal(meta.modificationDate, "2026-02-03");

  const clean = await removePdfMetadata(edited);
  const raw = new TextDecoder("latin1").decode(clean);
  assert.ok(!raw.includes("/Title"));
  assert.ok(!raw.includes("Updated Title"));
  const doc = await PDFDocument.load(clean);
  assert.equal(doc.getPageCount(), 1);
  assert.equal(doc.getTitle(), undefined);
});

test("crop changes the crop box and validates margins", async () => {
  const source = await makePdf(2);
  const cropped = await cropPdfPages(
    source,
    { top: 20, right: 10, bottom: 30, left: 15 },
    "2"
  );
  const doc = await PDFDocument.load(cropped);
  assert.deepEqual(doc.getPage(0).getCropBox(), { x: 0, y: 0, width: 300, height: 400 });
  const box = doc.getPage(1).getCropBox();
  assert.equal(box.x, 15);
  assert.equal(box.y, 30);
  assert.equal(box.width, 275);
  assert.equal(box.height, 350);
  await assert.rejects(
    () => cropPdfPages(source, { top: 0, right: 0, bottom: 0, left: 1000 }),
    /too large/i
  );
});

test("resize changes page sizes and keeps page count", async () => {
  const source = await makePdf(3);
  const resized = await resizePdfPages(source, {
    pageSize: "a4",
    orientation: "landscape",
    fit: "contain",
    margin: 20,
  });
  const doc = await PDFDocument.load(resized);
  assert.equal(doc.getPageCount(), 3);
  const size = doc.getPage(0).getSize();
  assert.ok(Math.abs(size.width - 841.89) < 0.1);
  assert.ok(Math.abs(size.height - 595.28) < 0.1);
});

test("flatten reports form fields and removes annotations when asked", async () => {
  const source = await makePdf(1);
  const result = await flattenPdf(source, { removeAnnotations: true });
  assert.equal(result.formFields, 0);
  const doc = await PDFDocument.load(result.bytes);
  assert.equal(doc.getPageCount(), 1);
});

test("combine pages onto one sheet uses the expected number of sheets", async () => {
  const source = await makePdf(5);
  const combined = await combinePdfPagesOnOneSheet(source, {
    perSheet: 4,
    pageSize: "a4",
    orientation: "portrait",
    margin: 16,
    gap: 6,
  });
  const doc = await PDFDocument.load(combined);
  assert.equal(doc.getPageCount(), 2);
  const size = doc.getPage(0).getSize();
  assert.ok(size.height > size.width);
  await assert.rejects(
    () =>
      combinePdfPagesOnOneSheet(source, {
        perSheet: 3 as unknown as 2,
        pageSize: "a4",
        orientation: "portrait",
      }),
    /Choose 2, 4, 6 or 9/i
  );
});

test("protect and unlock round-trip with the correct password", async () => {
  const source = await makePdf(2);
  const protectedBytes = await protectPdf(source, {
    userPassword: "secret123",
    ownerPassword: "owner123",
    allowPrinting: true,
    allowCopying: false,
  });
  const raw = new TextDecoder("latin1").decode(protectedBytes);
  assert.ok(raw.includes("/Encrypt"));
  await assert.rejects(() => protectPdf(source, { userPassword: "abc" }), /at least 4/i);
  await assert.rejects(() => unlockPdf(protectedBytes, "wrong"), /incorrect password/i);
  await assert.rejects(() => unlockPdf(source, "secret123"), /not password-protected/i);

  const unlocked = await unlockPdf(protectedBytes, "secret123");
  const rawUnlocked = new TextDecoder("latin1").decode(unlocked);
  assert.ok(!rawUnlocked.includes("/Encrypt"));
  const doc = await PDFDocument.load(unlocked);
  assert.equal(doc.getPageCount(), 2);
});

test("extract text and images from a PDF", async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([300, 400]);
  page.drawText("Invoice total", { x: 20, y: 360, size: 14, font });
  page.drawText("Amount due", { x: 20, y: 330, size: 14, font });
  const image = await doc.embedPng(TINY_PNG);
  page.drawImage(image, { x: 40, y: 100, width: 60, height: 60 });
  const bytes = await doc.save();

  const pages = await extractPdfText(bytes);
  assert.equal(pages.length, 1);
  assert.match(pages[0].text, /Invoice total/);
  assert.match(pages[0].text, /Amount due/);
  const formatted = formatExtractedPdfText(pages);
  assert.match(formatted, /--- Page 1 ---/);

  const images = await extractPdfImages(bytes);
  assert.equal(images.length, 1);
  assert.equal(images[0].mimeType, "image/png");
  assert.equal(images[0].width, 1);
  assert.deepEqual(Array.from(images[0].bytes.slice(0, 4)), [137, 80, 78, 71]);
});

test("sign PDF with typed and image signatures", async () => {
  const source = await makePdf(2);
  const typed = await signPdf(source, {
    signature: { kind: "text", text: "Ravi Kumar" },
    pageTarget: "last",
    position: "bottom-right",
    widthPercent: 30,
    signerName: "Ravi Kumar",
    date: "2026-03-04",
  });
  const typedDoc = await PDFDocument.load(typed);
  assert.equal(typedDoc.getPageCount(), 2);

  const signedImage = await signPdf(source, {
    signature: { kind: "image", bytes: TINY_PNG, mimeType: "image/png" },
    pageTarget: "all",
    position: "top-left",
    widthPercent: 20,
  });
  const imageDoc = await PDFDocument.load(signedImage);
  assert.equal(imageDoc.getPageCount(), 2);

  await assert.rejects(
    () => signPdf(source, { signature: { kind: "text", text: "   " } }),
    /enter a typed signature/i
  );
});
