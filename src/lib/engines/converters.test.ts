import test from "node:test";
import assert from "node:assert/strict";
import {
  convertUnit,
  decimalToFraction,
  fractionToDecimal,
  numberToRoman,
  numberToWords,
  romanToNumber,
  simplifyAspectRatio,
} from "./converters";
import {
  contrastRatio,
  convertColor,
  generatePalette,
  parseRgbInput,
  rgbToHex,
} from "./colorTools";

test("unit conversions cover length, weight, area, volume and data", () => {
  assert.ok(Math.abs(convertUnit("length", 1, "km", "m") - 1000) < 1e-9);
  assert.ok(Math.abs(convertUnit("length", 12, "in", "cm") - 30.48) < 1e-9);
  assert.ok(Math.abs(convertUnit("weight", 1, "kg", "lb") - 2.2046226218) < 1e-6);
  assert.ok(Math.abs(convertUnit("area", 1, "acre", "ft2") - 43560) < 0.01);
  assert.ok(Math.abs(convertUnit("volume", 1, "gal", "l") - 3.785411784) < 1e-9);
  assert.ok(Math.abs(convertUnit("data", 1, "gb", "mb") - 1000) < 1e-9);
  assert.ok(Math.abs(convertUnit("data", 1, "mib", "kib") - 1024) < 1e-9);
});

test("temperature conversion handles Celsius, Fahrenheit and Kelvin", () => {
  assert.equal(convertUnit("temperature", 100, "c", "f"), 212);
  assert.ok(Math.abs(convertUnit("temperature", 32, "f", "c")) < 1e-9);
  assert.ok(Math.abs(convertUnit("temperature", 0, "c", "k") - 273.15) < 1e-9);
  assert.throws(() => convertUnit("length", Number.NaN, "m", "km"), /valid number/);
});

test("number to words handles large values, negatives and decimals", () => {
  assert.equal(numberToWords(0), "Zero");
  assert.equal(numberToWords(21), "Twenty-One");
  assert.equal(numberToWords(12500), "Twelve Thousand Five Hundred");
  assert.equal(
    numberToWords(1234567),
    "One Million Two Hundred Thirty-Four Thousand Five Hundred Sixty-Seven"
  );
  assert.equal(numberToWords(-45), "Minus Forty-Five");
  assert.equal(numberToWords(3.14), "Three Point One Four");
});

test("roman numeral conversion validates both directions", () => {
  assert.equal(numberToRoman(2026), "MMXXVI");
  assert.equal(numberToRoman(9), "IX");
  assert.equal(romanToNumber("MMXXVI"), 2026);
  assert.equal(romanToNumber("xiv"), 14);
  assert.throws(() => numberToRoman(0), /between 1 and 3999/);
  assert.throws(() => romanToNumber("IIII"), /valid Roman/);
});

test("decimal and fraction conversions produce reduced results", () => {
  assert.deepEqual(decimalToFraction("0.75"), {
    numerator: 3,
    denominator: 4,
    mixed: "3/4",
    decimal: 0.75,
  });
  assert.equal(decimalToFraction("1.25").mixed, "1 1/4");
  assert.equal(decimalToFraction("-0.5").numerator, -1);
  assert.equal(decimalToFraction("0.3333333333", 10).numerator, 1);
  assert.equal(decimalToFraction("0.3333333333", 10).denominator, 3);

  const report = fractionToDecimal("1 1/2");
  assert.equal(report.decimal, 1.5);
  assert.equal(report.percent, "150%");
  assert.equal(fractionToDecimal("6/8").mixed, "3/4");
  assert.throws(() => fractionToDecimal("3/0"), /cannot be zero/);
});

test("aspect ratio simplifies dimensions", () => {
  assert.equal(simplifyAspectRatio(1920, 1080).ratio, "16:9");
  assert.equal(simplifyAspectRatio(1920, 1080).decimal, 1.7778);
  assert.throws(() => simplifyAspectRatio(0, 10), /positive/);
});

test("color conversion parses hex, rgb, hsl and cmyk", () => {
  assert.equal(rgbToHex(255, 87, 51), "#ff5733");
  assert.deepEqual(parseRgbInput("rgb(255, 87, 51)"), { r: 255, g: 87, b: 51 });
  const fromHex = convertColor("#ff5733");
  assert.equal(fromHex.rgbText, "rgb(255, 87, 51)");
  assert.equal(fromHex.hslText, "hsl(11, 100%, 60%)");
  assert.equal(fromHex.cmykText, "cmyk(0%, 66%, 80%, 0%)");
  const fromRgb = convertColor("rgb(255, 87, 51)");
  assert.equal(fromRgb.hex, "#ff5733");
  const fromHsl = convertColor("hsl(11, 100%, 60%)");
  assert.equal(fromHsl.hex, "#ff5833");
  const fromCmyk = convertColor("cmyk(0%, 66%, 80%, 0%)");
  assert.equal(fromCmyk.hex, "#ff5733");
  assert.throws(() => convertColor("not-a-color"), /Use HEX/);
});

test("contrast ratio grades WCAG thresholds", () => {
  const blackOnWhite = contrastRatio("#000000", "#ffffff");
  assert.equal(blackOnWhite.ratio, 21);
  assert.equal(blackOnWhite.aaaNormal, true);
  const lowContrast = contrastRatio("#777777", "#888888");
  assert.equal(lowContrast.aaNormal, false);
  assert.throws(() => contrastRatio("zzzzzz", "#ffffff"), /valid foreground/);
});

test("palette generation returns deterministic unique colours", () => {
  const analogous = generatePalette("#2563eb", "analogous");
  assert.equal(analogous.length, 5);
  assert.equal(analogous[2].hex, "#2563eb");
  assert.equal(new Set(analogous.map((swatch) => swatch.hex)).size, 5);
  const monochrome = generatePalette("#2563eb", "monochrome");
  assert.equal(monochrome[2].hex, "#2563eb");
  assert.notEqual(monochrome[0].hex, monochrome[4].hex);
  assert.throws(() => generatePalette("nope"), /valid HEX/);
});
