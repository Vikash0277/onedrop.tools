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
  { slug: "acres-to-hectares", title: "Acres to Hectares", category: "area", fromLabel: "Acres", toLabel: "Hectares", fromFactor: 4046.8564224, toFactor: 10000 },
  { slug: "acres-to-sq-m", title: "Acres to Sq. M", category: "area", fromLabel: "Acres", toLabel: "Square Metres", fromFactor: 4046.8564224, toFactor: 1 },
  { slug: "acres-to-sq-yards", title: "Acres to Sq. Yards", category: "area", fromLabel: "Acres", toLabel: "Square Yards", fromFactor: 4046.8564224, toFactor: 0.83612736 },
  { slug: "cm-to-km", title: "cm to km", category: "length", fromLabel: "Centimetres", toLabel: "Kilometres", fromFactor: 0.01, toFactor: 1000 },
  { slug: "cm-to-m", title: "cm to M", category: "length", fromLabel: "Centimetres", toLabel: "Metres", fromFactor: 0.01, toFactor: 1 },
  { slug: "cm-to-miles", title: "cm to Miles", category: "length", fromLabel: "Centimetres", toLabel: "Miles", fromFactor: 0.01, toFactor: 1609.344 },
  { slug: "feet-to-km", title: "Feet to km", category: "length", fromLabel: "Feet", toLabel: "Kilometres", fromFactor: 0.3048, toFactor: 1000 },
  { slug: "feet-to-m", title: "Feet to M", category: "length", fromLabel: "Feet", toLabel: "Metres", fromFactor: 0.3048, toFactor: 1 },
  { slug: "feet-to-miles", title: "Feet to Miles", category: "length", fromLabel: "Feet", toLabel: "Miles", fromFactor: 0.3048, toFactor: 1609.344 },
  { slug: "cups-to-gallons", title: "Cups to Gallons", category: "volume", fromLabel: "US Cups", toLabel: "US Gallons", fromFactor: 0.2365882365, toFactor: 3.785411784 },
  { slug: "cups-to-liters", title: "Cups to Liters", category: "volume", fromLabel: "US Cups", toLabel: "Litres", fromFactor: 0.2365882365, toFactor: 1 },
  { slug: "cups-to-pints", title: "Cups to Pints", category: "volume", fromLabel: "US Cups", toLabel: "US Pints", fromFactor: 0.2365882365, toFactor: 0.473176473 },
  { slug: "gallons-to-cups", title: "Gallons to Cups", category: "volume", fromLabel: "US Gallons", toLabel: "US Cups", fromFactor: 3.785411784, toFactor: 0.2365882365 },
  { slug: "gallons-to-ml", title: "Gallons to ml", category: "volume", fromLabel: "US Gallons", toLabel: "Millilitres", fromFactor: 3.785411784, toFactor: 0.001 },
  { slug: "gallons-to-pints", title: "Gallons to Pints", category: "volume", fromLabel: "US Gallons", toLabel: "US Pints", fromFactor: 3.785411784, toFactor: 0.473176473 },
  { slug: "days-to-minutes", title: "Days to Minutes", category: "time", fromLabel: "Days", toLabel: "Minutes", fromFactor: 86400, toFactor: 60 },
  { slug: "days-to-seconds", title: "Days to Seconds", category: "time", fromLabel: "Days", toLabel: "Seconds", fromFactor: 86400, toFactor: 1 },
  { slug: "days-to-weeks", title: "Days to Weeks", category: "time", fromLabel: "Days", toLabel: "Weeks", fromFactor: 86400, toFactor: 604800 },
  { slug: "fahrenheit-to-kelvin", title: "Fahrenheit to Kelvin", category: "temperature", fromLabel: "Fahrenheit", toLabel: "Kelvin", fromFactor: 1, toFactor: 1 },
  { slug: "g-to-kg", title: "g to kg", category: "weight", fromLabel: "Grams", toLabel: "Kilograms", fromFactor: 0.001, toFactor: 1 },
  { slug: "g-to-lbs", title: "g to lbs", category: "weight", fromLabel: "Grams", toLabel: "Pounds", fromFactor: 0.001, toFactor: 0.45359237 },
  { slug: "g-to-tonnes", title: "g to Tonnes", category: "weight", fromLabel: "Grams", toLabel: "Metric Tonnes", fromFactor: 0.001, toFactor: 1000 },
  { slug: "gb-to-kb", title: "GB to KB", category: "data", fromLabel: "Gigabytes", toLabel: "Kilobytes", fromFactor: 1e9, toFactor: 1e3 },
  { slug: "gb-to-tb", title: "GB to TB", category: "data", fromLabel: "Gigabytes", toLabel: "Terabytes", fromFactor: 1e9, toFactor: 1e12 },
  { slug: "hectares-to-acres", title: "Hectares to Acres", category: "area", fromLabel: "Hectares", toLabel: "Acres", fromFactor: 10000, toFactor: 4046.8564224 },
  { slug: "hectares-to-sq-ft", title: "Hectares to Sq. Ft", category: "area", fromLabel: "Hectares", toLabel: "Square Feet", fromFactor: 10000, toFactor: 0.09290304 },
  { slug: "hectares-to-sq-yards", title: "Hectares to Sq. Yards", category: "area", fromLabel: "Hectares", toLabel: "Square Yards", fromFactor: 10000, toFactor: 0.83612736 },
  { slug: "hours-to-days", title: "Hours to Days", category: "time", fromLabel: "Hours", toLabel: "Days", fromFactor: 3600, toFactor: 86400 },
  { slug: "hours-to-seconds", title: "Hours to Seconds", category: "time", fromLabel: "Hours", toLabel: "Seconds", fromFactor: 3600, toFactor: 1 },
  { slug: "hours-to-weeks", title: "Hours to Weeks", category: "time", fromLabel: "Hours", toLabel: "Weeks", fromFactor: 3600, toFactor: 604800 },
  { slug: "inches-to-feet", title: "Inches to Feet", category: "length", fromLabel: "Inches", toLabel: "Feet", fromFactor: 0.0254, toFactor: 0.3048 },
  { slug: "inches-to-km", title: "Inches to km", category: "length", fromLabel: "Inches", toLabel: "Kilometres", fromFactor: 0.0254, toFactor: 1000 },
  { slug: "inches-to-m", title: "Inches to M", category: "length", fromLabel: "Inches", toLabel: "Metres", fromFactor: 0.0254, toFactor: 1 },
  { slug: "inches-to-miles", title: "Inches to Miles", category: "length", fromLabel: "Inches", toLabel: "Miles", fromFactor: 0.0254, toFactor: 1609.344 },
  { slug: "kb-to-gb", title: "KB to GB", category: "data", fromLabel: "Kilobytes", toLabel: "Gigabytes", fromFactor: 1e3, toFactor: 1e9 },
  { slug: "kb-to-tb", title: "KB to TB", category: "data", fromLabel: "Kilobytes", toLabel: "Terabytes", fromFactor: 1e3, toFactor: 1e12 },
  { slug: "kelvin-to-celsius", title: "Kelvin to Celsius", category: "temperature", fromLabel: "Kelvin", toLabel: "Celsius", fromFactor: 1, toFactor: 1 },
  { slug: "kelvin-to-fahrenheit", title: "Kelvin to Fahrenheit", category: "temperature", fromLabel: "Kelvin", toLabel: "Fahrenheit", fromFactor: 1, toFactor: 1 },
  { slug: "kg-to-oz", title: "kg to oz", category: "weight", fromLabel: "Kilograms", toLabel: "Ounces", fromFactor: 1, toFactor: 0.028349523125 },
  { slug: "kg-to-tonnes", title: "kg to Tonnes", category: "weight", fromLabel: "Kilograms", toLabel: "Metric Tonnes", fromFactor: 1, toFactor: 1000 },
  { slug: "kmh-to-knots", title: "km/h to Knots", category: "speed", fromLabel: "Kilometres per hour", toLabel: "Knots", fromFactor: 1000, toFactor: 1852 },
  { slug: "knots-to-kmh", title: "Knots to km/h", category: "speed", fromLabel: "Knots", toLabel: "Kilometres per hour", fromFactor: 1852, toFactor: 1000 },
  { slug: "knots-to-mph", title: "Knots to mph", category: "speed", fromLabel: "Knots", toLabel: "Miles per hour", fromFactor: 1852, toFactor: 1609.344 },
  { slug: "lbs-to-tonnes", title: "lbs to Tonnes", category: "weight", fromLabel: "Pounds", toLabel: "Metric Tonnes", fromFactor: 0.45359237, toFactor: 1000 },
  { slug: "liters-to-cups", title: "Liters to Cups", category: "volume", fromLabel: "Litres", toLabel: "US Cups", fromFactor: 1, toFactor: 0.2365882365 },
  { slug: "liters-to-pints", title: "Liters to Pints", category: "volume", fromLabel: "Litres", toLabel: "US Pints", fromFactor: 1, toFactor: 0.473176473 },
  { slug: "m-to-cm", title: "M to cm", category: "length", fromLabel: "Metres", toLabel: "Centimetres", fromFactor: 1, toFactor: 0.01 },
  { slug: "m-to-inches", title: "M to Inches", category: "length", fromLabel: "Metres", toLabel: "Inches", fromFactor: 1, toFactor: 0.0254 },
  { slug: "m-to-km", title: "M to km", category: "length", fromLabel: "Metres", toLabel: "Kilometres", fromFactor: 1, toFactor: 1000 },
  { slug: "m-to-miles", title: "M to Miles", category: "length", fromLabel: "Metres", toLabel: "Miles", fromFactor: 1, toFactor: 1609.344 },
  { slug: "mb-to-kb", title: "MB to KB", category: "data", fromLabel: "Megabytes", toLabel: "Kilobytes", fromFactor: 1e6, toFactor: 1e3 },
  { slug: "mb-to-tb", title: "MB to TB", category: "data", fromLabel: "Megabytes", toLabel: "Terabytes", fromFactor: 1e6, toFactor: 1e12 },
  { slug: "miles-to-cm", title: "Miles to cm", category: "length", fromLabel: "Miles", toLabel: "Centimetres", fromFactor: 1609.344, toFactor: 0.01 },
  { slug: "miles-to-inches", title: "Miles to Inches", category: "length", fromLabel: "Miles", toLabel: "Inches", fromFactor: 1609.344, toFactor: 0.0254 },
  { slug: "miles-to-m", title: "Miles to M", category: "length", fromLabel: "Miles", toLabel: "Metres", fromFactor: 1609.344, toFactor: 1 },
  { slug: "minutes-to-days", title: "Minutes to Days", category: "time", fromLabel: "Minutes", toLabel: "Days", fromFactor: 60, toFactor: 86400 },
  { slug: "minutes-to-hours", title: "Minutes to Hours", category: "time", fromLabel: "Minutes", toLabel: "Hours", fromFactor: 60, toFactor: 3600 },
  { slug: "minutes-to-weeks", title: "Minutes to Weeks", category: "time", fromLabel: "Minutes", toLabel: "Weeks", fromFactor: 60, toFactor: 604800 },
  { slug: "ml-to-cups", title: "ml to Cups", category: "volume", fromLabel: "Millilitres", toLabel: "US Cups", fromFactor: 0.001, toFactor: 0.2365882365 },
  { slug: "ml-to-gallons", title: "ml to Gallons", category: "volume", fromLabel: "Millilitres", toLabel: "US Gallons", fromFactor: 0.001, toFactor: 3.785411784 },
  { slug: "ml-to-liters", title: "ml to Liters", category: "volume", fromLabel: "Millilitres", toLabel: "Litres", fromFactor: 0.001, toFactor: 1 },
  { slug: "ml-to-pints", title: "ml to Pints", category: "volume", fromLabel: "Millilitres", toLabel: "US Pints", fromFactor: 0.001, toFactor: 0.473176473 },
  { slug: "mph-to-kmh", title: "mph to km/h", category: "speed", fromLabel: "Miles per hour", toLabel: "Kilometres per hour", fromFactor: 1609.344, toFactor: 1000 },
  { slug: "mph-to-knots", title: "mph to Knots", category: "speed", fromLabel: "Miles per hour", toLabel: "Knots", fromFactor: 1609.344, toFactor: 1852 },
  { slug: "oz-to-kg", title: "oz to kg", category: "weight", fromLabel: "Ounces", toLabel: "Kilograms", fromFactor: 0.028349523125, toFactor: 1 },
  { slug: "oz-to-lbs", title: "oz to lbs", category: "weight", fromLabel: "Ounces", toLabel: "Pounds", fromFactor: 0.028349523125, toFactor: 0.45359237 },
  { slug: "oz-to-tonnes", title: "oz to Tonnes", category: "weight", fromLabel: "Ounces", toLabel: "Metric Tonnes", fromFactor: 0.028349523125, toFactor: 1000 },
  { slug: "pints-to-cups", title: "Pints to Cups", category: "volume", fromLabel: "US Pints", toLabel: "US Cups", fromFactor: 0.473176473, toFactor: 0.2365882365 },
  { slug: "pints-to-gallons", title: "Pints to Gallons", category: "volume", fromLabel: "US Pints", toLabel: "US Gallons", fromFactor: 0.473176473, toFactor: 3.785411784 },
  { slug: "pints-to-liters", title: "Pints to Liters", category: "volume", fromLabel: "US Pints", toLabel: "Litres", fromFactor: 0.473176473, toFactor: 1 },
  { slug: "pints-to-ml", title: "Pints to ml", category: "volume", fromLabel: "US Pints", toLabel: "Millilitres", fromFactor: 0.473176473, toFactor: 0.001 },
  { slug: "seconds-to-days", title: "Seconds to Days", category: "time", fromLabel: "Seconds", toLabel: "Days", fromFactor: 1, toFactor: 86400 },
  { slug: "seconds-to-hours", title: "Seconds to Hours", category: "time", fromLabel: "Seconds", toLabel: "Hours", fromFactor: 1, toFactor: 3600 },
  { slug: "seconds-to-minutes", title: "Seconds to Minutes", category: "time", fromLabel: "Seconds", toLabel: "Minutes", fromFactor: 1, toFactor: 60 },
  { slug: "seconds-to-weeks", title: "Seconds to Weeks", category: "time", fromLabel: "Seconds", toLabel: "Weeks", fromFactor: 1, toFactor: 604800 },
  { slug: "sq-ft-to-acres", title: "Sq. Ft to Acres", category: "area", fromLabel: "Square Feet", toLabel: "Acres", fromFactor: 0.09290304, toFactor: 4046.8564224 },
  { slug: "sq-ft-to-hectares", title: "Sq. Ft to Hectares", category: "area", fromLabel: "Square Feet", toLabel: "Hectares", fromFactor: 0.09290304, toFactor: 10000 },
  { slug: "sq-m-to-acres", title: "Sq. M to Acres", category: "area", fromLabel: "Square Metres", toLabel: "Acres", fromFactor: 1, toFactor: 4046.8564224 },
  { slug: "sq-m-to-hectares", title: "Sq. M to Hectares", category: "area", fromLabel: "Square Metres", toLabel: "Hectares", fromFactor: 1, toFactor: 10000 },
  { slug: "sq-m-to-sq-yards", title: "Sq. M to Sq. Yards", category: "area", fromLabel: "Square Metres", toLabel: "Square Yards", fromFactor: 1, toFactor: 0.83612736 },
  { slug: "sq-yards-to-acres", title: "Sq. Yards to Acres", category: "area", fromLabel: "Square Yards", toLabel: "Acres", fromFactor: 0.83612736, toFactor: 4046.8564224 },
  { slug: "sq-yards-to-hectares", title: "Sq. Yards to Hectares", category: "area", fromLabel: "Square Yards", toLabel: "Hectares", fromFactor: 0.83612736, toFactor: 10000 },
  { slug: "sq-yards-to-sq-ft", title: "Sq. Yards to Sq. Ft", category: "area", fromLabel: "Square Yards", toLabel: "Square Feet", fromFactor: 0.83612736, toFactor: 0.09290304 },
  { slug: "sq-yards-to-sq-m", title: "Sq. Yards to Sq. M", category: "area", fromLabel: "Square Yards", toLabel: "Square Metres", fromFactor: 0.83612736, toFactor: 1 },
  { slug: "tablespoons-to-ml", title: "Tablespoons to ml", category: "volume", fromLabel: "US Tablespoons", toLabel: "Millilitres", fromFactor: 0.01478676478125, toFactor: 0.001 },
  { slug: "tb-to-gb", title: "TB to GB", category: "data", fromLabel: "Terabytes", toLabel: "Gigabytes", fromFactor: 1e12, toFactor: 1e9 },
  { slug: "tb-to-kb", title: "TB to KB", category: "data", fromLabel: "Terabytes", toLabel: "Kilobytes", fromFactor: 1e12, toFactor: 1e3 },
  { slug: "tb-to-mb", title: "TB to MB", category: "data", fromLabel: "Terabytes", toLabel: "Megabytes", fromFactor: 1e12, toFactor: 1e6 },
  { slug: "tonnes-to-g", title: "Tonnes to G", category: "weight", fromLabel: "Metric Tonnes", toLabel: "Grams", fromFactor: 1000, toFactor: 0.001 },
  { slug: "tonnes-to-kg", title: "Tonnes to kg", category: "weight", fromLabel: "Metric Tonnes", toLabel: "Kilograms", fromFactor: 1000, toFactor: 1 },
  { slug: "tonnes-to-lbs", title: "Tonnes to lbs", category: "weight", fromLabel: "Metric Tonnes", toLabel: "Pounds", fromFactor: 1000, toFactor: 0.45359237 },
  { slug: "tonnes-to-oz", title: "Tonnes to oz", category: "weight", fromLabel: "Metric Tonnes", toLabel: "Ounces", fromFactor: 1000, toFactor: 0.028349523125 },
  { slug: "weeks-to-days", title: "Weeks to Days", category: "time", fromLabel: "Weeks", toLabel: "Days", fromFactor: 604800, toFactor: 86400 },
  { slug: "weeks-to-hours", title: "Weeks to Hours", category: "time", fromLabel: "Weeks", toLabel: "Hours", fromFactor: 604800, toFactor: 3600 },
  { slug: "weeks-to-minutes", title: "Weeks to Minutes", category: "time", fromLabel: "Weeks", toLabel: "Minutes", fromFactor: 604800, toFactor: 60 },
  { slug: "weeks-to-seconds", title: "Weeks to Seconds", category: "time", fromLabel: "Weeks", toLabel: "Seconds", fromFactor: 604800, toFactor: 1 },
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
    if (pair.slug === "celsius-to-kelvin") {
      if (value < -273.15) throw new Error("Temperature cannot be below absolute zero.");
      return value + 273.15;
    }
    if (pair.slug === "fahrenheit-to-kelvin") {
      if (value < -459.67) throw new Error("Temperature cannot be below absolute zero.");
      return ((value - 32) * 5) / 9 + 273.15;
    }
    if (pair.slug === "kelvin-to-celsius" || pair.slug === "kelvin-to-fahrenheit") {
      if (value < 0) throw new Error("Kelvin cannot be below absolute zero.");
      if (pair.slug === "kelvin-to-celsius") return value - 273.15;
      return ((value - 273.15) * 9) / 5 + 32;
    }
    throw new Error(`Unsupported temperature conversion: ${pair.slug}`);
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
  if (pair.slug === "celsius-to-kelvin") return "Kelvin = Celsius + 273.15";
  if (pair.slug === "fahrenheit-to-kelvin") return "K = (°F − 32) × 5/9 + 273.15";
  if (pair.slug === "kelvin-to-celsius") return "Celsius = Kelvin − 273.15";
  if (pair.slug === "kelvin-to-fahrenheit") return "°F = (K − 273.15) × 9/5 + 32";
  return `1 ${pair.fromLabel} = ${formatConvertedValue(pair.fromFactor / pair.toFactor)} ${pair.toLabel}`;
}
