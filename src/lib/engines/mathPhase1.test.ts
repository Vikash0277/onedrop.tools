import test from "node:test";
import assert from "node:assert/strict";
import { CALCULATORS_PHASE1, getCalculatorDefinition } from "./mathPhase1";

function run(slug: string, overrides: Record<string, string> = {}): string {
  const def = getCalculatorDefinition(slug);
  return def.compute({ ...def.sample, ...overrides });
}

test("all phase 14 calculators produce output from samples", () => {
  assert.equal(Object.keys(CALCULATORS_PHASE1).length, 25);
  for (const def of Object.values(CALCULATORS_PHASE1)) {
    const output = def.compute(def.sample);
    assert.ok(output.length > 0, `${def.slug} returned empty output`);
  }
});

test("percentage and statistics calculators", () => {
  assert.match(run("percentage-difference-calculator"), /22\.2222/);
  assert.match(run("percentage-increase-calculator"), /25%/);
  assert.match(run("percentage-decrease-calculator"), /20%/);
  const mean = run("mean-median-mode-calculator");
  assert.match(mean, /Mean: 18/);
  assert.match(mean, /Median: 15\.5/);
  assert.match(run("mean-median-mode-calculator", { numbers: "1 1 2" }), /Mode: 1/);
  assert.match(run("variance-calculator"), /Population variance: 4/);
  assert.match(run("variance-calculator"), /Sample variance: 4\.57143/);
});

test("algebra and number calculators", () => {
  assert.match(run("proportion-calculator"), /x = 12/);
  assert.match(run("mixed-number-calculator"), /Improper fraction: 11\/4/);
  assert.match(run("exponent-calculator"), /1,024/);
  assert.match(run("square-root-calculator"), /12/);
  assert.match(run("cube-root-calculator"), /3/);
  assert.match(run("log-calculator"), /3/);
  assert.match(run("factorial-calculator"), /3628800/);
  assert.match(run("prime-factorization-calculator"), /2\^3 × 3\^2 × 5/);
  assert.match(run("gcd-calculator"), /= 12/);
  assert.match(run("lcm-calculator"), /= 36/);
  assert.match(run("linear-equation-solver"), /x = 6/);
  const system = run("system-of-equations-solver");
  assert.match(system, /x = 2/);
  assert.match(system, /y = 1/);
  assert.match(run("system-of-equations-solver", { a1: "1", b1: "1", c1: "1", a2: "2", b2: "2", c2: "2" }), /Infinitely many/);
  assert.match(run("system-of-equations-solver", { a1: "1", b1: "1", c1: "1", a2: "1", b2: "1", c2: "2" }), /No solution/);
});

test("combinatorics, probability and geometry calculators", () => {
  assert.match(run("permutation-calculator"), /60/);
  assert.match(run("combination-calculator"), /10/);
  const prob = run("probability-calculator");
  assert.match(prob, /1\/6/);
  assert.match(prob, /16\.6667%/);
  assert.match(run("determinant-calculator"), /-2/);
  const vec = run("vector-calculator");
  assert.match(vec, /\|A\| = 5/);
  assert.match(vec, /Dot product A·B = 11/);
  assert.match(vec, /Cross product A×B = \(0, 0, 2\)/);
  const tri = run("triangle-calculator");
  assert.match(tri, /Area: 6/);
  assert.match(tri, /right triangle/);
  assert.match(run("pythagorean-theorem-calculator"), /Hypotenuse c = 5/);
  assert.match(run("circle-calculator"), /Area: 153\.938/);
});

test("invalid inputs raise clear inline errors", () => {
  assert.throws(() => getCalculatorDefinition("square-root-calculator").compute({ value: "-4" }), /non-negative/);
  assert.throws(() => getCalculatorDefinition("triangle-calculator").compute({ a: "1", b: "1", c: "5" }), /cannot form/);
  assert.throws(() => getCalculatorDefinition("factorial-calculator").compute({ n: "1.5" }), /non-negative integer/);
  assert.throws(() => getCalculatorDefinition("probability-calculator").compute({ favorable: "7", total: "6" }), /between 0/);
  assert.throws(() => getCalculatorDefinition("linear-equation-solver").compute({ a: "0", b: "2", c: "3" }), /cannot be zero/);
});
