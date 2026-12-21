import test from "node:test";
import assert from "node:assert/strict";
import {
  RESERVED_SLUGS,
  assertValidToolSlugs,
  validateToolSlugs,
} from "./slugRules";

test("accepts unique lowercase hyphenated slugs", () => {
  assert.deepEqual(validateToolSlugs(["merge-pdf", "json-formatter"]), []);
});

test("reports duplicate slugs once", () => {
  assert.deepEqual(validateToolSlugs(["merge-pdf", "merge-pdf"]), [
    { type: "duplicate", slug: "merge-pdf" },
  ]);
});

test("reports reserved route collisions", () => {
  assert.deepEqual(validateToolSlugs(["tools"]), [
    { type: "reserved", slug: "tools" },
  ]);
  assert.ok(RESERVED_SLUGS.includes("favorites"));
});

test("reports invalid slug formats", () => {
  assert.deepEqual(validateToolSlugs(["Merge_PDF"]), [
    { type: "invalid-format", slug: "Merge_PDF" },
  ]);
});

test("assertValidToolSlugs throws on collisions", () => {
  assert.throws(
    () => assertValidToolSlugs(["favicon.ico"]),
    /reserved route/
  );
});
