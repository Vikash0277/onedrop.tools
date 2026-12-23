import { hexToRgb, rgbToHsl } from "@/lib/engines/color";
import { hslToRgb, rgbToHex } from "@/lib/engines/colorTools";

export interface ShadeStop {
  step: number;
  hex: string;
  rgb: string;
  hsl: string;
}

export function generateColorShades(hexInput: string, count = 11): ShadeStop[] {
  const rgb = hexToRgb(hexInput);
  if (!rgb) {
    throw new Error("Enter a valid 3- or 6-digit HEX color such as #16a34a.");
  }
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const safeCount = Math.max(5, Math.min(15, Math.round(count)));
  const stops: ShadeStop[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const t = i / (safeCount - 1);
    const lightness = Math.round(96 - t * 84);
    const nextRgb = hslToRgb(hsl.h, hsl.s, lightness);
    const hex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
    stops.push({
      step: (i + 1) * 100,
      hex,
      rgb: `rgb(${nextRgb.r}, ${nextRgb.g}, ${nextRgb.b})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${lightness}%)`,
    });
  }
  return stops;
}

export interface MeshBlob {
  x: number;
  y: number;
  color: string;
  spread: number;
}

export function buildMeshGradientCss(baseColor: string, blobs: MeshBlob[]): string {
  const layers = blobs.map(
    (blob) =>
      `radial-gradient(at ${blob.x}% ${blob.y}%, ${blob.color} 0px, transparent ${blob.spread}%)`
  );
  return `background-color: ${baseColor};\nbackground-image:\n  ${layers.join(",\n  ")};`;
}

export function buildPlaceholderSvg(options: {
  width: number;
  height: number;
  bgColor: string;
  textColor: string;
  label?: string;
}): string {
  const w = Math.max(16, Math.min(4000, Math.round(options.width)));
  const h = Math.max(16, Math.min(4000, Math.round(options.height)));
  const label = (options.label?.trim() || `${w} × ${h}`)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const fontSize = Math.max(12, Math.min(96, Math.round(Math.min(w, h) / 7)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="${options.bgColor}"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${options.textColor}" font-family="system-ui, sans-serif" font-size="${fontSize}" font-weight="600">${label}</text>
</svg>`;
}

export type SvgPatternKind = "dots" | "grid" | "diagonal" | "waves";

export function buildSvgPattern(options: {
  kind: SvgPatternKind;
  size: number;
  strokeWidth: number;
  fgColor: string;
  bgColor: string;
  opacity: number;
}): { svg: string; cssBackground: string } {
  const size = Math.max(8, Math.min(120, Math.round(options.size)));
  const sw = Math.max(0.5, Math.min(12, options.strokeWidth));
  const op = Math.max(0.05, Math.min(1, options.opacity));
  const half = size / 2;

  let shape = "";
  if (options.kind === "dots") {
    shape = `<circle cx="${half}" cy="${half}" r="${Math.max(1, sw)}" fill="${options.fgColor}" fill-opacity="${op}"/>`;
  } else if (options.kind === "grid") {
    shape = `<path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="${options.fgColor}" stroke-width="${sw}" stroke-opacity="${op}"/>`;
  } else if (options.kind === "diagonal") {
    shape = `<path d="M 0 ${size} L ${size} 0 M -${half} ${half} L ${half} -${half} M ${half} ${size + half} L ${size + half} ${half}" fill="none" stroke="${options.fgColor}" stroke-width="${sw}" stroke-opacity="${op}"/>`;
  } else {
    shape = `<path d="M 0 ${half} Q ${size * 0.25} ${half - size * 0.25}, ${half} ${half} T ${size} ${half}" fill="none" stroke="${options.fgColor}" stroke-width="${sw}" stroke-opacity="${op}"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="100%" height="100%" fill="${options.bgColor}"/>
  ${shape}
</svg>`;
  const encoded = encodeURIComponent(svg).replace(/'/g, "%27").replace(/"/g, "%22");
  const cssBackground = `background-color: ${options.bgColor};\nbackground-image: url("data:image/svg+xml,${encoded}");`;
  return { svg, cssBackground };
}
