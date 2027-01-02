import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSplitPlan,
  describePdfError,
  formatPageList,
  getCutState,
  parsePagesPerFile,
  parseSplitRanges,
  sanitizePdfBaseName,
  serializeRanges,
  splitBaseName,
  toggleRangeCut,
  uniquePdfFileNames,
} from "../splitPdf";

test("parseSplitRanges parses comma, newline and semicolon ranges", () => {
  const parsed = parseSplitRanges("1-3, 5; 7\n9-10", 10);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.ranges, [
    { start: 1, end: 3 },
    { start: 5, end: 5 },
    { start: 7, end: 7 },
    { start: 9, end: 10 },
  ]);
});

test("parseSplitRanges validates empty, syntax, zero, bounds, reversed and overlap", () => {
  const empty = parseSplitRanges(" , ", 5);
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.match(empty.error, /at least one range/i);

  const syntax = parseSplitRanges("1-3, abc", 5);
  assert.equal(syntax.ok, false);
  if (!syntax.ok) assert.match(syntax.error, /not a valid range/i);

  const zero = parseSplitRanges("0-2", 5);
  assert.equal(zero.ok, false);
  if (!zero.ok) assert.match(zero.error, /start at 1/i);

  const bounds = parseSplitRanges("1-8", 5);
  assert.equal(bounds.ok, false);
  if (!bounds.ok) assert.match(bounds.error, /out of bounds/i);

  const reversed = parseSplitRanges("4-2", 5);
  assert.equal(reversed.ok, false);
  if (!reversed.ok) assert.match(reversed.error, /reversed/i);

  const overlap = parseSplitRanges("1-3, 3-5", 6);
  assert.equal(overlap.ok, false);
  if (!overlap.ok) assert.match(overlap.error, /page 3 appears in more than one range/i);
});

test("buildSplitPlan creates custom range files and page assignments", () => {
  const result = buildSplitPlan({
    mode: "custom",
    pageCount: 6,
    fileName: "Quarterly Report.pdf",
    customRanges: "1-2, 4, 5-6",
    pagesPerFile: "2",
    selectedPages: [],
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const { plan } = result;
  assert.equal(plan.groups.length, 3);
  assert.deepEqual(plan.groups[0].pages, [1, 2]);
  assert.deepEqual(plan.groups[1].pages, [4]);
  assert.deepEqual(plan.groups[2].pages, [5, 6]);
  assert.equal(plan.groups[0].defaultName, "Quarterly Report-pages-1-2");
  assert.equal(plan.groups[1].label, "4");
  assert.deepEqual(plan.pageGroups, [0, 0, null, 1, 2, 2]);
  assert.equal(plan.coveredPages, 5);
});

test("buildSplitPlan supports every N, every page and extract selected modes", () => {
  const chunks = buildSplitPlan({
    mode: "every-n",
    pageCount: 7,
    fileName: "doc.pdf",
    customRanges: "",
    pagesPerFile: "3",
    selectedPages: [],
  });
  assert.equal(chunks.ok, true);
  if (chunks.ok) {
    assert.deepEqual(
      chunks.plan.groups.map((group) => group.pages),
      [
        [1, 2, 3],
        [4, 5, 6],
        [7],
      ]
    );
    assert.deepEqual(chunks.plan.pageGroups, [0, 0, 0, 1, 1, 1, 2]);
  }

  const invalidChunk = buildSplitPlan({
    mode: "every-n",
    pageCount: 7,
    fileName: "doc.pdf",
    customRanges: "",
    pagesPerFile: "0",
    selectedPages: [],
  });
  assert.equal(invalidChunk.ok, false);

  const pages = buildSplitPlan({
    mode: "every-page",
    pageCount: 3,
    fileName: "doc.pdf",
    customRanges: "",
    pagesPerFile: "2",
    selectedPages: [],
  });
  assert.equal(pages.ok, true);
  if (pages.ok) {
    assert.equal(pages.plan.groups.length, 3);
    assert.equal(pages.plan.groups[0].defaultName, "doc-page-1");
    assert.equal(pages.plan.groups[2].defaultName, "doc-page-3");
  }

  const extract = buildSplitPlan({
    mode: "extract",
    pageCount: 8,
    fileName: "doc.pdf",
    customRanges: "",
    pagesPerFile: "2",
    selectedPages: [5, 1, 3, 3, 12],
  });
  assert.equal(extract.ok, true);
  if (extract.ok) {
    assert.equal(extract.plan.groups.length, 1);
    assert.deepEqual(extract.plan.groups[0].pages, [1, 3, 5]);
    assert.equal(extract.plan.groups[0].label, "1, 3, 5");
    assert.equal(extract.plan.groups[0].defaultName, "doc-selected-pages");
  }

  const emptyExtract = buildSplitPlan({
    mode: "extract",
    pageCount: 8,
    fileName: "doc.pdf",
    customRanges: "",
    pagesPerFile: "2",
    selectedPages: [],
  });
  assert.equal(emptyExtract.ok, false);
  if (!emptyExtract.ok) assert.equal(emptyExtract.code, "selection");
});

test("toggleRangeCut adds and removes cuts and keeps ranges in sync", () => {
  const initial = [{ start: 1, end: 6 }];
  assert.equal(getCutState(initial, 3, 6), "inactive");
  const split = toggleRangeCut(initial, 3, 6);
  assert.deepEqual(split, [
    { start: 1, end: 3 },
    { start: 4, end: 6 },
  ]);
  assert.equal(serializeRanges(split), "1-3, 4-6");
  assert.equal(getCutState(split, 3, 6), "active");

  const merged = toggleRangeCut(split, 3, 6);
  assert.deepEqual(merged, [{ start: 1, end: 6 }]);

  const gapped = [
    { start: 1, end: 2 },
    { start: 5, end: 6 },
  ];
  assert.equal(getCutState(gapped, 2, 6), "disabled");
  assert.deepEqual(toggleRangeCut(gapped, 2, 6), gapped);
});

test("formatting and filename helpers sanitize safely", () => {
  assert.equal(formatPageList([5, 1, 2, 3, 7]), "1-3, 5, 7");
  assert.equal(parsePagesPerFile(" 02 "), 2);
  assert.equal(parsePagesPerFile("2.5"), null);
  assert.equal(parsePagesPerFile("0"), null);
  assert.equal(splitBaseName("My: report?.PDF"), "My- report-");
  assert.equal(sanitizePdfBaseName("  ", "fallback"), "fallback");
  assert.deepEqual(uniquePdfFileNames(["same", "same", "other.pdf"]), [
    "same.pdf",
    "same-2.pdf",
    "other.pdf",
  ]);
  assert.deepEqual(uniquePdfFileNames(["a", "a-2", "a", "A"]), [
    "a.pdf",
    "a-2.pdf",
    "a-3.pdf",
    "A-4.pdf",
  ]);
});

test("describePdfError maps encrypted, corrupt, empty and memory failures", () => {
  assert.match(
    describePdfError(new Error("Input document is encrypted")),
    /password-protected|encrypted/i
  );
  assert.match(
    describePdfError(new Error("InvalidPDFException: bad header")),
    /not a valid PDF/i
  );
  assert.match(describePdfError(new Error("The PDF file is empty.")), /empty/i);
  assert.match(describePdfError(new Error("Out of memory")), /too large/i);
});
