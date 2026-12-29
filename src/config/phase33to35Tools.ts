import type { ToolDefinition } from "./tools";

type Category = ToolDefinition["category"];
type Icon = ToolDefinition["iconName"];

interface ToolMeta {
  slug: string;
  name: string;
  category: Category;
  icon: Icon;
  summary: string;
}

const PHASE_33_META: ToolMeta[] = [
  { slug: "online-notepad-local", name: "Online Notepad Local", category: "utilities", icon: "FileType", summary: "Write and keep notes in browser local storage with copy and download" },
  { slug: "scratchpad-local", name: "Scratchpad Local", category: "utilities", icon: "FileCode2", summary: "Jot quick calculations and snippets in a private local scratchpad" },
  { slug: "sketch-pad", name: "Sketch Pad", category: "utilities", icon: "Palette", summary: "Draw freehand sketches with colour and brush controls and save a PNG" },
  { slug: "sticky-notes-local", name: "Sticky Notes Local", category: "utilities", icon: "ListChecks", summary: "Create colourful local sticky notes for reminders and quick ideas" },
  { slug: "to-do-list-local", name: "To Do List Local", category: "utilities", icon: "ListChecks", summary: "Track tasks with checkboxes and local storage in your browser" },
  { slug: "whiteboard-local", name: "Whiteboard Local", category: "utilities", icon: "AppWindow", summary: "Sketch diagrams on a simple private whiteboard and download PNG output" },
  { slug: "bigha-to-sq-ft-calculator", name: "Bigha to Sq Ft Calculator", category: "utilities", icon: "Ruler", summary: "Convert bigha to square feet using state-specific land factors" },
  { slug: "brick-calculator", name: "Brick Calculator", category: "utilities", icon: "Ruler", summary: "Estimate bricks and mortar for a wall from dimensions and openings" },
  { slug: "carpet-area-calculator", name: "Carpet Area Calculator", category: "utilities", icon: "Home", summary: "Estimate carpet area from built-up area and an efficiency percentage" },
  { slug: "cement-calculator", name: "Cement Calculator", category: "utilities", icon: "Ruler", summary: "Estimate cement bags, sand and aggregate for a concrete volume" },
  { slug: "concrete-calculator", name: "Concrete Calculator", category: "utilities", icon: "Ruler", summary: "Calculate concrete volume, cement, sand, aggregate and cement cost" },
  { slug: "flooring-calculator", name: "Flooring Calculator", category: "utilities", icon: "Ruler", summary: "Estimate floor tiles and cost from room dimensions and tile size" },
  { slug: "paint-calculator", name: "Paint Calculator", category: "utilities", icon: "PaintBucket", summary: "Estimate paint litres, packs and cost from wall area and coats" },
  { slug: "rebar-weight-calculator", name: "Rebar Weight Calculator", category: "utilities", icon: "Ruler", summary: "Calculate steel rebar weight and cost from diameter, length and bars" },
  { slug: "roofing-calculator", name: "Roofing Calculator", category: "utilities", icon: "Home", summary: "Estimate sloped roof area and sheet count from size and pitch" },
  { slug: "staircase-calculator", name: "Staircase Calculator", category: "utilities", icon: "Ruler", summary: "Calculate risers, treads, run and stringer length for a staircase" },
  { slug: "tile-calculator", name: "Tile Calculator", category: "utilities", icon: "Ruler", summary: "Estimate tiles and boxes needed from area, tile size and waste" },
  { slug: "unit-converter-for-land-india", name: "Unit Converter for Land India", category: "utilities", icon: "ArrowLeftRight", summary: "Convert Indian land units such as bigha, guntha, cent and acre" },
  { slug: "wallpaper-calculator", name: "Wallpaper Calculator", category: "utilities", icon: "PaintBucket", summary: "Estimate wallpaper rolls and cost from wall area and roll coverage" },
  { slug: "checksum-verifier", name: "Checksum Verifier", category: "security", icon: "Hash", summary: "Compute MD5, SHA and CRC32 checksums for a file and verify a value" },
  { slug: "file-decryptor", name: "File Decryptor", category: "security", icon: "FileLock2", summary: "Decrypt ToolDrop encrypted files locally with your password" },
  { slug: "file-encryptor", name: "File Encryptor", category: "security", icon: "Lock", summary: "Encrypt any local file with AES-256-GCM and a password in browser" },
  { slug: "image-steganography-encoder", name: "Image Steganography Encoder", category: "security", icon: "Image", summary: "Hide a secret text message inside a PNG image using LSB encoding" },
  { slug: "pgp-key-generator", name: "PGP Key Generator", category: "security", icon: "KeySquare", summary: "Generate an armored OpenPGP key pair locally in your browser" },
  { slug: "secure-note-encryptor", name: "Secure Note Encryptor", category: "security", icon: "FileKey", summary: "Encrypt and decrypt private notes with a password using Web Crypto" },
];

const PHASE_34_META: ToolMeta[] = [
  { slug: "sha1-generator", name: "SHA-1 Generator", category: "security", icon: "Hash", summary: "Generate a SHA-1 hash from text using the browser Web Crypto API" },
  { slug: "ssh-key-generator-lite", name: "SSH Key Generator Lite", category: "security", icon: "KeyRound", summary: "Generate an RSA SSH key pair in OpenSSH and PEM formats locally" },
  { slug: "text-steganography", name: "Text Steganography", category: "security", icon: "FileType", summary: "Hide and reveal secret messages in text using zero-width characters" },
  { slug: "two-factor-backup-codes-generator", name: "Two Factor Backup Codes Generator", category: "security", icon: "KeySquare", summary: "Create random backup codes for two-factor authentication recovery" },
  { slug: "username-generator", name: "Username Generator", category: "security", icon: "Fingerprint", summary: "Generate available-looking username ideas from a name or keyword" },
  { slug: "wifi-password-generator", name: "WiFi Password Generator", category: "security", icon: "Key", summary: "Generate strong random WiFi passwords with symbols and length control" },
  { slug: "cgpa-calculator", name: "CGPA Calculator", category: "students", icon: "GraduationCap", summary: "Calculate credit-weighted CGPA and an approximate percentage from semesters" },
  { slug: "chemical-formula-balancer-lite", name: "Chemical Formula Balancer Lite", category: "students", icon: "Calculator", summary: "Balance simple chemical equations and show whole-number coefficients" },
  { slug: "final-grade-calculator", name: "Final Grade Calculator", category: "students", icon: "GraduationCap", summary: "Find the final exam score needed to reach a target course grade" },
  { slug: "flashcard-maker", name: "Flashcard Maker", category: "students", icon: "ListChecks", summary: "Create, save and practise flip flashcards stored in your browser" },
  { slug: "gpa-calculator", name: "GPA Calculator", category: "students", icon: "GraduationCap", summary: "Calculate credit-weighted GPA from course grade points and credits" },
  { slug: "molar-mass-calculator", name: "Molar Mass Calculator", category: "students", icon: "Calculator", summary: "Calculate the molar mass of a chemical formula with element breakdown" },
  { slug: "multiplication-table-generator", name: "Multiplication Table Generator", category: "students", icon: "Table2", summary: "Generate a printable multiplication table list or grid for any number" },
  { slug: "periodic-table-lookup", name: "Periodic Table Lookup", category: "students", icon: "SearchCode", summary: "Search all periodic table elements by name, symbol or atomic number" },
  { slug: "quiz-maker-local", name: "Quiz Maker Local", category: "students", icon: "ListChecks", summary: "Build multiple-choice quizzes, take them and see scores locally" },
  { slug: "reading-speed-test", name: "Reading Speed Test", category: "students", icon: "Clock", summary: "Measure reading speed in words per minute with a timed passage" },
  { slug: "times-table-practice", name: "Times Table Practice", category: "students", icon: "Calculator", summary: "Practise multiplication tables with random questions and score tracking" },
  { slug: "typing-speed-test", name: "Typing Speed Test", category: "students", icon: "Clock", summary: "Test typing speed and accuracy with live character highlighting" },
  { slug: "20-20-20-eye-timer", name: "20 20 20 Eye Timer", category: "health", icon: "Clock", summary: "Run a 20-20-20 screen break timer that reminds you to look away" },
  { slug: "body-fat-calculator", name: "Body Fat Calculator", category: "health", icon: "HeartPulse", summary: "Estimate body fat percentage with the US Navy tape measurement method" },
  { slug: "breathing-exercise-timer", name: "Breathing Exercise Timer", category: "health", icon: "HeartPulse", summary: "Guide box, calming and 4-7-8 breathing patterns with a visual timer" },
  { slug: "heart-rate-zone-calculator", name: "Heart Rate Zone Calculator", category: "health", icon: "HeartPulse", summary: "Calculate five heart rate training zones using age and resting heart rate" },
  { slug: "hiit-timer", name: "HIIT Timer", category: "health", icon: "Clock", summary: "Run high-intensity interval work and rest rounds with an audible chime" },
  { slug: "period-calculator", name: "Period Calculator", category: "health", icon: "CalendarClock", summary: "Predict upcoming periods, fertile windows and ovulation dates" },
  { slug: "step-to-km-calculator", name: "Step to Km Calculator", category: "health", icon: "Ruler", summary: "Convert steps to kilometres and miles using stride length or height" },
];

const PHASE_35_META: ToolMeta[] = [
  { slug: "workout-timer", name: "Workout Timer", category: "health", icon: "Clock", summary: "Time workouts with a stopwatch, lap button and downloadable lap list" },
  { slug: "car-loan-emi-calculator-for-10-lakh", name: "Car Loan EMI Calculator for 10 Lakh", category: "business", icon: "Calculator", summary: "Calculate car loan EMI for a ten lakh example with editable rate" },
  { slug: "home-loan-emi-calculator-for-20-lakh", name: "Home Loan EMI Calculator for 20 Lakh", category: "business", icon: "Home", summary: "Calculate home loan EMI for a twenty lakh example and total interest" },
  { slug: "hourly-to-salary-calculator", name: "Hourly to Salary Calculator", category: "business", icon: "Calculator", summary: "Convert an hourly rate into weekly, monthly and annual salary values" },
  { slug: "ppf-calculator-for-1-5-lakh", name: "PPF Calculator for 1 5 Lakh", category: "business", icon: "Calculator", summary: "Project PPF maturity for yearly deposits up to one point five lakh" },
  { slug: "salary-hike-calculator", name: "Salary Hike Calculator", category: "business", icon: "Calculator", summary: "Calculate new salary from a hike percentage or find the hike from salary" },
  { slug: "sip-calculator-for-10000-per-month", name: "SIP Calculator for 10000 Per Month", category: "business", icon: "Calculator", summary: "Project SIP maturity for a ten thousand monthly investment example" },
  { slug: "sip-calculator-for-5000-per-month", name: "SIP Calculator for 5000 Per Month", category: "business", icon: "Calculator", summary: "Estimate SIP returns for a five thousand monthly investment example" },
  { slug: "visiting-card-qr-maker", name: "Visiting Card QR Maker", category: "business", icon: "QrCode", summary: "Create a scannable vCard QR code with name, phone and email details" },
  { slug: "binary-to-ip", name: "Binary to IP", category: "developer", icon: "Binary", summary: "Convert a thirty-two bit binary address into dotted IPv4 notation" },
  { slug: "cidr-calculator", name: "CIDR Calculator", category: "developer", icon: "Network", summary: "Expand CIDR notation into network, broadcast, mask and host details" },
  { slug: "email-header-analyzer-paste", name: "Email Header Analyzer Paste", category: "developer", icon: "SearchCode", summary: "Analyze pasted email headers for SPF, DKIM, DMARC and routing hops" },
  { slug: "ip-range-to-cidr", name: "IP Range to CIDR", category: "developer", icon: "Router", summary: "Summarize an IPv4 address range into the minimal list of CIDR blocks" },
  { slug: "ip-to-binary", name: "IP to Binary", category: "developer", icon: "Binary", summary: "Convert a dotted IPv4 address into binary, decimal and hexadecimal" },
  { slug: "ipv4-to-ipv6-converter", name: "IPv4 to IPv6 Converter", category: "developer", icon: "ArrowLeftRight", summary: "Show IPv4-mapped and compatible IPv6 forms for any IPv4 address" },
  { slug: "port-number-reference", name: "Port Number Reference", category: "developer", icon: "Cable", summary: "Search common network ports by number, service name or protocol" },
  { slug: "subnet-calculator", name: "Subnet Calculator", category: "developer", icon: "Network", summary: "Calculate subnet network, broadcast, mask and usable host counts" },
  { slug: "csv-to-xlsx", name: "CSV to XLSX", category: "data", icon: "FileSpreadsheet", summary: "Convert pasted CSV rows into a downloadable Excel XLSX workbook" },
  { slug: "docx-to-txt", name: "DOCX to TXT", category: "data", icon: "FileType", summary: "Extract readable plain text from a Word DOCX file in your browser" },
  { slug: "markdown-to-docx", name: "Markdown to DOCX", category: "data", icon: "FileType", summary: "Convert Markdown headings, lists and emphasis into a Word DOCX" },
  { slug: "markdown-to-pdf", name: "Markdown to PDF", category: "pdf", icon: "FileType", summary: "Convert Markdown into a clean multi-page A4 PDF document" },
  { slug: "txt-to-docx", name: "TXT to DOCX", category: "data", icon: "FileType", summary: "Turn plain text paragraphs into a downloadable Word DOCX file" },
  { slug: "xlsx-to-csv", name: "XLSX to CSV", category: "data", icon: "FileSpreadsheet", summary: "Convert the first worksheet of an Excel XLSX file into CSV" },
  { slug: "canonical-tag-generator", name: "Canonical Tag Generator", category: "developer", icon: "Link2", summary: "Build a normalized canonical link tag and Next.js metadata snippet" },
  { slug: "cookie-policy-generator", name: "Cookie Policy Generator", category: "legal", icon: "Scale", summary: "Generate a plain-language cookie policy draft for your website" },
  { slug: "disclaimer-generator", name: "Disclaimer Generator", category: "legal", icon: "Scale", summary: "Create a disclaimer draft for general, health, finance or legal sites" },
  { slug: "headline-analyzer-local", name: "Headline Analyzer Local", category: "developer", icon: "Search", summary: "Score a headline on length, power words, numbers and clarity" },
  { slug: "hindi-to-english-numerals-converter", name: "Hindi to English Numerals Converter", category: "text", icon: "Languages", summary: "Convert Devanagari numerals to English digits and back in any text" },
  { slug: "text-to-uppercase-hindi", name: "Text to Uppercase Hindi", category: "text", icon: "Languages", summary: "Transliterate Hindi text into uppercase Latin letters as a reading aid" },
];

const RELATED: Record<Category, string[]> = {
  developer: ["json-formatter", "json-validator", "csv-to-json", "html-formatter", "base64-encoder-decoder", "regex-tester"],
  design: ["color-picker", "color-converter", "color-palette-generator", "css-formatter", "svg-optimizer", "box-shadow-generator"],
  utilities: ["percentage-calculator", "unit-converter", "random-number-generator", "password-generator", "emi-calculator", "sip-calculator"],
  business: ["gst-calculator", "invoice-generator", "profit-margin-calculator", "percentage-calculator"],
  pdf: ["merge-pdf", "split-pdf", "compress-pdf", "pdf-to-word"],
  image: ["image-resizer", "image-compressor", "png-to-jpg", "jpg-to-png"],
  text: ["word-counter", "character-counter", "case-converter", "text-diff-checker"],
  data: ["csv-formatter", "json-to-csv", "csv-to-json", "csv-validator"],
  security: ["password-generator", "jwt-decoder", "hash-generator", "uuid-generator"],
  health: ["bmi-calculator", "calorie-calculator", "water-intake-calculator", "age-calculator"],
  students: ["cgpa-to-percentage-calculator", "percentage-to-cgpa-calculator", "grade-calculator", "exam-score-calculator"],
  "real-estate": ["property-price-per-sq-ft-calculator", "home-loan-emi-calculator", "emi-calculator", "area-converter"],
  legal: ["rent-agreement-generator", "legal-notice-generator", "privacy-policy-generator", "terms-and-conditions-generator"],
};

const EXTRA_RELATED: Record<string, string[]> = {
  storage: ["online-notepad-local", "scratchpad-local", "sketch-pad", "sticky-notes-local", "to-do-list-local", "whiteboard-local"],
  construction: ["bigha-to-sq-ft-calculator", "brick-calculator", "carpet-area-calculator", "cement-calculator", "concrete-calculator", "flooring-calculator", "paint-calculator", "rebar-weight-calculator", "roofing-calculator", "staircase-calculator", "tile-calculator", "unit-converter-for-land-india", "wallpaper-calculator"],
  education: ["cgpa-calculator", "gpa-calculator", "final-grade-calculator", "multiplication-table-generator", "periodic-table-lookup", "quiz-maker-local", "flashcard-maker", "molar-mass-calculator"],
  health: ["20-20-20-eye-timer", "body-fat-calculator", "breathing-exercise-timer", "heart-rate-zone-calculator", "hiit-timer", "period-calculator", "step-to-km-calculator", "workout-timer"],
  security: ["checksum-verifier", "file-decryptor", "file-encryptor", "pgp-key-generator", "secure-note-encryptor", "sha1-generator", "ssh-key-generator-lite", "text-steganography", "two-factor-backup-codes-generator", "wifi-password-generator", "password-generator", "hash-generator"],
  finance: ["car-loan-emi-calculator-for-10-lakh", "home-loan-emi-calculator-for-20-lakh", "hourly-to-salary-calculator", "ppf-calculator-for-1-5-lakh", "salary-hike-calculator", "sip-calculator-for-10000-per-month", "sip-calculator-for-5000-per-month", "emi-calculator", "sip-calculator"],
  network: ["binary-to-ip", "cidr-calculator", "email-header-analyzer-paste", "ip-range-to-cidr", "ip-to-binary", "ipv4-to-ipv6-converter", "port-number-reference", "subnet-calculator", "ipv4-subnet-calculator", "port-lookup"],
  documents: ["csv-to-xlsx", "docx-to-txt", "markdown-to-docx", "markdown-to-pdf", "txt-to-docx", "xlsx-to-csv", "text-to-pdf", "csv-formatter"],
};

function relatedFor(meta: ToolMeta): string[] {
  const { slug, category, icon } = meta;
  const pick = (list: string[], count = 4) => list.filter((item) => item !== slug).slice(0, count);
  if (EXTRA_RELATED.storage.includes(slug)) return pick(EXTRA_RELATED.storage, 4);
  if (EXTRA_RELATED.construction.includes(slug)) return pick(["brick-calculator", "cement-calculator", "concrete-calculator", "paint-calculator", "tile-calculator", "flooring-calculator", "unit-converter-for-land-india"], 5);
  if (EXTRA_RELATED.education.includes(slug)) return pick(EXTRA_RELATED.education, 5);
  if (EXTRA_RELATED.health.includes(slug)) return pick(EXTRA_RELATED.health, 5);
  if (EXTRA_RELATED.security.includes(slug)) return pick(EXTRA_RELATED.security, 5);
  if (EXTRA_RELATED.finance.includes(slug)) return pick(EXTRA_RELATED.finance, 5);
  if (EXTRA_RELATED.network.includes(slug)) return pick(EXTRA_RELATED.network, 5);
  if (EXTRA_RELATED.documents.includes(slug)) return pick(EXTRA_RELATED.documents, 5);
  if (slug === "visiting-card-qr-maker" || icon === "QrCode") return pick(["qr-code-generator", "qr-code-scanner", "barcode-generator", "link-to-qr-generator"], 4);
  return pick(RELATED[category], 4);
}

function fitDescription(name: string, summary: string): string {
  const clean = summary.charAt(0).toUpperCase() + summary.slice(1);
  let text = `Use ${name} in your browser to ${clean.charAt(0).toLowerCase()}${clean.slice(1)}. Inputs stay on your device with no uploads or sign-up; copy or download the result.`;
  while (text.length < 140) text += " Free and private.";
  if (text.length > 160) text = text.slice(0, 160);
  return text;
}

function previewLabel(name: string): string {
  return name.length <= 28 ? name : `${name.slice(0, 27).trimEnd()}…`;
}

function createTool(meta: ToolMeta): ToolDefinition {
  const { slug, name, category, icon, summary } = meta;
  return {
    slug,
    name,
    shortDesc: `${summary.charAt(0).toUpperCase() + summary.slice(1)}. Runs locally in your browser with no uploads.`,
    category,
    keywords: [name.toLowerCase(), slug.replace(/-/g, " "), category, "browser tool"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: icon,
    preview: { kind: "badge", value: previewLabel(name), status: "ok" },
    seoTitle: name,
    seoDescription: fitDescription(name, summary),
    intro: `Use ${name} to ${summary.charAt(0).toLowerCase() + summary.slice(1)}. Everything runs entirely in your browser, so your input stays on your device and the result can be copied or downloaded without an account.`,
    howTo: [
      `Open ${name} and enter or load your input.`,
      "Adjust the available options and run the tool.",
      "Review the result, then copy or download it for later use.",
    ],
    related: relatedFor(meta),
    faqs: [
      {
        question: `How does ${name} work?`,
        answer: `${summary.charAt(0).toUpperCase() + summary.slice(1)}. The tool processes your input in the browser and shows the result immediately.`,
      },
      {
        question: `Is my input uploaded when using ${name}?`,
        answer: "No. All processing happens locally in your browser, and your input is not sent to a server, stored or shared.",
      },
      {
        question: `Can I copy or download the result from ${name}?`,
        answer: "Yes. Use the copy or download controls beside the result to keep the output for your notes or project.",
      },
    ],
  };
}

export const PHASE_33_SLUGS = PHASE_33_META.map((m) => m.slug);
export const PHASE_34_SLUGS = PHASE_34_META.map((m) => m.slug);
export const PHASE_35_SLUGS = PHASE_35_META.map((m) => m.slug);

export const PHASE_33_35_TOOLS: ToolDefinition[] = [
  ...PHASE_33_META,
  ...PHASE_34_META,
  ...PHASE_35_META,
].map(createTool);
