import test from "node:test";
import assert from "node:assert/strict";
import { CONVERTERS_PHASE2 } from "./converterPhase2";

test("phase 20 and 21 converter calculators produce output from samples", () => {
  for (const [slug, def] of Object.entries(CONVERTERS_PHASE2)) {
    const output = def.compute(def.sample);
    assert.ok(output.trim().length > 0, `${slug} returned empty output`);
  }
});

test("angle, frequency and energy converters use standard factors", () => {
  const angle = CONVERTERS_PHASE2["angle-converter"].compute({ value: "180", from: "deg", to: "rad" });
  assert.match(angle, /3\.14159/);
  const freq = CONVERTERS_PHASE2["frequency-converter"].compute({ value: "2", from: "ghz", to: "mhz" });
  assert.match(freq, /2,000/);
  const energy = CONVERTERS_PHASE2["energy-converter"].compute({ value: "1", from: "kwh", to: "j" });
  assert.match(energy, /3,600,000/);
});

test("cmyk to rgb and crore to billion calculations", () => {
  const rgb = CONVERTERS_PHASE2["cmyk-to-rgb"].compute({ c: "0", m: "100", y: "100", k: "0" });
  assert.match(rgb, /rgb\(255, 0, 0\)/);
  const crore = CONVERTERS_PHASE2["crore-to-billion"].compute({ value: "100" });
  assert.match(crore, /1 billion/);
});

test("bandwidth and download time calculators validate inputs", () => {
  const bandwidth = CONVERTERS_PHASE2["bandwidth-calculator"].compute({
    size: "5",
    sizeUnit: "gb",
    time: "60",
    timeUnit: "s",
  });
  assert.match(bandwidth, /666\.667 Mbps/);
  const download = CONVERTERS_PHASE2["file-download-time-calculator"].compute({
    size: "1.5",
    sizeUnit: "gb",
    speed: "100",
    speedUnit: "mbps",
  });
  assert.match(download, /2m 0s/);
  assert.match(download, /Total seconds: 120/);
  assert.throws(
    () => CONVERTERS_PHASE2["bandwidth-calculator"].compute({ size: "0", sizeUnit: "mb", time: "10", timeUnit: "s" }),
    /greater than zero/
  );
});

test("fuel consumption mutually converts km/L and mpg", () => {
  const out = CONVERTERS_PHASE2["fuel-consumption-converter"].compute({ value: "15", from: "kml", to: "mpgus" });
  assert.match(out, /35\.2822/);
});
