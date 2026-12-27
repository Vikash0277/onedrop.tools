import type { CalculatorDefinition } from "./mathPhase1";

function numberValue(values: Record<string, string>, id: string, label: string): number {
  const raw = (values[id] ?? "").trim();
  if (!raw) throw new Error(`Enter ${label.toLowerCase()}.`);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
  return value;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  if (value === 0) return "0";
  const rounded = Number(value.toPrecision(7));
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 10 });
}

const INGREDIENTS = {
  "all-purpose-flour": { label: "All-purpose flour", gramsPerCup: 120 },
  "granulated-sugar": { label: "Granulated sugar", gramsPerCup: 200 },
  "packed-brown-sugar": { label: "Packed brown sugar", gramsPerCup: 220 },
  "powdered-sugar": { label: "Powdered sugar", gramsPerCup: 120 },
  "rolled-oats": { label: "Rolled oats", gramsPerCup: 90 },
  "uncooked-rice": { label: "Uncooked rice", gramsPerCup: 185 },
  "cocoa-powder": { label: "Cocoa powder", gramsPerCup: 85 },
  butter: { label: "Butter", gramsPerCup: 227 },
  honey: { label: "Honey", gramsPerCup: 340 },
  milk: { label: "Milk", gramsPerCup: 244 },
  water: { label: "Water", gramsPerCup: 236.588 },
  "vegetable-oil": { label: "Vegetable oil", gramsPerCup: 218 },
} as const;

function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const h = (((hue % 360) + 360) % 360) / 360;
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs((h * 6) % 2 - 1));
  const offset = l - chroma / 2;
  const sector = Math.floor(h * 6);
  const channels: [number, number, number] =
    sector === 0 ? [chroma, x, 0]
      : sector === 1 ? [x, chroma, 0]
        : sector === 2 ? [0, chroma, x]
          : sector === 3 ? [0, x, chroma]
            : sector === 4 ? [x, 0, chroma]
              : [chroma, 0, x];
  return channels.map((channel) => Math.round((channel + offset) * 255)) as [number, number, number];
}

export const CONVERTERS_PHASE3: Record<string, CalculatorDefinition> = {
  "grams-to-cups": {
    slug: "grams-to-cups",
    title: "Grams to Cups",
    fields: [
      { id: "grams", label: "Weight in grams", placeholder: "e.g. 120" },
      {
        id: "ingredient",
        label: "Ingredient",
        type: "select",
        options: Object.entries(INGREDIENTS).map(([value, ingredient]) => ({
          value,
          label: ingredient.label,
        })),
      },
    ],
    sample: { grams: "120", ingredient: "all-purpose-flour" },
    compute: (values) => {
      const grams = numberValue(values, "grams", "Weight in grams");
      if (grams < 0) throw new Error("Weight must be zero or greater.");
      const key = values.ingredient || "all-purpose-flour";
      const ingredient = INGREDIENTS[key as keyof typeof INGREDIENTS];
      if (!ingredient) throw new Error("Choose a supported ingredient.");
      const cups = grams / ingredient.gramsPerCup;
      const cupLabel = Math.abs(cups) === 1 ? "US cup" : "US cups";
      return [
        `${formatNumber(grams)} g ${ingredient.label} = ${formatNumber(cups)} ${cupLabel}`,
        `Reference: about ${ingredient.gramsPerCup} g per US cup.`,
        "Ingredient weights vary by brand, grind and packing; use this as a kitchen estimate.",
      ].join("\n");
    },
  },
  "hsl-to-rgb": {
    slug: "hsl-to-rgb",
    title: "HSL to RGB",
    fields: [
      { id: "hue", label: "Hue (0–360°)", placeholder: "e.g. 120" },
      { id: "saturation", label: "Saturation (0–100%)", placeholder: "e.g. 100" },
      { id: "lightness", label: "Lightness (0–100%)", placeholder: "e.g. 50" },
    ],
    sample: { hue: "120", saturation: "100", lightness: "50" },
    compute: (values) => {
      const hue = numberValue(values, "hue", "Hue");
      const saturation = numberValue(values, "saturation", "Saturation");
      const lightness = numberValue(values, "lightness", "Lightness");
      if (hue < 0 || hue > 360) throw new Error("Hue must be between 0 and 360 degrees.");
      if (saturation < 0 || saturation > 100) throw new Error("Saturation must be between 0 and 100 percent.");
      if (lightness < 0 || lightness > 100) throw new Error("Lightness must be between 0 and 100 percent.");
      const [red, green, blue] = hslToRgb(hue, saturation, lightness);
      const hex = `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
      return [
        `RGB: rgb(${red}, ${green}, ${blue})`,
        `HEX: ${hex}`,
        `HSL: ${formatNumber(hue)}°, ${formatNumber(saturation)}%, ${formatNumber(lightness)}%`,
      ].join("\n");
    },
  },
  "lakh-to-million": {
    slug: "lakh-to-million",
    title: "Lakh to Million",
    fields: [{ id: "value", label: "Value in lakhs", placeholder: "e.g. 10" }],
    sample: { value: "10" },
    compute: (values) => {
      const lakh = numberValue(values, "value", "Value in lakhs");
      return [
        `${formatNumber(lakh)} lakh = ${formatNumber(lakh / 10)} million`,
        `= ${formatNumber(lakh / 100)} crore`,
        `= ${formatNumber(lakh / 100000)} billion`,
      ].join("\n");
    },
  },
};
