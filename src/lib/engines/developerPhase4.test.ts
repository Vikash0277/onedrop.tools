import test from "node:test";
import assert from "node:assert/strict";
import {
  BITWISE_CALCULATOR,
  asciiTableReference,
  cleanCsv,
  cssToolDefinition,
  generateBasicAuthHeader,
  generateCssTool,
  sanitizeHtmlForSelectorTesting,
  simulateColorVision,
} from "./developerPhase4";

test("ASCII reference formats control codes and rejects invalid ranges", () => {
  assert.equal(asciiTableReference("0-2"), "Dec  Hex  Oct  Character\n  0  00   000  NUL\n  1  01   001  SOH\n  2  02   002  STX");
  assert.match(asciiTableReference("126-127"), /DEL$/);
  assert.throws(() => asciiTableReference("128"), /0 to 127/);
  assert.throws(() => asciiTableReference("5-2"), /ascending range/);
});

test("Basic Auth encodes UTF-8 credentials and validates its username", () => {
  assert.equal(
    generateBasicAuthHeader("user", "päss"),
    `Authorization: Basic ${Buffer.from("user:päss", "utf8").toString("base64")}`
  );
  assert.throws(() => generateBasicAuthHeader("", "password"), /username/);
  assert.throws(() => generateBasicAuthHeader("user:name", "password"), /colon/);
});

test("bitwise calculator uses unsigned 32-bit display and signed shifts", () => {
  assert.match(BITWISE_CALCULATOR.compute({ left: "12", operation: "xor", right: "10" }), /Hex: 0x00000006/);
  assert.match(BITWISE_CALCULATOR.compute({ left: "0", operation: "not", right: "" }), /Unsigned decimal: 4294967295/);
  assert.match(BITWISE_CALCULATOR.compute({ left: "0x80000000", operation: "right-shift", right: "1" }), /Hex: 0xC0000000/);
  assert.throws(() => BITWISE_CALCULATOR.compute({ left: "1", operation: "left-shift", right: "32" }), /0 to 31/);
});

test("CSS presets generate valid output and reject unsafe input", () => {
  const slugs = [
    "css-button-generator",
    "css-clamp-generator",
    "css-clip-path-generator",
    "css-filter-generator",
    "css-keyframes-generator",
    "css-text-shadow-generator",
    "css-transform-generator",
    "css-triangle-generator",
    "css-unit-converter",
  ];
  for (const slug of slugs) {
    assert.ok(generateCssTool(slug, cssToolDefinition(slug).sample), `${slug} should generate output`);
  }
  assert.match(generateCssTool("css-clip-path-generator", { shape: "circle" }), /circle\(/);
  assert.match(generateCssTool("css-keyframes-generator", cssToolDefinition("css-keyframes-generator").sample), /\n  to/);
  assert.throws(
    () => generateCssTool("css-button-generator", { ...cssToolDefinition("css-button-generator").sample, background: "red; color: black" }),
    /hex colour or a CSS custom property/
  );
  assert.throws(
    () => generateCssTool("css-clamp-generator", { minSize: "30", maxSize: "20", minViewport: "320", maxViewport: "1440" }),
    /greater than minimum/
  );
});

test("color-vision simulation validates hex input and returns six-digit colours", () => {
  assert.equal(simulateColorVision("#f00", "achromatopsia"), "#7f7f7f");
  for (const type of ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const) {
    assert.match(simulateColorVision("#26a1de", type), /^#[0-9a-f]{6}$/);
  }
  assert.throws(() => simulateColorVision("not-a-colour", "protanopia"), /hex colour/);
});

test("CSV cleaner trims cells, skips blank rows and retains quoting", () => {
  assert.equal(cleanCsv(' name , note \n Ada ," hello, world " \n\n'), 'name,note\nAda,"hello, world"');
  assert.throws(() => cleanCsv(" \n\t"), /CSV text/);
});

test("selector HTML sanitization removes resource loads before parsing", () => {
  const input = '<main style="background:url(https://example.test/a.png)"><img src="https://example.test/b.png"><a href="https://example.test/page">Link</a><svg><image href="https://example.test/c.svg"></image></svg><style>@import "https://example.test/style.css";</style><link rel="stylesheet" href="https://example.test/x.css"></main>';
  const safe = sanitizeHtmlForSelectorTesting(input);
  assert.equal((safe.match(/https:\/\/example\.test/g) ?? []).length, 1);
  assert.match(safe, /<a href="https:\/\/example\.test\/page">Link<\/a>/);
});
