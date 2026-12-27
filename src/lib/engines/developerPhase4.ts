import type { CalculatorDefinition } from "./mathPhase1";
import { formatCsv } from "./dataPhase1";

function finite(values: Record<string, string>, id: string, label: string): number {
  const raw = (values[id] ?? "").trim();
  if (!raw) throw new Error(`Enter ${label.toLowerCase()}.`);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function bounded(values: Record<string, string>, id: string, label: string, min: number, max: number): number {
  const value = finite(values, id, label);
  if (value < min || value > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return value;
}

function format(value: number, digits = 7): string {
  return Number(value.toPrecision(digits)).toLocaleString("en-US", { maximumFractionDigits: 10 });
}

export function asciiTableReference(input: string): string {
  const match = /^(\d{1,3})(?:\s*-\s*(\d{1,3}))?$/.exec(input.trim());
  if (!match) throw new Error("Enter one ASCII code or a range, such as 32-126.");
  const start = Number(match[1]);
  const end = Number(match[2] ?? match[1]);
  if (start > 127 || end > 127 || end < start || end - start > 127) {
    throw new Error("Choose an ascending range from 0 to 127 with at most 128 entries.");
  }
  const names = [
    "NUL", "SOH", "STX", "ETX", "EOT", "ENQ", "ACK", "BEL",
    "BS", "HT", "LF", "VT", "FF", "CR", "SO", "SI",
    "DLE", "DC1", "DC2", "DC3", "DC4", "NAK", "SYN", "ETB",
    "CAN", "EM", "SUB", "ESC", "FS", "GS", "RS", "US",
  ];
  const rows = ["Dec  Hex  Oct  Character"];
  for (let code = start; code <= end; code += 1) {
    const char = code < 32 ? names[code] : code === 32 ? "SPACE" : code === 127 ? "DEL" : String.fromCharCode(code);
    rows.push(`${String(code).padStart(3)}  ${code.toString(16).toUpperCase().padStart(2, "0")}   ${code.toString(8).padStart(3, "0")}  ${char}`);
  }
  return rows.join("\n");
}

export function generateBasicAuthHeader(username: string, password: string): string {
  if (!username.trim()) throw new Error("Enter a username.");
  if (username.includes(":")) throw new Error("A Basic Auth username cannot contain a colon.");
  if (!password) throw new Error("Enter a password.");
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  if (bytes.length > 8192) throw new Error("The encoded credentials must be 8 KB or smaller.");
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `Authorization: Basic ${btoa(binary)}`;
}

function parseInteger(raw: string, label: string): bigint {
  const value = raw.trim();
  const match = /^(-)?(0[xX][0-9a-fA-F]+|0[bB][01]+|\d+)$/.exec(value);
  if (!match) throw new Error(`${label} must be a decimal, hexadecimal, or binary integer.`);
  if (value.length > 35) throw new Error(`${label} must fit in a signed or unsigned 32-bit integer.`);
  const sign = match[1] ? -1n : 1n;
  const result = sign * BigInt(match[2]);
  if (result < -(1n << 31n) || result > (1n << 32n) - 1n) {
    throw new Error(`${label} must fit in a signed or unsigned 32-bit integer.`);
  }
  return result;
}

export const BITWISE_CALCULATOR: CalculatorDefinition = {
  slug: "bitwise-calculator",
  title: "Bitwise Calculator",
  fields: [
    { id: "left", label: "First integer", placeholder: "e.g. 12, 0x0c, or 0b1100" },
    {
      id: "operation",
      label: "Operation",
      type: "select",
      options: [
        { value: "and", label: "AND (&)" },
        { value: "or", label: "OR (|)" },
        { value: "xor", label: "XOR (^)" },
        { value: "not", label: "NOT (~)" },
        { value: "left-shift", label: "Left shift (<<)" },
        { value: "right-shift", label: "Arithmetic right shift (>>)" },
      ],
    },
    { id: "right", label: "Second integer or shift count", placeholder: "e.g. 2" },
  ],
  sample: { left: "12", operation: "xor", right: "10" },
  compute: (values) => {
    const left = BigInt.asUintN(32, parseInteger(values.left ?? "", "First integer"));
    const operation = values.operation || "and";
    let result: bigint;
    if (operation === "not") {
      result = BigInt.asUintN(32, ~BigInt.asIntN(32, left));
    } else if (operation === "left-shift" || operation === "right-shift") {
      const shift = Number(parseInteger(values.right ?? "", "Shift count"));
      if (!Number.isInteger(shift) || shift < 0 || shift > 31) throw new Error("Shift count must be an integer from 0 to 31.");
      result = operation === "left-shift"
        ? BigInt.asUintN(32, left << BigInt(shift))
        : BigInt.asUintN(32, BigInt.asIntN(32, left) >> BigInt(shift));
    } else {
      const right = BigInt.asUintN(32, parseInteger(values.right ?? "", "Second integer"));
      if (operation === "and") result = left & right;
      else if (operation === "or") result = left | right;
      else if (operation === "xor") result = left ^ right;
      else throw new Error("Choose a supported bitwise operation.");
    }
    const unsigned = BigInt.asUintN(32, result);
    return [
      `Unsigned decimal: ${unsigned}`,
      `Signed decimal: ${BigInt.asIntN(32, unsigned)}`,
      `Hex: 0x${unsigned.toString(16).toUpperCase().padStart(8, "0")}`,
      `Binary: 0b${unsigned.toString(2).padStart(32, "0")}`,
      "Results use 32-bit two's-complement semantics.",
    ].join("\n");
  },
};

export interface CssToolField {
  id: string;
  label: string;
  type?: "number" | "text" | "select";
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
}

interface CssToolDefinition {
  fields: CssToolField[];
  sample: Record<string, string>;
}

const CSS_TOOLS: Record<string, CssToolDefinition> = {
  "css-button-generator": {
    fields: [
      { id: "background", label: "Background colour", type: "text" },
      { id: "foreground", label: "Text colour", type: "text" },
      { id: "paddingX", label: "Horizontal padding (px)", type: "number" },
      { id: "paddingY", label: "Vertical padding (px)", type: "number" },
      { id: "radius", label: "Corner radius (px)", type: "number" },
    ],
    sample: { background: "var(--accent-primary)", foreground: "var(--accent-contrast)", paddingX: "18", paddingY: "10", radius: "8" },
  },
  "css-clamp-generator": {
    fields: [
      { id: "minSize", label: "Minimum font size (px)", type: "number" },
      { id: "maxSize", label: "Maximum font size (px)", type: "number" },
      { id: "minViewport", label: "Minimum viewport width (px)", type: "number" },
      { id: "maxViewport", label: "Maximum viewport width (px)", type: "number" },
    ],
    sample: { minSize: "16", maxSize: "28", minViewport: "320", maxViewport: "1440" },
  },
  "css-clip-path-generator": {
    fields: [
      {
        id: "shape",
        label: "Shape",
        type: "select",
        options: [
          { value: "circle", label: "Circle" }, { value: "ellipse", label: "Ellipse" },
          { value: "triangle", label: "Triangle" }, { value: "diamond", label: "Diamond" },
          { value: "hexagon", label: "Hexagon" }, { value: "inset", label: "Inset" },
        ],
      },
      { id: "inset", label: "Inset (percent)", type: "number" },
    ],
    sample: { shape: "triangle", inset: "10" },
  },
  "css-filter-generator": {
    fields: [
      { id: "brightness", label: "Brightness (%)", type: "number" },
      { id: "contrast", label: "Contrast (%)", type: "number" },
      { id: "saturate", label: "Saturation (%)", type: "number" },
      { id: "blur", label: "Blur (px)", type: "number" },
      { id: "hue", label: "Hue rotation (degrees)", type: "number" },
    ],
    sample: { brightness: "100", contrast: "100", saturate: "100", blur: "0", hue: "0" },
  },
  "css-keyframes-generator": {
    fields: [
      { id: "name", label: "Animation name", type: "text" },
      {
        id: "motion",
        label: "Motion",
        type: "select",
        options: [
          { value: "fade", label: "Fade" }, { value: "slide-up", label: "Slide up" },
          { value: "spin", label: "Spin" }, { value: "pulse", label: "Pulse" },
        ],
      },
      { id: "duration", label: "Duration (seconds)", type: "number" },
    ],
    sample: { name: "fade-in", motion: "fade", duration: "0.6" },
  },
  "css-text-shadow-generator": {
    fields: [
      { id: "color", label: "Shadow colour", type: "text" },
      { id: "x", label: "Horizontal offset (px)", type: "number" },
      { id: "y", label: "Vertical offset (px)", type: "number" },
      { id: "blur", label: "Blur radius (px)", type: "number" },
    ],
    sample: { color: "var(--text-muted)", x: "2", y: "2", blur: "4" },
  },
  "css-transform-generator": {
    fields: [
      { id: "x", label: "Translate X (px)", type: "number" },
      { id: "y", label: "Translate Y (px)", type: "number" },
      { id: "rotate", label: "Rotate (degrees)", type: "number" },
      { id: "scaleX", label: "Scale X", type: "number" },
      { id: "scaleY", label: "Scale Y", type: "number" },
    ],
    sample: { x: "0", y: "0", rotate: "0", scaleX: "1", scaleY: "1" },
  },
  "css-triangle-generator": {
    fields: [
      {
        id: "direction",
        label: "Triangle direction",
        type: "select",
        options: [
          { value: "up", label: "Up" }, { value: "down", label: "Down" },
          { value: "left", label: "Left" }, { value: "right", label: "Right" },
        ],
      },
      { id: "width", label: "Width (px)", type: "number" },
      { id: "height", label: "Height (px)", type: "number" },
      { id: "color", label: "Triangle colour", type: "text" },
    ],
    sample: { direction: "up", width: "40", height: "32", color: "var(--accent-primary)" },
  },
  "css-unit-converter": {
    fields: [
      { id: "value", label: "Value", type: "number" },
      {
        id: "from",
        label: "From unit",
        type: "select",
        options: ["px", "rem", "em", "vw", "vh", "%"].map((unit) => ({ value: unit, label: unit })),
      },
      {
        id: "to",
        label: "To unit",
        type: "select",
        options: ["px", "rem", "em", "vw", "vh", "%"].map((unit) => ({ value: unit, label: unit })),
      },
      { id: "root", label: "Root font size (px)", type: "number" },
      { id: "viewportWidth", label: "Viewport width (px)", type: "number" },
      { id: "viewportHeight", label: "Viewport height (px)", type: "number" },
    ],
    sample: { value: "16", from: "px", to: "rem", root: "16", viewportWidth: "1440", viewportHeight: "900" },
  },
};

export function cssToolDefinition(slug: string): CssToolDefinition {
  const definition = CSS_TOOLS[slug];
  if (!definition) throw new Error(`Unknown CSS generator: ${slug}`);
  return definition;
}

function cssColor(values: Record<string, string>, id: string): string {
  const value = (values[id] ?? "").trim();
  if (!/^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|var\(--[a-zA-Z0-9-]+\))$/.test(value)) {
    throw new Error("Enter a 3, 6, or 8 digit hex colour or a CSS custom property.");
  }
  return value;
}

function cssIdentifier(value: string): string {
  const name = value.trim();
  if (!/^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/.test(name)) {
    throw new Error("Use a CSS identifier starting with a letter or underscore.");
  }
  return name;
}

function px(value: number): string {
  return `${Number(value.toFixed(4))}px`;
}

export function generateCssTool(slug: string, values: Record<string, string>): string {
  if (!CSS_TOOLS[slug]) throw new Error(`Unknown CSS generator: ${slug}`);
  if (slug === "css-button-generator") {
    const background = cssColor(values, "background");
    const foreground = cssColor(values, "foreground");
    const horizontal = bounded(values, "paddingX", "Horizontal padding", 0, 200);
    const vertical = bounded(values, "paddingY", "Vertical padding", 0, 200);
    const radius = bounded(values, "radius", "Corner radius", 0, 100);
    return `.button {\n  padding: ${px(vertical)} ${px(horizontal)};\n  border: 0;\n  border-radius: ${px(radius)};\n  background: ${background};\n  color: ${foreground};\n  cursor: pointer;\n}`;
  }
  if (slug === "css-clamp-generator") {
    const min = bounded(values, "minSize", "Minimum font size", 1, 1000);
    const max = bounded(values, "maxSize", "Maximum font size", 1, 1000);
    const minViewport = bounded(values, "minViewport", "Minimum viewport width", 1, 10000);
    const maxViewport = bounded(values, "maxViewport", "Maximum viewport width", 1, 10000);
    if (max <= min || maxViewport <= minViewport) throw new Error("Maximum values must be greater than minimum values.");
    const slope = ((max - min) / (maxViewport - minViewport)) * 100;
    const intercept = min - (slope * minViewport) / 100;
    return `font-size: clamp(${px(min)}, calc(${px(intercept)} + ${Number(slope.toFixed(4))}vw), ${px(max)});`;
  }
  if (slug === "css-clip-path-generator") {
    const shape = values.shape || "circle";
    const inset = shape === "inset" ? bounded(values, "inset", "Inset", 0, 49) : 0;
    const paths: Record<string, string> = {
      circle: "circle(50% at 50% 50%)",
      ellipse: "ellipse(50% 35% at 50% 50%)",
      triangle: "polygon(50% 0, 0 100%, 100% 100%)",
      diamond: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
      hexagon: "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)",
      inset: `inset(${inset}% round 4%)`,
    };
    const path = paths[shape];
    if (!path) throw new Error("Choose a supported clip-path shape.");
    return `clip-path: ${path};`;
  }
  if (slug === "css-filter-generator") {
    const brightness = bounded(values, "brightness", "Brightness", 0, 300);
    const contrast = bounded(values, "contrast", "Contrast", 0, 300);
    const saturate = bounded(values, "saturate", "Saturation", 0, 300);
    const blur = bounded(values, "blur", "Blur", 0, 100);
    const hue = bounded(values, "hue", "Hue rotation", -360, 360);
    return `filter: brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) blur(${px(blur)}) hue-rotate(${hue}deg);`;
  }
  if (slug === "css-keyframes-generator") {
    const name = cssIdentifier(values.name ?? "");
    const duration = bounded(values, "duration", "Duration", 0.01, 60);
    const motion = values.motion || "fade";
    const frames: Record<string, string> = {
      fade: "from { opacity: 0; }\\nto { opacity: 1; }",
      "slide-up": "from { opacity: 0; transform: translateY(1rem); }\\nto { opacity: 1; transform: translateY(0); }",
      spin: "from { transform: rotate(0deg); }\\nto { transform: rotate(360deg); }",
      pulse: "0%, 100% { transform: scale(1); }\\n50% { transform: scale(1.05); }",
    };
    if (!frames[motion]) throw new Error("Choose a supported motion preset.");
    return `@keyframes ${name} {\n  ${frames[motion].replace(/\\n/g, "\n  ")}\n}\n\nanimation: ${name} ${format(duration, 4)}s ease both;`;
  }
  if (slug === "css-text-shadow-generator") {
    const color = cssColor(values, "color");
    const x = bounded(values, "x", "Horizontal offset", -100, 100);
    const y = bounded(values, "y", "Vertical offset", -100, 100);
    const blur = bounded(values, "blur", "Blur radius", 0, 100);
    return `text-shadow: ${px(x)} ${px(y)} ${px(blur)} ${color};`;
  }
  if (slug === "css-transform-generator") {
    const x = bounded(values, "x", "Translate X", -10000, 10000);
    const y = bounded(values, "y", "Translate Y", -10000, 10000);
    const rotate = bounded(values, "rotate", "Rotation", -3600, 3600);
    const scaleX = bounded(values, "scaleX", "Scale X", 0, 100);
    const scaleY = bounded(values, "scaleY", "Scale Y", 0, 100);
    return `transform: translate(${px(x)}, ${px(y)}) rotate(${rotate}deg) scale(${scaleX}, ${scaleY});`;
  }
  if (slug === "css-triangle-generator") {
    const direction = values.direction || "up";
    const width = bounded(values, "width", "Width", 1, 2000);
    const height = bounded(values, "height", "Height", 1, 2000);
    const color = cssColor(values, "color");
    const halfWidth = px(width / 2);
    const halfHeight = px(height / 2);
    const rules: Record<string, string> = {
      up: `border-left: ${halfWidth} solid transparent;\n  border-right: ${halfWidth} solid transparent;\n  border-bottom: ${px(height)} solid ${color};`,
      down: `border-left: ${halfWidth} solid transparent;\n  border-right: ${halfWidth} solid transparent;\n  border-top: ${px(height)} solid ${color};`,
      left: `border-top: ${halfHeight} solid transparent;\n  border-bottom: ${halfHeight} solid transparent;\n  border-right: ${px(width)} solid ${color};`,
      right: `border-top: ${halfHeight} solid transparent;\n  border-bottom: ${halfHeight} solid transparent;\n  border-left: ${px(width)} solid ${color};`,
    };
    if (!rules[direction]) throw new Error("Choose a supported triangle direction.");
    return `.triangle {\n  width: 0;\n  height: 0;\n  ${rules[direction]}\n}`;
  }
  if (slug === "css-unit-converter") {
    const value = finite(values, "value", "Value");
    const root = bounded(values, "root", "Root font size", 1, 1000);
    const viewportWidth = bounded(values, "viewportWidth", "Viewport width", 1, 100000);
    const viewportHeight = bounded(values, "viewportHeight", "Viewport height", 1, 100000);
    const from = values.from || "px";
    const to = values.to || "rem";
    const factors: Record<string, number> = {
      px: 1,
      rem: root,
      em: root,
      vw: viewportWidth / 100,
      vh: viewportHeight / 100,
      "%": viewportWidth / 100,
    };
    if (!factors[from] || !factors[to]) throw new Error("Choose supported CSS units.");
    const result = value * factors[from] / factors[to];
    return `${format(value)} ${from} = ${format(result, 8)} ${to}\nFor this calculation, em and rem use the root font size; % uses viewport width.`;
  }
  throw new Error(`Unknown CSS generator: ${slug}`);
}

export type ColorVisionType = "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

const COLOR_VISION_MATRICES: Record<Exclude<ColorVisionType, "achromatopsia">, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

function linearize(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function encodeSrgb(channel: number): number {
  const bounded = Math.max(0, Math.min(1, channel));
  return bounded <= 0.0031308 ? bounded * 12.92 : 1.055 * bounded ** (1 / 2.4) - 0.055;
}

export function simulateColorVision(hex: string, type: ColorVisionType): string {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) {
    throw new Error("Enter a 3 or 6 digit hex colour.");
  }
  const expanded = clean.length === 3 ? [...clean].map((digit) => digit + digit).join("") : clean;
  const channels = [0, 2, 4].map((index) => linearize(parseInt(expanded.slice(index, index + 2), 16) / 255));
  let simulated: number[];
  if (type === "achromatopsia") {
    const gray = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    simulated = [gray, gray, gray];
  } else {
    const matrix = COLOR_VISION_MATRICES[type];
    simulated = matrix.map((row) => row.reduce((sum, factor, index) => sum + factor * channels[index], 0));
  }
  return `#${simulated.map((channel) => Math.round(encodeSrgb(channel) * 255).toString(16).padStart(2, "0")).join("")}`;
}

export function cleanCsv(text: string): string {
  if (!text.trim()) throw new Error("Add CSV text to clean.");
  return formatCsv(text, { trimCells: true, skipEmptyRows: true });
}

export function sanitizeHtmlForSelectorTesting(markup: string): string {
  return markup
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<(?:link|meta|base)\b[^>]*\/?>/gi, "")
    .replace(
      /\s+(?:src|srcset|srcdoc|poster|style|background|data|action|formaction|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
      ""
    )
    .replace(
      /(<\s*(?!a\b|area\b)[a-z][^>]*?)\s+href\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
      "$1"
    );
}
