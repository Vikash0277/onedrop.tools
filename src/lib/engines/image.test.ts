import test from "node:test";
import assert from "node:assert/strict";
import {
  imageCompressEngine,
  resolveOutputMime,
  validateImageCompressInput,
} from "./image";

test("resolveOutputMime respects explicit format and auto fallback", () => {
  assert.equal(
    resolveOutputMime({ type: "image/png" }, "image/jpeg"),
    "image/jpeg"
  );
  assert.equal(resolveOutputMime({ type: "image/png" }, "auto"), "image/png");
  assert.equal(
    resolveOutputMime({ type: "application/octet-stream" }, "auto"),
    "image/jpeg"
  );
});

test("validateImageCompressInput requires files and valid options", () => {
  const issues = validateImageCompressInput(
    {},
    { format: "image/webp", quality: 0.7, background: "#ffffff" }
  );
  assert.equal(issues[0].code, "no-files");

  const bad = validateImageCompressInput(
    {},
    {
      format: "image/gif" as "image/webp",
      quality: 2,
      maxWidth: 0,
      background: "#ffffff",
    }
  );
  assert.deepEqual(
    bad.map((issue) => issue.code),
    ["no-files", "invalid-format", "invalid-quality", "invalid-max-width"]
  );
});

test("imageCompressEngine default options are sensible", () => {
  assert.deepEqual(imageCompressEngine.defaultOptions, {
    format: "image/webp",
    quality: 0.7,
    background: "#ffffff",
  });
});
