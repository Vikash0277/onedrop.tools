export type GradientType = "linear" | "radial" | "conic";

export interface GradientStop {
  id: string;
  color: string;
  position: number;
}

export interface GradientPreset {
  id: string;
  name: string;
  type: GradientType;
  angle: number;
  stops: { color: string; position: number }[];
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: "teal-sunset",
    name: "Teal Sunset",
    type: "linear",
    angle: 135,
    stops: [
      { color: "#167e62", position: 0 },
      { color: "#2563eb", position: 100 },
    ],
  },
  {
    id: "citrus",
    name: "Citrus Pop",
    type: "linear",
    angle: 90,
    stops: [
      { color: "#f59e0b", position: 0 },
      { color: "#ef4444", position: 55 },
      { color: "#ec4899", position: 100 },
    ],
  },
  {
    id: "aurora",
    name: "Aurora",
    type: "linear",
    angle: 160,
    stops: [
      { color: "#0ea5e9", position: 0 },
      { color: "#22c55e", position: 50 },
      { color: "#a855f7", position: 100 },
    ],
  },
  {
    id: "midnight",
    name: "Midnight",
    type: "radial",
    angle: 0,
    stops: [
      { color: "#334155", position: 0 },
      { color: "#0f172a", position: 100 },
    ],
  },
  {
    id: "sunburst",
    name: "Sunburst",
    type: "conic",
    angle: 0,
    stops: [
      { color: "#f97316", position: 0 },
      { color: "#facc15", position: 35 },
      { color: "#f97316", position: 70 },
      { color: "#ef4444", position: 100 },
    ],
  },
  {
    id: "candy",
    name: "Cotton Candy",
    type: "linear",
    angle: 45,
    stops: [
      { color: "#f9a8d4", position: 0 },
      { color: "#c4b5fd", position: 50 },
      { color: "#93c5fd", position: 100 },
    ],
  },
];

export function normalizeHexColor(value: string): string | null {
  const clean = value.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split("")
      .map((char) => char + char)
      .join("")
      .toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toLowerCase()}`;
  return null;
}

export function buildGradientCss(
  type: GradientType,
  angle: number,
  stops: { color: string; position: number }[]
): string {
  if (!["linear", "radial", "conic"].includes(type)) {
    throw new Error("Choose a valid gradient type.");
  }
  if (!Number.isFinite(angle)) throw new Error("Enter a valid angle.");
  if (stops.length < 2 || stops.length > 6) {
    throw new Error("Add between 2 and 6 colour stops.");
  }

  const normalized = stops
    .map((stop, index) => {
      const color = normalizeHexColor(stop.color);
      if (!color) throw new Error(`Stop ${index + 1} has an invalid colour.`);
      if (!Number.isFinite(stop.position) || stop.position < 0 || stop.position > 100) {
        throw new Error(`Stop ${index + 1} position must be between 0% and 100%.`);
      }
      return { color, position: Math.round(stop.position * 100) / 100 };
    })
    .sort((a, b) => a.position - b.position);

  const list = normalized
    .map((stop) => `${stop.color} ${stop.position}%`)
    .join(", ");
  const safeAngle = Math.round((((angle % 360) + 360) % 360) * 100) / 100;

  if (type === "linear") return `linear-gradient(${safeAngle}deg, ${list})`;
  if (type === "radial") return `radial-gradient(circle at 50% 50%, ${list})`;
  return `conic-gradient(from ${safeAngle}deg at 50% 50%, ${list})`;
}

export function buildGradientSvg(
  type: GradientType,
  angle: number,
  stops: { color: string; position: number }[],
  width = 1200,
  height = 800
): string {
  if (type === "conic") {
    throw new Error("SVG export supports linear and radial gradients.");
  }
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || width > 8000 || height > 8000) {
    throw new Error("SVG dimensions must be between 1 and 8000 pixels.");
  }
  // Validate and normalise using the same rules as the CSS export.
  buildGradientCss(type, angle, stops);
  const normalized = stops
    .map((stop) => {
      const color = normalizeHexColor(stop.color);
      if (!color) throw new Error("Every gradient stop needs a valid HEX colour.");
      return { color, position: Math.round(stop.position * 100) / 100 };
    })
    .sort((a, b) => a.position - b.position);
  const stopXml = normalized
    .map((stop) => `<stop offset="${stop.position}%" stop-color="${stop.color}"/>`)
    .join("");
  const round = (value: number) => Math.round(value * 1000) / 1000;

  let defs: string;
  if (type === "linear") {
    const radians = (((angle % 360) + 360) % 360) * (Math.PI / 180);
    const dx = Math.sin(radians) * 50;
    const dy = -Math.cos(radians) * 50;
    defs = `<linearGradient id="gradient" x1="${round(50 - dx)}%" y1="${round(50 - dy)}%" x2="${round(50 + dx)}%" y2="${round(50 + dy)}%">${stopXml}</linearGradient>`;
  } else {
    defs = `<radialGradient id="gradient" cx="50%" cy="50%" r="70%">${stopXml}</radialGradient>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${defs}</defs><rect width="${width}" height="${height}" fill="url(#gradient)"/></svg>`;
}
