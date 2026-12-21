import test from "node:test";
import assert from "node:assert/strict";
import {
  colorEngine,
  colorInspectionToJson,
  hexToRgb,
  inspectColor,
  normalizeHex,
  rgbToHsl,
  validateColorInput,
} from "./color";
import { EngineError } from "./runtime";

const ctx = { signal: new AbortController().signal };

test("normalizeHex accepts 3 and 6 digit values", () => {
  assert.equal(normalizeHex("2563EB"), "#2563eb");
  assert.equal(normalizeHex("#abc"), "#aabbcc");
  assert.equal(normalizeHex("not-a-color"), null);
});

test("converts hex to rgb and hsl", () => {
  assert.deepEqual(hexToRgb("#2563eb"), { r: 37, g: 99, b: 235 });
  assert.deepEqual(rgbToHsl(255, 0, 0), { h: 0, s: 100, l: 50 });
  assert.deepEqual(rgbToHsl(255, 255, 255), { h: 0, s: 0, l: 100 });
});

test("inspectColor returns formats and five tints and shades", () => {
  const inspection = inspectColor("#2563eb");
  assert.equal(inspection.hex, "#2563eb");
  assert.deepEqual(
    inspection.formats.map((format) => format.key),
    ["HEX", "RGB", "HSL"]
  );
  assert.equal(inspection.formats[1].value, "rgb(37, 99, 235)");
  assert.equal(inspection.strip.length, 5);
  assert.equal(inspection.strip[2], "#2563eb");
});

test("inspectColor falls back to the default color", () => {
  assert.equal(inspectColor("#12").hex, "#2563eb");
});

test("validateColorInput reports missing and invalid colors", () => {
  assert.equal(validateColorInput({ text: "" })[0].code, "missing-color");
  assert.equal(validateColorInput({ text: "#12" })[0].code, "invalid-hex");
  assert.deepEqual(validateColorInput({ text: "  #abcdef " }), []);
});

test("colorEngine returns text outputs and palette JSON", async () => {
  const result = await colorEngine.run({ text: "#2563eb" }, {}, ctx);
  const json = result.outputs.find((output) => output.id === "json");
  assert.ok(json?.text);
  const parsed = JSON.parse(json.text);
  assert.equal(parsed.hex, "#2563eb");
  assert.equal(parsed.rgb, "rgb(37, 99, 235)");
  assert.equal(parsed.hsl, "hsl(221, 83%, 53%)");
  assert.deepEqual(parsed.shades, inspectColor("#2563eb").strip);

  await assert.rejects(
    () => colorEngine.run({ text: "oops" }, {}, ctx),
    EngineError
  );
});

test("colorInspectionToJson is deterministic", () => {
  const json = colorInspectionToJson(inspectColor("#2563eb"));
  assert.equal(JSON.parse(json).hex, "#2563eb");
});
