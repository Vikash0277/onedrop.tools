import test from "node:test";
import assert from "node:assert/strict";
import { CALCULATORS_PHASE2, getCalculatorDefinition } from "./mathPhase2";

function run(slug: string, overrides: Record<string, string> = {}): string {
  const def = getCalculatorDefinition(slug);
  return def.compute({ ...def.sample, ...overrides });
}

test("all phase 15 calculators produce output from samples", () => {
  assert.equal(Object.keys(CALCULATORS_PHASE2).length, 16);
  for (const def of Object.values(CALCULATORS_PHASE2)) {
    assert.ok(def.compute(def.sample).length > 0, `${def.slug} returned empty output`);
  }
});

test("geometry calculators", () => {
  assert.match(run("rectangle-area-calculator"), /Area: 96/);
  assert.match(run("rectangle-area-calculator"), /Perimeter: 40/);
  assert.match(run("triangle-area-calculator"), /Area = ½ × base × height = 30/);
  assert.match(run("sphere-volume-calculator"), /Volume: 523\.599/);
  assert.match(run("cylinder-volume-calculator"), /Volume: 502\.655/);
  assert.match(run("cone-volume-calculator"), /Volume: 150\.796/);
});

test("coordinate, slope and distance calculators", () => {
  const slope = run("slope-calculator");
  assert.match(slope, /Slope \(m\): 2/);
  assert.match(slope, /y = 2x/);
  assert.match(run("distance-calculator"), /= 5/);
  assert.match(run("midpoint-calculator"), /Midpoint = \(5, 7\)/);
  assert.match(run("slope-calculator", { x1: "2", x2: "2" }), /undefined/);
});

test("number and programming calculators", () => {
  const pick = run("random-number-picker");
  const n = Number(pick.split(": ").pop());
  assert.ok(Number.isInteger(n) && n >= 1 && n <= 100);
  assert.match(run("sig-fig-calculator"), /12,350/);
  const sci = run("scientific-notation-converter");
  assert.match(sci, /Scientific notation: 4\.5e-5/);
  const bin = run("binary-calculator");
  assert.match(bin, /Base 2 result: 10000/);
  assert.match(bin, /Decimal: 16/);
  const hex = run("hex-calculator");
  assert.match(hex, /Base 16 result: 49/);
  assert.match(hex, /Decimal: 73/);
  assert.throws(() => run("binary-calculator", { expression: "102 + 1" }), /only 0 and 1/);
  assert.throws(() => run("binary-calculator", { expression: "10 / 0" }), /zero/);
});

test("electrical calculators", () => {
  const ohm = run("ohms-law-calculator");
  assert.match(ohm, /Voltage: 12 V/);
  assert.match(ohm, /Current: 2 A/);
  assert.match(ohm, /Resistance: 6 Ω/);
  assert.match(ohm, /Power: 24 W/);
  const resistor = run("resistor-color-code-calculator");
  assert.match(resistor, /Resistance: 1 kΩ/);
  assert.match(resistor, /Tolerance: ±5%/);
  assert.match(run("voltage-drop-calculator"), /Voltage drop: 5 V/);
  assert.throws(() => run("ohms-law-calculator", { voltage: "12", current: "", resistance: "" }), /any two/);
});
