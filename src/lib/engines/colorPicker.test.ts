import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PICKER_COLOR,
  buildColorHarmonies,
  buildColorScale,
  buildPaletteExport,
  colorToParam,
  contrastRatio,
  contrastReport,
  getColorFormats,
  paletteToCssVariables,
  paletteToJson,
  paletteToTailwindConfig,
  parseColorInput,
  parseColorParam,
  pickerColorToCss,
  pickerColorToHex,
  randomPickerColor,
} from "../colorPicker";

test("parseColorInput parses HEX, RGB, HSL and named colours", () => {
  assert.equal(pickerColorToHex(parseColorInput("#2563eb")!), "#2563eb");
  assert.equal(pickerColorToHex(parseColorInput("#abc")!), "#aabbcc");
  assert.equal(pickerColorToHex(parseColorInput("  rgb(37 99 235)  ")!), "#2563eb");
  assert.equal(pickerColorToHex(parseColorInput("rgb(37, 99, 235)")!), "#2563eb");
  assert.equal(pickerColorToHex(parseColorInput("hsl(221 83% 53%)")!), "#2463eb");
  assert.equal(pickerColorToHex(parseColorInput("tomato")!), "#ff6347");
  assert.equal(pickerColorToHex(parseColorInput("RebeccaPurple")!), "#663399");
});

test("parseColorInput preserves alpha and rejects invalid input", () => {
  const fromHex = parseColorInput("#2563eb80");
  assert.ok(fromHex);
  assert.ok(Math.abs(fromHex.alpha - 0.5) < 0.01);
  assert.equal(pickerColorToHex(fromHex), "#2563eb80");

  const fromRgba = parseColorInput("rgba(37, 99, 235, 0.5)");
  assert.ok(fromRgba);
  assert.equal(fromRgba.alpha, 0.5);
  assert.equal(pickerColorToHex(fromRgba), "#2563eb80");

  assert.equal(parseColorInput(""), null);
  assert.equal(parseColorInput("   "), null);
  assert.equal(parseColorInput("not-a-colour"), null);
  assert.equal(parseColorInput("#12"), null);
  assert.equal(parseColorInput("rgb(12, 34)"), null);
});

test("parseColorInput keeps the previous hue for greys", () => {
  const grey = parseColorInput("#808080", 210);
  assert.ok(grey);
  assert.equal(grey.h, 210);
  assert.equal(grey.s, 0);
});

test("parseColorParam and colorToParam round trip URL values", () => {
  assert.equal(pickerColorToHex(parseColorParam("2563eb")!), "#2563eb");
  assert.equal(pickerColorToHex(parseColorParam("#2563eb80")!), "#2563eb80");
  assert.equal(pickerColorToHex(parseColorParam("tomato")!), "#ff6347");
  assert.equal(parseColorParam("nope"), null);
  assert.equal(colorToParam(DEFAULT_PICKER_COLOR), "2563eb");
});

test("getColorFormats returns HEX, RGB, HSL and OKLCH strings", () => {
  assert.deepEqual(getColorFormats(DEFAULT_PICKER_COLOR), {
    hex: "#2563eb",
    rgb: "rgb(37, 99, 235)",
    hsl: "hsl(221, 83%, 53%)",
    oklch: "oklch(0.5461 0.2152 262.88)",
  });

  const translucent = getColorFormats(parseColorInput("#2563eb80")!);
  assert.equal(translucent.hex, "#2563eb80");
  assert.equal(translucent.rgb, "rgba(37, 99, 235, 0.5)");
  assert.equal(translucent.hsl, "hsla(221, 83%, 53%, 0.5)");
  assert.equal(translucent.oklch, "oklch(0.5461 0.2152 262.88 / 0.5)");
  assert.equal(pickerColorToCss(parseColorInput("#2563eb80")!), "rgba(37, 99, 235, 0.5)");
});

test("contrastRatio matches WCAG luminances for white, black and mid grey", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("#ffffff", "#ffffff"), 1);
  assert.ok(Math.abs(contrastRatio("#777777", "#ffffff") - 4.47809) < 0.001);
  assert.ok(Math.abs(contrastRatio("#2563eb", "#ffffff") - 5.16856) < 0.001);
  assert.ok(Math.abs(contrastRatio("#2563eb", "#000000") - 4.06303) < 0.001);
  assert.equal(contrastRatio(DEFAULT_PICKER_COLOR, "#ffffff"), contrastRatio("#ffffff", DEFAULT_PICKER_COLOR));
});

test("contrastRatio composites alpha over the background", () => {
  const halfBlack = parseColorInput("rgba(0, 0, 0, 0.5)")!;
  const ratio = contrastRatio(halfBlack, "#ffffff");
  assert.ok(ratio > 3.9 && ratio < 4, `expected ~3.95, got ${ratio}`);
  assert.equal(contrastRatio("#000000", "rgba(255, 255, 255, 0)"), 21);
  assert.equal(contrastRatio("rgba(0, 0, 0, 0)", "#ffffff"), 1);
});

test("contrastReport applies AA, AAA and large text thresholds", () => {
  const blackOnWhite = contrastReport("#000000", "#ffffff");
  assert.equal(blackOnWhite.ratio, 21);
  assert.equal(blackOnWhite.aa, true);
  assert.equal(blackOnWhite.aaa, true);
  assert.equal(blackOnWhite.aaLarge, true);

  const greyOnWhite = contrastReport("#777777", "#ffffff");
  assert.equal(greyOnWhite.aa, false);
  assert.equal(greyOnWhite.aaa, false);
  assert.equal(greyOnWhite.aaLarge, true);

  const blueOnWhite = contrastReport("#2563eb", "#ffffff");
  assert.equal(blueOnWhite.aa, true);
  assert.equal(blueOnWhite.aaa, false);
  assert.equal(blueOnWhite.aaLarge, true);
});

test("contrastRatio throws for invalid colour strings", () => {
  assert.throws(() => contrastRatio("not-a-colour", "#ffffff"));
});

test("buildColorScale creates 11 valid, progressively darker shades", () => {
  const scale = buildColorScale(DEFAULT_PICKER_COLOR);
  assert.equal(scale.length, 11);
  assert.deepEqual(
    scale.map((entry) => entry.stop),
    [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
  );
  for (const entry of scale) {
    assert.match(entry.hex, /^#[0-9a-f]{6}$/);
  }
  assert.equal(new Set(scale.map((entry) => entry.hex)).size, 11);
  assert.ok(contrastRatio("#ffffff", scale[0].hex) < 1.2);
  assert.ok(contrastRatio("#ffffff", scale[10].hex) > 15);
});

test("buildColorHarmonies returns complementary, analogous and triadic groups", () => {
  const harmonies = buildColorHarmonies(DEFAULT_PICKER_COLOR);
  assert.deepEqual(Object.keys(harmonies).sort(), ["analogous", "complementary", "triadic"]);
  assert.equal(harmonies.complementary.length, 2);
  assert.equal(harmonies.analogous.length, 3);
  assert.equal(harmonies.triadic.length, 3);
  assert.equal(harmonies.complementary[0], "#2563eb");
  assert.equal(harmonies.analogous[1], "#2563eb");
  assert.equal(harmonies.triadic[0], "#2563eb");
  for (const group of Object.values(harmonies)) {
    for (const hex of group) assert.match(hex, /^#[0-9a-f]{6}$/);
  }
});

test("randomPickerColor stays in range and is deterministic with an injected RNG", () => {
  const color = randomPickerColor(() => 0.5);
  assert.equal(color.h, 180);
  assert.equal(color.alpha, 1);
  assert.ok(color.s > 0.5 && color.s < 1);
  assert.ok(color.v > 0.5 && color.v < 1);
});

test("palette export builders include scale, base and formats", () => {
  const data = buildPaletteExport(DEFAULT_PICKER_COLOR);
  const json = JSON.parse(paletteToJson(data));
  assert.equal(json.base, "#2563eb");
  assert.equal(json.formats.hex, "#2563eb");
  assert.equal(Object.keys(json.scale).length, 11);
  assert.equal(json.scale["500"], data.scale.find((entry) => entry.stop === 500)?.hex);
  assert.deepEqual(json.harmonies, data.harmonies);

  const css = paletteToCssVariables(data);
  assert.match(css, /--color-brand-50: #[0-9a-f]{6};/);
  assert.match(css, /--color-brand: #2563eb;/);

  const tailwind = paletteToTailwindConfig(data);
  assert.match(tailwind, /module\.exports = \{/);
  assert.match(tailwind, /500: '#[0-9a-f]{6}',/);
  assert.match(tailwind, /DEFAULT: '#2563eb',/);
});
