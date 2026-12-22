import { hexToRgb, normalizeHex, rgbToHsl, type HslColor, type RgbColor } from "./color";

export interface CmykColor {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface ColorConversion {
  hex: string;
  rgb: RgbColor;
  hsl: HslColor;
  cmyk: CmykColor;
  rgbText: string;
  hslText: string;
  cmykText: string;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (value: number) => {
    if (!Number.isFinite(value)) throw new Error("Enter RGB values as numbers from 0 to 255.");
    const rounded = Math.round(value);
    if (rounded < 0 || rounded > 255) {
      throw new Error("RGB channels must be between 0 and 255.");
    }
    return rounded;
  };
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const hue = ((h % 360) + 360) % 360;
  const saturation = Math.max(0, Math.min(100, s)) / 100;
  const lightness = Math.max(0, Math.min(100, l)) / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - chroma / 2;
  let red = 0;
  let green = 0;
  let blue = 0;
  if (hue < 60) [red, green] = [chroma, x];
  else if (hue < 120) [red, green] = [x, chroma];
  else if (hue < 180) [green, blue] = [chroma, x];
  else if (hue < 240) [green, blue] = [x, chroma];
  else if (hue < 300) [red, blue] = [x, chroma];
  else [red, blue] = [chroma, x];
  return {
    r: Math.round((red + m) * 255),
    g: Math.round((green + m) * 255),
    b: Math.round((blue + m) * 255),
  };
}

export function rgbToCmyk(r: number, g: number, b: number): CmykColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function cmykToRgb(c: number, m: number, y: number, k: number): RgbColor {
  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const cc = clamp(c) / 100;
  const mm = clamp(m) / 100;
  const yy = clamp(y) / 100;
  const kk = clamp(k) / 100;
  return {
    r: Math.round(255 * (1 - cc) * (1 - kk)),
    g: Math.round(255 * (1 - mm) * (1 - kk)),
    b: Math.round(255 * (1 - yy) * (1 - kk)),
  };
}

function parseRgbChannel(value: string): number {
  const trimmed = value.trim();
  if (trimmed.endsWith("%")) {
    const percent = Number(trimmed.slice(0, -1));
    if (!Number.isFinite(percent)) throw new Error("Invalid RGB percentage.");
    return Math.round((percent / 100) * 255);
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) throw new Error("Invalid RGB channel.");
  return Math.round(numeric);
}

export function parseRgbInput(input: string): RgbColor {
  const trimmed = input.trim();
  const body = trimmed.replace(/^rgba?\(/i, "").replace(/\)$/, "");
  const parts = body
    .split(/[\s,/]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (parts.length !== 3) {
    throw new Error("Enter three RGB values, for example 255, 87, 51.");
  }
  const [r, g, b] = parts.map(parseRgbChannel);
  if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
    throw new Error("RGB channels must be between 0 and 255.");
  }
  return { r, g, b };
}

function parseHslInput(input: string): HslColor {
  const body = input
    .trim()
    .replace(/^hsla?\(/i, "")
    .replace(/\)$/, "");
  const parts = body
    .split(/[\s,/]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (parts.length !== 3) {
    throw new Error("Enter HSL values, for example 11, 100%, 60%.");
  }
  const hue = Number(parts[0].replace(/deg$/i, ""));
  const saturation = Number(parts[1].replace(/%$/, ""));
  const lightness = Number(parts[2].replace(/%$/, ""));
  if (
    !Number.isFinite(hue) ||
    !Number.isFinite(saturation) ||
    !Number.isFinite(lightness) ||
    saturation < 0 ||
    saturation > 100 ||
    lightness < 0 ||
    lightness > 100
  ) {
    throw new Error("Hue can be any degree; saturation and lightness must be 0–100%.");
  }
  return { h: hue, s: saturation, l: lightness };
}

function parseCmykInput(input: string): CmykColor {
  const body = input
    .trim()
    .replace(/^cmyk?\(/i, "")
    .replace(/\)$/, "");
  const parts = body
    .split(/[\s,/%]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (parts.length !== 4) {
    throw new Error("Enter four CMYK values, for example 0%, 66%, 80%, 0%.");
  }
  const values = parts.map(Number);
  if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) {
    throw new Error("CMYK channels must be between 0 and 100.");
  }
  const [c, m, y, k] = values;
  return { c, m, y, k };
}

export function convertColor(input: string): ColorConversion {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Enter a colour to convert.");
  let rgb: RgbColor;
  if (/^#?[0-9a-fA-F]{3}$|^#?[0-9a-fA-F]{6}$/.test(trimmed)) {
    const hex = normalizeHex(trimmed);
    if (!hex) throw new Error("Use a 3 or 6 digit HEX colour.");
    rgb = hexToRgb(hex) as RgbColor;
  } else if (/^rgba?\(/i.test(trimmed) || /^\d+\s*[\s,]\s*\d+\s*[\s,]\s*\d+$/.test(trimmed)) {
    rgb = parseRgbInput(trimmed);
  } else if (/^hsla?\(/i.test(trimmed)) {
    const hsl = parseHslInput(trimmed);
    rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  } else if (/^cmyk?\(/i.test(trimmed)) {
    const cmyk = parseCmykInput(trimmed);
    rgb = cmykToRgb(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
  } else {
    throw new Error("Use HEX, rgb(), hsl() or cmyk() format.");
  }

  const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
  return {
    hex,
    rgb,
    hsl,
    cmyk,
    rgbText: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hslText: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    cmykText: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
  };
}

function channelLuminance(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) throw new Error("Enter a valid HEX colour.");
  return (
    0.2126 * channelLuminance(rgb.r) +
    0.7152 * channelLuminance(rgb.g) +
    0.0722 * channelLuminance(rgb.b)
  );
}

export interface ContrastReport {
  ratio: number;
  aaLarge: boolean;
  aaNormal: boolean;
  aaaLarge: boolean;
  aaaNormal: boolean;
}

export function contrastRatio(foreground: string, background: string): ContrastReport {
  const fgHex = normalizeHex(foreground);
  const bgHex = normalizeHex(background);
  if (!fgHex || !bgHex) throw new Error("Enter valid foreground and background HEX colours.");
  const first = relativeLuminance(fgHex);
  const second = relativeLuminance(bgHex);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  const ratio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
  return {
    ratio,
    aaLarge: ratio >= 3,
    aaNormal: ratio >= 4.5,
    aaaLarge: ratio >= 4.5,
    aaaNormal: ratio >= 7,
  };
}

export type PaletteMode = "analogous" | "complementary" | "triadic" | "monochrome";

export interface PaletteSwatch {
  hex: string;
  label: string;
}

export function generatePalette(hexInput: string, mode: PaletteMode = "analogous"): PaletteSwatch[] {
  const hex = normalizeHex(hexInput);
  if (!hex) throw new Error("Enter a valid HEX colour such as #2563eb.");
  const rgb = hexToRgb(hex) as RgbColor;
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  const offsets: Record<PaletteMode, number[]> = {
    analogous: [-60, -30, 0, 30, 60],
    complementary: [0, 15, 180, 195, 210],
    triadic: [0, 30, 120, 240, 270],
    monochrome: [0, 0, 0, 0, 0],
  };
  const lightnessSteps: Record<PaletteMode, number[]> = {
    analogous: [0, 0, 0, 0, 0],
    complementary: [0, 0, 0, 0, 0],
    triadic: [0, 0, 0, 0, 0],
    monochrome: [-28, -14, 0, 14, 28],
  };

  return offsets[mode].map((offset, index) => {
    const hue = hsl.h + offset;
    const lightness =
      mode === "monochrome"
        ? Math.max(8, Math.min(92, hsl.l + lightnessSteps[mode][index]))
        : hsl.l;
    if (offset === 0 && lightness === hsl.l) {
      return { hex, label: `${mode} ${index + 1}` };
    }
    const saturation =
      mode === "monochrome"
        ? Math.max(10, Math.min(100, hsl.s || 40))
        : hsl.s || 40;
    const converted = hslToRgb(hue, saturation, lightness);
    return {
      hex: rgbToHex(converted.r, converted.g, converted.b),
      label: `${mode} ${index + 1}`,
    };
  });
}
