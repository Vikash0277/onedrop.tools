import test from "node:test";
import assert from "node:assert/strict";
import { UNIT_PAIRS, convertUnitPair, convertUnitPairValue, getUnitPair, unitPairFormula } from "./unitPairs";

test("unit pair registry has the phase 13 conversions", () => {
  assert.equal(Object.keys(UNIT_PAIRS).length, 121);
  assert.equal(UNIT_PAIRS["km-to-m"].title, "km to M");
});

test("length, weight and volume pairs convert", () => {
  assert.equal(convertUnitPair("km-to-m", "1"), "1,000");
  assert.equal(convertUnitPair("m-to-feet", "1"), "3.28084");
  assert.equal(convertUnitPair("kg-to-g", "2.5"), "2,500");
  assert.equal(convertUnitPair("cups-to-ml", "1"), "236.588237");
  assert.throws(() => convertUnitPair("km-to-m", ""), /Enter a value/);
  assert.throws(() => convertUnitPair("km-to-m", "abc"), /valid number/);
});

test("time, data, speed and temperature pairs convert", () => {
  assert.equal(convertUnitPair("hours-to-minutes", "2"), "120");
  assert.equal(convertUnitPair("kb-to-mb", "1500"), "1.5");
  assert.equal(convertUnitPair("celsius-to-kelvin", "0"), "273.15");
  assert.throws(() => convertUnitPair("celsius-to-kelvin", "-273.16"), /absolute zero/);
  const pair = getUnitPair("kmh-to-mph");
  assert.ok(Math.abs(convertUnitPairValue(pair, 100) - 62.1371) < 0.001);
  assert.match(unitPairFormula("km-to-m"), /1 Kilometres/);
});

test("phase 20 and 21 unit pairs convert", () => {
  assert.equal(convertUnitPair("acres-to-hectares", "1"), "0.404686");
  assert.equal(convertUnitPair("cm-to-m", "250"), "2.5");
  assert.equal(convertUnitPair("feet-to-miles", "5280"), "1");
  assert.equal(convertUnitPair("cups-to-gallons", "16"), "1");
  assert.equal(convertUnitPair("gallons-to-pints", "1"), "8");
  assert.equal(convertUnitPair("days-to-weeks", "14"), "2");
  assert.equal(convertUnitPair("fahrenheit-to-kelvin", "32"), "273.15");
  assert.equal(convertUnitPair("g-to-kg", "1500"), "1.5");
  assert.equal(convertUnitPair("gb-to-tb", "2500"), "2.5");
  assert.match(unitPairFormula("fahrenheit-to-kelvin"), /273\.15/);
});

test("phase 22 unit pairs use correct area, time, data and speed factors", () => {
  assert.equal(convertUnitPair("hectares-to-acres", "1"), "2.471054");
  assert.equal(convertUnitPair("hectares-to-sq-ft", "1"), "107,639.104167");
  assert.equal(convertUnitPair("hours-to-days", "24"), "1");
  assert.equal(convertUnitPair("hours-to-weeks", "168"), "1");
  assert.equal(convertUnitPair("inches-to-feet", "12"), "1");
  assert.equal(convertUnitPair("inches-to-miles", "63360"), "1");
  assert.equal(convertUnitPair("kb-to-gb", "1000000"), "1");
  assert.equal(convertUnitPair("kg-to-oz", "1"), "35.273962");
  assert.equal(convertUnitPair("kmh-to-knots", "100"), "53.99568");
  assert.equal(convertUnitPair("knots-to-kmh", "1"), "1.852");
  assert.equal(convertUnitPair("liters-to-cups", "1"), "4.226753");
  assert.equal(convertUnitPair("liters-to-pints", "1"), "2.113376");
});

test("Kelvin conversions apply the correct offsets and formulas", () => {
  assert.equal(convertUnitPair("kelvin-to-celsius", "273.15"), "0");
  assert.equal(convertUnitPair("kelvin-to-fahrenheit", "273.15"), "32");
  assert.equal(convertUnitPair("kelvin-to-fahrenheit", "373.15"), "212");
  assert.throws(() => convertUnitPair("kelvin-to-celsius", "-0.01"), /absolute zero/);
  assert.match(unitPairFormula("kelvin-to-fahrenheit"), /273\.15/);
});

test("phases 23 to 25 unit pairs convert with standard references", () => {
  assert.equal(convertUnitPair("m-to-cm", "1"), "100");
  assert.equal(convertUnitPair("m-to-inches", "1"), "39.370079");
  assert.equal(convertUnitPair("m-to-miles", "1609.344"), "1");
  assert.equal(convertUnitPair("mb-to-kb", "1"), "1,000");
  assert.equal(convertUnitPair("miles-to-inches", "1"), "63,360");
  assert.equal(convertUnitPair("minutes-to-hours", "60"), "1");
  assert.equal(convertUnitPair("ml-to-cups", "236.5882365"), "1");
  assert.equal(convertUnitPair("mph-to-kmh", "60"), "96.56064");
  assert.equal(convertUnitPair("oz-to-lbs", "16"), "1");
  assert.equal(convertUnitPair("pints-to-gallons", "8"), "1");
  assert.equal(convertUnitPair("seconds-to-minutes", "60"), "1");
  assert.equal(convertUnitPair("sq-yards-to-sq-ft", "1"), "9");
  assert.equal(convertUnitPair("tablespoons-to-ml", "1"), "14.786765");
  assert.equal(convertUnitPair("tb-to-gb", "1"), "1,000");
  assert.equal(convertUnitPair("tonnes-to-kg", "1"), "1,000");
  assert.equal(convertUnitPair("weeks-to-days", "1"), "7");
  assert.equal(convertUnitPair("weeks-to-seconds", "1"), "604,800");
});
