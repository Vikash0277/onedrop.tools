import type { CalculatorDefinition } from "./mathPhase1";
import { numberToWords } from "./converters";

function numberValue(values: Record<string, string>, id: string, label: string): number {
  const raw = (values[id] ?? "").trim();
  if (!raw) throw new Error(`Enter ${label.toLowerCase()}.`);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
  return value;
}

function format(value: number, digits = 7): string {
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  if (value === 0) return "0";
  return Number(value.toPrecision(digits)).toLocaleString("en-US", { maximumFractionDigits: 10 });
}

function numberUnder1000(value: number): string {
  return numberToWords(value);
}

export function numberToIndianWords(raw: string): string {
  const input = raw.trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(input)) {
    throw new Error("Enter a number without grouping commas.");
  }
  const [rawInteger, decimalText] = input.replace(/^-/, "").split(".");
  const integerText = rawInteger.replace(/^0+(?=\d)/, "");
  if (integerText.length > 19) throw new Error("Enter a value smaller than 100 shankh.");
  if (decimalText && decimalText.length > 18) throw new Error("Enter no more than 18 decimal places.");
  let remaining = BigInt(integerText);
  const groups: number[] = [];
  groups.push(Number(remaining % 1000n));
  remaining /= 1000n;
  while (remaining > 0n) {
    groups.push(Number(remaining % 100n));
    remaining /= 100n;
  }
  const scales = ["", "Thousand", "Lakh", "Crore", "Arab", "Kharab", "Neel", "Padma", "Shankh"];
  if (groups.length > scales.length) throw new Error("The number is too large to convert.");
  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    if (groups[index] === 0) continue;
    const words = numberUnder1000(groups[index]);
    parts.push(scales[index] ? `${words} ${scales[index]}` : words);
  }
  let result = parts.length ? parts.join(" ") : "Zero";
  if (decimalText) {
    result += ` Point ${decimalText.split("").map((digit) => numberUnder1000(Number(digit))).join(" ")}`;
  }
  if (input.startsWith("-") && /[1-9]/.test(integerText + (decimalText ?? ""))) {
    result = `Minus ${result}`;
  }
  return result;
}

const POWER_UNITS = {
  microwatt: { label: "Microwatts (µW)", toBase: 1e-6 },
  milliwatt: { label: "Milliwatts (mW)", toBase: 1e-3 },
  watt: { label: "Watts (W)", toBase: 1 },
  kilowatt: { label: "Kilowatts (kW)", toBase: 1000 },
  megawatt: { label: "Megawatts (MW)", toBase: 1e6 },
  horsepower: { label: "Mechanical horsepower (hp)", toBase: 745.699871582 },
};

const PRESSURE_UNITS = {
  pa: { label: "Pascals (Pa)", toBase: 1 },
  kpa: { label: "Kilopascals (kPa)", toBase: 1000 },
  mpa: { label: "Megapascals (MPa)", toBase: 1e6 },
  bar: { label: "Bar", toBase: 100000 },
  mbar: { label: "Millibar (mbar)", toBase: 100 },
  atm: { label: "Standard atmosphere (atm)", toBase: 101325 },
  psi: { label: "Pounds per square inch (psi)", toBase: 6894.757293168 },
  torr: { label: "Torr", toBase: 101325 / 760 },
  mmhg: { label: "Millimetres of mercury (mmHg)", toBase: 133.322387415 },
};

function unitOptions(units: Record<string, { label: string }>) {
  return Object.entries(units).map(([value, unit]) => ({ value, label: unit.label }));
}

function tableConverter(
  slug: string,
  title: string,
  units: Record<string, { label: string; toBase: number }>
): CalculatorDefinition {
  const keys = Object.keys(units);
  return {
    slug,
    title,
    fields: [
      { id: "value", label: "Value", placeholder: "e.g. 1" },
      { id: "from", label: "From unit", type: "select", options: unitOptions(units) },
      { id: "to", label: "To unit", type: "select", options: unitOptions(units) },
    ],
    sample: { value: "1", from: keys[0], to: keys[1] },
    compute: (values) => {
      const value = numberValue(values, "value", "Value");
      const from = units[values.from || keys[0]];
      const to = units[values.to || keys[1]];
      if (!from || !to) throw new Error("Choose supported units.");
      const result = (value * from.toBase) / to.toBase;
      return `${format(value)} ${from.label} = ${format(result)} ${to.label}\nConversions use standard factors and run locally in your browser.`;
    },
  };
}

const PAPER_SIZES: Record<string, { label: string; width: number; height: number }> = {
  ...Object.fromEntries(
    [
      [841, 1189], [594, 841], [420, 594], [297, 420], [210, 297], [148, 210],
      [105, 148], [74, 105], [52, 74], [37, 52], [26, 37],
    ].map(([width, height], index) => [`A${index}`, { label: `A${index}`, width: Number(width), height: Number(height) }])
  ),
  ...Object.fromEntries(
    [
      [1000, 1414], [707, 1000], [500, 707], [353, 500], [250, 353], [176, 250],
      [125, 176], [88, 125], [62, 88], [44, 62], [31, 44],
    ].map(([width, height], index) => [`B${index}`, { label: `B${index}`, width: Number(width), height: Number(height) }])
  ),
  letter: { label: "US Letter", width: 215.9, height: 279.4 },
  legal: { label: "US Legal", width: 215.9, height: 355.6 },
  tabloid: { label: "US Tabloid", width: 279.4, height: 431.8 },
};

const RING_SIZES = [
  { us: "3", uk: "F", diameter: 14.05 },
  { us: "3.5", uk: "F½", diameter: 14.45 },
  { us: "4", uk: "H", diameter: 14.86 },
  { us: "4.5", uk: "H½", diameter: 15.27 },
  { us: "5", uk: "J", diameter: 15.70 },
  { us: "5.5", uk: "J½", diameter: 16.10 },
  { us: "6", uk: "L", diameter: 16.51 },
  { us: "6.5", uk: "L½", diameter: 16.92 },
  { us: "7", uk: "N", diameter: 17.35 },
  { us: "7.5", uk: "N½", diameter: 17.75 },
  { us: "8", uk: "P", diameter: 18.19 },
  { us: "8.5", uk: "P½", diameter: 18.59 },
  { us: "9", uk: "R", diameter: 18.99 },
  { us: "9.5", uk: "R½", diameter: 19.41 },
  { us: "10", uk: "T", diameter: 19.84 },
  { us: "10.5", uk: "T½", diameter: 20.25 },
  { us: "11", uk: "V", diameter: 20.68 },
  { us: "11.5", uk: "V½", diameter: 21.08 },
  { us: "12", uk: "X", diameter: 21.49 },
  { us: "12.5", uk: "X½", diameter: 21.89 },
  { us: "13", uk: "Z", diameter: 22.33 },
];

function rgbChannels(values: Record<string, string>): [number, number, number] {
  const red = numberValue(values, "red", "Red");
  const green = numberValue(values, "green", "Green");
  const blue = numberValue(values, "blue", "Blue");
  for (const channel of [red, green, blue]) {
    if (!Number.isInteger(channel) || channel < 0 || channel > 255) {
      throw new Error("RGB channels must be whole numbers from 0 to 255.");
    }
  }
  return [red, green, blue];
}

function rgbToHex([red, green, blue]: [number, number, number]): string {
  return `#${[red, green, blue].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

export const CONVERTERS_PHASE4: Record<string, CalculatorDefinition> = {
  "number-to-indian-words": {
    slug: "number-to-indian-words",
    title: "Number to Indian Words",
    fields: [{ id: "value", label: "Number", placeholder: "e.g. 12345678.50" }],
    sample: { value: "12345678" },
    compute: (values) => numberToIndianWords(values.value ?? ""),
  },
  "paper-size-converter": {
    slug: "paper-size-converter",
    title: "Paper Size Converter",
    fields: [
      {
        id: "size",
        label: "Paper size",
        type: "select",
        options: Object.entries(PAPER_SIZES).map(([value, size]) => ({ value, label: size.label })),
      },
      {
        id: "orientation",
        label: "Orientation",
        type: "select",
        options: [{ value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }],
      },
      {
        id: "unit",
        label: "Display unit",
        type: "select",
        options: [{ value: "mm", label: "Millimetres (mm)" }, { value: "in", label: "Inches (in)" }],
      },
    ],
    sample: { size: "A4", orientation: "portrait", unit: "mm" },
    compute: (values) => {
      const selected = PAPER_SIZES[values.size || "A4"];
      if (!selected) throw new Error("Choose a supported paper size.");
      const landscape = values.orientation === "landscape";
      const widthMm = landscape ? selected.height : selected.width;
      const heightMm = landscape ? selected.width : selected.height;
      const unit = values.unit || "mm";
      const divisor = unit === "in" ? 25.4 : 1;
      const unitLabel = unit === "in" ? "in" : "mm";
      return [
        `${selected.label} ${landscape ? "landscape" : "portrait"}: ${format(widthMm / divisor, 6)} × ${format(heightMm / divisor, 6)} ${unitLabel}`,
        `At 300 dpi: ${Math.round((widthMm / 25.4) * 300)} × ${Math.round((heightMm / 25.4) * 300)} px`,
        "ISO A/B dimensions and US Letter/Legal/Tabloid sizes are standard references.",
      ].join("\n");
    },
  },
  "power-converter": tableConverter("power-converter", "Power Converter", POWER_UNITS),
  "pressure-converter": tableConverter("pressure-converter", "Pressure Converter", PRESSURE_UNITS),
  "ppi-calculator": {
    slug: "ppi-calculator",
    title: "PPI Calculator",
    fields: [
      { id: "width", label: "Image width (pixels)", placeholder: "e.g. 1920" },
      { id: "height", label: "Image height (pixels)", placeholder: "e.g. 1080" },
      { id: "diagonal", label: "Screen or print diagonal (inches)", placeholder: "e.g. 24" },
    ],
    sample: { width: "1920", height: "1080", diagonal: "24" },
    compute: (values) => {
      const width = numberValue(values, "width", "Image width");
      const height = numberValue(values, "height", "Image height");
      const diagonal = numberValue(values, "diagonal", "Diagonal");
      if (width <= 0 || height <= 0 || diagonal <= 0) throw new Error("Pixel dimensions and diagonal must be greater than zero.");
      if (!Number.isInteger(width) || !Number.isInteger(height)) throw new Error("Pixel dimensions must be whole numbers.");
      const ppi = Math.hypot(width, height) / diagonal;
      return [
        `Pixel density: ${format(ppi, 6)} PPI`,
        `Diagonal pixels: ${format(Math.hypot(width, height), 8)} px`,
        `Print size at 300 PPI: ${format(width / 300, 6)} × ${format(height / 300, 6)} inches`,
      ].join("\n");
    },
  },
  "rgb-to-cmyk": {
    slug: "rgb-to-cmyk",
    title: "RGB to CMYK",
    fields: [
      { id: "red", label: "Red (0–255)", placeholder: "e.g. 0" },
      { id: "green", label: "Green (0–255)", placeholder: "e.g. 122" },
      { id: "blue", label: "Blue (0–255)", placeholder: "e.g. 204" },
    ],
    sample: { red: "0", green: "122", blue: "204" },
    compute: (values) => {
      const [red, green, blue] = rgbChannels(values).map((channel) => channel / 255);
      const key = 1 - Math.max(red, green, blue);
      const cyan = key === 1 ? 0 : (1 - red - key) / (1 - key);
      const magenta = key === 1 ? 0 : (1 - green - key) / (1 - key);
      const yellow = key === 1 ? 0 : (1 - blue - key) / (1 - key);
      return [
        `CMYK: ${format(cyan * 100, 5)}%, ${format(magenta * 100, 5)}%, ${format(yellow * 100, 5)}%, ${format(key * 100, 5)}%`,
        `RGB: ${Math.round(red * 255)}, ${Math.round(green * 255)}, ${Math.round(blue * 255)}`,
        `HEX: ${rgbToHex([red * 255, green * 255, blue * 255])}`,
        "CMYK values are a screen approximation; print results depend on the colour profile and printer.",
      ].join("\n");
    },
  },
  "rgb-to-hsl": {
    slug: "rgb-to-hsl",
    title: "RGB to HSL",
    fields: [
      { id: "red", label: "Red (0–255)", placeholder: "e.g. 0" },
      { id: "green", label: "Green (0–255)", placeholder: "e.g. 122" },
      { id: "blue", label: "Blue (0–255)", placeholder: "e.g. 204" },
    ],
    sample: { red: "0", green: "122", blue: "204" },
    compute: (values) => {
      const [redByte, greenByte, blueByte] = rgbChannels(values);
      const red = redByte / 255;
      const green = greenByte / 255;
      const blue = blueByte / 255;
      const max = Math.max(red, green, blue);
      const min = Math.min(red, green, blue);
      const delta = max - min;
      const lightness = (max + min) / 2;
      let hue = 0;
      let saturation = 0;
      if (delta > 0) {
        saturation = delta / (1 - Math.abs(2 * lightness - 1));
        if (max === red) hue = ((green - blue) / delta) % 6;
        else if (max === green) hue = (blue - red) / delta + 2;
        else hue = (red - green) / delta + 4;
        hue *= 60;
        if (hue < 0) hue += 360;
      }
      return [
        `HSL: ${format(hue, 6)}°, ${format(saturation * 100, 6)}%, ${format(lightness * 100, 6)}%`,
        `RGB: ${redByte}, ${greenByte}, ${blueByte}`,
        `HEX: ${rgbToHex([redByte, greenByte, blueByte])}`,
      ].join("\n");
    },
  },
  "ring-size-converter": {
    slug: "ring-size-converter",
    title: "Ring Size Converter",
    fields: [{ id: "diameter", label: "Inner diameter (mm)", placeholder: "e.g. 17.35" }],
    sample: { diameter: "17.35" },
    compute: (values) => {
      const diameter = numberValue(values, "diameter", "Inner diameter");
      if (diameter < RING_SIZES[0].diameter || diameter > RING_SIZES[RING_SIZES.length - 1].diameter) {
        throw new Error(`Enter a diameter from ${RING_SIZES[0].diameter} to ${RING_SIZES[RING_SIZES.length - 1].diameter} mm.`);
      }
      const nearest = RING_SIZES.reduce((best, current) =>
        Math.abs(current.diameter - diameter) < Math.abs(best.diameter - diameter) ? current : best
      );
      return [
        `Nearest sizes: US ${nearest.us} · UK ${nearest.uk}`,
        `EU circumference: ${format(diameter * Math.PI, 2)} mm`,
        `Inner diameter: ${format(diameter, 3)} mm`,
        "Size charts vary slightly by maker; treat this as a reference and try a physical ring sizer.",
      ].join("\n");
    },
  },
  "screen-size-converter": {
    slug: "screen-size-converter",
    title: "Screen Size Converter",
    fields: [
      { id: "diagonal", label: "Diagonal (inches)", placeholder: "e.g. 24" },
      { id: "ratioWidth", label: "Aspect ratio width", placeholder: "e.g. 16" },
      { id: "ratioHeight", label: "Aspect ratio height", placeholder: "e.g. 9" },
    ],
    sample: { diagonal: "24", ratioWidth: "16", ratioHeight: "9" },
    compute: (values) => {
      const diagonal = numberValue(values, "diagonal", "Diagonal");
      const ratioWidth = numberValue(values, "ratioWidth", "Aspect ratio width");
      const ratioHeight = numberValue(values, "ratioHeight", "Aspect ratio height");
      if (diagonal <= 0 || ratioWidth <= 0 || ratioHeight <= 0) {
        throw new Error("Diagonal and aspect ratio values must be greater than zero.");
      }
      const ratioDiagonal = Math.hypot(ratioWidth, ratioHeight);
      const widthInches = diagonal * ratioWidth / ratioDiagonal;
      const heightInches = diagonal * ratioHeight / ratioDiagonal;
      return [
        `Screen area dimensions: ${format(widthInches, 6)} × ${format(heightInches, 6)} inches`,
        `Metric dimensions: ${format(widthInches * 2.54, 6)} × ${format(heightInches * 2.54, 6)} cm`,
        `Aspect ratio: ${format(ratioWidth, 4)}:${format(ratioHeight, 4)}`,
        "These are active-screen dimensions; bezels and stand are not included.",
      ].join("\n");
    },
  },
};
