import test from "node:test";
import assert from "node:assert/strict";
import { CONVERTERS_PHASE4, numberToIndianWords } from "./converterPhase4";

test("phase 23 and 24 specialized converters return sample results", () => {
  assert.equal(Object.keys(CONVERTERS_PHASE4).length, 9);
  for (const [slug, definition] of Object.entries(CONVERTERS_PHASE4)) {
    assert.ok(definition.compute(definition.sample).trim(), `${slug} returned empty output`);
  }
});

test("Indian number words use lakh and crore groups and validate input", () => {
  assert.equal(numberToIndianWords("12345678"), "One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight");
  assert.equal(numberToIndianWords("100000"), "One Lakh");
  assert.equal(numberToIndianWords("0.05"), "Zero Point Zero Five");
  assert.equal(numberToIndianWords("-42"), "Minus Forty-Two");
  assert.equal(numberToIndianWords("-0.5"), "Minus Zero Point Five");
  assert.equal(numberToIndianWords("00000000000000000000042"), "Forty-Two");
  assert.throws(() => numberToIndianWords("1,23,456"), /without grouping commas/);
  assert.throws(() => numberToIndianWords("10000000000000000000"), /smaller than 100 shankh/);
  assert.throws(() => numberToIndianWords("1.1234567890123456789"), /18 decimal places/);
});

test("paper size converter reports portrait, landscape, and inch sizes", () => {
  const a4 = CONVERTERS_PHASE4["paper-size-converter"].compute({
    size: "A4",
    orientation: "portrait",
    unit: "mm",
  });
  assert.match(a4, /A4 portrait: 210 × 297 mm/);
  const landscape = CONVERTERS_PHASE4["paper-size-converter"].compute({
    size: "A4",
    orientation: "landscape",
    unit: "in",
  });
  assert.match(landscape, /A4 landscape: 11\.6929 × 8\.26772 in/);
});

test("power and pressure converters validate unit selection and calculate", () => {
  assert.match(
    CONVERTERS_PHASE4["power-converter"].compute({ value: "1", from: "kilowatt", to: "watt" }),
    /1,000 Watts/
  );
  assert.match(
    CONVERTERS_PHASE4["pressure-converter"].compute({ value: "1", from: "atm", to: "kpa" }),
    /101\.325 Kilopascals/
  );
  assert.throws(
    () => CONVERTERS_PHASE4["pressure-converter"].compute({ value: "1", from: "invalid", to: "kpa" }),
    /supported units/
  );
});

test("RGB converters handle primary colours and reject invalid channels", () => {
  const black = CONVERTERS_PHASE4["rgb-to-cmyk"].compute({ red: "0", green: "0", blue: "0" });
  assert.match(black, /CMYK: 0%, 0%, 0%, 100%/);
  const red = CONVERTERS_PHASE4["rgb-to-hsl"].compute({ red: "255", green: "0", blue: "0" });
  assert.match(red, /HSL: 0°, 100%, 50%/);
  assert.throws(
    () => CONVERTERS_PHASE4["rgb-to-hsl"].compute({ red: "256", green: "0", blue: "0" }),
    /whole numbers from 0 to 255/
  );
  assert.throws(
    () => CONVERTERS_PHASE4["rgb-to-hsl"].compute({ red: "12.5", green: "0", blue: "0" }),
    /whole numbers from 0 to 255/
  );
});

test("PPI, ring-size, and screen-size calculators validate dimensions", () => {
  assert.match(
    CONVERTERS_PHASE4["ppi-calculator"].compute({ width: "1920", height: "1080", diagonal: "24" }),
    /91\.7878 PPI/
  );
  assert.throws(
    () => CONVERTERS_PHASE4["ppi-calculator"].compute({ width: "1920.5", height: "1080", diagonal: "24" }),
    /whole numbers/
  );
  assert.match(
    CONVERTERS_PHASE4["ring-size-converter"].compute({ diameter: "17.35" }),
    /US 7 · UK N/
  );
  assert.throws(
    () => CONVERTERS_PHASE4["ring-size-converter"].compute({ diameter: "10" }),
    /Enter a diameter/
  );
  assert.match(
    CONVERTERS_PHASE4["screen-size-converter"].compute({ diagonal: "24", ratioWidth: "16", ratioHeight: "9" }),
    /20\.9178 × 11\.7663 inches/
  );
});
