import { formatConvertedValue } from "./converters";

export interface UnitPairDefinition {
  slug: string;
  title: string;
  category: "length" | "weight" | "volume" | "area" | "time" | "data" | "speed" | "temperature";
  fromLabel: string;
  toLabel: string;
  fromFactor: number;
  toFactor: number;
  note?: string;
}

const PAIRS: Array<Omit<UnitPairDefinition, "slug" | "title"> & { slug: string; title: string }> = [
  { slug: "km-to-m", title: "km to M", category: "length", fromLabel: "Kilometres", toLabel: "Metres", fromFactor: 1000, toFactor: 1 },
  { slug: "km-to-feet", title: "km to Feet", category: "length", fromLabel: "Kilometres", toLabel: "Feet", fromFactor: 1000, toFactor: 0.3048 },
  { slug: "km-to-inches", title: "km to Inches", category: "length", fromLabel: "Kilometres", toLabel: "Inches", fromFactor: 1000, toFactor: 0.0254 },
  { slug: "km-to-cm", title: "km to cm", category: "length", fromLabel: "Kilometres", toLabel: "Centimetres", fromFactor: 1000, toFactor: 0.01 },
  { slug: "miles-to-feet", title: "Miles to Feet", category: "length", fromLabel: "Miles", toLabel: "Feet", fromFactor: 1609.344, toFactor: 0.3048 },
  { slug: "m-to-feet", title: "M to Feet", category: "length", fromLabel: "Metres", toLabel: "Feet", fromFactor: 1, toFactor: 0.3048 },
  { slug: "feet-to-inches", title: "Feet to Inches", category: "length", fromLabel: "Feet", toLabel: "Inches", fromFactor: 0.3048, toFactor: 0.0254 },
  { slug: "cm-to-feet", title: "cm to Feet", category: "length", fromLabel: "Centimetres", toLabel: "Feet", fromFactor: 0.01, toFactor: 0.3048 },
  { slug: "kg-to-g", title: "kg to G", category: "weight", fromLabel: "Kilograms", toLabel: "Grams", fromFactor: 1, toFactor: 0.001 },
  { slug: "lbs-to-oz", title: "lbs to oz", category: "weight", fromLabel: "Pounds", toLabel: "Ounces", fromFactor: 0.45359237, toFactor: 0.028349523125 },
  { slug: "lbs-to-g", title: "lbs to G", category: "weight", fromLabel: "Pounds", toLabel: "Grams", fromFactor: 0.45359237, toFactor: 0.001 },
  { slug: "g-to-oz", title: "G to oz", category: "weight", fromLabel: "Grams", toLabel: "Ounces", fromFactor: 0.001, toFactor: 0.028349523125 },
  { slug: "oz-to-g", title: "oz to G", category: "weight", fromLabel: "Ounces", toLabel: "Grams", fromFactor: 0.028349523125, toFactor: 0.001 },
  { slug: "liters-to-ml", title: "Liters to ml", category: "volume", fromLabel: "Litres", toLabel: "Millilitres", fromFactor: 1, toFactor: 0.001 },
  { slug: "gallons-to-liters", title: "Gallons to Liters", category: "volume", fromLabel: "US Gallons", toLabel: "Litres", fromFactor: 3.785411784, toFactor: 1 },
  { slug: "cups-to-ml", title: "Cups to ml", category: "volume", fromLabel: "US Cups", toLabel: "Millilitres", fromFactor: 0.2365882365, toFactor: 0.001 },
  { slug: "sq-ft-to-sq-yards", title: "Sq. Ft to Sq. Yards", category: "area", fromLabel: "Square Feet", toLabel: "Square Yards", fromFactor: 0.09290304, toFactor: 0.83612736 },
  { slug: "acres-to-sq-ft", title: "Acres to Sq. Ft", category: "area", fromLabel: "Acres", toLabel: "Square Feet", fromFactor: 4046.8564224, toFactor: 0.09290304 },
  { slug: "hectares-to-sq-m", title: "Hectares to Sq. M", category: "area", fromLabel: "Hectares", toLabel: "Square Metres", fromFactor: 10000, toFactor: 1 },
  { slug: "hours-to-minutes", title: "Hours to Minutes", category: "time", fromLabel: "Hours", toLabel: "Minutes", fromFactor: 3600, toFactor: 60 },
  { slug: "minutes-to-seconds", title: "Minutes to Seconds", category: "time", fromLabel: "Minutes", toLabel: "Seconds", fromFactor: 60, toFactor: 1 },
  { slug: "days-to-hours", title: "Days to Hours", category: "time", fromLabel: "Days", toLabel: "Hours", fromFactor: 86400, toFactor: 3600 },
  { slug: "kb-to-mb", title: "KB to MB", category: "data", fromLabel: "Kilobytes", toLabel: "Megabytes", fromFactor: 1000, toFactor: 1000000 },
  { slug: "kmh-to-mph", title: "km/h to mph", category: "speed", fromLabel: "Kilometres per hour", toLabel: "Miles per hour", fromFactor: 1000 / 3600, toFactor: 1609.344 / 3600 },
  { slug: "celsius-to-kelvin", title: "Celsius to Kelvin", category: "temperature", fromLabel: "Celsius", toLabel: "Kelvin", fromFactor: 1, toFactor: 1 },
];

export const UNIT_PAIRS: Record<string, UnitPairDefinition> = Object.fromEntries(
  PAIRS.map((pair) => [pair.slug, pair])
);

export function getUnitPair(slug: string): UnitPairDefinition {
  const pair = UNIT_PAIRS[slug];
  if (!pair) throw new Error(`Unknown unit pair: ${slug}`);
  return pair;
}

export function convertUnitPairValue(pair: UnitPairDefinition, value: number): number {
  if (!Number.isFinite(value)) throw new Error("Enter a valid number to convert.");
  if (pair.category === "temperature") {
    if (pair.slug === "celsius-to-kelvin") return value + 273.15;
    return ((value + 273.15 - 273.15) * pair.fromFactor) / pair.toFactor;
  }
  return (value * pair.fromFactor) / pair.toFactor;
}

export function convertUnitPair(slug: string, rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) throw new Error("Enter a value to convert.");
  const value = Number(trimmed);
  if (!Number.isFinite(value)) throw new Error("Enter a valid number to convert.");
  const pair = getUnitPair(slug);
  return formatConvertedValue(convertUnitPairValue(pair, value));
}

export function unitPairFormula(slug: string): string {
  const pair = getUnitPair(slug);
  if (pair.category === "temperature") return "Kelvin = Celsius + 273.15";
  return `1 ${pair.fromLabel} = ${formatConvertedValue(pair.fromFactor / pair.toFactor)} ${pair.toLabel}`;
}
