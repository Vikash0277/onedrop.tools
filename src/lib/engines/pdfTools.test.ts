import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "@cantoo/pdf-lib";
import {
  addPageNumbers,
  addWatermark,
  deletePdfPages,
  extractPdfPages,
  getPdfPageCount,
  imagesToPdf,
  mergePdfs,
  parsePageRanges,
  reorderPdfPages,
  rotatePdf,
  splitPdfByRanges,
  textToPdf,
} from "../pdfTools";

async function makePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let index = 0; index < pageCount; index += 1) {
    const page = doc.addPage([300, 400]);
    page.drawText(`Page ${index + 1}`, { x: 20, y: 20, size: 12 });
  }
  return doc.save();
}

// 1×1 white PNG
const TINY_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lQhZ3wAAAABJRU5ErkJggg==",
    "base64"
  )
);

test("parsePageRanges expands ranges and rejects invalid input", () => {
  assert.deepEqual(parsePageRanges("1-3, 5", 6), [1, 2, 3, 5]);
  assert.deepEqual(parsePageRanges("3, 3, 1", 4), [3, 1]);
  assert.throws(() => parsePageRanges("", 3), /at least one page/i);
  assert.throws(() => parsePageRanges("1-5", 3), /has 3 pages/i);
  assert.throws(() => parsePageRanges("4-2", 5), /reversed/i);
  assert.throws(() => parsePageRanges("abc", 5), /not a valid page/i);
  assert.throws(() => parsePageRanges("0", 5), /start at 1/i);
});

test("mergePdfs combines all pages from multiple files", async () => {
  const a = await makePdf(2);
  const b = await makePdf(3);
  const merged = await mergePdfs([
    { name: "a.pdf", bytes: a },
    { name: "b.pdf", bytes: b },
  ]);
  assert.equal(await getPdfPageCount(merged), 5);
  await assert.rejects(() => mergePdfs([{ name: "a.pdf", bytes: a }]), /at least two/i);
});

test("splitPdfByRanges creates one PDF per range", async () => {
  const source = await makePdf(5);
  const results = await splitPdfByRanges(source, "1-2, 3, 4-5");
  assert.equal(results.length, 3);
  assert.equal(await getPdfPageCount(results[0].bytes), 2);
  assert.equal(await getPdfPageCount(results[1].bytes), 1);
  assert.equal(await getPdfPageCount(results[2].bytes), 2);
});

test("rotatePdf, delete, extract and reorder adjust pages", async () => {
  const source = await makePdf(4);
  const rotated = await rotatePdf(source, 90, "1, 3-4");
  const rotatedDoc = await PDFDocument.load(rotated);
  assert.equal(rotatedDoc.getPage(0).getRotation().angle, 90);
  assert.equal(rotatedDoc.getPage(1).getRotation().angle, 0);
  assert.equal(rotatedDoc.getPage(2).getRotation().angle, 90);

  const deleted = await deletePdfPages(source, "2, 4");
  assert.equal(await getPdfPageCount(deleted), 2);
  await assert.rejects(() => deletePdfPages(source, "1-4"), /keep at least one/i);

  const extracted = await extractPdfPages(source, "4, 1");
  assert.equal(await getPdfPageCount(extracted), 2);

  const reordered = await reorderPdfPages(source, "3, 1, 2, 4");
  const reorderedDoc = await PDFDocument.load(reordered);
  assert.equal(reorderedDoc.getPageCount(), 4);
  const firstPageText = reorderedDoc.getPage(0).node.toString();
  assert.ok(firstPageText.includes("Contents"));
  await assert.rejects(() => reorderPdfPages(source, "1, 2, 2, 3"), /only once/i);
  await assert.rejects(() => reorderPdfPages(source, "1, 2"), /every page number/i);
});

test("imagesToPdf embeds images as pages", async () => {
  const pdf = await imagesToPdf(
    [
      { name: "one.png", bytes: TINY_PNG, mime: "image/png" },
      { name: "two.png", bytes: TINY_PNG, mime: "image/png" },
    ],
    { pageSize: "a4", margin: 12 }
  );
  assert.equal(await getPdfPageCount(pdf), 2);
  await assert.rejects(() => imagesToPdf([]), /at least one image/i);
});

test("textToPdf wraps text across pages and validates input", async () => {
  const short = await textToPdf("Hello world\nSecond line");
  assert.equal(await getPdfPageCount(short), 1);

  const longText = Array.from({ length: 220 }, (_, i) => `Line ${i + 1}`).join("\n");
  const long = await textToPdf(longText, { fontSize: 12, margin: 50 });
  assert.ok((await getPdfPageCount(long)) > 1);

  await assert.rejects(() => textToPdf("   "), /enter some text/i);
});

test("addPageNumbers and addWatermark keep page count", async () => {
  const source = await makePdf(3);
  const numbered = await addPageNumbers(source, {
    position: "bottom-right",
    format: "n-of-total",
    startNumber: 2,
  });
  assert.equal(await getPdfPageCount(numbered), 3);

  const watermarked = await addWatermark(source, {
    text: "CONFIDENTIAL",
    opacity: 0.3,
    rotation: -45,
    pages: "1, 3",
  });
  assert.equal(await getPdfPageCount(watermarked), 3);

  await assert.rejects(() => addWatermark(source, { text: "  " }), /enter the watermark/i);
});
