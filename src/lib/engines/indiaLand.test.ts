import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCarpetVsBuiltUp,
  convertLandArea,
  convertBighaToSqFt,
  getAllLandUnits,
} from "./indiaLand";

test("converts square metres to square feet", () => {
  const result = convertLandArea(10, "sq-m", "sq-ft");
  assert.equal(result.value, 107.639);
  assert.equal(result.toUnit, "Square Feet (sq ft)");
});

test("uses a custom land-unit factor", () => {
  const result = convertLandArea(2, "bigha", "sq-ft", 27225);
  assert.equal(result.value, 54450);
  assert.equal(result.isEstimate, true);
});

test("rejects invalid and unknown land conversions", () => {
  assert.throws(() => convertLandArea(-1, "sq-m", "sq-ft"), /non-negative/);
  assert.throws(() => convertLandArea(1, "bigha", "sq-ft", 0), /greater than zero/);
  assert.throws(() => convertLandArea(1, "missing", "sq-ft"), /Unknown land unit/);
});

test("uses state-specific bigha factors", () => {
  const punjab = convertBighaToSqFt(1, "punjab");
  const up = convertBighaToSqFt(1, "uttar-pradesh");
  assert.equal(punjab.value, 21780);
  assert.equal(up.value, 27225);
});

test("calculates carpet and super built-up areas symmetrically", () => {
  const carpetToSbu = calculateCarpetVsBuiltUp(1000, "carpet-to-sbu", 25);
  const sbuToCarpet = calculateCarpetVsBuiltUp(1250, "sbu-to-carpet", 25);
  assert.equal(carpetToSbu.superBuiltUp, 1250);
  assert.equal(sbuToCarpet.carpetArea, 1000);
});

test("exports the Indian land unit table", () => {
  assert.ok(getAllLandUnits().some((unit) => unit.id === "bigha"));
  assert.ok(getAllLandUnits().some((unit) => unit.id === "aankadam"));
});
