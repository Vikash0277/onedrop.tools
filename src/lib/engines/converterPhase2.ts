import type { CalculatorDefinition } from "./mathPhase1";

function num(values: Record<string, string>, id: string, label: string): number {
  const raw = (values[id] ?? "").trim();
  if (!raw) throw new Error(`Enter ${label.toLowerCase()}.`);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
  return value;
}

function fmt(value: number, digits = 6): string {
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  if (value === 0) return "0";
  const rounded = Number(value.toPrecision(digits));
  return Math.abs(rounded) >= 1e15 || (Math.abs(rounded) < 1e-6 && rounded !== 0)
    ? rounded.toExponential(6).replace(/\.?0+e/, "e")
    : rounded.toLocaleString("en-US", { maximumFractionDigits: 10 });
}

const UNIT_FACTORS = {
  angle: {
    deg: { label: "Degrees (°)", toBase: 1 },
    rad: { label: "Radians (rad)", toBase: 180 / Math.PI },
    grad: { label: "Gradians (grad)", toBase: 0.9 },
    turn: { label: "Turns", toBase: 360 },
  },
  energy: {
    j: { label: "Joules (J)", toBase: 1 },
    kj: { label: "Kilojoules (kJ)", toBase: 1000 },
    cal: { label: "Calories (cal)", toBase: 4.184 },
    kcal: { label: "Kilocalories (kcal)", toBase: 4184 },
    wh: { label: "Watt-hours (Wh)", toBase: 3600 },
    kwh: { label: "Kilowatt-hours (kWh)", toBase: 3_600_000 },
    btu: { label: "British thermal units (BTU)", toBase: 1055.05585262 },
    ev: { label: "Electronvolts (eV)", toBase: 1.602176634e-19 },
  },
  frequency: {
    hz: { label: "Hertz (Hz)", toBase: 1 },
    khz: { label: "Kilohertz (kHz)", toBase: 1e3 },
    mhz: { label: "Megahertz (MHz)", toBase: 1e6 },
    ghz: { label: "Gigahertz (GHz)", toBase: 1e9 },
    thz: { label: "Terahertz (THz)", toBase: 1e12 },
  },
  fuel: {
    kml: { label: "Kilometres per litre (km/L)", toBase: 1 },
    l100: { label: "Litres per 100 km (L/100 km)", toBase: null },
    mpgus: { label: "Miles per US gallon (mpg US)", toBase: 0.425143707 },
    mpguk: { label: "Miles per imperial gallon (mpg UK)", toBase: 0.354006044 },
  },
} as const;

function unitOptions(units: Record<string, { label: string }>) {
  return Object.entries(units).map(([value, unit]) => ({ value, label: unit.label }));
}

function convertFromTable(
  table: Record<string, { label: string; toBase: number }>,
  value: number,
  from: string,
  to: string
): number {
  const fromUnit = table[from];
  const toUnit = table[to];
  if (!fromUnit || !toUnit) throw new Error("Choose valid units to convert.");
  return (value * fromUnit.toBase) / toUnit.toBase;
}

function fuelToKmL(value: number, unit: string): number {
  if (unit === "kml") return value;
  if (unit === "l100") {
    if (value <= 0) throw new Error("L/100 km must be greater than zero.");
    return 100 / value;
  }
  if (unit === "mpgus") return value * 0.425143707;
  if (unit === "mpguk") return value * 0.354006044;
  throw new Error("Choose a valid fuel consumption unit.");
}

function fuelFromKmL(value: number, unit: string): number {
  if (unit === "kml") return value;
  if (unit === "l100") return 100 / value;
  if (unit === "mpgus") return value / 0.425143707;
  if (unit === "mpguk") return value / 0.354006044;
  throw new Error("Choose a valid fuel consumption unit.");
}

function convertTableDefinition(
  slug: string,
  title: string,
  table: Record<string, { label: string; toBase: number }>,
  sourceLabel: string,
  resultLabel: string
): CalculatorDefinition {
  const keys = Object.keys(table);
  return {
    slug,
    title,
    fields: [
      { id: "value", label: "Value", placeholder: "e.g. 1" },
      { id: "from", label: "From unit", type: "select", options: unitOptions(table) },
      { id: "to", label: "To unit", type: "select", options: unitOptions(table) },
    ],
    sample: { value: "1", from: keys[0], to: keys[1] },
    compute: (v) => {
      const value = num(v, "value", "Value");
      const from = v.from || keys[0];
      const to = v.to || keys[1];
      const converted = convertFromTable(table, value, from, to);
      const fromLabel = table[from]?.label ?? from;
      const toLabel = table[to]?.label ?? to;
      return [
        `${fmt(value)} ${fromLabel} = ${fmt(converted)} ${toLabel}`,
        `Source value: ${sourceLabel}; result unit: ${resultLabel}`,
        `Conversion uses standard reference factors and runs locally in your browser.`,
      ].join("\n");
    },
  };
}

const BRA_CUPS: Record<string, number> = {
  AA: 0,
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  DD: 5,
  E: 5,
  F: 6,
  G: 7,
};

export const CONVERTERS_PHASE2: Record<string, CalculatorDefinition> = {
  "angle-converter": convertTableDefinition(
    "angle-converter",
    "Angle Converter",
    UNIT_FACTORS.angle,
    "Angle",
    "Angle"
  ),
  "energy-converter": convertTableDefinition(
    "energy-converter",
    "Energy Converter",
    UNIT_FACTORS.energy,
    "Energy",
    "Energy"
  ),
  "frequency-converter": convertTableDefinition(
    "frequency-converter",
    "Frequency Converter",
    UNIT_FACTORS.frequency,
    "Frequency",
    "Frequency"
  ),
  "bandwidth-calculator": {
    slug: "bandwidth-calculator",
    title: "Bandwidth Calculator",
    fields: [
      { id: "size", label: "Data size", placeholder: "e.g. 5" },
      {
        id: "sizeUnit",
        label: "Size unit",
        type: "select",
        options: [
          { value: "mb", label: "Megabytes (MB)" },
          { value: "gb", label: "Gigabytes (GB)" },
          { value: "mib", label: "Mebibytes (MiB)" },
          { value: "gib", label: "Gibibytes (GiB)" },
        ],
      },
      { id: "time", label: "Transfer time", placeholder: "e.g. 60" },
      {
        id: "timeUnit",
        label: "Time unit",
        type: "select",
        options: [
          { value: "s", label: "Seconds" },
          { value: "min", label: "Minutes" },
          { value: "hr", label: "Hours" },
        ],
      },
    ],
    sample: { size: "5", sizeUnit: "gb", time: "60", timeUnit: "s" },
    compute: (v) => {
      const size = num(v, "size", "Data size");
      const time = num(v, "time", "Transfer time");
      if (size <= 0 || time <= 0) throw new Error("Data size and transfer time must be greater than zero.");
      const sizeFactor: Record<string, number> = { mb: 1e6, gb: 1e9, mib: 1048576, gib: 1073741824 };
      const timeFactor: Record<string, number> = { s: 1, min: 60, hr: 3600 };
      const bytes = size * (sizeFactor[v.sizeUnit || "mb"] ?? 1e6);
      const seconds = time * (timeFactor[v.timeUnit || "s"] ?? 1);
      const bitsPerSecond = (bytes * 8) / seconds;
      return [
        `Required bandwidth: ${fmt(bitsPerSecond / 1e6)} Mbps`,
        `Throughput: ${fmt(bytes / seconds / 1e6)} MB/s`,
        `Data: ${fmt(bytes / 1e6)} MB over ${fmt(seconds)} seconds`,
      ].join("\n");
    },
  },
  "bra-size-converter": {
    slug: "bra-size-converter",
    title: "Bra Size Converter",
    fields: [
      { id: "underbust", label: "Underbust measurement (inches)", placeholder: "e.g. 32" },
      {
        id: "cup",
        label: "Cup size",
        type: "select",
        options: Object.keys(BRA_CUPS).map((cup) => ({ value: cup, label: cup })),
      },
      {
        id: "region",
        label: "Target sizing",
        type: "select",
        options: [
          { value: "us", label: "US" },
          { value: "uk", label: "UK" },
          { value: "eu", label: "EU" },
          { value: "fr", label: "France / Spain" },
          { value: "au", label: "Australia / NZ" },
        ],
      },
    ],
    sample: { underbust: "32", cup: "B", region: "us" },
    compute: (v) => {
      const underbust = num(v, "underbust", "Underbust measurement");
      if (underbust < 24 || underbust > 50) throw new Error("Enter an underbust measurement between 24 and 50 inches.");
      const cup = v.cup || "B";
      const cupIndex = BRA_CUPS[cup];
      if (cupIndex === undefined) throw new Error("Choose a valid cup size.");
      const usBand = Math.round(underbust);
      const ukBand = usBand;
      const auBand = usBand;
      const euBand = Math.round((underbust * 2.54) / 5) * 5;
      const frBand = euBand + 15;
      const ukCups = ["AA", "A", "B", "C", "D", "DD", "E", "F", "G"];
      const ukCup = ukCups[Math.min(ukCups.length - 1, cupIndex + (usBand >= 36 ? 1 : 0))];
      const sizes: Record<string, string> = {
        us: `US ${usBand}${cup}`,
        uk: `UK ${ukBand}${ukCup}`,
        eu: `EU ${euBand}${cup}`,
        fr: `FR ${frBand}${cup}`,
        au: `AU ${auBand}${cup}`,
      };
      const region = v.region || "us";
      return [
        `Selected: ${sizes[region]}`,
        `US ${sizes.us} · UK ${sizes.uk}`,
        `EU ${sizes.eu} · FR ${sizes.fr} · AU ${sizes.au}`,
        "Sizing varies by brand. Use these values as a starting reference and check the brand chart.",
      ].join("\n");
    },
  },
  "cmyk-to-rgb": {
    slug: "cmyk-to-rgb",
    title: "CMYK to RGB Converter",
    fields: [
      { id: "c", label: "Cyan (0–100)", placeholder: "e.g. 75" },
      { id: "m", label: "Magenta (0–100)", placeholder: "e.g. 68" },
      { id: "y", label: "Yellow (0–100)", placeholder: "e.g. 67" },
      { id: "k", label: "Key / Black (0–100)", placeholder: "e.g. 90" },
    ],
    sample: { c: "75", m: "68", y: "67", k: "90" },
    compute: (v) => {
      const c = num(v, "c", "Cyan");
      const m = num(v, "m", "Magenta");
      const y = num(v, "y", "Yellow");
      const k = num(v, "k", "Black");
      for (const [label, value] of [["Cyan", c], ["Magenta", m], ["Yellow", y], ["Black", k]] as const) {
        if (value < 0 || value > 100) throw new Error(`${label} must be between 0 and 100.`);
      }
      const r = Math.round(255 * (1 - c / 100) * (1 - k / 100));
      const g = Math.round(255 * (1 - m / 100) * (1 - k / 100));
      const b = Math.round(255 * (1 - y / 100) * (1 - k / 100));
      const hex = `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
      return [`RGB: rgb(${r}, ${g}, ${b})`, `HEX: ${hex}`, `CMYK: ${fmt(c)}%, ${fmt(m)}%, ${fmt(y)}%, ${fmt(k)}%`].join("\n");
    },
  },
  "crore-to-billion": {
    slug: "crore-to-billion",
    title: "Crore to Billion Converter",
    fields: [{ id: "value", label: "Value in crores", placeholder: "e.g. 100" }],
    sample: { value: "100" },
    compute: (v) => {
      const value = num(v, "value", "Value in crores");
      return [
        `${fmt(value)} crore = ${fmt(value / 100)} billion`,
        `= ${fmt(value * 10)} million`,
        `= ${fmt(value / 100000)} trillion`,
      ].join("\n");
    },
  },
  "file-download-time-calculator": {
    slug: "file-download-time-calculator",
    title: "File Download Time Calculator",
    fields: [
      { id: "size", label: "File size", placeholder: "e.g. 1.5" },
      {
        id: "sizeUnit",
        label: "Size unit",
        type: "select",
        options: [
          { value: "mb", label: "Megabytes (MB)" },
          { value: "gb", label: "Gigabytes (GB)" },
          { value: "tb", label: "Terabytes (TB)" },
          { value: "mib", label: "Mebibytes (MiB)" },
          { value: "gib", label: "Gibibytes (GiB)" },
        ],
      },
      { id: "speed", label: "Connection speed", placeholder: "e.g. 100" },
      {
        id: "speedUnit",
        label: "Speed unit",
        type: "select",
        options: [
          { value: "mbps", label: "Megabits per second (Mbps)" },
          { value: "gbps", label: "Gigabits per second (Gbps)" },
          { value: "mbs", label: "Megabytes per second (MB/s)" },
          { value: "gbs", label: "Gigabytes per second (GB/s)" },
        ],
      },
    ],
    sample: { size: "1.5", sizeUnit: "gb", speed: "100", speedUnit: "mbps" },
    compute: (v) => {
      const size = num(v, "size", "File size");
      const speed = num(v, "speed", "Connection speed");
      if (size <= 0 || speed <= 0) throw new Error("File size and speed must be greater than zero.");
      const sizeFactor: Record<string, number> = { mb: 1e6, gb: 1e9, tb: 1e12, mib: 1048576, gib: 1073741824 };
      const speedFactor: Record<string, number> = { mbps: 1e6, gbps: 1e9, mbs: 8e6, gbs: 8e9 };
      const bytes = size * (sizeFactor[v.sizeUnit || "mb"] ?? 1e6);
      const bitsPerSecond = speed * (speedFactor[v.speedUnit || "mbps"] ?? 1e6);
      const seconds = (bytes * 8) / bitsPerSecond;
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds - hours * 3600 - minutes * 60;
      const readable = hours > 0
        ? `${hours}h ${minutes}m ${fmt(secs)}s`
        : minutes > 0
          ? `${minutes}m ${fmt(secs)}s`
          : `${fmt(secs)} seconds`;
      return [
        `Estimated download time: ${readable}`,
        `Total seconds: ${fmt(seconds)}`,
        `File size: ${fmt(size)} (${{ mb: "MB", gb: "GB", tb: "TB", mib: "MiB", gib: "GiB" }[v.sizeUnit || "mb"] ?? "MB"})`,
      ].join("\n");
    },
  },
  "fuel-consumption-converter": {
    slug: "fuel-consumption-converter",
    title: "Fuel Consumption Converter",
    fields: [
      { id: "value", label: "Value", placeholder: "e.g. 15" },
      { id: "from", label: "From unit", type: "select", options: unitOptions(UNIT_FACTORS.fuel) },
      { id: "to", label: "To unit", type: "select", options: unitOptions(UNIT_FACTORS.fuel) },
    ],
    sample: { value: "15", from: "kml", to: "mpgus" },
    compute: (v) => {
      const value = num(v, "value", "Value");
      if (value <= 0) throw new Error("Fuel consumption must be greater than zero.");
      const from = v.from || "kml";
      const to = v.to || "mpgus";
      const kml = fuelToKmL(value, from);
      const converted = fuelFromKmL(kml, to);
      const fromLabel = UNIT_FACTORS.fuel[from as keyof typeof UNIT_FACTORS.fuel]?.label ?? from;
      const toLabel = UNIT_FACTORS.fuel[to as keyof typeof UNIT_FACTORS.fuel]?.label ?? to;
      return [
        `${fmt(value)} ${fromLabel} = ${fmt(converted)} ${toLabel}`,
        `Reference: ${fmt(kml)} km/L (${fmt(100 / kml)} L/100 km)`,
        "Fuel economy conversions use US and imperial gallon definitions where applicable.",
      ].join("\n");
    },
  },
};
