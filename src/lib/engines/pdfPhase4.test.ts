import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import {
  addHeaderFooterToPdf,
  addMarginsToPdf,
  addTextToPdf,
  base64ToBytes,
  base64ToPdfBytes,
  bookletPageOrder,
  bytesToBase64,
  createZipStore,
  crc32Bytes,
  encodeBmp,
  fillPdfForm,
  getPdfInfo,
  interleavePdfs,
  keepPdfPages,
  makePdfBooklet,
  mergePdfsAndImages,
  readPdfBookmarks,
  readPdfFormFields,
  redactPdf,
  removePdfPages,
  reversePdfPages,
  splitPdfBySize,
  splitPdfEveryNPages,
  writePdfBookmarks,
} from "./pdfPhase4";

async function makePdf(pageCount: number, label = "Page"): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let index = 1; index <= pageCount; index += 1) {
    const page = doc.addPage([300 + index * 10, 400]);
    page.drawText(`${label} ${index}`, { x: 30, y: 360, size: 14, font });
  }
  return doc.save();
}

async function makeFormPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 500]);
  const form = doc.getForm();
  const name = form.createTextField("full_name");
  name.addToPage(page, { x: 40, y: 420, width: 240, height: 24 });
  const agree = form.createCheckBox("agree");
  agree.addToPage(page, { x: 40, y: 380, width: 18, height: 18 });
  const color = form.createDropdown("color");
  color.addOptions(["red", "blue", "green"]);
  color.addToPage(page, { x: 40, y: 330, width: 160, height: 24 });
  return doc.save();
}

test("reversePdfPages reverses page sizes and keeps the count", async () => {
  const source = await makePdf(3);
  const reversed = await reversePdfPages(source);
  const before = await getPdfInfo(source);
  const after = await getPdfInfo(reversed);
  assert.equal(after.pages, 3);
  assert.deepEqual(
    after.sizes.map((size) => size.width),
    before.sizes.map((size) => size.width).reverse()
  );
});

test("interleavePdfs alternates pages from both files", async () => {
  const a = await makePdf(3, "A");
  const b = await makePdf(2, "B");
  const merged = await interleavePdfs(a, b);
  const info = await getPdfInfo(merged);
  assert.equal(info.pages, 5);
  // A pages are 310, 320, 330 wide; B pages are 310, 320 wide.
  assert.deepEqual(
    info.sizes.map((size) => size.width),
    [310, 310, 320, 320, 330]
  );
});

test("text, header/footer and margins transforms keep valid PDFs", async () => {
  const source = await makePdf(2);
  const stamped = await addTextToPdf(source, { text: "CONFIDENTIAL", position: "middle-center", fontSize: 20 });
  assert.equal((await getPdfInfo(stamped)).pages, 2);

  const withHeader = await addHeaderFooterToPdf(source, {
    header: "Quarterly report",
    footer: "Internal",
    pageNumbers: true,
  });
  assert.equal((await getPdfInfo(withHeader)).pages, 2);

  const padded = await addMarginsToPdf(source, { top: 20, right: 10, bottom: 30, left: 10 });
  const paddedInfo = await getPdfInfo(padded);
  const sourceInfo = await getPdfInfo(source);
  assert.equal(paddedInfo.sizes[0].width, sourceInfo.sizes[0].width + 20);
  assert.equal(paddedInfo.sizes[0].height, sourceInfo.sizes[0].height + 50);
});

test("margins and booklet keep blank pages without content streams", async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([320, 480]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText("With content", { x: 20, y: 420, size: 12, font });
  doc.addPage([320, 480]);
  const source = await doc.save();

  const padded = await addMarginsToPdf(source, { top: 10, right: 10, bottom: 10, left: 10 });
  assert.equal((await getPdfInfo(padded)).pages, 2);
  const booklet = await makePdfBooklet(source, { pageSize: "a4", margin: 12 });
  assert.equal((await getPdfInfo(booklet.bytes)).pages, 2);
});

test("redactPdf overlays boxes and rejects out-of-page areas", async () => {
  const source = await makePdf(2);
  const redacted = await redactPdf(source, [{ x: 10, y: 10, width: 50, height: 20 }], { pages: "2" });
  assert.equal((await getPdfInfo(redacted)).pages, 2);
  await assert.rejects(
    () => redactPdf(source, [{ x: 80, y: 10, width: 30, height: 20 }]),
    /fit inside the page/
  );
});

test("form fields can be listed, filled and flattened", async () => {
  const source = await makeFormPdf();
  const fields = await readPdfFormFields(source);
  assert.deepEqual(
    fields.map((field) => [field.name, field.kind, field.options ?? []]),
    [
      ["full_name", "text", []],
      ["agree", "checkbox", []],
      ["color", "dropdown", ["red", "blue", "green"]],
    ]
  );
  const filled = await fillPdfForm(
    source,
    { full_name: "Asha Verma", agree: "true", color: "blue" },
    { flatten: true }
  );
  const info = await getPdfInfo(filled);
  assert.equal(info.pages, 1);
  assert.ok(filled.byteLength > 0);
});

test("booklet order and booklet output handle padding", async () => {
  assert.deepEqual(bookletPageOrder(8), [8, 1, 2, 7, 6, 3, 4, 5]);
  assert.deepEqual(bookletPageOrder(5), [0, 1, 2, 0, 0, 3, 4, 5]);
  const source = await makePdf(5);
  const booklet = await makePdfBooklet(source, { pageSize: "a4", margin: 12 });
  assert.equal(booklet.sheets, 4);
  const info = await getPdfInfo(booklet.bytes);
  assert.equal(info.pages, 4);
  assert.ok(info.sizes.every((size) => size.width > size.height));
});

test("bookmarks can be written and read back", async () => {
  const source = await makePdf(4);
  assert.deepEqual(await readPdfBookmarks(source), []);
  const updated = await writePdfBookmarks(source, [
    { title: "Introduction", page: 1 },
    { title: "Results", page: 3 },
  ]);
  const bookmarks = await readPdfBookmarks(updated);
  assert.deepEqual(bookmarks, [
    { title: "Introduction", page: 1 },
    { title: "Results", page: 3 },
  ]);
  await assert.rejects(
    () => writePdfBookmarks(source, [{ title: "Missing", page: 9 }]),
    /but the PDF has 4 pages/
  );
});

test("split helpers create expected page groups", async () => {
  const source = await makePdf(5);
  const parts = await splitPdfEveryNPages(source, 2);
  assert.equal(parts.length, 3);
  assert.deepEqual(parts.map((part) => part.pages), [[1, 2], [3, 4], [5]]);
  for (const part of parts) {
    assert.equal((await getPdfInfo(part.bytes)).pages, part.pages.length);
  }
  await assert.rejects(() => splitPdfEveryNPages(source, 0), /whole number/);
  await assert.rejects(() => splitPdfEveryNPages(source, 5), /only has 5 pages/);

  const bySize = await splitPdfBySize(source, 20_000);
  assert.ok(bySize.parts.length >= 1);
  assert.equal(bySize.parts.reduce((sum, part) => sum + part.pages.length, 0), 5);
});

test("keep and remove page helpers validate selections", async () => {
  const source = await makePdf(4);
  const kept = await keepPdfPages(source, [1, 3, 4]);
  assert.equal((await getPdfInfo(kept)).pages, 3);
  const removed = await removePdfPages(source, [2]);
  assert.equal((await getPdfInfo(removed)).pages, 3);
  await assert.rejects(() => removePdfPages(source, [1, 2, 3, 4]), /Keep at least one page/);
  await assert.rejects(() => keepPdfPages(source, []), /No pages would remain/);
});

test("mergePdfsAndImages merges PDF-only sources", async () => {
  const a = await makePdf(2);
  const b = await makePdf(1);
  const merged = await mergePdfsAndImages([
    { kind: "pdf", name: "a.pdf", bytes: a },
    { kind: "pdf", name: "b.pdf", bytes: b },
  ]);
  assert.equal((await getPdfInfo(merged)).pages, 3);
  await assert.rejects(() => mergePdfsAndImages([]), /Add at least one/);
});

test("Base64 helpers round-trip PDF bytes and reject non-PDF data", async () => {
  const source = await makePdf(1);
  const encoded = bytesToBase64(source);
  const decoded = base64ToBytes(encoded);
  assert.deepEqual(Array.from(decoded), Array.from(source));
  assert.deepEqual(Array.from(base64ToPdfBytes(`data:application/pdf;base64,${encoded}`)), Array.from(source));
  assert.throws(() => base64ToBytes("!!!!"), /not valid Base64/);
  assert.throws(() => base64ToPdfBytes(bytesToBase64(new TextEncoder().encode("hello"))), /does not start with %PDF-/);
});

test("encodeBmp writes a valid 24-bit bitmap header", () => {
  const rgba = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]);
  const bmp = encodeBmp(2, 2, rgba);
  const view = new DataView(bmp.buffer);
  assert.equal(bmp[0], 0x42);
  assert.equal(bmp[1], 0x4d);
  assert.equal(view.getUint32(2, true), bmp.length);
  assert.equal(view.getUint32(10, true), 54);
  assert.equal(view.getInt32(18, true), 2);
  assert.equal(view.getInt32(22, true), 2);
  assert.equal(view.getUint16(28, true), 24);
  assert.equal(bmp.length, 54 + 8 * 2);
  // Rows are stored bottom-up: first pixel row is the bottom row (white).
  assert.deepEqual(Array.from(bmp.subarray(54, 57)), [255, 0, 0]);
});

test("createZipStore writes valid local, central and end records", () => {
  const files = [
    { name: "a.txt", bytes: new TextEncoder().encode("hello") },
    { name: "b.txt", bytes: new TextEncoder().encode("world!") },
  ];
  const zip = createZipStore(files);
  const view = new DataView(zip.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(zip.length - 12, true), 2);
  assert.equal(crc32Bytes(files[0].bytes), 0x3610a686);
  const decoded = new TextDecoder().decode(zip);
  assert.ok(decoded.includes("a.txt"));
  assert.ok(decoded.includes("world!"));
});
