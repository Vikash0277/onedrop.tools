import type { ToolDefinition } from "./tools";
import { UNIT_PAIRS } from "@/lib/engines/unitPairs";

const PHASE_23_UNIT_SLUGS = [
  "m-to-cm", "m-to-inches", "m-to-km", "m-to-miles", "mb-to-kb", "mb-to-tb",
  "miles-to-cm", "miles-to-inches", "miles-to-m", "minutes-to-days", "minutes-to-hours",
  "minutes-to-weeks", "ml-to-cups", "ml-to-gallons", "ml-to-liters", "ml-to-pints",
  "mph-to-kmh", "mph-to-knots", "oz-to-kg", "oz-to-lbs", "oz-to-tonnes",
  "pints-to-cups", "pints-to-gallons",
];

const PHASE_24_UNIT_SLUGS = [
  "pints-to-liters", "pints-to-ml", "sq-ft-to-acres", "sq-ft-to-hectares", "sq-m-to-acres",
  "sq-m-to-hectares", "sq-m-to-sq-yards", "sq-yards-to-acres", "sq-yards-to-hectares",
  "sq-yards-to-sq-ft", "sq-yards-to-sq-m", "tb-to-gb", "tb-to-kb",
  "seconds-to-days", "seconds-to-hours", "seconds-to-minutes", "seconds-to-weeks", "tablespoons-to-ml",
];

const PHASE_25_UNIT_SLUGS = [
  "tb-to-mb", "tonnes-to-g", "tonnes-to-kg", "tonnes-to-lbs", "tonnes-to-oz",
  "weeks-to-days", "weeks-to-hours", "weeks-to-minutes", "weeks-to-seconds",
];

const DEVELOPER_SLUGS = new Set([
  "ascii-table-reference",
  "basic-auth-generator",
  "bitwise-calculator",
  "color-blindness-simulator",
  "css-button-generator",
  "css-clamp-generator",
  "css-clip-path-generator",
  "css-filter-generator",
  "css-keyframes-generator",
  "css-selector-tester",
  "css-text-shadow-generator",
  "css-transform-generator",
  "css-triangle-generator",
  "css-unit-converter",
]);

function createUnitPairTool(slug: string): ToolDefinition {
  const pair = UNIT_PAIRS[slug];
  if (!pair) throw new Error(`Missing unit pair definition for ${slug}.`);
  const factor = pair.fromFactor / pair.toFactor;
  const factorText = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 }).format(factor);
  const name = pair.title;
  return {
    slug,
    name,
    shortDesc: `Convert ${pair.fromLabel.toLowerCase()} to ${pair.toLabel.toLowerCase()} using standard factors and instant local results you can copy or download.`,
    category: "utilities",
    keywords: [`${pair.fromLabel} to ${pair.toLabel}`, `${pair.fromLabel} ${pair.toLabel} converter`, "unit converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "ArrowLeftRight",
    preview: { kind: "equation", lines: [name, `1 unit = ${factorText}`] },
    seoTitle: `${name} Converter`,
    seoDescription: `Convert ${name} in your browser. Enter a value for a result using standard factors, then copy or download it. Free and private online; no uploads.`,
    intro: `Convert ${pair.fromLabel.toLowerCase()} to ${pair.toLabel.toLowerCase()} with this ${name} tool. Enter a value to see the standard-factor result locally, then copy or download it without uploading your data.`,
    howTo: [
      `Enter a value in ${pair.fromLabel.toLowerCase()}.`,
      `Review the converted value in ${pair.toLabel.toLowerCase()}.`,
      "Copy the result or download it as a text file.",
    ],
    related: ["unit-converter", "length-converter", "weight-converter", "volume-converter"],
    faqs: [
      {
        question: `How do I convert ${pair.fromLabel.toLowerCase()} to ${pair.toLabel.toLowerCase()}?`,
        answer: `Enter a value above. The browser applies the standard ${name} factor and displays the converted result.`,
      },
      {
        question: `Is the ${name} conversion exact?`,
        answer: "The calculation uses standard unit definitions. The displayed result is rounded for readability.",
      },
      {
        question: "Are my values uploaded?",
        answer: "No. The conversion runs locally in your browser; the value is not uploaded or stored.",
      },
    ],
  };
}

interface SpecialToolMetadata {
  slug: string;
  name: string;
  summary: string;
  keywords: string[];
  related: string[];
  iconName: ToolDefinition["iconName"];
}

function createSpecialTool(metadata: SpecialToolMetadata): ToolDefinition {
  const { slug, name, summary, keywords, related, iconName } = metadata;
  const seoDescription = `Use ${name} in your browser. Enter the required inputs, review the result, then copy or download it. Free, private and local; no uploads.`;
  return {
    slug,
    name,
    shortDesc: `${summary} Results run locally and can be copied or downloaded without uploading your data.`,
    category: slug === "csv-cleaner" ? "data" : DEVELOPER_SLUGS.has(slug) ? "developer" : "utilities",
    keywords,
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName,
    preview: { kind: "equation", lines: [name, "Runs locally"] },
    seoTitle: name,
    seoDescription,
    intro: `${name} lets you ${summary.charAt(0).toLowerCase()}${summary.slice(1)} Inputs are processed locally, and you can copy or download the result without uploading data.`,
    howTo: [
      `Enter the values or content for ${name}.`,
      "Choose the available options and review the generated result.",
      "Copy the result or download it for later use.",
    ],
    related,
    faqs: [
      {
        question: `How does ${name} work?`,
        answer: `${summary} The result is generated locally in your browser.`,
      },
      {
        question: "Is my input uploaded?",
        answer: "No. Your input stays in your browser and is not sent to a server.",
      },
      {
        question: "Can I save the result?",
        answer: "Yes. Use the copy or download controls to keep the generated result.",
      },
    ],
  };
}

const SPECIAL_TOOLS: SpecialToolMetadata[] = [
  {
    slug: "number-to-indian-words",
    name: "Number to Indian Words",
    summary: "Convert a number into Indian place-value words, including lakh, crore and larger supported scales.",
    keywords: ["number to Indian words", "Indian number to words", "number in words India"],
    related: ["number-to-words", "amount-in-words", "lakh-to-million", "crore-to-billion"],
    iconName: "Calculator",
  },
  {
    slug: "paper-size-converter",
    name: "Paper Size Converter",
    summary: "Convert ISO A and B series paper sizes and common US formats between millimetres and inches.",
    keywords: ["paper size converter", "A4 size in inches", "paper dimensions mm inches"],
    related: ["unit-converter", "length-converter", "px-to-rem-converter", "ppi-calculator"],
    iconName: "ArrowLeftRight",
  },
  {
    slug: "power-converter",
    name: "Power Converter",
    summary: "Convert microwatts, milliwatts, watts, kilowatts, megawatts and mechanical horsepower.",
    keywords: ["power converter", "watts to horsepower", "kilowatt converter"],
    related: ["unit-converter", "energy-converter", "voltage-drop-calculator", "ohms-law-calculator"],
    iconName: "ArrowLeftRight",
  },
  {
    slug: "pressure-converter",
    name: "Pressure Converter",
    summary: "Convert pascals, kilopascals, megapascals, bar, atmospheres, psi, torr and millimetres of mercury.",
    keywords: ["pressure converter", "psi to bar", "pressure units converter"],
    related: ["unit-converter", "temperature-converter", "weight-converter", "length-converter"],
    iconName: "ArrowLeftRight",
  },
  {
    slug: "ppi-calculator",
    name: "PPI Calculator",
    summary: "Calculate pixel density from image dimensions and a screen or print diagonal, with print-size references.",
    keywords: ["PPI calculator", "pixels per inch calculator", "screen pixel density"],
    related: ["image-dpi-checker", "image-resizer", "px-to-rem-converter", "screen-size-converter"],
    iconName: "Calculator",
  },
  {
    slug: "rgb-to-cmyk",
    name: "RGB to CMYK",
    summary: "Convert red, green and blue channel values to approximate cyan, magenta, yellow and key percentages.",
    keywords: ["RGB to CMYK", "RGB CMYK converter", "convert RGB for print"],
    related: ["rgb-to-hex", "hex-to-rgb", "hsl-to-rgb", "color-converter"],
    iconName: "Palette",
  },
  {
    slug: "rgb-to-hsl",
    name: "RGB to HSL",
    summary: "Convert red, green and blue channel values to hue, saturation and lightness with a HEX reference.",
    keywords: ["RGB to HSL", "RGB HSL converter", "convert RGB to hue saturation lightness"],
    related: ["hsl-to-rgb", "rgb-to-hex", "hex-to-rgb", "color-converter"],
    iconName: "Palette",
  },
  {
    slug: "ring-size-converter",
    name: "Ring Size Converter",
    summary: "Find the nearest US and UK ring sizes and the approximate European circumference from inner diameter.",
    keywords: ["ring size converter", "ring size chart US UK", "ring diameter to size"],
    related: ["unit-converter", "length-converter", "clothing-size-converter", "bra-size-converter"],
    iconName: "ArrowLeftRight",
  },
  {
    slug: "screen-size-converter",
    name: "Screen Size Converter",
    summary: "Calculate active screen width and height from a diagonal measurement and an aspect ratio.",
    keywords: ["screen size calculator", "screen diagonal to width", "monitor dimensions calculator"],
    related: ["ppi-calculator", "image-dpi-checker", "unit-converter", "length-converter"],
    iconName: "Calculator",
  },
  {
    slug: "ascii-table-reference",
    name: "ASCII Table Reference",
    summary: "Look up decimal, hexadecimal, octal and character values for ASCII codes or a chosen code range.",
    keywords: ["ASCII table", "ASCII code reference", "ASCII decimal hex octal"],
    related: ["number-base-converter", "text-to-binary", "binary-to-text", "character-counter"],
    iconName: "Table2",
  },
  {
    slug: "basic-auth-generator",
    name: "Basic Auth Generator",
    summary: "Encode a username and password as a UTF-8 HTTP Basic Authorization header in your browser.",
    keywords: ["Basic Auth generator", "HTTP Authorization header", "Base64 basic authentication"],
    related: ["base64-encoder-decoder", "jwt-encoder", "api-key-generator", "password-generator"],
    iconName: "KeyRound",
  },
  {
    slug: "bitwise-calculator",
    name: "Bitwise Calculator",
    summary: "Calculate 32-bit AND, OR, XOR, NOT and shift operations with decimal, hexadecimal and binary output.",
    keywords: ["bitwise calculator", "binary bitwise operations", "AND OR XOR calculator"],
    related: ["binary-calculator", "number-base-converter", "hex-calculator", "binary-to-text"],
    iconName: "Binary",
  },
  {
    slug: "color-blindness-simulator",
    name: "Color Blindness Simulator",
    summary: "Preview approximate protanopia, deuteranopia, tritanopia and achromatopsia colour simulations from a HEX value.",
    keywords: ["color blindness simulator", "colour vision deficiency simulator", "protanopia preview"],
    related: ["color-converter", "rgb-to-hex", "hex-to-rgb", "hsl-to-rgb"],
    iconName: "Palette",
  },
  {
    slug: "css-button-generator",
    name: "CSS Button Generator",
    summary: "Generate a button rule by setting background, text colour, padding and corner radius.",
    keywords: ["CSS button generator", "button CSS code", "custom button styles"],
    related: ["css-formatter", "css-gradient-generator", "box-shadow-generator", "css-transform-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-clamp-generator",
    name: "CSS Clamp Generator",
    summary: "Generate a responsive clamp() font-size rule from minimum and maximum sizes and viewport widths.",
    keywords: ["CSS clamp generator", "clamp font size calculator", "responsive typography CSS"],
    related: ["typography-scale-generator", "css-formatter", "px-to-rem-converter", "css-unit-converter"],
    iconName: "Code2",
  },
  {
    slug: "css-clip-path-generator",
    name: "CSS Clip Path Generator",
    summary: "Generate CSS clip-path rules for circle, ellipse, triangle, diamond, hexagon and inset shapes.",
    keywords: ["CSS clip path generator", "clip-path CSS", "CSS shape generator"],
    related: ["css-formatter", "css-triangle-generator", "css-transform-generator", "css-gradient-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-filter-generator",
    name: "CSS Filter Generator",
    summary: "Generate a CSS filter rule with brightness, contrast, saturation, blur and hue rotation controls.",
    keywords: ["CSS filter generator", "CSS brightness contrast filter", "filter CSS code"],
    related: ["css-formatter", "css-transform-generator", "css-gradient-generator", "box-shadow-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-keyframes-generator",
    name: "CSS Keyframes Generator",
    summary: "Generate named fade, slide, spin or pulse keyframes and a matching animation declaration.",
    keywords: ["CSS keyframes generator", "CSS animation keyframes", "animation CSS code"],
    related: ["css-animation-generator", "css-gradient-generator", "css-formatter", "css-transform-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-selector-tester",
    name: "CSS Selector Tester",
    summary: "Test a CSS selector against a small HTML sample and inspect matching elements without executing markup.",
    keywords: ["CSS selector tester", "test CSS selector", "querySelector tester"],
    related: ["regex-tester", "html-formatter", "css-formatter", "css-keyframes-generator"],
    iconName: "SearchCode",
  },
  {
    slug: "css-text-shadow-generator",
    name: "CSS Text Shadow Generator",
    summary: "Generate a text-shadow declaration from colour, horizontal and vertical offsets and blur radius.",
    keywords: ["CSS text shadow generator", "text-shadow CSS", "text shadow code"],
    related: ["css-formatter", "box-shadow-generator", "css-button-generator", "css-transform-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-transform-generator",
    name: "CSS Transform Generator",
    summary: "Generate a transform declaration with translation, rotation and independent horizontal and vertical scaling.",
    keywords: ["CSS transform generator", "CSS translate rotate scale", "transform CSS code"],
    related: ["css-formatter", "css-animation-generator", "css-keyframes-generator", "css-clip-path-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-triangle-generator",
    name: "CSS Triangle Generator",
    summary: "Generate a border-based CSS triangle with selectable direction, width, height and theme-safe colour value.",
    keywords: ["CSS triangle generator", "CSS triangle code", "border triangle CSS"],
    related: ["css-clip-path-generator", "css-formatter", "css-button-generator", "css-gradient-generator"],
    iconName: "Code2",
  },
  {
    slug: "css-unit-converter",
    name: "CSS Unit Converter",
    summary: "Convert px, rem, em, vw, vh and percent values using editable root font size and viewport dimensions.",
    keywords: ["CSS unit converter", "px to rem converter", "vw vh CSS converter"],
    related: ["px-to-rem-converter", "css-clamp-generator", "typography-scale-generator", "css-formatter"],
    iconName: "ArrowLeftRight",
  },
  {
    slug: "csv-cleaner",
    name: "CSV Cleaner",
    summary: "Trim whitespace from CSV cells, remove blank rows and preserve quoted fields in a cleaned CSV output.",
    keywords: ["CSV cleaner", "clean CSV data", "trim CSV cells", "remove blank CSV rows"],
    related: ["csv-formatter", "csv-validator", "csv-deduplicator", "csv-to-json"],
    iconName: "FileSpreadsheet",
  },
];

export const PHASE_23_25_TOOLS: ToolDefinition[] = [
  ...PHASE_23_UNIT_SLUGS.map(createUnitPairTool),
  ...PHASE_24_UNIT_SLUGS.map(createUnitPairTool),
  ...PHASE_25_UNIT_SLUGS.map(createUnitPairTool),
  ...SPECIAL_TOOLS.map(createSpecialTool),
];

export const PHASE_23_SLUGS = [
  ...PHASE_23_UNIT_SLUGS,
  "number-to-indian-words",
  "paper-size-converter",
];

export const PHASE_24_SLUGS = [
  ...PHASE_24_UNIT_SLUGS,
  "power-converter",
  "ppi-calculator",
  "pressure-converter",
  "rgb-to-cmyk",
  "rgb-to-hsl",
  "ring-size-converter",
  "screen-size-converter",
];

export const PHASE_25_SLUGS = [
  ...PHASE_25_UNIT_SLUGS,
  "ascii-table-reference",
  "basic-auth-generator",
  "bitwise-calculator",
  "color-blindness-simulator",
  "css-button-generator",
  "css-clamp-generator",
  "css-clip-path-generator",
  "css-filter-generator",
  "css-keyframes-generator",
  "css-selector-tester",
  "css-text-shadow-generator",
  "css-transform-generator",
  "css-triangle-generator",
  "css-unit-converter",
  "csv-cleaner",
  "csv-deduplicate",
];
