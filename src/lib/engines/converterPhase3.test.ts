import test from "node:test";
import assert from "node:assert/strict";
import { CONVERTERS_PHASE3 } from "./converterPhase3";

test("phase 22 specialized converters produce sample results", () => {
  assert.equal(Object.keys(CONVERTERS_PHASE3).length, 3);
  for (const [slug, definition] of Object.entries(CONVERTERS_PHASE3)) {
    assert.ok(definition.compute(definition.sample).trim(), `${slug} returned empty output`);
  }
});

test("grams to cups uses ingredient-specific estimates", () => {
  const flour = CONVERTERS_PHASE3["grams-to-cups"].compute({
    grams: "120",
    ingredient: "all-purpose-flour",
  });
  const sugar = CONVERTERS_PHASE3["grams-to-cups"].compute({
    grams: "200",
    ingredient: "granulated-sugar",
  });
  assert.match(flour, /1 US cup/);
  assert.match(sugar, /1 US cup/);
  assert.throws(
    () => CONVERTERS_PHASE3["grams-to-cups"].compute({ grams: "-1", ingredient: "water" }),
    /zero or greater/
  );
  assert.throws(
    () => CONVERTERS_PHASE3["grams-to-cups"].compute({ grams: "12", ingredient: "unknown" }),
    /supported ingredient/
  );
});

test("HSL to RGB handles primary colours and rejects out-of-range channels", () => {
  const green = CONVERTERS_PHASE3["hsl-to-rgb"].compute({
    hue: "120",
    saturation: "100",
    lightness: "50",
  });
  assert.match(green, /rgb\(0, 255, 0\)/);
  const red = CONVERTERS_PHASE3["hsl-to-rgb"].compute({
    hue: "360",
    saturation: "100",
    lightness: "50",
  });
  assert.match(red, /rgb\(255, 0, 0\)/);
  assert.throws(
    () => CONVERTERS_PHASE3["hsl-to-rgb"].compute({ hue: "0", saturation: "101", lightness: "50" }),
    /between 0 and 100/
  );
});

test("lakh to million uses Indian and international number scales", () => {
  const result = CONVERTERS_PHASE3["lakh-to-million"].compute({ value: "100" });
  assert.match(result, /100 lakh = 10 million/);
  assert.match(result, /1 crore/);
  assert.throws(
    () => CONVERTERS_PHASE3["lakh-to-million"].compute({ value: "not a number" }),
    /must be a number/
  );
});
