import {
  clampChroma,
  converter,
  formatHex,
  formatHex8,
  parse,
  wcagContrast,
} from "culori";
import type { Color, Hsv, Oklch, Rgb } from "culori";

/**
 * Normalised picker state. Hue is degrees (0-360); saturation, value and
 * alpha are fractions from 0 to 1 so they map cleanly onto culori.
 */
export interface PickerColor {
  h: number;
  s: number;
  v: number;
  alpha: number;
}

export interface ColorFormats {
  hex: string;
  rgb: string;
  hsl: string;
  oklch: string;
}

export type ColorScaleStop =
  | 50
  | 100
  | 200
  | 300
  | 400
  | 500
  | 600
  | 700
  | 800
  | 900
  | 950;

export interface ColorScaleEntry {
  stop: ColorScaleStop;
  hex: string;
}

export type HarmonyMode = "complementary" | "analogous" | "triadic";
export type ColorHarmonies = Record<HarmonyMode, string[]>;

export interface ContrastReport {
  ratio: number;
  aa: boolean;
  aaa: boolean;
  aaLarge: boolean;
}

export interface PaletteExportData {
  base: string;
  formats: ColorFormats;
  scale: ColorScaleEntry[];
  harmonies: ColorHarmonies;
}

export const DEFAULT_COLOR_INPUT = "#2563eb";
export const COLOR_SCALE_STOPS: readonly ColorScaleStop[] = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
];

const SCALE_LIGHTNESS = [0.97, 0.93, 0.86, 0.77, 0.67, 0.55, 0.45, 0.36, 0.29, 0.22, 0.16];
const SCALE_CHROMA = [0.18, 0.32, 0.52, 0.72, 0.9, 1, 1, 0.9, 0.75, 0.58, 0.42];

const HARMONY_OFFSETS: Record<HarmonyMode, readonly number[]> = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  triadic: [0, 120, 240],
};

const toRgb = converter("rgb");
const toHsv = converter("hsv");
const toHsl = converter("hsl");
const toOklch = converter("oklch");

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function normalizeHue(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return ((value % 360) + 360) % 360;
}

function roundByte(value: number): number {
  return Math.round(clamp01(value) * 255);
}

function toAlphaFraction(alpha: number): number {
  return Math.round(clamp01(alpha) * 100) / 100;
}

function formatAlpha(alpha: number): string {
  return toAlphaFraction(alpha).toString();
}

function trimFixed(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = Number(value.toFixed(digits));
  return (Object.is(rounded, -0) ? 0 : rounded).toString();
}

function pickerToHsv(color: PickerColor): Hsv {
  return {
    mode: "hsv",
    h: normalizeHue(color.h),
    s: clamp01(color.s),
    v: clamp01(color.v),
    alpha: clamp01(color.alpha),
  };
}

function parsedToPickerColor(parsed: Color, fallbackHue = 0): PickerColor {
  const rgb = toRgb(parsed);
  const hsv = toHsv(rgb);
  return {
    h: normalizeHue(hsv.h ?? fallbackHue),
    s: clamp01(hsv.s),
    v: clamp01(hsv.v),
    alpha: clamp01(rgb.alpha ?? 1),
  };
}

/**
 * Parse HEX (3, 6 or 8 digits), rgb()/rgba(), hsl()/hsla() or a CSS named
 * colour using culori. Returns null when the input is not a colour.
 */
export function parseColorInput(input: string, fallbackHue = 0): PickerColor | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const parsed = parse(trimmed);
  if (!parsed) return null;
  return parsedToPickerColor(parsed, fallbackHue);
}

export const DEFAULT_PICKER_COLOR: PickerColor =
  parseColorInput(DEFAULT_COLOR_INPUT) ?? { h: 221.21, s: 0.8426, v: 0.9216, alpha: 1 };

export function parseColorParam(value: string | null | undefined): PickerColor | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^[0-9a-f]{3,8}$/i.test(trimmed)) {
    return parseColorInput(`#${trimmed}`);
  }
  return parseColorInput(trimmed);
}

export function colorToParam(color: PickerColor): string {
  return pickerColorToHex(color).replace(/^#/, "");
}

export function pickerColorToRgb(color: PickerColor): Rgb {
  return toRgb(pickerToHsv(color));
}

export function pickerColorToHex(color: PickerColor): string {
  const rgb = pickerColorToRgb(color);
  const alpha = toAlphaFraction(rgb.alpha ?? color.alpha);
  if (alpha < 1) return formatHex8(rgb);
  return formatHex(rgb);
}

export function getColorFormats(color: PickerColor): ColorFormats {
  const rgb = pickerColorToRgb(color);
  const alpha = toAlphaFraction(rgb.alpha ?? color.alpha);
  const hasAlpha = alpha < 1;
  const r = roundByte(rgb.r);
  const g = roundByte(rgb.g);
  const b = roundByte(rgb.b);
  const hex = hasAlpha ? formatHex8(rgb) : formatHex(rgb);
  const rgbString = hasAlpha
    ? `rgba(${r}, ${g}, ${b}, ${formatAlpha(alpha)})`
    : `rgb(${r}, ${g}, ${b})`;

  const hsl = toHsl(rgb);
  const h = Math.round(hsl.h ?? 0);
  const s = Math.round(clamp01(hsl.s) * 100);
  const l = Math.round(clamp01(hsl.l) * 100);
  const hslString = hasAlpha
    ? `hsla(${h}, ${s}%, ${l}%, ${formatAlpha(alpha)})`
    : `hsl(${h}, ${s}%, ${l}%)`;

  const oklch = toOklch(rgb);
  const oklchString = `oklch(${trimFixed(oklch.l, 4)} ${trimFixed(oklch.c, 4)} ${trimFixed(
    oklch.h ?? 0,
    2
  )}${hasAlpha ? ` / ${formatAlpha(alpha)}` : ""})`;

  return { hex, rgb: rgbString, hsl: hslString, oklch: oklchString };
}

export function pickerColorToCss(color: PickerColor): string {
  const rgb = pickerColorToRgb(color);
  return `rgba(${roundByte(rgb.r)}, ${roundByte(rgb.g)}, ${roundByte(rgb.b)}, ${formatAlpha(
    rgb.alpha ?? color.alpha
  )})`;
}

/** Opaque RGB string used behind the alpha slider gradient. */
export function pickerColorToOpaqueRgb(color: PickerColor): string {
  const rgb = pickerColorToRgb(color);
  return `rgb(${roundByte(rgb.r)}, ${roundByte(rgb.g)}, ${roundByte(rgb.b)})`;
}

export function buildColorScale(color: PickerColor): ColorScaleEntry[] {
  const oklch = toOklch(pickerColorToRgb(color));
  const baseChroma = Number.isFinite(oklch.c) ? oklch.c : 0;
  const baseHue = oklch.h ?? 0;
  return COLOR_SCALE_STOPS.map((stop, index) => {
    const candidate: Oklch = {
      mode: "oklch",
      l: SCALE_LIGHTNESS[index],
      c: baseChroma * SCALE_CHROMA[index],
      h: baseHue,
    };
    const clipped = clampChroma(candidate, "oklch");
    return { stop, hex: formatHex(toRgb(clipped)) };
  });
}

export function buildColorHarmonies(color: PickerColor): ColorHarmonies {
  const oklch = toOklch(pickerColorToRgb(color));
  const l = Number.isFinite(oklch.l) ? oklch.l : 0;
  const c = Number.isFinite(oklch.c) ? oklch.c : 0;
  const h = oklch.h ?? 0;
  const shifted = (offset: number) => {
    const candidate: Oklch = {
      mode: "oklch",
      l,
      c,
      h: normalizeHue(h + offset),
    };
    return formatHex(toRgb(clampChroma(candidate, "oklch")));
  };
  return {
    complementary: HARMONY_OFFSETS.complementary.map(shifted),
    analogous: HARMONY_OFFSETS.analogous.map(shifted),
    triadic: HARMONY_OFFSETS.triadic.map(shifted),
  };
}

export function randomPickerColor(random: () => number = Math.random): PickerColor {
  const h = random() * 360;
  const s = 0.55 + random() * 0.4;
  const v = 0.62 + random() * 0.36;
  return { h, s: clamp01(s), v: clamp01(v), alpha: 1 };
}

function resolveColor(input: PickerColor | string): PickerColor {
  if (typeof input !== "string") return input;
  const parsed = parseColorInput(input);
  if (!parsed) throw new Error(`Invalid colour: ${input}`);
  return parsed;
}

function compositeRgb(foreground: Rgb, background: Rgb): Rgb {
  const alpha = clamp01(foreground.alpha ?? 1);
  return {
    mode: "rgb",
    r: clamp01(foreground.r) * alpha + clamp01(background.r) * (1 - alpha),
    g: clamp01(foreground.g) * alpha + clamp01(background.g) * (1 - alpha),
    b: clamp01(foreground.b) * alpha + clamp01(background.b) * (1 - alpha),
    alpha: 1,
  };
}

/**
 * WCAG 2.x contrast ratio between two colours. Semi-transparent foregrounds
 * are composited over the background, and semi-transparent backgrounds over
 * white, so alpha is accounted for before measuring luminance.
 */
export function contrastRatio(
  foreground: PickerColor | string,
  background: PickerColor | string
): number {
  const fg = pickerColorToRgb(resolveColor(foreground));
  const bgRaw = pickerColorToRgb(resolveColor(background));
  const white: Rgb = { mode: "rgb", r: 1, g: 1, b: 1 };
  const bg = compositeRgb(bgRaw, white);
  const fgOpaque = compositeRgb(fg, bg);
  return wcagContrast(fgOpaque, bg);
}

export function contrastReport(
  foreground: PickerColor | string,
  background: PickerColor | string
): ContrastReport {
  const ratio = contrastRatio(foreground, background);
  return {
    ratio,
    aa: ratio >= 4.5,
    aaa: ratio >= 7,
    aaLarge: ratio >= 3,
  };
}

export function buildPaletteExport(color: PickerColor): PaletteExportData {
  return {
    base: pickerColorToHex(color),
    formats: getColorFormats(color),
    scale: buildColorScale(color),
    harmonies: buildColorHarmonies(color),
  };
}

export function paletteToJson(data: PaletteExportData): string {
  return `${JSON.stringify(
    {
      base: data.base,
      formats: data.formats,
      scale: Object.fromEntries(data.scale.map((entry) => [String(entry.stop), entry.hex])),
      harmonies: data.harmonies,
    },
    null,
    2
  )}\n`;
}

export function paletteToCssVariables(data: PaletteExportData, name = "brand"): string {
  const lines = [
    "/* Generated by tooldrop Color Picker */",
    ":root {",
    ...data.scale.map((entry) => `  --color-${name}-${entry.stop}: ${entry.hex};`),
    `  --color-${name}: ${data.base};`,
    "}",
    "",
  ];
  return lines.join("\n");
}

export function paletteToTailwindConfig(data: PaletteExportData, name = "brand"): string {
  const lines = [
    "/** @type {import('tailwindcss').Config} */",
    "module.exports = {",
    "  theme: {",
    "    extend: {",
    "      colors: {",
    `        ${name}: {`,
    ...data.scale.map((entry) => `          ${entry.stop}: '${entry.hex}',`),
    `          DEFAULT: '${data.base}',`,
    "        },",
    "      },",
    "    },",
    "  },",
    "};",
    "",
  ];
  return lines.join("\n");
}
