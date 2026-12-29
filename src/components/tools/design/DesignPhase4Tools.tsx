"use client";

import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import {
  checkPaletteColourBlindness,
  generateBlobPath,
  generateColorTints,
  generateCssPattern,
  generateDeviceFrame,
  type PatternKind,
} from "@/lib/engines/phase29";

function tool(slug: string, config: FormToolConfig) {
  return <ConfigFormTool slug={slug} config={config} />;
}

export function BlobShapeGenerator() {
  return tool("blob-shape-generator", {
    fields: [
      { id: "seed", label: "Shape seed", type: "number", defaultValue: "7" },
      { id: "points", label: "Points (4–12)", type: "number", defaultValue: "6", min: 4, max: 12 },
      { id: "jitter", label: "Jitter (0–0.35)", type: "number", defaultValue: "0.18", min: 0, max: 0.35, step: 0.01 },
    ],
    run: (v) => {
      const r = generateBlobPath(Number(v.seed), Number(v.points), Number(v.jitter));
      return `CSS clip-path\n${r.clipPath}\n\nSVG\n${r.svg}`;
    },
    outputLabel: "Blob shape SVG and clip-path",
    fileName: "blob-shape.txt",
    submitLabel: "Generate blob",
  });
}

const BLINDNESS_TYPES = ["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const;

export function ColorBlindnessPaletteChecker() {
  return tool("color-blindness-palette-checker", {
    fields: [
      { id: "palette", label: "Palette (comma-separated hex colors)", type: "text", defaultValue: "#2563eb, #16a34a, #ea580c, #dc2626" },
      { id: "type", label: "Vision type", type: "select", defaultValue: "deuteranopia", options: BLINDNESS_TYPES.map((t) => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) })) },
    ],
    run: (v) => {
      const colors = v.palette.split(/[\s,]+/).map((c) => c.trim()).filter(Boolean);
      if (colors.length === 0) throw new Error("Enter at least one hex color.");
      return colors.map((color) => {
        const simulated = checkPaletteColourBlindness(color, v.type as (typeof BLINDNESS_TYPES)[number]);
        return `${color.toUpperCase()}  →  ${simulated}`;
      }).join("\n");
    },
    outputLabel: "Simulated palette",
    fileName: "color-blindness-palette.txt",
    submitLabel: "Check palette",
  });
}

export function ColorTintsGenerator() {
  return tool("color-tints-generator", {
    fields: [
      { id: "hex", label: "Base color", type: "color", defaultValue: "#2563eb" },
      { id: "steps", label: "Tint steps (2–20)", type: "number", defaultValue: "10", min: 2, max: 20 },
    ],
    run: (v) => generateColorTints(v.hex, Number(v.steps)).map((t) => `${String(t.step).padStart(3)}%  ${t.hex}`).join("\n"),
    outputLabel: "Color tints",
    fileName: "color-tints.txt",
    live: true,
  });
}

const PATTERN_KINDS: PatternKind[] = ["dots", "stripes", "grid", "checks", "diagonal", "zigzag"];

export function CssPatternGenerator() {
  return tool("css-pattern-generator", {
    fields: [
      { id: "kind", label: "Pattern", type: "select", defaultValue: "dots", options: PATTERN_KINDS.map((k) => ({ value: k, label: k.charAt(0).toUpperCase() + k.slice(1) })) },
      { id: "foreground", label: "Foreground color", type: "color", defaultValue: "#2563eb" },
      { id: "background", label: "Background color", type: "color", defaultValue: "#f8fafc" },
      { id: "size", label: "Tile size (px)", type: "number", defaultValue: "24", min: 4, max: 200 },
    ],
    run: (v) => generateCssPattern(v.kind as PatternKind, v.foreground, v.background, Number(v.size)),
    outputLabel: "CSS pattern",
    fileName: "pattern.css",
    mimeType: "text/css",
    live: true,
  });
}

export function DeviceFrameGenerator() {
  return tool("device-frame-generator", {
    fields: [
      { id: "device", label: "Device", type: "select", defaultValue: "phone", options: [{ value: "phone", label: "Phone" }, { value: "tablet", label: "Tablet" }, { value: "laptop", label: "Laptop" }, { value: "browser", label: "Browser window" }] },
      { id: "color", label: "Frame color", type: "color", defaultValue: "#1f2937" },
    ],
    run: (v) => generateDeviceFrame(v.device as "phone" | "tablet" | "laptop" | "browser", v.color),
    outputLabel: "Device frame HTML and CSS",
    fileName: "device-frame.html",
    mimeType: "text/html",
    live: true,
  });
}
