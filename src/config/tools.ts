export type ToolCategory =
  | "business"
  | "pdf"
  | "image"
  | "developer"
  | "text"
  | "data"
  | "security"
  | "design"
  | "utilities";

export interface CategoryMeta {
  id: ToolCategory;
  label: string;
  description: string;
  dotClass: string;
  tileClass: string;
  iconBoxClass: string;
}

export const CATEGORY_ORDER: ToolCategory[] = [
  "business",
  "pdf",
  "image",
  "developer",
  "text",
  "data",
  "security",
  "design",
  "utilities",
];

export const CATEGORY_META: Record<ToolCategory, CategoryMeta> = {
  business: {
    id: "business",
    label: "Business",
    description: "GST invoices, calculators & docs",
    dotClass: "bg-indigo-500",
    tileClass:
      "border-indigo-500/15 bg-indigo-500/[0.08] hover:border-indigo-500/35 hover:bg-indigo-500/[0.13] dark:bg-indigo-950/40 dark:border-indigo-500/20 dark:hover:bg-indigo-950/60",
    iconBoxClass: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  },
  pdf: {
    id: "pdf",
    label: "PDF",
    description: "Merge, split, compress",
    dotClass: "bg-red-500",
    tileClass:
      "border-red-500/15 bg-red-500/[0.08] hover:border-red-500/35 hover:bg-red-500/[0.13] dark:bg-red-950/40 dark:border-red-500/20 dark:hover:bg-red-950/60",
    iconBoxClass: "bg-red-500/15 text-red-600 dark:text-red-400",
  },
  image: {
    id: "image",
    label: "Images",
    description: "Convert, resize, strip EXIF",
    dotClass: "bg-pink-500",
    tileClass:
      "border-pink-500/15 bg-pink-500/[0.08] hover:border-pink-500/35 hover:bg-pink-500/[0.13] dark:bg-pink-950/40 dark:border-pink-500/20 dark:hover:bg-pink-950/60",
    iconBoxClass: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
  },
  developer: {
    id: "developer",
    label: "Developer",
    description: "Format, encode, test",
    dotClass: "bg-blue-500",
    tileClass:
      "border-blue-500/15 bg-blue-500/[0.08] hover:border-blue-500/35 hover:bg-blue-500/[0.13] dark:bg-blue-950/40 dark:border-blue-500/20 dark:hover:bg-blue-950/60",
    iconBoxClass: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  },
  text: {
    id: "text",
    label: "Text",
    description: "Count, clean, convert",
    dotClass: "bg-violet-500",
    tileClass:
      "border-violet-500/15 bg-violet-500/[0.08] hover:border-violet-500/35 hover:bg-violet-500/[0.13] dark:bg-violet-950/40 dark:border-violet-500/20 dark:hover:bg-violet-950/60",
    iconBoxClass: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  },
  data: {
    id: "data",
    label: "Data",
    description: "CSV and JSON",
    dotClass: "bg-amber-500",
    tileClass:
      "border-amber-500/15 bg-amber-500/[0.08] hover:border-amber-500/35 hover:bg-amber-500/[0.13] dark:bg-amber-950/35 dark:border-amber-500/20 dark:hover:bg-amber-950/55",
    iconBoxClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  },
  security: {
    id: "security",
    label: "Security",
    description: "Passwords, hashes",
    dotClass: "bg-emerald-500",
    tileClass:
      "border-emerald-500/15 bg-emerald-500/[0.08] hover:border-emerald-500/35 hover:bg-emerald-500/[0.13] dark:bg-emerald-950/35 dark:border-emerald-500/20 dark:hover:bg-emerald-950/55",
    iconBoxClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  design: {
    id: "design",
    label: "Design",
    description: "Colors, gradients",
    dotClass: "bg-cyan-500",
    tileClass:
      "border-cyan-500/15 bg-cyan-500/[0.08] hover:border-cyan-500/35 hover:bg-cyan-500/[0.13] dark:bg-cyan-950/35 dark:border-cyan-500/20 dark:hover:bg-cyan-950/55",
    iconBoxClass: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
  },
  utilities: {
    id: "utilities",
    label: "Utilities",
    description: "QR, units, calculators",
    dotClass: "bg-slate-500",
    tileClass:
      "border-slate-500/15 bg-slate-500/[0.08] hover:border-slate-500/35 hover:bg-slate-500/[0.13] dark:bg-slate-800/45 dark:border-slate-500/20 dark:hover:bg-slate-800/65",
    iconBoxClass: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  },
};

export type BentoSpan = "sm" | "md" | "lg" | "wide";

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  slug: string;
  name: string;
  shortDesc: string;
  category: ToolCategory;
  keywords: string[];
  acceptedExtensions: string[];
  acceptedMimeTypes: string[];
  span: BentoSpan;
  iconName:
    | "Braces"
    | "QrCode"
    | "Image"
    | "FileArchive"
    | "Palette"
    | "AlignLeft"
    | "Receipt"
    | "Calculator"
    | "ArrowLeftRight"
    | "Languages"
    | "FileSpreadsheet"
    | "Truck"
    | "FileMinus2"
    | "SearchCode"
    | "ShieldCheck"
    | "Barcode";
  seoTitle: string;
  seoDescription: string;
  faqs: ToolFaq[];
}

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  business: "Business",
  pdf: "PDF",
  image: "Images",
  developer: "Developer",
  text: "Text",
  data: "Data",
  security: "Security",
  design: "Design",
  utilities: "Utilities",
};

export function isToolCategory(value: string | null): value is ToolCategory {
  return value !== null && value in CATEGORY_META;
}

export const TOOLS: ToolDefinition[] = [
  {
    slug: "json-formatter",
    name: "JSON Formatter",
    shortDesc: "Format, minify, validate, and inspect JSON locally with instant syntax error diagnostics.",
    category: "developer",
    keywords: ["json", "format", "prettify", "minify", "validate", "lint", "parser"],
    acceptedExtensions: [".json"],
    acceptedMimeTypes: ["application/json", "text/json"],
    span: "lg",
    iconName: "Braces",
    seoTitle: "JSON Formatter & Validator — Free Client-Side Tool",
    seoDescription:
      "Format, minify, and validate JSON instantly in your browser. Upload .json files, inspect syntax errors, and download formatted output with zero server uploads.",
    faqs: [
      {
        question: "Is my JSON data sent to any server?",
        answer: "No. All JSON parsing, formatting, and validation runs 100% locally in your browser.",
      },
      {
        question: "What indentation options are supported?",
        answer: "You can format JSON with 2 spaces, 4 spaces, or minify it to a single compact line.",
      },
    ],
  },
  {
    slug: "link-to-qr-generator",
    name: "QR Code Generator",
    shortDesc: "Generate crisp PNG & SVG QR codes from any URL or text with custom colors.",
    category: "utilities",
    keywords: ["qr", "qr code", "link", "url", "barcode", "svg", "png"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "QrCode",
    seoTitle: "Link to QR Code Generator — Free PNG & SVG Export",
    seoDescription:
      "Create high-resolution QR codes from URLs or text in your browser. Customize error correction, size, and colors, and export as PNG or SVG.",
    faqs: [
      {
        question: "Can I export QR codes as vector SVG?",
        answer: "Yes, you can download both crisp PNG images and scalable SVG files.",
      },
      {
        question: "Which error correction level should I choose?",
        answer: "Medium (M) works well for most links; High (H) is best if the QR code may be partially obscured or printed small.",
      },
    ],
  },
  {
    slug: "image-converter",
    name: "Image Converter",
    shortDesc: "Convert between WebP, JPEG, and PNG with quality control and aspect-ratio resizing.",
    category: "image",
    keywords: ["image", "convert", "webp", "jpeg", "jpg", "png", "resize", "compress"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Image",
    seoTitle: "Image Converter (WebP, JPEG, PNG) — Browser-Based",
    seoDescription:
      "Convert images between WebP, JPEG, and PNG locally using HTML5 Canvas. Adjust quality, resize width, and compare file sizes instantly.",
    faqs: [
      {
        question: "How does transparency work when converting PNG to JPEG?",
        answer: "JPEG does not support transparency, so transparent pixels are automatically filled with a clean white background.",
      },
      {
        question: "Are my images uploaded anywhere?",
        answer: "No. Conversion happens entirely in your browser using HTML5 Canvas.",
      },
    ],
  },
  {
    slug: "compress-pdf",
    name: "PDF Compressor",
    shortDesc: "Optimize PDFs locally with object-stream packing and optional metadata stripping.",
    category: "pdf",
    keywords: ["pdf", "compress", "optimize", "shrink", "metadata", "reduce size"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "md",
    iconName: "FileArchive",
    seoTitle: "PDF Compressor — Optimize PDFs Locally in Browser",
    seoDescription:
      "Reduce PDF file size in your browser using object-stream packing and metadata removal. Fast, private, and free.",
    faqs: [
      {
        question: "Why might an image-heavy PDF stay a similar size?",
        answer: "Client-side compression optimizes PDF structure and strips metadata without re-encoding embedded raster images, so already-compact or scanned PDFs may see modest savings.",
      },
      {
        question: "What happens if my PDF is password-protected?",
        answer: "Encrypted PDFs cannot be modified without decryption; the tool will safely notify you if a file is encrypted.",
      },
    ],
  },
  {
    slug: "color-picker",
    name: "Color Picker",
    shortDesc: "Pick colors, inspect 5-step shades & tints, and copy HEX, RGB, or HSL values.",
    category: "design",
    keywords: ["color", "picker", "hex", "rgb", "hsl", "palette", "shades", "tints"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Palette",
    seoTitle: "Color Picker & Palette Converter (HEX, RGB, HSL)",
    seoDescription:
      "Interactive color picker with live swatch, 5-step shades and tints, and one-click copy for HEX, RGB, and HSL.",
    faqs: [
      {
        question: "Can I type a HEX code directly?",
        answer: "Yes, enter any valid 6-digit HEX code or use the native color picker.",
      },
    ],
  },
  {
    slug: "lorem-ipsum-generator",
    name: "Lorem Ipsum",
    shortDesc: "Generate configurable placeholder paragraphs with optional classic opening.",
    category: "text",
    keywords: ["lorem", "ipsum", "placeholder", "text", "dummy", "paragraphs"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "wide",
    iconName: "AlignLeft",
    seoTitle: "Lorem Ipsum Generator — Custom Placeholder Text",
    seoDescription:
      "Generate clean Lorem Ipsum placeholder text with custom paragraph and sentence counts. One-click copy for designers and developers.",
    faqs: [
      {
        question: "Can I customize the number of paragraphs and sentences?",
        answer: "Yes, adjust both paragraph count and sentences per paragraph, or shuffle for fresh variations.",
      },
    ],
  },
  {
    slug: "gst-invoice-generator",
    name: "GST Invoice Generator",
    shortDesc: "Create GST-compliant Tax Invoices with CGST/SGST or IGST, HSN/SAC, and PDF export.",
    category: "business",
    keywords: ["gst", "invoice", "tax invoice", "bill", "cgst", "sgst", "igst", "pdf", "business"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "lg",
    iconName: "Receipt",
    seoTitle: "GST Invoice Generator — Free Client-Side Tax Invoice PDF",
    seoDescription:
      "Generate GST-compliant Tax Invoices in your browser with automatic CGST/SGST or IGST split, HSN/SAC codes, amount in words, and instant PDF download.",
    faqs: [
      {
        question: "When does it apply CGST + SGST vs IGST?",
        answer: "Intra-state supplies (same seller and buyer state) split GST equally into CGST + SGST; inter-state supplies apply IGST.",
      },
      {
        question: "Is any invoice data uploaded to a server?",
        answer: "No. Everything is calculated and rendered into PDF 100% locally in your browser.",
      },
    ],
  },
  {
    slug: "gst-calculator",
    name: "GST Calculator",
    shortDesc: "Add or remove GST (0%, 3%, 5%, 12%, 18%, 28% or custom) with CGST/SGST & IGST split.",
    category: "business",
    keywords: ["gst", "calculator", "add gst", "remove gst", "cgst", "sgst", "igst", "tax"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Calculator",
    seoTitle: "GST Calculator (Add & Remove GST) — India Tax Slabs",
    seoDescription:
      "Calculate GST-inclusive and GST-exclusive amounts across 3%, 5%, 12%, 18%, and 28% slabs with instant CGST, SGST, and IGST breakdown.",
    faqs: [
      {
        question: "What GST slabs are supported?",
        answer: "Presets for 0%, 3%, 5%, 12%, 18%, and 28% plus any custom percentage.",
      },
    ],
  },
  {
    slug: "reverse-gst-calculator",
    name: "Reverse GST Calculator",
    shortDesc: "Extract pre-tax base price and GST component from any GST-inclusive MRP or bill.",
    category: "business",
    keywords: ["reverse gst", "inclusive", "base price", "extract gst", "mrp", "tax"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "ArrowLeftRight",
    seoTitle: "Reverse GST Calculator — Extract Base Price from Inclusive Amount",
    seoDescription:
      "Find the original pre-tax base amount and GST tax component from a GST-inclusive price in seconds.",
    faqs: [
      {
        question: "How is Reverse GST calculated?",
        answer: "Base Price = Inclusive Amount / (1 + GST Rate / 100), and GST = Inclusive Amount - Base Price.",
      },
    ],
  },
  {
    slug: "amount-in-words",
    name: "Amount in Words",
    shortDesc: "Convert numbers to Indian Rupees, Paise, Lakhs, and Crores words for invoices & cheques.",
    category: "business",
    keywords: ["amount in words", "rupees", "lakhs", "crores", "indian number", "cheque", "words"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Languages",
    seoTitle: "Amount in Words (Rupees, Lakhs & Crores) — Indian Currency",
    seoDescription:
      "Convert any currency figure into Indian Rupees and Paise words using Lakhs and Crores formatting.",
    faqs: [
      {
        question: "Does it support Lakhs, Crores, and Paise?",
        answer: "Yes, numbers are formatted using the Indian numbering system (Thousands, Lakhs, Crores) with optional Paise.",
      },
    ],
  },
  {
    slug: "quotation-estimate-generator",
    name: "Quotation / Estimate Generator",
    shortDesc: "Build itemized GST quotations and client estimates with validity date and PDF export.",
    category: "business",
    keywords: ["quotation", "estimate", "quote", "proposal", "gst", "pdf", "business"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "FileSpreadsheet",
    seoTitle: "Quotation & Estimate Generator — Free GST Quote PDF",
    seoDescription:
      "Create professional GST-ready quotations and project estimates in your browser and export directly to PDF.",
    faqs: [
      {
        question: "Can I include validity dates and terms?",
        answer: "Yes, set a Valid Until date, payment/delivery terms, and export a clean A4 PDF.",
      },
    ],
  },
  {
    slug: "delivery-challan-generator",
    name: "Delivery Challan Generator",
    shortDesc: "Generate GST Delivery Challans for goods movement, job work, or supply on approval.",
    category: "business",
    keywords: ["delivery challan", "challan", "dispatch", "job work", "transport", "gst", "pdf"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Truck",
    seoTitle: "Delivery Challan Generator — Client-Side GST Challan PDF",
    seoDescription:
      "Create Delivery Challans with transporter/vehicle details, HSN codes, and GST breakdown in your browser.",
    faqs: [
      {
        question: "When is a Delivery Challan used?",
        answer: "For movement of goods without an immediate tax invoice, such as job work, stock transfer, or supply on approval.",
      },
    ],
  },
  {
    slug: "credit-note-generator",
    name: "Credit Note Generator",
    shortDesc: "Issue GST Credit Notes referencing an original invoice for returns or discounts.",
    category: "business",
    keywords: ["credit note", "sales return", "refund", "gst", "invoice", "pdf"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "FileMinus2",
    seoTitle: "GST Credit Note Generator — Free Client-Side PDF",
    seoDescription:
      "Generate GST-compliant Credit Notes referencing original invoice numbers with automatic tax reversal and PDF download.",
    faqs: [
      {
        question: "Can I reference the original invoice number?",
        answer: "Yes, enter the original invoice number and date along with the reason for issuing the credit note.",
      },
    ],
  },
  {
    slug: "hsn-sac-code-finder",
    name: "HSN/SAC Code Finder",
    shortDesc: "Search Indian HSN (goods) and SAC (services) codes with applicable GST tax rates.",
    category: "business",
    keywords: ["hsn", "sac", "hsn code", "sac code", "gst rate", "finder", "lookup"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "SearchCode",
    seoTitle: "HSN / SAC Code Finder — Offline GST Rate Lookup",
    seoDescription:
      "Search common Indian HSN and SAC codes by keyword, code, or GST slab completely offline.",
    faqs: [
      {
        question: "What is the difference between HSN and SAC?",
        answer: "HSN (Harmonized System of Nomenclature) classifies goods, while SAC (Services Accounting Code) classifies services under GST.",
      },
    ],
  },
  {
    slug: "gstin-format-checker",
    name: "GSTIN Format Checker",
    shortDesc: "Validate 15-digit Indian GSTIN structure, state code, PAN, and Mod-36 checksum.",
    category: "business",
    keywords: ["gstin", "gst number", "validator", "checksum", "pan", "state code"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "ShieldCheck",
    seoTitle: "GSTIN Format & Checksum Checker — Instant Offline Validator",
    seoDescription:
      "Verify any 15-character Indian GSTIN offline: checks format regex, state/UT code, embedded PAN, and Mod-36 check digit.",
    faqs: [
      {
        question: "Does this check the official Mod-36 check digit?",
        answer: "Yes. It computes the 15th check character using the GSTN Mod-36 algorithm and compares it against the input.",
      },
    ],
  },
  {
    slug: "barcode-label-maker",
    name: "Barcode Label Maker",
    shortDesc: "Create printable Code 39 SKU & product barcode labels and export as PNG or SVG.",
    category: "business",
    keywords: ["barcode", "label", "sku", "code 39", "product label", "png", "svg"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Barcode",
    seoTitle: "Barcode Label Maker — Free SKU & Product Label PNG/SVG",
    seoDescription:
      "Generate crisp Code 39 product barcode labels with title and price/SKU text, and export as PNG or SVG.",
    faqs: [
      {
        question: "Which characters are supported in Code 39?",
        answer: "Uppercase letters A–Z, digits 0–9, and symbols (- . $ / + % space).",
      },
    ],
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
