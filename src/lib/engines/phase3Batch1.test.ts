import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "@cantoo/pdf-lib";
import {
  CLOTHING_SIZE_CHARTS,
  buildHtaccess,
  matrixAdd,
  matrixDeterminant,
  matrixInverse,
  matrixMultiply,
  matrixSubtract,
  matrixTranspose,
  repairPdfBytes,
} from "./phase3Batch1";

test("buildHtaccess generates Apache directives cleanly", () => {
  const ht = buildHtaccess({
    forceHttps: true,
    wwwRedirect: "to-non-www",
    domain: "https://tooldrop.online/",
    enableGzip: true,
    browserCaching: true,
    disableDirectoryListing: true,
    custom404Path: "/404.html",
  });
  assert.match(ht, /RewriteEngine On/);
  assert.match(ht, /tooldrop\.online/);
  assert.match(ht, /Options -Indexes/);
  assert.match(ht, /ErrorDocument 404 \/404\.html/);
  assert.match(ht, /mod_deflate\.c/);
  assert.match(ht, /mod_expires\.c/);
});

test("clothing size charts contain standard rows", () => {
  assert.ok(CLOTHING_SIZE_CHARTS["men-tops"].length >= 6);
  assert.ok(CLOTHING_SIZE_CHARTS["women-tops"].length >= 6);
});

test("matrix operations compute add, subtract, multiply, transpose, det and inverse", () => {
  const a = [
    [4, 7],
    [2, 6],
  ];
  const b = [
    [1, 2],
    [3, 4],
  ];
  assert.deepEqual(matrixAdd(a, b), [
    [5, 9],
    [5, 10],
  ]);
  assert.deepEqual(matrixSubtract(a, b), [
    [3, 5],
    [-1, 2],
  ]);
  assert.deepEqual(matrixMultiply(a, b), [
    [25, 36],
    [20, 28],
  ]);
  assert.deepEqual(matrixTranspose(a), [
    [4, 2],
    [7, 6],
  ]);
  assert.equal(matrixDeterminant(a), 10);
  assert.deepEqual(matrixInverse(a), [
    [0.6, -0.7],
    [-0.2, 0.4],
  ]);
});

test("repairPdfBytes rebuilds a clean PDF document", async () => {
  const doc = await PDFDocument.create();
  doc.addPage([400, 600]);
  doc.addPage([400, 600]);
  const bytes = await doc.save();
  const res = await repairPdfBytes(new Uint8Array(bytes));
  assert.equal(res.pageCount, 2);
  assert.ok(res.repaired.length > 100);
});
