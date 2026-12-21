import type {
  EngineInput,
  EngineIssue,
  EngineOutput,
  ToolEngine,
} from "./types";
import { assertValid, reportProgress, throwIfAborted } from "./runtime";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface ColorFormat {
  key: string;
  value: string;
}

export interface ColorInspection {
  hex: string;
  rgb: RgbColor;
  hsl: HslColor;
  formats: ColorFormat[];
  strip: string[];
}

export const DEFAULT_COLOR = "#2563eb";

export function normalizeHex(input: string): string | null {
  const clean = input.trim().replace(/^#/, "");
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean;

  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return null;
  return `#${expanded.toLowerCase()}`;
}

export function hexToRgb(hex: string): RgbColor | null {
  const clean = normalizeHex(hex);
  if (!clean) return null;
  return {
    r: parseInt(clean.slice(1, 3), 16),
    g: parseInt(clean.slice(3, 5), 16),
    b: parseInt(clean.slice(5, 7), 16),
  };
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function mixHex(hex: string, target: number, ratio: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const mix = (channel: number) =>
    Math.round(channel + (target - channel) * ratio)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(rgb.r)}${mix(rgb.g)}${mix(rgb.b)}`;
}

export function inspectColor(
  input: string,
  fallback = DEFAULT_COLOR
): ColorInspection {
  const hex = normalizeHex(input) ?? normalizeHex(fallback) ?? DEFAULT_COLOR;
  const rgb = hexToRgb(hex) as RgbColor;
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const rgbText = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const hslText = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  return {
    hex,
    rgb,
    hsl,
    formats: [
      { key: "HEX", value: hex },
      { key: "RGB", value: rgbText },
      { key: "HSL", value: hslText },
    ],
    strip: [
      mixHex(hex, 255, 0.7),
      mixHex(hex, 255, 0.35),
      hex,
      mixHex(hex, 0, 0.35),
      mixHex(hex, 0, 0.7),
    ],
  };
}

export function colorInspectionToJson(inspection: ColorInspection): string {
  const rgb = inspection.formats.find((format) => format.key === "RGB")?.value;
  const hsl = inspection.formats.find((format) => format.key === "HSL")?.value;
  return JSON.stringify(
    {
      hex: inspection.hex,
      rgb,
      hsl,
      shades: inspection.strip,
    },
    null,
    2
  );
}

export function validateColorInput(input: EngineInput): EngineIssue[] {
  if (!input.text?.trim()) {
    return [
      {
        code: "missing-color",
        message: "Enter a HEX color such as #2563eb.",
      },
    ];
  }

  if (!normalizeHex(input.text)) {
    return [
      {
        code: "invalid-hex",
        message: "Use a 3 or 6 digit HEX color, for example #2563eb.",
      },
    ];
  }

  return [];
}

export const colorEngine: ToolEngine<
  EngineInput,
  Record<string, never>,
  EngineOutput<ColorInspection>
> = {
  id: "color.inspect",
  inputKinds: ["text"],
  defaultOptions: {},
  validate(input) {
    return validateColorInput(input);
  },
  async run(input, _options, ctx) {
    throwIfAborted(ctx.signal);
    reportProgress(ctx, {
      phase: "processing",
      completed: 0,
      total: 1,
      label: "Calculating color values",
    });

    assertValid(validateColorInput(input));
    const inspection = inspectColor(input.text ?? "");
    throwIfAborted(ctx.signal);

    reportProgress(ctx, {
      phase: "finishing",
      completed: 1,
      total: 1,
      label: "Done",
    });

    return {
      outputs: [
        ...inspection.formats.map((format) => ({
          id: format.key.toLowerCase(),
          kind: "text" as const,
          label: format.key,
          text: format.value,
          data: inspection,
        })),
        {
          id: "json",
          kind: "text" as const,
          label: "Palette JSON",
          text: colorInspectionToJson(inspection),
          fileName: "palette.json",
          mimeType: "application/json",
          data: inspection,
        },
      ],
      stats: [{ label: "HEX", value: inspection.hex }],
    };
  },
};
