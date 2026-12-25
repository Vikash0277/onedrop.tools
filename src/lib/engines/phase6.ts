/**
 * phase6.ts — Engine functions for Phase 6 design tools.
 * Pure TypeScript. No React, no Next.js, no Node.js imports.
 */

/* ─────────────────────────────────────────────────────────────────────────── */
/* 1. Typography Scale Generator                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface TypographyScaleOptions {
  baseSize: number;
  ratio: number;
  steps: number;
  stepsBelow: number;
  unit: "px" | "rem";
}

export interface TypographyStep {
  name: string;
  px: number;
  rem: number;
  cssVar: string;
}

const STEP_NAMES_ABOVE = ["lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "8xl", "9xl"];
const STEP_NAMES_BELOW = ["sm", "xs", "2xs", "3xs"];

export function generateTypographyScale(opts: TypographyScaleOptions): TypographyStep[] {
  const { baseSize, ratio, steps, stepsBelow, unit } = opts;
  const remBase = 16;
  const result: TypographyStep[] = [];

  // Steps below base (smallest first)
  for (let i = stepsBelow; i >= 1; i--) {
    const px = parseFloat((baseSize / Math.pow(ratio, i)).toFixed(2));
    const rem = parseFloat((px / remBase).toFixed(4));
    const name = STEP_NAMES_BELOW[i - 1] ?? `${i}xs`;
    const value = unit === "rem" ? `${rem}rem` : `${px}px`;
    result.push({ name, px, rem, cssVar: `--text-${name}: ${value}` });
  }

  // Base step
  const basePx = parseFloat(baseSize.toFixed(2));
  const baseRem = parseFloat((basePx / remBase).toFixed(4));
  const baseValue = unit === "rem" ? `${baseRem}rem` : `${basePx}px`;
  result.push({ name: "base", px: basePx, rem: baseRem, cssVar: `--text-base: ${baseValue}` });

  // Steps above base
  for (let i = 1; i <= steps; i++) {
    const px = parseFloat((baseSize * Math.pow(ratio, i)).toFixed(2));
    const rem = parseFloat((px / remBase).toFixed(4));
    const name = STEP_NAMES_ABOVE[i - 1] ?? `${i + 1}xl`;
    const value = unit === "rem" ? `${rem}rem` : `${px}px`;
    result.push({ name, px, rem, cssVar: `--text-${name}: ${value}` });
  }

  return result;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 2. CSS Animation Generator                                                  */
/* ─────────────────────────────────────────────────────────────────────────── */

export type AnimationPreset =
  | "fade-in" | "fade-out" | "fade-in-up" | "fade-in-down" | "fade-in-left" | "fade-in-right"
  | "slide-in-up" | "slide-in-down" | "slide-in-left" | "slide-in-right"
  | "zoom-in" | "zoom-out" | "bounce" | "pulse" | "spin" | "ping"
  | "shake" | "wobble" | "flip-x" | "flip-y" | "rubber-band" | "jello"
  | "swing" | "tada" | "heartbeat" | "float";

export interface AnimationOptions {
  preset: AnimationPreset;
  duration: number;
  delay: number;
  iterationCount: string;
  timingFunction: string;
  fillMode: "none" | "forwards" | "backwards" | "both";
  selector: string;
}

export interface AnimationResult {
  keyframes: string;
  rule: string;
  full: string;
}

export interface AnimationPresetInfo {
  value: AnimationPreset;
  label: string;
  group: string;
}

const KEYFRAMES: Record<AnimationPreset, string> = {
  "fade-in": `@keyframes fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}`,
  "fade-out": `@keyframes fade-out {
  from { opacity: 1; }
  to   { opacity: 0; }
}`,
  "fade-in-up": `@keyframes fade-in-up {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}`,
  "fade-in-down": `@keyframes fade-in-down {
  from { opacity: 0; transform: translateY(-24px); }
  to   { opacity: 1; transform: translateY(0); }
}`,
  "fade-in-left": `@keyframes fade-in-left {
  from { opacity: 0; transform: translateX(-24px); }
  to   { opacity: 1; transform: translateX(0); }
}`,
  "fade-in-right": `@keyframes fade-in-right {
  from { opacity: 0; transform: translateX(24px); }
  to   { opacity: 1; transform: translateX(0); }
}`,
  "slide-in-up": `@keyframes slide-in-up {
  from { transform: translateY(100%); }
  to   { transform: translateY(0); }
}`,
  "slide-in-down": `@keyframes slide-in-down {
  from { transform: translateY(-100%); }
  to   { transform: translateY(0); }
}`,
  "slide-in-left": `@keyframes slide-in-left {
  from { transform: translateX(-100%); }
  to   { transform: translateX(0); }
}`,
  "slide-in-right": `@keyframes slide-in-right {
  from { transform: translateX(100%); }
  to   { transform: translateX(0); }
}`,
  "zoom-in": `@keyframes zoom-in {
  from { opacity: 0; transform: scale(0.5); }
  to   { opacity: 1; transform: scale(1); }
}`,
  "zoom-out": `@keyframes zoom-out {
  from { opacity: 1; transform: scale(1); }
  to   { opacity: 0; transform: scale(0.5); }
}`,
  "bounce": `@keyframes bounce {
  0%, 100% { transform: translateY(0); animation-timing-function: cubic-bezier(0.8,0,1,1); }
  50%       { transform: translateY(-25%); animation-timing-function: cubic-bezier(0,0,0.2,1); }
}`,
  "pulse": `@keyframes pulse {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.5; }
}`,
  "spin": `@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}`,
  "ping": `@keyframes ping {
  75%, 100% { transform: scale(2); opacity: 0; }
}`,
  "shake": `@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-6px); }
  20%, 40%, 60%, 80% { transform: translateX(6px); }
}`,
  "wobble": `@keyframes wobble {
  0%  { transform: translateX(0); }
  15% { transform: translateX(-25px) rotate(-5deg); }
  30% { transform: translateX(20px) rotate(3deg); }
  45% { transform: translateX(-15px) rotate(-3deg); }
  60% { transform: translateX(10px) rotate(2deg); }
  75% { transform: translateX(-5px) rotate(-1deg); }
  100%{ transform: translateX(0); }
}`,
  "flip-x": `@keyframes flip-x {
  from { transform: perspective(400px) rotateX(90deg); opacity: 0; }
  to   { transform: perspective(400px) rotateX(0deg); opacity: 1; }
}`,
  "flip-y": `@keyframes flip-y {
  from { transform: perspective(400px) rotateY(90deg); opacity: 0; }
  to   { transform: perspective(400px) rotateY(0deg); opacity: 1; }
}`,
  "rubber-band": `@keyframes rubber-band {
  0%   { transform: scale(1); }
  30%  { transform: scaleX(1.25) scaleY(0.75); }
  40%  { transform: scaleX(0.75) scaleY(1.25); }
  50%  { transform: scaleX(1.15) scaleY(0.85); }
  65%  { transform: scaleX(0.95) scaleY(1.05); }
  75%  { transform: scaleX(1.05) scaleY(0.95); }
  100% { transform: scale(1); }
}`,
  "jello": `@keyframes jello {
  0%, 11.1%, 100% { transform: none; }
  22.2% { transform: skewX(-12.5deg) skewY(-12.5deg); }
  33.3% { transform: skewX(6.25deg) skewY(6.25deg); }
  44.4% { transform: skewX(-3.125deg) skewY(-3.125deg); }
  55.5% { transform: skewX(1.5625deg) skewY(1.5625deg); }
  66.6% { transform: skewX(-0.78125deg) skewY(-0.78125deg); }
  77.7% { transform: skewX(0.390625deg) skewY(0.390625deg); }
  88.8% { transform: skewX(-0.195313deg) skewY(-0.195313deg); }
}`,
  "swing": `@keyframes swing {
  20%  { transform: rotate(15deg); }
  40%  { transform: rotate(-10deg); }
  60%  { transform: rotate(5deg); }
  80%  { transform: rotate(-5deg); }
  100% { transform: rotate(0deg); }
}`,
  "tada": `@keyframes tada {
  0%   { transform: scale(1); }
  10%, 20% { transform: scale(0.9) rotate(-3deg); }
  30%, 50%, 70%, 90% { transform: scale(1.1) rotate(3deg); }
  40%, 60%, 80% { transform: scale(1.1) rotate(-3deg); }
  100% { transform: scale(1) rotate(0); }
}`,
  "heartbeat": `@keyframes heartbeat {
  0%   { transform: scale(1); }
  14%  { transform: scale(1.3); }
  28%  { transform: scale(1); }
  42%  { transform: scale(1.3); }
  70%  { transform: scale(1); }
}`,
  "float": `@keyframes float {
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-12px); }
}`,
};

const PRESET_INFO: AnimationPresetInfo[] = [
  { value: "fade-in",        label: "Fade In",         group: "Fade" },
  { value: "fade-out",       label: "Fade Out",        group: "Fade" },
  { value: "fade-in-up",     label: "Fade In Up",      group: "Fade" },
  { value: "fade-in-down",   label: "Fade In Down",    group: "Fade" },
  { value: "fade-in-left",   label: "Fade In Left",    group: "Fade" },
  { value: "fade-in-right",  label: "Fade In Right",   group: "Fade" },
  { value: "slide-in-up",    label: "Slide In Up",     group: "Slide" },
  { value: "slide-in-down",  label: "Slide In Down",   group: "Slide" },
  { value: "slide-in-left",  label: "Slide In Left",   group: "Slide" },
  { value: "slide-in-right", label: "Slide In Right",  group: "Slide" },
  { value: "zoom-in",        label: "Zoom In",         group: "Scale" },
  { value: "zoom-out",       label: "Zoom Out",        group: "Scale" },
  { value: "bounce",         label: "Bounce",          group: "Attention" },
  { value: "pulse",          label: "Pulse",           group: "Attention" },
  { value: "spin",           label: "Spin",            group: "Attention" },
  { value: "ping",           label: "Ping",            group: "Attention" },
  { value: "float",          label: "Float",           group: "Attention" },
  { value: "heartbeat",      label: "Heartbeat",       group: "Attention" },
  { value: "shake",          label: "Shake",           group: "Playful" },
  { value: "wobble",         label: "Wobble",          group: "Playful" },
  { value: "rubber-band",    label: "Rubber Band",     group: "Playful" },
  { value: "jello",          label: "Jello",           group: "Playful" },
  { value: "swing",          label: "Swing",           group: "Playful" },
  { value: "tada",           label: "Tada",            group: "Playful" },
  { value: "flip-x",         label: "Flip X",          group: "3D" },
  { value: "flip-y",         label: "Flip Y",          group: "3D" },
];

export function getAnimationPresets(): AnimationPresetInfo[] {
  return PRESET_INFO;
}

export function generateCssAnimation(opts: AnimationOptions): AnimationResult {
  const { preset, duration, delay, iterationCount, timingFunction, fillMode, selector } = opts;
  const keyframes = KEYFRAMES[preset] ?? "";

  const rule = `${selector || ".element"} {
  animation-name: ${preset};
  animation-duration: ${duration}s;
  animation-delay: ${delay}s;
  animation-iteration-count: ${iterationCount};
  animation-timing-function: ${timingFunction};
  animation-fill-mode: ${fillMode};
}`;

  const full = `${keyframes}\n\n${rule}`;
  return { keyframes, rule, full };
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 3. Tailwind Color Converter                                                 */
/* ─────────────────────────────────────────────────────────────────────────── */

// Full Tailwind v3 default palette
const TAILWIND_PALETTE: Record<string, string> = {
  "slate-50": "#f8fafc", "slate-100": "#f1f5f9", "slate-200": "#e2e8f0", "slate-300": "#cbd5e1",
  "slate-400": "#94a3b8", "slate-500": "#64748b", "slate-600": "#475569", "slate-700": "#334155",
  "slate-800": "#1e293b", "slate-900": "#0f172a", "slate-950": "#020617",
  "gray-50": "#f9fafb", "gray-100": "#f3f4f6", "gray-200": "#e5e7eb", "gray-300": "#d1d5db",
  "gray-400": "#9ca3af", "gray-500": "#6b7280", "gray-600": "#4b5563", "gray-700": "#374151",
  "gray-800": "#1f2937", "gray-900": "#111827", "gray-950": "#030712",
  "zinc-50": "#fafafa", "zinc-100": "#f4f4f5", "zinc-200": "#e4e4e7", "zinc-300": "#d4d4d8",
  "zinc-400": "#a1a1aa", "zinc-500": "#71717a", "zinc-600": "#52525b", "zinc-700": "#3f3f46",
  "zinc-800": "#27272a", "zinc-900": "#18181b", "zinc-950": "#09090b",
  "neutral-50": "#fafafa", "neutral-100": "#f5f5f5", "neutral-200": "#e5e5e5", "neutral-300": "#d4d4d4",
  "neutral-400": "#a3a3a3", "neutral-500": "#737373", "neutral-600": "#525252", "neutral-700": "#404040",
  "neutral-800": "#262626", "neutral-900": "#171717", "neutral-950": "#0a0a0a",
  "stone-50": "#fafaf9", "stone-100": "#f5f5f4", "stone-200": "#e7e5e4", "stone-300": "#d6d3d1",
  "stone-400": "#a8a29e", "stone-500": "#78716c", "stone-600": "#57534e", "stone-700": "#44403c",
  "stone-800": "#292524", "stone-900": "#1c1917", "stone-950": "#0c0a09",
  "red-50": "#fef2f2", "red-100": "#fee2e2", "red-200": "#fecaca", "red-300": "#fca5a5",
  "red-400": "#f87171", "red-500": "#ef4444", "red-600": "#dc2626", "red-700": "#b91c1c",
  "red-800": "#991b1b", "red-900": "#7f1d1d", "red-950": "#450a0a",
  "orange-50": "#fff7ed", "orange-100": "#ffedd5", "orange-200": "#fed7aa", "orange-300": "#fdba74",
  "orange-400": "#fb923c", "orange-500": "#f97316", "orange-600": "#ea580c", "orange-700": "#c2410c",
  "orange-800": "#9a3412", "orange-900": "#7c2d12", "orange-950": "#431407",
  "amber-50": "#fffbeb", "amber-100": "#fef3c7", "amber-200": "#fde68a", "amber-300": "#fcd34d",
  "amber-400": "#fbbf24", "amber-500": "#f59e0b", "amber-600": "#d97706", "amber-700": "#b45309",
  "amber-800": "#92400e", "amber-900": "#78350f", "amber-950": "#451a03",
  "yellow-50": "#fefce8", "yellow-100": "#fef9c3", "yellow-200": "#fef08a", "yellow-300": "#fde047",
  "yellow-400": "#facc15", "yellow-500": "#eab308", "yellow-600": "#ca8a04", "yellow-700": "#a16207",
  "yellow-800": "#854d0e", "yellow-900": "#713f12", "yellow-950": "#422006",
  "lime-50": "#f7fee7", "lime-100": "#ecfccb", "lime-200": "#d9f99d", "lime-300": "#bef264",
  "lime-400": "#a3e635", "lime-500": "#84cc16", "lime-600": "#65a30d", "lime-700": "#4d7c0f",
  "lime-800": "#3f6212", "lime-900": "#365314", "lime-950": "#1a2e05",
  "green-50": "#f0fdf4", "green-100": "#dcfce7", "green-200": "#bbf7d0", "green-300": "#86efac",
  "green-400": "#4ade80", "green-500": "#22c55e", "green-600": "#16a34a", "green-700": "#15803d",
  "green-800": "#166534", "green-900": "#14532d", "green-950": "#052e16",
  "emerald-50": "#ecfdf5", "emerald-100": "#d1fae5", "emerald-200": "#a7f3d0", "emerald-300": "#6ee7b7",
  "emerald-400": "#34d399", "emerald-500": "#10b981", "emerald-600": "#059669", "emerald-700": "#047857",
  "emerald-800": "#065f46", "emerald-900": "#064e3b", "emerald-950": "#022c22",
  "teal-50": "#f0fdfa", "teal-100": "#ccfbf1", "teal-200": "#99f6e4", "teal-300": "#5eead4",
  "teal-400": "#2dd4bf", "teal-500": "#14b8a6", "teal-600": "#0d9488", "teal-700": "#0f766e",
  "teal-800": "#115e59", "teal-900": "#134e4a", "teal-950": "#042f2e",
  "cyan-50": "#ecfeff", "cyan-100": "#cffafe", "cyan-200": "#a5f3fc", "cyan-300": "#67e8f9",
  "cyan-400": "#22d3ee", "cyan-500": "#06b6d4", "cyan-600": "#0891b2", "cyan-700": "#0e7490",
  "cyan-800": "#155e75", "cyan-900": "#164e63", "cyan-950": "#083344",
  "sky-50": "#f0f9ff", "sky-100": "#e0f2fe", "sky-200": "#bae6fd", "sky-300": "#7dd3fc",
  "sky-400": "#38bdf8", "sky-500": "#0ea5e9", "sky-600": "#0284c7", "sky-700": "#0369a1",
  "sky-800": "#075985", "sky-900": "#0c4a6e", "sky-950": "#082f49",
  "blue-50": "#eff6ff", "blue-100": "#dbeafe", "blue-200": "#bfdbfe", "blue-300": "#93c5fd",
  "blue-400": "#60a5fa", "blue-500": "#3b82f6", "blue-600": "#2563eb", "blue-700": "#1d4ed8",
  "blue-800": "#1e40af", "blue-900": "#1e3a8a", "blue-950": "#172554",
  "indigo-50": "#eef2ff", "indigo-100": "#e0e7ff", "indigo-200": "#c7d2fe", "indigo-300": "#a5b4fc",
  "indigo-400": "#818cf8", "indigo-500": "#6366f1", "indigo-600": "#4f46e5", "indigo-700": "#4338ca",
  "indigo-800": "#3730a3", "indigo-900": "#312e81", "indigo-950": "#1e1b4b",
  "violet-50": "#f5f3ff", "violet-100": "#ede9fe", "violet-200": "#ddd6fe", "violet-300": "#c4b5fd",
  "violet-400": "#a78bfa", "violet-500": "#8b5cf6", "violet-600": "#7c3aed", "violet-700": "#6d28d9",
  "violet-800": "#5b21b6", "violet-900": "#4c1d95", "violet-950": "#2e1065",
  "purple-50": "#faf5ff", "purple-100": "#f3e8ff", "purple-200": "#e9d5ff", "purple-300": "#d8b4fe",
  "purple-400": "#c084fc", "purple-500": "#a855f7", "purple-600": "#9333ea", "purple-700": "#7e22ce",
  "purple-800": "#6b21a8", "purple-900": "#581c87", "purple-950": "#3b0764",
  "fuchsia-50": "#fdf4ff", "fuchsia-100": "#fae8ff", "fuchsia-200": "#f5d0fe", "fuchsia-300": "#f0abfc",
  "fuchsia-400": "#e879f9", "fuchsia-500": "#d946ef", "fuchsia-600": "#c026d3", "fuchsia-700": "#a21caf",
  "fuchsia-800": "#86198f", "fuchsia-900": "#701a75", "fuchsia-950": "#4a044e",
  "pink-50": "#fdf2f8", "pink-100": "#fce7f3", "pink-200": "#fbcfe8", "pink-300": "#f9a8d4",
  "pink-400": "#f472b6", "pink-500": "#ec4899", "pink-600": "#db2777", "pink-700": "#be185d",
  "pink-800": "#9d174d", "pink-900": "#831843", "pink-950": "#500724",
  "rose-50": "#fff1f2", "rose-100": "#ffe4e6", "rose-200": "#fecdd3", "rose-300": "#fda4af",
  "rose-400": "#fb7185", "rose-500": "#f43f5e", "rose-600": "#e11d48", "rose-700": "#be123c",
  "rose-800": "#9f1239", "rose-900": "#881337", "rose-950": "#4c0519",
};

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

export interface TailwindColorMatch {
  name: string;
  hex: string;
  distance: number;
}

export function findNearestTailwindColors(hex: string, top = 5): TailwindColorMatch[] {
  const rgb = hexToRgb(hex);
  if (!rgb) return [];

  const results: TailwindColorMatch[] = Object.entries(TAILWIND_PALETTE).map(([name, h]) => {
    const c = hexToRgb(h);
    if (!c) return { name, hex: h, distance: Infinity };
    const dist = Math.sqrt(
      Math.pow(rgb[0] - c[0], 2) + Math.pow(rgb[1] - c[1], 2) + Math.pow(rgb[2] - c[2], 2)
    );
    return { name, hex: h, distance: dist };
  });

  return results.sort((a, b) => a.distance - b.distance).slice(0, top);
}

export function tailwindColorToHex(name: string): string | null {
  const key = name.trim().toLowerCase();
  return TAILWIND_PALETTE[key] ?? null;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 4. Font Pairing Tool                                                        */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface FontInfo {
  family: string;
  category: string;
  weight: number;
}

export interface FontPair {
  heading: FontInfo;
  body: FontInfo;
  style: "classic" | "modern" | "editorial" | "humanist" | "geometric";
  description: string;
  googleFontUrl: string;
}

const FONT_PAIRS: FontPair[] = [
  {
    heading: { family: "Playfair Display", category: "serif", weight: 700 },
    body: { family: "Source Sans 3", category: "sans-serif", weight: 400 },
    style: "classic",
    description: "Elegant serif headline with a neutral, readable body — great for editorial and blog.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Source+Sans+3:wght@400&display=swap",
  },
  {
    heading: { family: "Merriweather", category: "serif", weight: 700 },
    body: { family: "Open Sans", category: "sans-serif", weight: 400 },
    style: "classic",
    description: "High-contrast serif with a highly legible body sans — a timeless content pairing.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Merriweather:wght@700&family=Open+Sans:wght@400&display=swap",
  },
  {
    heading: { family: "Lora", category: "serif", weight: 700 },
    body: { family: "Lato", category: "sans-serif", weight: 400 },
    style: "classic",
    description: "Warm, calligraphic serif heading with a smooth sans body for articles and landing pages.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Lora:wght@700&family=Lato:wght@400&display=swap",
  },
  {
    heading: { family: "Inter", category: "sans-serif", weight: 700 },
    body: { family: "Inter", category: "sans-serif", weight: 400 },
    style: "modern",
    description: "Single-family system using weight contrast — clean and efficient for dashboards and apps.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap",
  },
  {
    heading: { family: "Syne", category: "sans-serif", weight: 800 },
    body: { family: "DM Sans", category: "sans-serif", weight: 400 },
    style: "modern",
    description: "Geometric, wide heading with a friendly rounded body — popular for SaaS and startups.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Syne:wght@800&family=DM+Sans:wght@400&display=swap",
  },
  {
    heading: { family: "Space Grotesk", category: "sans-serif", weight: 700 },
    body: { family: "Manrope", category: "sans-serif", weight: 400 },
    style: "modern",
    description: "Technical, slightly quirky heading with an elegant body — ideal for tech products.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&family=Manrope:wght@400&display=swap",
  },
  {
    heading: { family: "Cormorant Garamond", category: "serif", weight: 700 },
    body: { family: "Proza Libre", category: "sans-serif", weight: 400 },
    style: "editorial",
    description: "High-contrast classical serif with a legible humanist body — refined and literary.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&family=Proza+Libre:wght@400&display=swap",
  },
  {
    heading: { family: "DM Serif Display", category: "serif", weight: 400 },
    body: { family: "DM Sans", category: "sans-serif", weight: 400 },
    style: "editorial",
    description: "Sister fonts from the same designer — the contrast between them is built in.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400&display=swap",
  },
  {
    heading: { family: "Raleway", category: "sans-serif", weight: 700 },
    body: { family: "Roboto", category: "sans-serif", weight: 400 },
    style: "humanist",
    description: "Elegant thin-stroke heading with one of the most readable body fonts — versatile.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Raleway:wght@700&family=Roboto:wght@400&display=swap",
  },
  {
    heading: { family: "Nunito", category: "sans-serif", weight: 700 },
    body: { family: "Nunito Sans", category: "sans-serif", weight: 400 },
    style: "humanist",
    description: "Rounded, friendly heading and body — excellent for apps, children's content and onboarding.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Nunito:wght@700&family=Nunito+Sans:wght@400&display=swap",
  },
  {
    heading: { family: "Montserrat", category: "sans-serif", weight: 700 },
    body: { family: "Source Serif 4", category: "serif", weight: 400 },
    style: "geometric",
    description: "Geometric, uppercase-first heading reversed with a readable serifed body — editorial and bold.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Montserrat:wght@700&family=Source+Serif+4:wght@400&display=swap",
  },
  {
    heading: { family: "Urbanist", category: "sans-serif", weight: 700 },
    body: { family: "Plus Jakarta Sans", category: "sans-serif", weight: 400 },
    style: "geometric",
    description: "Low-contrast geometric heading with a modern, proportional body — startup and fintech.",
    googleFontUrl: "https://fonts.googleapis.com/css2?family=Urbanist:wght@700&family=Plus+Jakarta+Sans:wght@400&display=swap",
  },
];

export function getFontPairs(): FontPair[] {
  return FONT_PAIRS;
}

export function getFontCssVariables(pair: FontPair): string {
  return `:root {
  --font-heading: "${pair.heading.family}", ${pair.heading.category};
  --font-body: "${pair.body.family}", ${pair.body.category};
}

/* Import from Google Fonts */
/* ${pair.googleFontUrl} */

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
  font-weight: ${pair.heading.weight};
}

body, p {
  font-family: var(--font-body);
  font-weight: ${pair.body.weight};
}`;
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 5. Icon Font Preview (Unicode reference)                                    */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface IconEntry {
  name: string;
  unicode: string;
  category: string;
  tags: string[];
}

const ICON_FONT_REFERENCE: IconEntry[] = [
  // Arrows
  { name: "arrow-left", unicode: "f060", category: "Arrows", tags: ["back", "previous", "left"] },
  { name: "arrow-right", unicode: "f061", category: "Arrows", tags: ["next", "forward", "right"] },
  { name: "arrow-up", unicode: "f062", category: "Arrows", tags: ["up", "ascend"] },
  { name: "arrow-down", unicode: "f063", category: "Arrows", tags: ["down", "descend"] },
  { name: "chevron-left", unicode: "f053", category: "Arrows", tags: ["back", "collapse"] },
  { name: "chevron-right", unicode: "f054", category: "Arrows", tags: ["forward", "expand"] },
  { name: "chevron-up", unicode: "f077", category: "Arrows", tags: ["up", "collapse"] },
  { name: "chevron-down", unicode: "f078", category: "Arrows", tags: ["down", "expand"] },
  { name: "angles-left", unicode: "f100", category: "Arrows", tags: ["double", "back"] },
  { name: "angles-right", unicode: "f101", category: "Arrows", tags: ["double", "forward"] },
  { name: "rotate-right", unicode: "f01e", category: "Arrows", tags: ["refresh", "reload"] },
  { name: "rotate-left", unicode: "f0e2", category: "Arrows", tags: ["undo", "back"] },
  { name: "up-down", unicode: "f338", category: "Arrows", tags: ["vertical", "resize"] },
  { name: "left-right", unicode: "f337", category: "Arrows", tags: ["horizontal", "resize"] },
  // Interface
  { name: "house", unicode: "f015", category: "Interface", tags: ["home", "main"] },
  { name: "magnifying-glass", unicode: "f002", category: "Interface", tags: ["search", "find", "zoom"] },
  { name: "gear", unicode: "f013", category: "Interface", tags: ["settings", "options", "config"] },
  { name: "bell", unicode: "f0f3", category: "Interface", tags: ["notification", "alert"] },
  { name: "envelope", unicode: "f0e0", category: "Interface", tags: ["email", "mail", "message"] },
  { name: "lock", unicode: "f023", category: "Interface", tags: ["secure", "password", "private"] },
  { name: "unlock", unicode: "f09c", category: "Interface", tags: ["open", "access"] },
  { name: "eye", unicode: "f06e", category: "Interface", tags: ["visible", "view", "show"] },
  { name: "eye-slash", unicode: "f070", category: "Interface", tags: ["hidden", "hide", "invisible"] },
  { name: "trash", unicode: "f1f8", category: "Interface", tags: ["delete", "remove", "bin"] },
  { name: "pen", unicode: "f304", category: "Interface", tags: ["edit", "write"] },
  { name: "copy", unicode: "f0c5", category: "Interface", tags: ["duplicate", "clipboard"] },
  { name: "paste", unicode: "f0ea", category: "Interface", tags: ["clipboard", "insert"] },
  { name: "scissors", unicode: "f0c4", category: "Interface", tags: ["cut", "clip"] },
  { name: "download", unicode: "f019", category: "Interface", tags: ["save", "export"] },
  { name: "upload", unicode: "f093", category: "Interface", tags: ["import", "send"] },
  { name: "share", unicode: "f064", category: "Interface", tags: ["send", "social"] },
  { name: "link", unicode: "f0c1", category: "Interface", tags: ["url", "chain", "connect"] },
  { name: "filter", unicode: "f0b0", category: "Interface", tags: ["sort", "refine"] },
  { name: "list", unicode: "f03a", category: "Interface", tags: ["items", "menu"] },
  { name: "grid", unicode: "f00a", category: "Interface", tags: ["tiles", "layout"] },
  { name: "bars", unicode: "f0c9", category: "Interface", tags: ["menu", "hamburger"] },
  { name: "xmark", unicode: "f00d", category: "Interface", tags: ["close", "cancel", "remove"] },
  { name: "check", unicode: "f00c", category: "Interface", tags: ["done", "confirm", "ok"] },
  { name: "plus", unicode: "2b", category: "Interface", tags: ["add", "new", "create"] },
  { name: "minus", unicode: "2d", category: "Interface", tags: ["remove", "subtract"] },
  // Files
  { name: "file", unicode: "f15b", category: "Files", tags: ["document", "blank"] },
  { name: "file-text", unicode: "f15c", category: "Files", tags: ["document", "text"] },
  { name: "file-pdf", unicode: "f1c1", category: "Files", tags: ["pdf", "acrobat"] },
  { name: "file-image", unicode: "f1c5", category: "Files", tags: ["image", "photo", "picture"] },
  { name: "file-code", unicode: "f1c9", category: "Files", tags: ["code", "source", "developer"] },
  { name: "file-csv", unicode: "f6dd", category: "Files", tags: ["data", "spreadsheet"] },
  { name: "folder", unicode: "f07b", category: "Files", tags: ["directory", "storage"] },
  { name: "folder-open", unicode: "f07c", category: "Files", tags: ["directory", "open"] },
  { name: "floppy-disk", unicode: "f0c7", category: "Files", tags: ["save", "disk"] },
  // Media
  { name: "play", unicode: "f04b", category: "Media", tags: ["start", "video", "audio"] },
  { name: "pause", unicode: "f04c", category: "Media", tags: ["stop", "hold"] },
  { name: "stop", unicode: "f04d", category: "Media", tags: ["end", "halt"] },
  { name: "forward", unicode: "f04e", category: "Media", tags: ["skip", "next"] },
  { name: "backward", unicode: "f04a", category: "Media", tags: ["previous", "rewind"] },
  { name: "volume-high", unicode: "f028", category: "Media", tags: ["sound", "audio", "loud"] },
  { name: "volume-xmark", unicode: "f6a9", category: "Media", tags: ["mute", "silent", "no sound"] },
  { name: "camera", unicode: "f030", category: "Media", tags: ["photo", "picture", "image"] },
  { name: "image", unicode: "f03e", category: "Media", tags: ["picture", "photo", "gallery"] },
  { name: "video", unicode: "f03d", category: "Media", tags: ["film", "movie", "camera"] },
  { name: "microphone", unicode: "f130", category: "Media", tags: ["record", "audio", "voice"] },
  { name: "music", unicode: "f001", category: "Media", tags: ["audio", "note", "song"] },
  // People
  { name: "user", unicode: "f007", category: "People", tags: ["person", "account", "profile"] },
  { name: "users", unicode: "f0c0", category: "People", tags: ["group", "team", "people"] },
  { name: "user-plus", unicode: "f234", category: "People", tags: ["add user", "register"] },
  { name: "user-minus", unicode: "f503", category: "People", tags: ["remove user"] },
  { name: "address-card", unicode: "f2bb", category: "People", tags: ["contact", "vcard", "id"] },
  // Commerce
  { name: "cart-shopping", unicode: "f07a", category: "Commerce", tags: ["buy", "shop", "basket"] },
  { name: "bag-shopping", unicode: "f290", category: "Commerce", tags: ["buy", "shop", "purchase"] },
  { name: "credit-card", unicode: "f09d", category: "Commerce", tags: ["payment", "bank", "card"] },
  { name: "wallet", unicode: "f555", category: "Commerce", tags: ["money", "pay", "finance"] },
  { name: "receipt", unicode: "e243", category: "Commerce", tags: ["bill", "invoice", "payment"] },
  { name: "tag", unicode: "f02b", category: "Commerce", tags: ["label", "price", "product"] },
  { name: "percent", unicode: "25", category: "Commerce", tags: ["discount", "rate", "tax"] },
  // Communication
  { name: "comment", unicode: "f075", category: "Communication", tags: ["message", "chat", "text"] },
  { name: "comments", unicode: "f086", category: "Communication", tags: ["chat", "discussion"] },
  { name: "phone", unicode: "f095", category: "Communication", tags: ["call", "telephone"] },
  { name: "at", unicode: "40", category: "Communication", tags: ["email", "address"] },
  { name: "paper-plane", unicode: "f1d8", category: "Communication", tags: ["send", "submit", "email"] },
  // Status
  { name: "circle-check", unicode: "f058", category: "Status", tags: ["success", "ok", "done"] },
  { name: "circle-xmark", unicode: "f057", category: "Status", tags: ["error", "fail", "cancel"] },
  { name: "circle-info", unicode: "f05a", category: "Status", tags: ["info", "help", "about"] },
  { name: "triangle-exclamation", unicode: "f071", category: "Status", tags: ["warning", "alert", "caution"] },
  { name: "circle-exclamation", unicode: "f06a", category: "Status", tags: ["error", "danger"] },
  { name: "spinner", unicode: "f110", category: "Status", tags: ["loading", "wait", "progress"] },
  // Tech
  { name: "code", unicode: "f121", category: "Tech", tags: ["developer", "programming", "source"] },
  { name: "terminal", unicode: "f120", category: "Tech", tags: ["command", "cli", "shell"] },
  { name: "database", unicode: "f1c0", category: "Tech", tags: ["data", "storage", "sql"] },
  { name: "server", unicode: "f233", category: "Tech", tags: ["backend", "hosting", "cloud"] },
  { name: "wifi", unicode: "f1eb", category: "Tech", tags: ["network", "internet", "wireless"] },
  { name: "bug", unicode: "f188", category: "Tech", tags: ["error", "debug", "issue"] },
  { name: "qrcode", unicode: "f029", category: "Tech", tags: ["scan", "barcode", "mobile"] },
  { name: "barcode", unicode: "f02a", category: "Tech", tags: ["scan", "product", "sku"] },
  { name: "print", unicode: "f02f", category: "Tech", tags: ["document", "paper"] },
  { name: "keyboard", unicode: "f11c", category: "Tech", tags: ["input", "type", "computer"] },
];

export function getIconFontReference(): IconEntry[] {
  return ICON_FONT_REFERENCE;
}

export function searchIconFont(query: string, icons: IconEntry[] = ICON_FONT_REFERENCE): IconEntry[] {
  if (!query.trim()) return icons;
  const q = query.toLowerCase();
  return icons.filter(
    (ic) =>
      ic.name.includes(q) ||
      ic.tags.some((t) => t.includes(q)) ||
      ic.category.toLowerCase().includes(q)
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 6. parseAnyColor (utility used by components)                               */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface ParsedColor {
  hex: string;
  r: number;
  g: number;
  b: number;
  hsl: { h: number; s: number; l: number };
}

export function parseAnyColor(input: string): ParsedColor | null {
  const clean = input.trim();
  // HEX
  const hexMatch = clean.match(/^#?([0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const hex = `#${hexMatch[1].toLowerCase()}`;
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    return { hex, r: rgb[0], g: rgb[1], b: rgb[2], hsl: rgbToHsl(rgb[0], rgb[1], rgb[2]) };
  }
  // rgb(r, g, b)
  const rgbMatch = clean.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    const r = Math.min(255, parseInt(rgbMatch[1]));
    const g = Math.min(255, parseInt(rgbMatch[2]));
    const b = Math.min(255, parseInt(rgbMatch[3]));
    const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    return { hex, r, g, b, hsl: rgbToHsl(r, g, b) };
  }
  return null;
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}
