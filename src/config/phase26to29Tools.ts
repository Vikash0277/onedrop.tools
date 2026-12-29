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

const PHASE_26_META: ToolMeta[] = [
  { slug: "csv-split", name: "CSV Split", category: "developer", icon: "FileSpreadsheet", summary: "Split a CSV file into smaller parts by row count while repeating the header row" },
  { slug: "csv-to-html-table", name: "CSV to HTML Table", category: "developer", icon: "Table2", summary: "Convert comma-separated values into a clean semantic HTML table" },
  { slug: "csv-to-markdown-table", name: "CSV to Markdown Table", category: "developer", icon: "FileType", summary: "Turn CSV rows and headers into a ready-to-paste Markdown table" },
  { slug: "csv-to-yaml", name: "CSV to YAML", category: "developer", icon: "FileCode2", summary: "Convert CSV rows into a YAML list of named objects" },
  { slug: "csv-viewer", name: "CSV Viewer", category: "developer", icon: "Table2", summary: "Inspect CSV rows in a readable scrollable table with row and column counts" },
  { slug: "curl-to-python", name: "Curl to Python", category: "developer", icon: "Code2", summary: "Translate a curl command into Python requests code with headers and body" },
  { slug: "date-format-generator", name: "Date Format Generator", category: "developer", icon: "CalendarClock", summary: "Generate common ISO, local, epoch and readable date formats for a chosen date" },
  { slug: "decimal-to-hex", name: "Decimal to HEX", category: "developer", icon: "Binary", summary: "Convert decimal whole numbers to uppercase hexadecimal notation" },
  { slug: "epoch-converter", name: "Epoch Converter", category: "developer", icon: "Clock", summary: "Convert Unix epoch timestamps in seconds or milliseconds into clear dates" },
  { slug: "excel-to-json", name: "Excel to JSON", category: "developer", icon: "FileSpreadsheet", summary: "Read an XLSX workbook locally and export its first sheet as JSON objects" },
  { slug: "fake-address-generator-india", name: "Fake Address Generator India", category: "developer", icon: "Home", summary: "Generate clearly fictional Indian addresses for forms and interface mockups" },
  { slug: "fake-name-generator", name: "Fake Name Generator", category: "developer", icon: "Fingerprint", summary: "Create fictional names for test data, placeholders and sample profiles" },
  { slug: "hex-to-decimal", name: "HEX to Decimal", category: "developer", icon: "Binary", summary: "Convert hexadecimal values with or without a prefix into decimal numbers" },
  { slug: "html-color-codes", name: "HTML Color Codes", category: "developer", icon: "Palette", summary: "Browse and search common HTML color names with their hexadecimal codes" },
  { slug: "html-to-csv", name: "HTML to CSV", category: "developer", icon: "Table2", summary: "Extract an HTML table and convert its rows into CSV text" },
  { slug: "html-to-json", name: "HTML to JSON", category: "developer", icon: "Braces", summary: "Convert HTML tables, lists or headings into structured JSON" },
  { slug: "html-to-xlsx", name: "HTML to XLSX", category: "developer", icon: "FileSpreadsheet", summary: "Turn an HTML table into a downloadable XLSX spreadsheet workbook" },
  { slug: "htpasswd-generator", name: "Htpasswd Generator", category: "developer", icon: "KeyRound", summary: "Create an Apache htpasswd line with a locally computed bcrypt hash" },
  { slug: "http-headers-reference", name: "HTTP Headers Reference", category: "developer", icon: "Globe", summary: "Look up common HTTP request and response headers with short examples" },
  { slug: "javascript-obfuscator", name: "JavaScript Obfuscator", category: "developer", icon: "FileCode2", summary: "Minify and mangle JavaScript locally to make source code harder to read" },
  { slug: "json-to-excel", name: "JSON to Excel", category: "developer", icon: "FileSpreadsheet", summary: "Convert a JSON array of objects into a downloadable XLSX workbook" },
  { slug: "json-to-go", name: "JSON to Go", category: "developer", icon: "Code2", summary: "Generate Go struct definitions from a sample JSON object" },
  { slug: "json-to-html", name: "JSON to HTML", category: "developer", icon: "Code2", summary: "Render a JSON object or array as a clean HTML table" },
  { slug: "json-to-java-class", name: "JSON to Java Class", category: "developer", icon: "Code2", summary: "Generate Java class fields and accessors from a JSON sample" },
  { slug: "json-to-kotlin-class", name: "JSON to Kotlin Class", category: "developer", icon: "Code2", summary: "Generate Kotlin data classes from a JSON object with nested types" },
];

const PHASE_27_META: ToolMeta[] = [
  { slug: "json-to-python-class", name: "JSON to Python Class", category: "developer", icon: "Code2", summary: "Generate Python dataclasses with typed fields from a JSON sample" },
  { slug: "json-to-sql", name: "JSON to SQL", category: "developer", icon: "Database", summary: "Convert JSON objects into SQL create-table and insert statements" },
  { slug: "json-to-tsv", name: "JSON to TSV", category: "developer", icon: "Table2", summary: "Convert a JSON array of objects into tab-separated values" },
  { slug: "jwt-generator", name: "JWT Generator", category: "developer", icon: "KeySquare", summary: "Sign a custom JSON payload as an HS256 JSON Web Token with a secret" },
  { slug: "keyboard-event-tester", name: "Keyboard Event Tester", category: "developer", icon: "Key", summary: "Inspect key, code, keyCode and modifier values from keyboard events" },
  { slug: "ksuid-generator", name: "KSUID Generator", category: "developer", icon: "Fingerprint", summary: "Generate sortable 27-character KSUID identifiers using local randomness" },
  { slug: "mime-types-reference", name: "MIME Types Reference", category: "developer", icon: "FileType", summary: "Search common MIME types with their file extensions and descriptions" },
  { slug: "mock-data-generator", name: "Mock Data Generator", category: "developer", icon: "Database", summary: "Generate realistic fake user records as JSON, CSV or SQL inserts" },
  { slug: "nanoid-generator", name: "Nanoid Generator", category: "developer", icon: "Hash", summary: "Generate Nano ID strings with a custom length and alphabet" },
  { slug: "neumorphism-generator", name: "Neumorphism Generator", category: "developer", icon: "Palette", summary: "Create soft neumorphic card shadows and border radius CSS" },
  { slug: "nginx-config-generator", name: "Nginx Config Generator", category: "developer", icon: "Router", summary: "Build an nginx server block with static root, proxy and SSL options" },
  { slug: "octal-to-decimal", name: "Octal to Decimal", category: "developer", icon: "Binary", summary: "Convert octal numbers into their decimal equivalents" },
  { slug: "regex-cheat-sheet", name: "Regex Cheat Sheet", category: "developer", icon: "Regex", summary: "Search a quick reference of regular expression tokens, flags and examples" },
  { slug: "screen-resolution-checker", name: "Screen Resolution Checker", category: "developer", icon: "AppWindow", summary: "Check your screen size, viewport, pixel ratio, aspect ratio and colour depth" },
  { slug: "sql-to-csv", name: "SQL to CSV", category: "developer", icon: "Database", summary: "Extract rows from SQL insert statements and export them as CSV" },
  { slug: "sql-to-json", name: "SQL to JSON", category: "developer", icon: "Database", summary: "Parse SQL insert values into a JSON array of objects" },
  { slug: "svg-to-css-background", name: "SVG to CSS Background", category: "developer", icon: "Code2", summary: "Encode SVG markup as a data URI inside a CSS background-image rule" },
  { slug: "svg-to-jsx", name: "SVG to JSX", category: "developer", icon: "Code2", summary: "Convert SVG attributes, classes and inline styles into React JSX" },
  { slug: "text-compare", name: "Text Compare", category: "developer", icon: "Diff", summary: "Compare two blocks of text line by line with a clear diff" },
  { slug: "xlsx-to-html", name: "XLSX to HTML", category: "developer", icon: "FileSpreadsheet", summary: "Read a local XLSX workbook and convert its first sheet into an HTML table" },
  { slug: "xlsx-to-xml", name: "XLSX to XML", category: "developer", icon: "FileSpreadsheet", summary: "Convert rows from a local XLSX workbook into structured XML" },
  { slug: "xml-to-xlsx", name: "XML to XLSX", category: "developer", icon: "FileSpreadsheet", summary: "Turn XML records into a downloadable XLSX spreadsheet workbook" },
  { slug: "xpath-tester", name: "XPath Tester", category: "developer", icon: "SearchCode", summary: "Evaluate tag and attribute XPath queries against pasted XML" },
  { slug: "yaml-to-csv", name: "YAML to CSV", category: "developer", icon: "FileCode2", summary: "Convert YAML mappings or a list of mappings into CSV rows" },
  { slug: "brokerage-calculator", name: "Brokerage Calculator", category: "utilities", icon: "Calculator", summary: "Estimate Indian equity brokerage, STT, GST, stamp duty and net profit" },
];

const PHASE_28_META: ToolMeta[] = [
  { slug: "budget-planner", name: "Budget Planner", category: "utilities", icon: "Calculator", summary: "Plan monthly income across needs, wants and savings with a simple summary" },
  { slug: "cash-flow-calculator", name: "Cash Flow Calculator", category: "utilities", icon: "Calculator", summary: "Calculate monthly and annual net cash flow from income and spending" },
  { slug: "commission-calculator", name: "Commission Calculator", category: "utilities", icon: "Calculator", summary: "Work out sales commission and total earnings from sales and a rate" },
  { slug: "credit-card-interest-calculator", name: "Credit Card Interest Calculator", category: "utilities", icon: "Calculator", summary: "Estimate how long a credit card balance takes to clear and its interest" },
  { slug: "debt-payoff-calculator", name: "Debt Payoff Calculator", category: "utilities", icon: "Calculator", summary: "See payoff time, total interest and savings from an extra monthly payment" },
  { slug: "dividend-yield-calculator", name: "Dividend Yield Calculator", category: "utilities", icon: "Calculator", summary: "Calculate dividend yield and annual dividend income from shares" },
  { slug: "emergency-fund-calculator", name: "Emergency Fund Calculator", category: "utilities", icon: "Calculator", summary: "Find the emergency fund target for a chosen number of expense months" },
  { slug: "expense-tracker", name: "Expense Tracker", category: "utilities", icon: "Receipt", summary: "Total expense entries and group spending by category in the browser" },
  { slug: "fire-calculator", name: "FIRE Calculator", category: "utilities", icon: "Calculator", summary: "Estimate your FIRE number and years to financial independence" },
  { slug: "gross-margin-calculator", name: "Gross Margin Calculator", category: "utilities", icon: "Calculator", summary: "Calculate gross profit, gross margin percentage and markup from revenue" },
  { slug: "home-loan-tax-benefit-calculator", name: "Home Loan Tax Benefit Calculator", category: "utilities", icon: "Home", summary: "Estimate Indian home loan interest and principal tax deductions" },
  { slug: "irr-calculator", name: "IRR Calculator", category: "utilities", icon: "Calculator", summary: "Calculate internal rate of return from a series of cash flows" },
  { slug: "loan-eligibility-calculator", name: "Loan Eligibility Calculator", category: "utilities", icon: "Calculator", summary: "Estimate maximum loan eligibility from income, EMIs and FOIR" },
  { slug: "net-worth-calculator", name: "Net Worth Calculator", category: "utilities", icon: "Calculator", summary: "Add up assets and liabilities to calculate your personal net worth" },
  { slug: "npv-calculator", name: "NPV Calculator", category: "utilities", icon: "Calculator", summary: "Calculate net present value from cash flows and a discount rate" },
  { slug: "retirement-calculator", name: "Retirement Calculator", category: "utilities", icon: "Calculator", summary: "Project the retirement corpus you need with inflation and investments" },
  { slug: "roi-calculator", name: "ROI Calculator", category: "utilities", icon: "Calculator", summary: "Calculate return on investment and annualized return over a holding period" },
  { slug: "sales-tax-calculator", name: "Sales Tax Calculator", category: "utilities", icon: "Calculator", summary: "Add or remove sales tax from an amount and see the tax breakdown" },
  { slug: "savings-goal-calculator", name: "Savings Goal Calculator", category: "utilities", icon: "Calculator", summary: "Find the monthly saving needed to reach a goal within a chosen time" },
  { slug: "stock-average-calculator", name: "Stock Average Calculator", category: "utilities", icon: "Calculator", summary: "Calculate the new average share price after buying more shares" },
  { slug: "vat-calculator", name: "VAT Calculator", category: "utilities", icon: "Calculator", summary: "Add VAT to a net amount or extract VAT from a gross total" },
  { slug: "xirr-calculator", name: "XIRR Calculator", category: "utilities", icon: "Calculator", summary: "Calculate XIRR from dated cash flows with a clear annualized result" },
  { slug: "2048-game-lite", name: "2048 Game Lite", category: "utilities", icon: "Shuffle", summary: "Play a compact 2048 sliding tile puzzle with keyboard and buttons" },
  { slug: "bingo-card-generator", name: "Bingo Card Generator", category: "utilities", icon: "ListChecks", summary: "Generate a random bingo card from your own list of words" },
  { slug: "click-counter", name: "Click Counter", category: "utilities", icon: "Calculator", summary: "Count clicks toward a target with a progress bar and instant reset" },
];

const PHASE_29_META: ToolMeta[] = [
  { slug: "color-memory-game", name: "Color Memory Game", category: "utilities", icon: "Palette", summary: "Repeat an ever-growing colour sequence in a simple memory game" },
  { slug: "crossword-maker", name: "Crossword Maker", category: "utilities", icon: "Table2", summary: "Build a small crossword grid and clue list from your own words" },
  { slug: "hashtag-ideas-local", name: "Hashtag Ideas Local", category: "utilities", icon: "Hash", summary: "Generate local hashtag ideas from a topic or set of keywords" },
  { slug: "lottery-number-generator", name: "Lottery Number Generator", category: "utilities", icon: "Shuffle", summary: "Draw random lottery numbers within a range with optional uniqueness" },
  { slug: "name-generator-baby", name: "Name Generator Baby", category: "utilities", icon: "Shuffle", summary: "Suggest baby name ideas from curated local boy, girl and neutral lists" },
  { slug: "name-generator-business", name: "Name Generator Business", category: "utilities", icon: "Shuffle", summary: "Generate business name ideas from an industry or focus keyword" },
  { slug: "random-color-generator", name: "Random Color Generator", category: "utilities", icon: "Palette", summary: "Pick a random colour with HEX, RGB and HSL values ready to copy" },
  { slug: "random-joke-local", name: "Random Joke Local", category: "utilities", icon: "Shuffle", summary: "Show a random clean joke from an offline local collection" },
  { slug: "random-password-fun", name: "Random Password Fun", category: "utilities", icon: "KeyRound", summary: "Create memorable word-based passwords with numbers and separators" },
  { slug: "random-quote-local", name: "Random Quote Local", category: "utilities", icon: "Shuffle", summary: "Display a random short quote and author from a local collection" },
  { slug: "reaction-time-test", name: "Reaction Time Test", category: "utilities", icon: "Clock", summary: "Measure your visual reaction time in milliseconds with repeated tries" },
  { slug: "rock-paper-scissors", name: "Rock Paper Scissors", category: "utilities", icon: "Shuffle", summary: "Play rock paper scissors against the computer and track your score" },
  { slug: "scoreboard-keeper", name: "Scoreboard Keeper", category: "utilities", icon: "ListChecks", summary: "Keep score for two teams with editable names and large controls" },
  { slug: "sudoku-generator", name: "Sudoku Generator", category: "utilities", icon: "Table2", summary: "Generate a valid Sudoku puzzle with a unique solution and answer key" },
  { slug: "sudoku-solver", name: "Sudoku Solver", category: "utilities", icon: "Table2", summary: "Solve a pasted 9 by 9 Sudoku grid and detect invalid puzzles" },
  { slug: "tally-counter", name: "Tally Counter", category: "utilities", icon: "Calculator", summary: "Count items with a labelled tally counter, undo and reset controls" },
  { slug: "tic-tac-toe-online", name: "Tic Tac Toe Online", category: "utilities", icon: "Table2", summary: "Play a local two-player tic tac toe match with instant win detection" },
  { slug: "truth-or-dare-generator", name: "Truth or Dare Generator", category: "utilities", icon: "Shuffle", summary: "Draw a random truth question or dare prompt for game night" },
  { slug: "username-ideas-generator", name: "Username Ideas Generator", category: "utilities", icon: "Shuffle", summary: "Generate creative username ideas from a name or keyword" },
  { slug: "word-search-maker", name: "Word Search Maker", category: "utilities", icon: "Search", summary: "Build a printable word search grid from your own list of words" },
  { slug: "blob-shape-generator", name: "Blob Shape Generator", category: "design", icon: "Palette", summary: "Generate organic SVG blob shapes with CSS clip-path values" },
  { slug: "color-blindness-palette-checker", name: "Color Blindness Palette Checker", category: "design", icon: "Palette", summary: "Preview a colour palette under common colour vision deficiencies" },
  { slug: "color-tints-generator", name: "Color Tints Generator", category: "design", icon: "Palette", summary: "Generate a graduated tint scale from any base hex colour" },
  { slug: "css-pattern-generator", name: "CSS Pattern Generator", category: "design", icon: "Palette", summary: "Create CSS gradient background patterns such as dots, grid and stripes" },
  { slug: "device-frame-generator", name: "Device Frame Generator", category: "design", icon: "AppWindow", summary: "Generate HTML and CSS device frames for phone, tablet and laptop mockups" },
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
  legal: ["rent-agreement-format", "legal-notice-generator", "privacy-policy-generator", "terms-and-conditions-generator"],
};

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
  const related = RELATED[category].filter((r) => r !== slug).slice(0, 4);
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
    related,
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

export const PHASE_26_SLUGS = PHASE_26_META.map((m) => m.slug);
export const PHASE_27_SLUGS = PHASE_27_META.map((m) => m.slug);
export const PHASE_28_SLUGS = PHASE_28_META.map((m) => m.slug);
export const PHASE_29_SLUGS = PHASE_29_META.map((m) => m.slug);

export const PHASE_26_29_TOOLS: ToolDefinition[] = [
  ...PHASE_26_META,
  ...PHASE_27_META,
  ...PHASE_28_META,
  ...PHASE_29_META,
].map(createTool);
