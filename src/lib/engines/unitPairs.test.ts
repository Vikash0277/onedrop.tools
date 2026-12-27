import test from "node:test";
import assert from "node:assert/strict";
import { UNIT_PAIRS, convertUnitPair, convertUnitPairValue, getUnitPair, unitPairFormula } from "./unitPairs";

test("unit pair registry has the phase 13 conversions", () => {
  assert.equal(Object.keys(UNIT_PAIRS).length, 25);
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
  const pair = getUnitPair("kmh-to-mph");
  assert.ok(Math.abs(convertUnitPairValue(pair, 100) - 62.1371) < 0.001);
  assert.match(unitPairFormula("km-to-m"), /1 Kilometres/);
});
