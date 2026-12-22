import { assertValidToolSlugs } from "@/config/slugRules";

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
  toneClass: string;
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
    toneClass: "cat-tone-business",
    dotClass: "cat-tone-business cat-dot size-2 rounded-full",
    tileClass: "cat-tone-business cat-tile",
    iconBoxClass: "cat-icon",
  },
  pdf: {
    id: "pdf",
    label: "PDF",
    description: "Merge, split, compress",
    toneClass: "cat-tone-pdf",
    dotClass: "cat-tone-pdf cat-dot size-2 rounded-full",
    tileClass: "cat-tone-pdf cat-tile",
    iconBoxClass: "cat-icon",
  },
  image: {
    id: "image",
    label: "Images",
    description: "Convert, resize, strip EXIF",
    toneClass: "cat-tone-image",
    dotClass: "cat-tone-image cat-dot size-2 rounded-full",
    tileClass: "cat-tone-image cat-tile",
    iconBoxClass: "cat-icon",
  },
  developer: {
    id: "developer",
    label: "Developer",
    description: "Format, encode, test",
    toneClass: "cat-tone-developer",
    dotClass: "cat-tone-developer cat-dot size-2 rounded-full",
    tileClass: "cat-tone-developer cat-tile",
    iconBoxClass: "cat-icon",
  },
  text: {
    id: "text",
    label: "Text",
    description: "Count, clean, convert",
    toneClass: "cat-tone-text",
    dotClass: "cat-tone-text cat-dot size-2 rounded-full",
    tileClass: "cat-tone-text cat-tile",
    iconBoxClass: "cat-icon",
  },
  data: {
    id: "data",
    label: "Data",
    description: "CSV and JSON",
    toneClass: "cat-tone-data",
    dotClass: "cat-tone-data cat-dot size-2 rounded-full",
    tileClass: "cat-tone-data cat-tile",
    iconBoxClass: "cat-icon",
  },
  security: {
    id: "security",
    label: "Security",
    description: "Passwords, hashes",
    toneClass: "cat-tone-security",
    dotClass: "cat-tone-security cat-dot size-2 rounded-full",
    tileClass: "cat-tone-security cat-tile",
    iconBoxClass: "cat-icon",
  },
  design: {
    id: "design",
    label: "Design",
    description: "Colors, gradients",
    toneClass: "cat-tone-design",
    dotClass: "cat-tone-design cat-dot size-2 rounded-full",
    tileClass: "cat-tone-design cat-tile",
    iconBoxClass: "cat-icon",
  },
  utilities: {
    id: "utilities",
    label: "Utilities",
    description: "QR, units, calculators",
    toneClass: "cat-tone-utilities",
    dotClass: "cat-tone-utilities cat-dot size-2 rounded-full",
    tileClass: "cat-tone-utilities cat-tile",
    iconBoxClass: "cat-icon",
  },
};

export type BentoSpan = "sm" | "md" | "lg" | "wide";

export interface ToolFaq {
  question: string;
  answer: string;
}

export type ToolPreview =
  | { kind: "equation"; lines: string[] }
  | {
      kind: "before-after";
      from: string;
      to: string;
      fromLabel?: string;
      toLabel?: string;
    }
  | {
      kind: "mini-doc";
      title: string;
      rows: number;
      total?: string;
      stamp?: string;
    }
  | { kind: "search"; query: string; result: string }
  | { kind: "badge"; value: string; status: "ok" | "error" }
  | { kind: "pages"; from: number; to: number; label?: string }
  | { kind: "snippet"; lines: string[] }
  | { kind: "swatches"; colors: string[] }
  | { kind: "grid"; cells: string[] };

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
    | "Barcode"
    | "ImageDown"
    | "Images"
    | "Minimize2"
    | "Scaling"
    | "Crop"
    | "RotateCw"
    | "AppWindow"
    | "Binary"
    | "Eraser"
    | "PaintBucket"
    | "Wand2"
    | "FileCode2"
    | "Code2"
    | "ListChecks"
    | "Regex"
    | "Clock"
    | "KeyRound"
    | "Fingerprint"
    | "Table2"
    | "Hash"
    | "Ruler"
    | "FileJson"
    | "FileType"
    | "Link2"
    | "Diff"
    | "CalendarClock"
    | "Database";
  seoTitle: string;
  seoDescription: string;
  faqs: ToolFaq[];
  preview: ToolPreview;
  intro?: string;
  howTo?: string[];
  related?: string[];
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
    preview: {
      kind: "snippet",
      lines: [
        "\"app\": \"tooldrop\",",
        "\"private\": true,",
        "\"tools\": [\"json\"]"
      ],
    },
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
    preview: {
      kind: "grid",
      cells: ["1", "1", "0", "1", "1", "0", "1", "1", "0", "1", "1", "0", "1", "0", "1", "1"],
    },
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
    preview: {
      kind: "before-after",
      from: "PNG 2.4 MB",
      to: "WebP 0.9 MB",
    },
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
    slug: "png-to-jpg",
    name: "PNG to JPG Converter",
    shortDesc: "Convert PNG images to JPG with quality control, transparency flattening, and batch export.",
    category: "image",
    keywords: ["png to jpg", "png to jpeg", "convert png", "transparent png", "image converter", "jpg"],
    acceptedExtensions: [".png"],
    acceptedMimeTypes: ["image/png"],
    span: "md",
    iconName: "ImageDown",
    preview: {
      kind: "before-after",
      from: "PNG · alpha",
      to: "JPG · white bg",
    },
    seoTitle: "PNG to JPG Converter — Free, Private, Browser-Based",
    seoDescription:
      "Convert PNG images to JPG locally in your browser. Choose JPEG quality, flatten transparency to a background color, and download single files or whole batches.",
    faqs: [
      {
        question: "What happens to transparent areas when converting PNG to JPG?",
        answer: "JPG has no alpha channel, so transparent pixels are flattened onto the background color you pick. White is the default and matches most print and web uses.",
      },
      {
        question: "Can I convert multiple PNG files at once?",
        answer: "Yes. Select or drop a batch of PNG files and convert them all with the same quality and background settings, then download each result or all of them together.",
      },
      {
        question: "Are my PNG files uploaded anywhere?",
        answer: "No. Decoding, flattening, and JPEG encoding all happen in your browser with the HTML5 Canvas API.",
      },
    ],
  },
  {
    slug: "jpg-to-png",
    name: "JPG to PNG Converter",
    shortDesc: "Convert JPG and JPEG photos to lossless PNG images instantly in your browser.",
    category: "image",
    keywords: ["jpg to png", "jpeg to png", "convert jpg", "lossless png", "image converter", "png"],
    acceptedExtensions: [".jpg", ".jpeg"],
    acceptedMimeTypes: ["image/jpeg"],
    span: "md",
    iconName: "Image",
    preview: {
      kind: "before-after",
      from: "photo.jpg",
      to: "photo.png",
    },
    seoTitle: "JPG to PNG Converter — Lossless, Client-Side Conversion",
    seoDescription:
      "Turn JPG or JPEG files into PNG images in your browser. No uploads, no watermarks, and no additional quality loss beyond the original photo.",
    faqs: [
      {
        question: "Does converting JPG to PNG improve image quality?",
        answer: "No. It preserves the pixels you already have without adding more compression artifacts. Detail lost when the photo was first saved as JPG cannot be restored.",
      },
      {
        question: "Why is the PNG file larger than the JPG?",
        answer: "PNG is lossless and stores every pixel without compression artifacts, so photographic images often become several times larger than their JPG source.",
      },
      {
        question: "Can I convert a whole folder of JPGs?",
        answer: "Yes. Drop or select multiple .jpg or .jpeg files, and each one is converted and downloadable individually or as a batch.",
      },
    ],
  },
  {
    slug: "webp-to-png",
    name: "WebP to PNG Converter",
    shortDesc: "Convert WebP images to universally supported PNG files instantly and privately.",
    category: "image",
    keywords: ["webp to png", "convert webp", "webp image", "png converter", "transparency"],
    acceptedExtensions: [".webp"],
    acceptedMimeTypes: ["image/webp"],
    span: "md",
    iconName: "Images",
    preview: {
      kind: "before-after",
      from: "banner.webp",
      to: "banner.png",
    },
    seoTitle: "WebP to PNG Converter — Free Online, No Upload",
    seoDescription:
      "Convert WebP images to PNG locally. Preserve transparency, process batches, and download instantly without any server upload.",
    faqs: [
      {
        question: "Is transparency preserved when converting WebP to PNG?",
        answer: "Yes. PNG supports an alpha channel, so transparent WebP regions stay transparent in the output.",
      },
      {
        question: "Can I convert several WebP images at once?",
        answer: "Yes. Batch conversion is supported; each file finishes independently with its own download button.",
      },
      {
        question: "Which browsers support WebP decoding?",
        answer: "All modern browsers (Chrome, Edge, Firefox, Safari) decode WebP natively, so the conversion runs without plugins or uploads.",
      },
    ],
  },
  {
    slug: "image-compressor",
    name: "Image Compressor",
    shortDesc: "Shrink JPG, PNG, and WebP images with quality control and optional max-width resizing.",
    category: "image",
    keywords: ["image compressor", "compress image", "reduce image size", "optimize image", "shrink photo", "webp"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "lg",
    iconName: "Minimize2",
    preview: {
      kind: "before-after",
      from: "4.2 MB",
      to: "860 KB",
    },
    seoTitle: "Image Compressor — Reduce JPG, PNG & WebP Size in Browser",
    seoDescription:
      "Compress images locally with adjustable quality and max dimensions. See exact before/after sizes and batch download optimized files.",
    faqs: [
      {
        question: "How much smaller will my images get?",
        answer: "Savings depend on the source. Photos re-encoded as WebP or JPG at 70–80% quality commonly drop 50–85%, while already optimized or PNG files may change little.",
      },
      {
        question: "Does compression remove EXIF and metadata?",
        answer: "Yes. Re-encoding through the canvas drops EXIF, GPS, and other embedded metadata, which also improves privacy before sharing files.",
      },
      {
        question: "Can I compress many images at once?",
        answer: "Yes. Drop a batch, apply one quality setting, then download each optimized file or use Download all.",
      },
    ],
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    shortDesc: "Resize images to exact pixel dimensions or a percentage while locking the aspect ratio.",
    category: "image",
    keywords: ["image resizer", "resize image", "scale image", "change dimensions", "resize photo", "pixels"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Scaling",
    preview: {
      kind: "before-after",
      from: "3000×2000 px",
      to: "1500×1000 px",
    },
    seoTitle: "Image Resizer — Change Image Dimensions in Your Browser",
    seoDescription:
      "Resize PNG, JPG, and WebP images to exact pixel dimensions or a percentage. Lock the aspect ratio and export in your preferred format.",
    faqs: [
      {
        question: "Will resizing reduce image quality?",
        answer: "Downscaling discards pixels but is smooth with high-quality resampling. Enlarging cannot invent detail, so it may look soft. Export as PNG for lossless output.",
      },
      {
        question: "Can I keep the original aspect ratio?",
        answer: "Yes. Aspect lock is on by default, so editing width recalculates height automatically. Turn it off for exact, potentially distorted dimensions.",
      },
      {
        question: "Are my photos uploaded?",
        answer: "No. Resizing uses a local canvas, so your images never leave the browser tab.",
      },
    ],
  },
  {
    slug: "image-cropper",
    name: "Image Cropper",
    shortDesc: "Crop images interactively with free or fixed aspect ratios and export the exact region.",
    category: "image",
    keywords: ["image cropper", "crop image", "crop photo", "aspect ratio", "square crop", "16:9"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Crop",
    preview: {
      kind: "before-after",
      from: "1200×800 px",
      to: "600×600 px",
    },
    seoTitle: "Image Cropper — Free, Precise, Client-Side Cropping",
    seoDescription:
      "Drag to crop PNG, JPG, and WebP images with 1:1, 4:3, 16:9, and 3:2 presets. Export the exact pixel region without uploading anything.",
    faqs: [
      {
        question: "How do I crop to a square or 16:9?",
        answer: "Pick the 1:1, 4:3, 16:9, or 3:2 preset and drag the selection. The crop box keeps that ratio while you draw or resize it.",
      },
      {
        question: "Can I choose the export format and quality?",
        answer: "Yes. Export as PNG for lossless output, or JPG/WebP with a quality slider. JPG transparency is flattened onto your chosen background color.",
      },
      {
        question: "Does cropping upload my image?",
        answer: "No. The preview and crop are rendered entirely in your browser.",
      },
    ],
  },
  {
    slug: "rotate-flip-image",
    name: "Rotate & Flip Image",
    shortDesc: "Rotate images in 90° steps and flip them horizontally or vertically with live preview.",
    category: "image",
    keywords: ["rotate image", "flip image", "mirror image", "rotate 90", "turn photo", "flip horizontal"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "sm",
    iconName: "RotateCw",
    preview: {
      kind: "before-after",
      from: "Rotate 90°",
      to: "Flip horizontal",
    },
    seoTitle: "Rotate & Flip Image — Free Online Photo Rotator",
    seoDescription:
      "Rotate photos in 90° steps or mirror them horizontally and vertically in your browser. Export PNG, JPG, or WebP instantly.",
    faqs: [
      {
        question: "Does rotating lose image quality?",
        answer: "Rotation is applied with smooth canvas rendering. Export as PNG to avoid any additional JPEG/WebP compression loss.",
      },
      {
        question: "Can I flip an image without rotating it?",
        answer: "Yes. Flip H mirrors left to right, Flip V mirrors top to bottom, and both can be combined with any 90° rotation.",
      },
      {
        question: "Are my images uploaded for rotation?",
        answer: "No. All transforms and exports happen locally on your device.",
      },
    ],
  },
  {
    slug: "favicon-generator",
    name: "Favicon Generator",
    shortDesc: "Generate 16–512 px PNG icons and a multi-size favicon.ico from any square image.",
    category: "image",
    keywords: ["favicon generator", "favicon ico", "site icon", "apple touch icon", "png favicon", "android chrome icon"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "AppWindow",
    preview: {
      kind: "before-after",
      from: "logo.png",
      to: "16 · 32 · 180 · 512",
    },
    seoTitle: "Favicon Generator — PNG Icons & favicon.ico in Browser",
    seoDescription:
      "Create a complete favicon set from a logo or image: 16, 32, 48, 180, 192, and 512 px PNGs plus a ready-to-use favicon.ico, all generated locally.",
    faqs: [
      {
        question: "Which sizes are included?",
        answer: "You get 16×16, 32×32, 48×48, 180×180 (Apple touch icon), 192×192, and 512×512 PNGs, plus a single favicon.ico bundling 16, 32, and 48 px images.",
      },
      {
        question: "Should I use a PNG or ICO favicon?",
        answer: "Use favicon.ico at your site root for broad browser compatibility, and the PNG sizes for modern browsers, add-to-home-screen, and Android/Apple icons.",
      },
      {
        question: "Does it crop my logo?",
        answer: "The image is center-cropped to a square before resizing, so a square source logo gives the most predictable result. You can optionally fill transparency with white.",
      },
    ],
  },
  {
    slug: "image-to-base64",
    name: "Image to Base64",
    shortDesc: "Convert images to Base64 data URLs with copy-ready CSS, HTML, and JSON snippets.",
    category: "image",
    keywords: ["image to base64", "base64 encode image", "data url", "css background base64", "inline image", "data uri"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "sm",
    iconName: "Binary",
    preview: {
      kind: "snippet",
      lines: [
        "data:image/png;base64,",
        "iVBORw0KGgo...",
        "…"
      ],
    },
    seoTitle: "Image to Base64 Converter — Data URL, CSS & HTML Snippets",
    seoDescription:
      "Encode PNG, JPG, or WebP images as Base64 data URLs instantly in your browser. Copy snippets for CSS, HTML, or JSON.",
    faqs: [
      {
        question: "How much larger is Base64 than the original file?",
        answer: "Base64 adds about 33% overhead because every three bytes become four text characters. The tool shows exact original and encoded sizes.",
      },
      {
        question: "When should I inline an image as Base64?",
        answer: "Small icons, email signatures, and single-file HTML demos work well. Avoid inlining large photos because they bloat CSS/HTML and cannot be cached separately.",
      },
      {
        question: "Is my image uploaded to encode it?",
        answer: "No. The browser FileReader API encodes the file locally.",
      },
    ],
  },
  {
    slug: "background-remover",
    name: "Background Remover",
    shortDesc: "Erase solid or near-solid backgrounds to a transparent PNG or WebP, fully in your browser.",
    category: "image",
    keywords: ["background remover", "remove background", "transparent background", "erase background", "remove white background", "png transparency"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Eraser",
    preview: {
      kind: "before-after",
      from: "solid white bg",
      to: "transparent PNG",
    },
    seoTitle: "Background Remover — Transparent PNG & WebP in Browser",
    seoDescription:
      "Remove solid backgrounds from images for free. Pick the background color, tune tolerance and edge softness, then download a transparent PNG or WebP — no uploads.",
    faqs: [
      {
        question: "How does the background remover work?",
        answer: "It detects or samples the dominant color around the image edges, erases pixels that match within your tolerance, and softens the cut-out edge. Everything runs on a local canvas.",
      },
      {
        question: "Will it remove backgrounds from complex photos?",
        answer: "It is designed for logos, product shots, screenshots, and other solid or near-solid backdrops. Busy multi-color photo backgrounds usually need AI segmentation or manual masking instead.",
      },
      {
        question: "Are my images uploaded?",
        answer: "No. Decoding, color matching, and export all happen in your browser tab, so the file never leaves your device.",
      },
    ],
  },
  {
    slug: "background-color-changer",
    name: "Background Color Changer",
    shortDesc: "Replace a solid image background with any color, or flatten erased areas onto a clean new shade.",
    category: "image",
    keywords: ["background color changer", "change background color", "replace background color", "image background color", "recolor background", "white background"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "PaintBucket",
    preview: {
      kind: "before-after",
      from: "white backdrop",
      to: "mint backdrop",
    },
    seoTitle: "Background Color Changer — Replace Image Backgrounds",
    seoDescription:
      "Change the background color of PNG, JPG, or WebP images in your browser. Pick the old background, choose a new color, and export the result instantly.",
    faqs: [
      {
        question: "Can I change a white background to another color?",
        answer: "Yes. The tool starts with the color found around the edges, so a white studio background is usually detected automatically. Click the preview or pick the color manually, then choose the new fill color.",
      },
      {
        question: "How do I keep the subject edges clean?",
        answer: "Increase edge softness to feather the transition, and click directly on the old background to sample its exact shade. Raising the tolerance also helps with slightly uneven or JPEG-compressed backdrops.",
      },
      {
        question: "Which formats can I export?",
        answer: "Export PNG or WebP with a transparent or solid background, or JPG when you need a fully opaque file. All rendering is local.",
      },
    ],
  },
  {
    slug: "png-background-remover",
    name: "PNG Background Remover",
    shortDesc: "Make PNG backgrounds transparent and export clean, website-ready images with soft edges.",
    category: "image",
    keywords: ["png background remover", "transparent png", "make png transparent", "remove background from png", "website png", "logo transparency"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Wand2",
    preview: {
      kind: "before-after",
      from: "logo.png",
      to: "transparent WebP",
    },
    seoTitle: "PNG Background Remover — Transparent PNGs for Websites",
    seoDescription:
      "Remove the background from PNG images and export website-ready transparent PNGs or WebP files with feathered edges. Free, client-side, and no upload.",
    faqs: [
      {
        question: "What is a transparent PNG used for on websites?",
        answer: "Logos, icons, hero cut-outs, and product shots use PNG transparency so the page background, gradients, or card colors show through instead of a hard rectangle.",
      },
      {
        question: "Should I use PNG or WebP for the web?",
        answer: "PNG is universally supported and keeps lossless transparency. WebP keeps transparency at a much smaller file size and is supported by all modern browsers, so it is a good choice for performance.",
      },
      {
        question: "Can I remove the background from a JPG and save it as PNG?",
        answer: "Yes. Drop a JPG or WebP and export a transparent PNG. Detail lost in the original compressed file cannot be recovered, but the background removal and alpha channel still work.",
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
    preview: {
      kind: "pages",
      from: 12,
      to: 12,
      label: "4.2 MB → 1.6 MB",
    },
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
    preview: {
      kind: "swatches",
      colors: ["var(--tone-design)", "var(--tone-business)", "var(--tone-image)", "var(--tone-data)", "var(--tone-utilities)"],
    },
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
    preview: {
      kind: "before-after",
      from: "3 paragraphs",
      to: "Dolor sit amet…",
    },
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
    preview: {
      kind: "mini-doc",
      title: "TAX INVOICE",
      rows: 3,
      total: "₹11,800",
    },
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
    preview: {
      kind: "equation",
      lines: [
        "₹1,000 + 18% GST",
        "= ₹1,180"
      ],
    },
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
    preview: {
      kind: "equation",
      lines: [
        "₹1,180 incl. 18%",
        "= ₹1,000 + ₹180"
      ],
    },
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
    preview: {
      kind: "before-after",
      from: "₹12,500",
      to: "Twelve Thousand Five Hundred",
    },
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
    preview: {
      kind: "mini-doc",
      title: "QUOTATION",
      rows: 3,
      total: "₹8,500",
      stamp: "Valid 15 days",
    },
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
    preview: {
      kind: "mini-doc",
      title: "DELIVERY CHALLAN",
      rows: 3,
      stamp: "Goods sent",
    },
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
    preview: {
      kind: "mini-doc",
      title: "CREDIT NOTE",
      rows: 2,
      total: "−₹1,180",
    },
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
    preview: {
      kind: "search",
      query: "mobile phone",
      result: "HSN 8517 · 18%",
    },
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
    preview: {
      kind: "badge",
      value: "27ABCDE1234F1Z5",
      status: "ok",
    },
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
    preview: {
      kind: "grid",
      cells: ["1", "0", "1", "1", "1", "0", "1", "0", "1", "1", "0", "1", "1", "1", "0", "1"],
    },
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
  {
    slug: "json-validator",
    name: "JSON Validator",
    shortDesc: "Validate JSON syntax in your browser and get clear error messages plus a downloadable structure report.",
    category: "developer",
    keywords: ["json validator", "validate json", "json syntax checker", "json lint", "json errors"],
    acceptedExtensions: [".json", ".txt"],
    acceptedMimeTypes: ["application/json", "text/plain"],
    span: "md",
    iconName: "ListChecks",
    preview: {
      kind: "badge",
      value: "{\"ok\": true}",
      status: "ok",
    },
    seoTitle: "JSON Validator Online, Free, No Upload",
    seoDescription: "Paste JSON to validate syntax instantly in your browser. Get clear error messages, top-level structure details, and a downloadable validation report.",
    intro: "Check whether a JSON document is well formed before you send it to an API, save it to a file, or commit it. Everything runs locally in your browser, including syntax errors and the structure summary.",
    howTo: [
      "Paste JSON into the input box or upload a .json file from your device.",
      "Press Validate JSON to parse the document locally.",
      "Read the report for validity, top-level type, key or item counts, and character length.",
      "Copy the report or download it as a text file for your notes.",
    ],
    related: ["json-formatter", "json-minifier", "json-to-typescript", "base64-encoder-decoder"],
    faqs: [
      {
        question: "What makes a JSON document valid?",
        answer: "Valid JSON follows the standard syntax: double-quoted keys and strings, commas between items, no trailing commas, and a single top-level value, usually an object or array.",
      },
      {
        question: "Will the validator explain where the error is?",
        answer: "Yes. When parsing fails, the browser parser message is shown, including the position or token that caused the problem so you can fix it.",
      },
      {
        question: "Is my JSON uploaded anywhere?",
        answer: "No. Validation runs completely in your browser tab. The pasted document never leaves your device.",
      },
    ],
  },
  {
    slug: "json-minifier",
    name: "JSON Minifier",
    shortDesc: "Minify JSON by stripping whitespace and line breaks locally, then copy or download the compact result.",
    category: "developer",
    keywords: ["json minifier", "minify json", "compact json", "json compressor", "remove json whitespace"],
    acceptedExtensions: [".json", ".txt"],
    acceptedMimeTypes: ["application/json", "text/plain"],
    span: "md",
    iconName: "Minimize2",
    preview: {
      kind: "snippet",
      lines: [
        "{\"app\":\"tooldrop\",",
        "\"private\":true,",
        "\"tools\":[\"json\"]}",
      ],
    },
    seoTitle: "JSON Minifier Online, Free, No Upload",
    seoDescription: "Minify JSON in your browser by removing whitespace and line breaks. Paste or upload a .json file, check the compact result, and copy or download it.",
    intro: "Shrink formatted JSON into a compact single-line payload for APIs, configuration snippets, or storage. The minifier still validates the syntax first, so malformed input is rejected instead of silently altered.",
    howTo: [
      "Paste formatted JSON or upload a .json file.",
      "Click Minify JSON to validate and compact the document.",
      "Review the compact output and press Copy or Download.",
      "If the input is invalid, read the inline error message and correct the JSON.",
    ],
    related: ["json-formatter", "json-validator", "json-to-csv", "json-to-yaml"],
    faqs: [
      {
        question: "Does minifying JSON change its meaning?",
        answer: "No. It removes insignificant whitespace between tokens. Strings, numbers, arrays, objects, and key order stay the same.",
      },
      {
        question: "Why does the minifier reject broken JSON?",
        answer: "The input is parsed with the browser JSON parser before compacting. Invalid syntax would produce an invalid output, so the tool shows the parser error instead.",
      },
      {
        question: "Can I minify a large JSON file?",
        answer: "Yes, as long as the file fits comfortably in browser memory. Processing is local, so only your device handles the text.",
      },
    ],
  },
  {
    slug: "json-to-csv",
    name: "JSON to CSV",
    shortDesc: "Convert a JSON array of objects into clean CSV locally, with quoted fields and download support.",
    category: "developer",
    keywords: ["json to csv", "convert json to csv", "json csv converter", "json array to csv", "export csv"],
    acceptedExtensions: [".json"],
    acceptedMimeTypes: ["application/json"],
    span: "md",
    iconName: "Table2",
    preview: {
      kind: "snippet",
      lines: [
        "name,role",
        "Ada,Engineer",
        "Linus,Maintainer",
      ],
    },
    seoTitle: "JSON to CSV Online, Free, No Upload",
    seoDescription: "Convert a JSON array of objects into CSV locally in your browser. Handles quoted fields and commas, then lets you copy or download the resulting CSV file.",
    intro: "Turn structured JSON records into a spreadsheet-friendly CSV table without uploading your data. Columns are collected from every object in the array, and values containing commas or quotes are escaped correctly.",
    howTo: [
      "Paste a JSON array of objects, or upload a .json file.",
      "Click Convert to CSV to build the header row and records.",
      "Check the CSV output for the columns you expect.",
      "Copy the table to your clipboard or download it as a .csv file.",
    ],
    related: ["csv-to-json", "json-formatter", "json-to-yaml", "json-to-typescript"],
    faqs: [
      {
        question: "What JSON shape does this tool accept?",
        answer: "It expects a top-level array where each item is an object, for example [{\"name\":\"Ada\",\"score\":10}]. Nested values are written as compact JSON strings inside their cell.",
      },
      {
        question: "How are commas and quotes in values handled?",
        answer: "Any value containing a comma, quote, or line break is wrapped in double quotes, and embedded quotes are doubled, following standard CSV escaping.",
      },
      {
        question: "What if different objects have different keys?",
        answer: "The header includes every key found across all objects. A record missing a key simply gets an empty cell for that column.",
      },
    ],
  },
  {
    slug: "csv-to-json",
    name: "CSV to JSON",
    shortDesc: "Turn CSV rows with a header line into formatted JSON objects locally, ready to copy or download.",
    category: "developer",
    keywords: ["csv to json", "convert csv to json", "csv json converter", "csv parser", "header row"],
    acceptedExtensions: [".csv", ".tsv", ".txt"],
    acceptedMimeTypes: ["text/csv", "text/plain"],
    span: "md",
    iconName: "FileJson",
    preview: {
      kind: "snippet",
      lines: [
        "{ \"name\": \"Ada\" },",
        "{ \"name\": \"Linus\" }",
      ],
    },
    seoTitle: "CSV to JSON Online, Free, No Upload",
    seoDescription: "Turn CSV rows into clean JSON in your browser. The first row becomes keys, quotes are parsed correctly, and you can copy or download the formatted JSON.",
    intro: "Convert comma-separated spreadsheet exports into an array of JSON objects using the first row as property names. Quoted fields, embedded commas, escaped quotes, and Windows line endings are handled in the browser.",
    howTo: [
      "Paste CSV text with a header row, or upload a .csv file.",
      "Click Convert to JSON to parse the rows into objects.",
      "Inspect the formatted JSON array and check key names.",
      "Copy the JSON or download it as a .json file.",
    ],
    related: ["json-to-csv", "json-formatter", "json-to-yaml", "json-to-typescript"],
    faqs: [
      {
        question: "Does the first row always become the keys?",
        answer: "Yes. The first non-empty row is treated as the header. Every following row becomes an object mapped to those header names.",
      },
      {
        question: "Are values converted to numbers or booleans?",
        answer: "No. Every cell is kept as a string so identifiers with leading zeros and mixed values are not changed unexpectedly.",
      },
      {
        question: "What happens if a row has fewer columns than the header?",
        answer: "Missing trailing cells become empty strings. Extra cells beyond the header are ignored, and duplicate headers are reported as an error.",
      },
    ],
  },
  {
    slug: "json-to-yaml",
    name: "JSON to YAML",
    shortDesc: "Convert JSON into readable YAML with proper indentation locally, then copy or download the result.",
    category: "developer",
    keywords: ["json to yaml", "convert json to yaml", "json yaml converter", "yaml generator", "config converter"],
    acceptedExtensions: [".json", ".yaml", ".yml"],
    acceptedMimeTypes: ["application/json", "text/yaml"],
    span: "md",
    iconName: "FileCode2",
    preview: {
      kind: "snippet",
      lines: [
        "service: tooldrop",
        "features:",
        "  - offline",
      ],
    },
    seoTitle: "JSON to YAML Online, Free, No Upload",
    seoDescription: "Convert JSON to YAML entirely in your browser. YAML is generated locally, never uploaded, and ready to copy or download for configs, Compose files, or docs.",
    intro: "Rewrite a JSON document as clean, indented YAML for configuration files, deployment manifests, or documentation. Parsing and YAML generation both happen on your device.",
    howTo: [
      "Paste JSON or upload a .json file.",
      "Click Convert to YAML to parse and serialize the document.",
      "Review the indented YAML output and nested lists.",
      "Copy the YAML or download it as a .yaml file.",
    ],
    related: ["yaml-to-json", "json-formatter", "json-minifier", "json-to-csv"],
    faqs: [
      {
        question: "Which YAML style does the output use?",
        answer: "The output uses two-space indentation with block-style mappings and sequences where appropriate, which is easy to read and widely supported.",
      },
      {
        question: "Is YAML conversion safe for arbitrary JSON?",
        answer: "Yes. The input is parsed as JSON first, then serialized by a standard YAML library. Invalid JSON produces a clear error instead of partial output.",
      },
      {
        question: "Will comments or formatting from my JSON be kept?",
        answer: "JSON has no comments, so only data is carried across. Key order is preserved as far as the parser allows.",
      },
    ],
  },
  {
    slug: "yaml-to-json",
    name: "YAML to JSON",
    shortDesc: "Parse YAML config files into formatted JSON locally, with clear errors and copy or download actions.",
    category: "developer",
    keywords: ["yaml to json", "convert yaml to json", "yaml parser", "yaml json converter", "yaml to json online"],
    acceptedExtensions: [".yaml", ".yml", ".json"],
    acceptedMimeTypes: ["text/yaml", "application/json"],
    span: "md",
    iconName: "Braces",
    preview: {
      kind: "snippet",
      lines: [
        "\"service\": \"tooldrop\",",
        "\"files\": 5",
      ],
    },
    seoTitle: "YAML to JSON Online, Free, No Upload",
    seoDescription: "Convert YAML to formatted JSON in your browser. Paste or upload YAML, get clear parse errors for invalid input, and copy or download the JSON output instantly.",
    intro: "Turn YAML manifests and configuration snippets into pretty-printed JSON for scripts, APIs, or debugging. The parser rejects indentation and syntax mistakes with a readable message.",
    howTo: [
      "Paste YAML text or upload a .yaml or .yml file.",
      "Click Convert to JSON to parse the document locally.",
      "Review the formatted JSON and confirm the structure.",
      "Copy the JSON or download it as a .json file.",
    ],
    related: ["json-to-yaml", "json-formatter", "json-validator", "json-to-typescript"],
    faqs: [
      {
        question: "Which YAML features are supported?",
        answer: "Standard YAML mappings, sequences, scalars, comments, and nested structures supported by the parser are converted. Invalid syntax is reported with the parser message.",
      },
      {
        question: "Can I convert docker-compose or Kubernetes YAML?",
        answer: "Usually yes, because they are ordinary YAML documents. Very large manifests still run locally, but watch browser memory for multi-megabyte files.",
      },
      {
        question: "Does the tool upload my configuration?",
        answer: "No. The YAML is parsed and serialized entirely in your browser, so secrets and internal hostnames stay on your device.",
      },
    ],
  },
  {
    slug: "json-to-typescript",
    name: "JSON to TypeScript",
    shortDesc: "Generate TypeScript interfaces and types from a JSON sample, inferring nested objects and arrays locally.",
    category: "developer",
    keywords: ["json to typescript", "json typescript interface", "json to ts", "generate typescript types", "json type generator"],
    acceptedExtensions: [".json"],
    acceptedMimeTypes: ["application/json"],
    span: "md",
    iconName: "FileType",
    preview: {
      kind: "snippet",
      lines: [
        "interface Root {",
        "  user: RootUser;",
        "}",
      ],
    },
    seoTitle: "JSON to TypeScript Online, Free, No Upload",
    seoDescription: "Generate TypeScript interfaces and types from a JSON sample in your browser. Nested objects and arrays are inferred locally, with copy and download options.",
    intro: "Create a starting point of TypeScript interfaces from real JSON data, including nested objects and arrays. The generator runs in your browser and helps you type API responses without writing every field by hand.",
    howTo: [
      "Paste a JSON object or array, or upload a .json file.",
      "Click Generate TypeScript to infer interfaces and property types.",
      "Review the generated declarations and rename fields as needed.",
      "Copy the TypeScript code or download it as a .ts file.",
    ],
    related: ["json-formatter", "json-validator", "json-to-yaml", "json-minifier"],
    faqs: [
      {
        question: "How are nested objects named?",
        answer: "Nested objects become interfaces named from the parent interface and property name, such as RootUser. Duplicate names get a numeric suffix.",
      },
      {
        question: "What happens with empty arrays?",
        answer: "An empty array has no sample item to inspect, so its type becomes unknown[]. Add one realistic item and regenerate when you know the expected item shape.",
      },
      {
        question: "Does it generate runtime validation code?",
        answer: "No. It produces TypeScript type declarations only. Use the JSON Validator separately if you need to check data at runtime.",
      },
    ],
  },
  {
    slug: "xml-formatter",
    name: "XML Formatter",
    shortDesc: "Indent and format XML locally with readable nesting and clear mismatched-tag error messages.",
    category: "developer",
    keywords: ["xml formatter", "format xml", "xml beautifier", "pretty print xml", "xml indentation"],
    acceptedExtensions: [".xml", ".svg", ".txt"],
    acceptedMimeTypes: ["application/xml", "text/xml", "image/svg+xml"],
    span: "md",
    iconName: "Code2",
    preview: {
      kind: "snippet",
      lines: [
        "<invoice id=\"42\">",
        "  <customer>Ada</customer>",
        "</invoice>",
      ],
    },
    seoTitle: "XML Formatter Online, Free, No Upload",
    seoDescription: "Format and indent XML in your browser with clear mismatched-tag errors. Paste or upload XML, review the tidy output, and copy or download it without uploads.",
    intro: "Beautify compact XML documents into readable indented markup and catch unclosed or mismatched elements immediately. Text content, comments, CDATA, and declarations are kept intact in your browser.",
    howTo: [
      "Paste XML/SVG markup or upload a .xml file.",
      "Click Format XML to indent nested elements.",
      "Check the formatted output and any mismatch warnings.",
      "Copy the result or download it as an .xml file.",
    ],
    related: ["html-formatter", "json-formatter", "json-validator", "regex-tester"],
    faqs: [
      {
        question: "Does the formatter validate my XML against a schema?",
        answer: "It checks tag nesting and reports unclosed or mismatched elements, but it does not validate against an XSD or DTD schema.",
      },
      {
        question: "Will comments and CDATA survive formatting?",
        answer: "Yes. Comments, CDATA sections, processing instructions, and DOCTYPE declarations are preserved as their own lines while elements are indented.",
      },
      {
        question: "Does formatting change XML meaning?",
        answer: "Formatting adds indentation whitespace between elements. In mixed-content documents, extra whitespace can be significant, so review sensitive markup before using the output.",
      },
    ],
  },
  {
    slug: "html-formatter",
    name: "HTML Formatter",
    shortDesc: "Format messy HTML into clean indented markup in your browser, ready to copy or download.",
    category: "developer",
    keywords: ["html formatter", "format html", "html beautifier", "pretty print html", "html indentation"],
    acceptedExtensions: [".html", ".htm", ".txt"],
    acceptedMimeTypes: ["text/html", "text/plain"],
    span: "md",
    iconName: "FileCode2",
    preview: {
      kind: "snippet",
      lines: [
        "<article>",
        "  <h2>Title</h2>",
        "  <p>Some text</p>",
      ],
    },
    seoTitle: "HTML Formatter Online, Free, No Upload",
    seoDescription: "Format messy HTML into readable, indented markup in your browser. Paste or upload a file, preview the formatted output, and copy or download it instantly.",
    intro: "Make minified or tangled HTML readable with consistent indentation and line breaks. The formatter runs locally in your browser and works well for templates, email snippets, and component markup.",
    howTo: [
      "Paste HTML or upload a .html file.",
      "Click Format HTML to run the local formatter.",
      "Review the indented output and check that inline elements look right.",
      "Copy the formatted markup or download it as an .html file.",
    ],
    related: ["xml-formatter", "css-formatter", "javascript-formatter", "markdown-table-generator"],
    faqs: [
      {
        question: "Will formatting break inline HTML?",
        answer: "The formatter respects normal HTML whitespace rules, but adding line breaks inside inline content can occasionally add visible spaces. Review tightly packed links or spans.",
      },
      {
        question: "Can I format a full HTML document?",
        answer: "Yes. Doctypes, head, body, scripts, styles, and regular elements can all be formatted. The output is intended for readability, not minification.",
      },
      {
        question: "Is my HTML sent to a server?",
        answer: "No. The formatter library is loaded in the browser and processes the markup locally on your device.",
      },
    ],
  },
  {
    slug: "css-formatter",
    name: "CSS Formatter",
    shortDesc: "Format CSS rules with consistent indentation locally, making stylesheets easier to read and edit.",
    category: "developer",
    keywords: ["css formatter", "format css", "css beautifier", "pretty print css", "css indentation"],
    acceptedExtensions: [".css", ".txt"],
    acceptedMimeTypes: ["text/css", "text/plain"],
    span: "md",
    iconName: "PaintBucket",
    preview: {
      kind: "snippet",
      lines: [
        ".card {",
        "  gap: 8px;",
        "  padding: 12px;",
      ],
    },
    seoTitle: "CSS Formatter Online, Free, No Upload",
    seoDescription: "Format CSS rules with consistent indentation in your browser. Paste or upload stylesheets, check the readable result, and copy or download the clean CSS file.",
    intro: "Expand compact or inconsistently spaced CSS into readable rules with one declaration per line. Formatting happens locally, including selectors, media queries, and nested at-rules.",
    howTo: [
      "Paste CSS or upload a .css file.",
      "Click Format CSS to indent and lay out the rules.",
      "Inspect the formatted stylesheet for syntax issues.",
      "Copy the output or download it as a .css file.",
    ],
    related: ["css-minifier", "html-formatter", "javascript-formatter", "color-picker"],
    faqs: [
      {
        question: "Does the formatter fix invalid CSS?",
        answer: "It formats what it can parse and reports syntax errors. It does not guess missing braces or repair invalid property values.",
      },
      {
        question: "Does it support media queries and modern CSS?",
        answer: "Yes. Standard at-rules such as media queries, keyframes, and nested rules are handled by the CSS parser.",
      },
      {
        question: "Will formatting change how my page renders?",
        answer: "Whitespace outside strings and selectors is insignificant, so the formatted stylesheet should behave the same as the input.",
      },
    ],
  },
  {
    slug: "css-minifier",
    name: "CSS Minifier",
    shortDesc: "Minify CSS by stripping comments and extra whitespace in your browser, with copy and download.",
    category: "developer",
    keywords: ["css minifier", "minify css", "css compressor", "remove css whitespace", "optimize css"],
    acceptedExtensions: [".css", ".txt"],
    acceptedMimeTypes: ["text/css", "text/plain"],
    span: "md",
    iconName: "Minimize2",
    preview: {
      kind: "snippet",
      lines: [
        ".card{padding:12px;",
        "gap:8px;",
        "color:teal}",
      ],
    },
    seoTitle: "CSS Minifier Online, Free, No Upload",
    seoDescription: "Minify CSS by stripping comments and extra whitespace in your browser. Paste or upload a stylesheet, compare the compact output, and copy or download it fast.",
    intro: "Reduce CSS file size by removing comments, redundant spaces, and unnecessary semicolons while keeping strings and important comments intact. The minifier runs in your browser with no uploads.",
    howTo: [
      "Paste a stylesheet or upload a .css file.",
      "Click Minify CSS to remove comments and extra whitespace.",
      "Review the compact CSS and check strings or URLs were not altered.",
      "Copy the minified CSS or download it as a .css file.",
    ],
    related: ["css-formatter", "html-formatter", "javascript-minifier", "color-picker"],
    faqs: [
      {
        question: "Are comments removed from the CSS?",
        answer: "Normal comments are stripped. Important comments starting with /*! are preserved, which is useful for license headers.",
      },
      {
        question: "Will minifying break calc or custom properties?",
        answer: "The minifier keeps spaces where CSS requires them, including around operators inside calc() and between values.",
      },
      {
        question: "Does it add vendor prefixes?",
        answer: "No. It only removes whitespace and comments. Use your build tool or autoprefixer for compatibility prefixes.",
      },
    ],
  },
  {
    slug: "javascript-formatter",
    name: "JavaScript Formatter",
    shortDesc: "Format JavaScript with consistent indentation in your browser, ready to inspect, copy, or download.",
    category: "developer",
    keywords: ["javascript formatter", "format javascript", "js beautifier", "pretty print js", "js formatter"],
    acceptedExtensions: [".js", ".mjs", ".jsx", ".txt"],
    acceptedMimeTypes: ["application/javascript", "text/plain"],
    span: "md",
    iconName: "FileCode2",
    preview: {
      kind: "snippet",
      lines: [
        "const add = (a, b) => {",
        "  return a + b;",
        "};",
      ],
    },
    seoTitle: "JavaScript Formatter Online, Free, No Upload",
    seoDescription: "Format JavaScript with consistent indentation in your browser. Paste or upload code, review the readable output, and copy or download the formatted script.",
    intro: "Beautify minified or messy JavaScript into readable code with sensible spacing and line breaks. Your script is formatted in the browser, so proprietary code never leaves your device.",
    howTo: [
      "Paste JavaScript or upload a .js file.",
      "Click Format JavaScript to parse and pretty-print the code.",
      "Review the formatted output and any syntax errors.",
      "Copy the formatted code or download it as a .js file.",
    ],
    related: ["javascript-minifier", "json-formatter", "html-formatter", "css-formatter"],
    faqs: [
      {
        question: "Which JavaScript syntax is supported?",
        answer: "Modern JavaScript syntax is supported through the Babel parser, including arrow functions, classes, modules, and optional chaining. JSX may not parse in all cases.",
      },
      {
        question: "Does formatting execute my code?",
        answer: "No. The code is parsed as text and printed with Prettier. It is never evaluated in the page.",
      },
      {
        question: "What happens if my code has a syntax error?",
        answer: "The formatter stops and shows the parser error so you can fix the typo before formatting again.",
      },
    ],
  },
  {
    slug: "javascript-minifier",
    name: "JavaScript Minifier",
    shortDesc: "Minify JavaScript in your browser with Terser, shortening identifiers and removing dead whitespace locally.",
    category: "developer",
    keywords: ["javascript minifier", "minify javascript", "js minifier", "javascript compressor", "terser online"],
    acceptedExtensions: [".js", ".mjs", ".jsx", ".txt"],
    acceptedMimeTypes: ["application/javascript", "text/plain"],
    span: "md",
    iconName: "Minimize2",
    preview: {
      kind: "snippet",
      lines: [
        "function add(a,b){",
        "return a+b}",
      ],
    },
    seoTitle: "JavaScript Minifier Online, Free, No Upload",
    seoDescription: "Minify JavaScript in your browser with Terser. Remove whitespace and shorten identifiers, then copy or download the optimized script without uploading code.",
    intro: "Compress JavaScript by removing comments and whitespace and by mangling local variable names with Terser. Minification runs locally in your browser, which keeps private scripts off remote servers.",
    howTo: [
      "Paste JavaScript or upload a .js file.",
      "Click Minify JavaScript to run Terser compression and mangling.",
      "Check the compact output and confirm it prints no errors.",
      "Copy the minified script or download it as a .js file.",
    ],
    related: ["javascript-formatter", "json-minifier", "css-minifier", "html-formatter"],
    faqs: [
      {
        question: "What does Terser change in my script?",
        answer: "It removes comments and unnecessary whitespace, folds simple expressions, drops unreachable code, and shortens local variable names. Global names and property names are kept by default.",
      },
      {
        question: "Can minification break my code?",
        answer: "Code that relies on function names, eval, or unusual dynamic scoping can behave differently after mangling. Test the minified bundle before deploying it.",
      },
      {
        question: "Is my source code uploaded?",
        answer: "No. Terser runs in the browser tab, so the original and minified code stay on your device.",
      },
    ],
  },
  {
    slug: "sql-formatter",
    name: "SQL Formatter",
    shortDesc: "Format SQL queries with uppercase keywords and clean indentation locally, ready to copy or download.",
    category: "developer",
    keywords: ["sql formatter", "format sql", "sql beautifier", "pretty print sql", "sql query formatter"],
    acceptedExtensions: [".sql", ".txt"],
    acceptedMimeTypes: ["application/sql", "text/plain"],
    span: "md",
    iconName: "Database",
    preview: {
      kind: "snippet",
      lines: [
        "SELECT id, name",
        "FROM users",
        "WHERE id = 1",
      ],
    },
    seoTitle: "SQL Formatter Online, Free, No Upload",
    seoDescription: "Format SQL queries with uppercase keywords and clean indentation in your browser. Paste or upload a query, then copy or download the readable SQL locally.",
    intro: "Make long or one-line SQL queries easier to review by formatting clauses and keywords consistently. The query stays in your browser while the formatter adds line breaks and indentation.",
    howTo: [
      "Paste a SQL query or upload a .sql file.",
      "Click Format SQL to uppercase keywords and lay out clauses.",
      "Review the readable query and fix any reported syntax issue.",
      "Copy the formatted SQL or download it as a .sql file.",
    ],
    related: ["json-formatter", "csv-to-json", "json-to-csv", "regex-tester"],
    faqs: [
      {
        question: "Which SQL dialects are supported?",
        answer: "The formatter uses standard SQL formatting, which works for common SELECT, INSERT, UPDATE, DELETE, and JOIN queries. Dialect-specific syntax may need manual cleanup.",
      },
      {
        question: "Does it execute my SQL query?",
        answer: "No. It only formats text. No database connection is made, and the query is never sent to a server.",
      },
      {
        question: "Can it format very large migration files?",
        answer: "It can handle typical queries and migration files, but very large scripts may be slow in the browser. Split huge files into smaller statements if needed.",
      },
    ],
  },
  {
    slug: "regex-tester",
    name: "Regex Tester",
    shortDesc: "Test regular expressions against sample text and inspect matches, captures, and errors instantly.",
    category: "developer",
    keywords: ["regex tester", "regular expression tester", "regex online", "test regex", "regex match"],
    acceptedExtensions: [".txt"],
    acceptedMimeTypes: ["text/plain"],
    span: "md",
    iconName: "Regex",
    preview: {
      kind: "snippet",
      lines: [
        "Match 1: a=1",
        "Group 1: a",
        "Group 2: 1",
      ],
    },
    seoTitle: "Regex Tester Online, Free, No Upload",
    seoDescription: "Test regular expressions against sample text in your browser. See match positions, capture groups, and errors instantly, then copy or download the match report.",
    intro: "Try a regular expression against realistic text and see every match with its index and capture groups. The tester runs the browser regex engine locally and highlights invalid patterns clearly.",
    howTo: [
      "Enter a regular expression pattern and optional flags such as g, i, or m.",
      "Paste the test text below, or press Sample for a quick example.",
      "Click Run regex to list matches, groups, and match indexes.",
      "Copy the JSON match report or download it for later reference.",
    ],
    related: ["diff-checker", "base64-encoder-decoder", "url-encoder-decoder", "json-validator"],
    faqs: [
      {
        question: "Which flags can I use?",
        answer: "The tester accepts standard JavaScript flags: g for global, i for case-insensitive, m for multiline, s for dotAll, u for Unicode, y for sticky, and d for indices. A global flag is added automatically for listing matches.",
      },
      {
        question: "Why are there extra matches for an empty pattern?",
        answer: "Patterns that can match an empty string, such as ^ or a*, can match at multiple positions. The tester advances one character after an empty match to avoid an infinite loop.",
      },
      {
        question: "Is my test text private?",
        answer: "Yes. Matching runs in your browser, so pasted logs, tokens, or customer text are never uploaded.",
      },
    ],
  },
  {
    slug: "base64-encoder-decoder",
    name: "Base64 Encoder / Decoder",
    shortDesc: "Encode text to Base64 or decode Base64 back to UTF-8 text locally, including unicode characters.",
    category: "developer",
    keywords: ["base64 encoder", "base64 decoder", "encode base64", "decode base64", "base64 converter"],
    acceptedExtensions: [".txt", ".b64"],
    acceptedMimeTypes: ["text/plain"],
    span: "md",
    iconName: "Binary",
    preview: {
      kind: "snippet",
      lines: [
        "SGVsbG8sIHRvb2xkcm9w",
        "IQ==",
      ],
    },
    seoTitle: "Base64 Encoder / Decoder Online, Free",
    seoDescription: "Encode plain text to Base64 or decode Base64 back to UTF-8 text in your browser. Supports unicode, shows clear errors, and includes copy and download.",
    intro: "Convert text to Base64 or decode a Base64 string safely in your browser without uploading sensitive payloads. Unicode text is encoded as UTF-8, and invalid Base64 produces a specific error message.",
    howTo: [
      "Paste plain text or a Base64 string into the input box.",
      "Click Encode Base64 or Decode Base64 depending on the direction.",
      "Check the result and any invalid-character or UTF-8 warnings.",
      "Copy the result or download it as a text file.",
    ],
    related: ["url-encoder-decoder", "jwt-decoder", "image-to-base64", "json-formatter"],
    faqs: [
      {
        question: "Does this tool handle unicode text?",
        answer: "Yes. Encoding converts the string to UTF-8 bytes before Base64 encoding, and decoding converts UTF-8 bytes back to text. Non-UTF-8 binary data will show an error.",
      },
      {
        question: "Does Base64 encrypt my data?",
        answer: "No. Base64 is an encoding, not encryption. Anyone can reverse it, so do not use it to protect passwords or secrets.",
      },
      {
        question: "Why is my decoded result rejected?",
        answer: "The decoder accepts Base64 letters, digits, +, /, =, and ignores whitespace. A character outside that set or an invalid length means the string is not valid Base64.",
      },
    ],
  },
  {
    slug: "url-encoder-decoder",
    name: "URL Encoder / Decoder",
    shortDesc: "Percent-encode text for URLs or decode URL-encoded strings locally, with instant copy and download.",
    category: "developer",
    keywords: ["url encoder", "url decoder", "percent encoding", "encode url", "decode url"],
    acceptedExtensions: [".txt", ".url"],
    acceptedMimeTypes: ["text/plain"],
    span: "md",
    iconName: "Link2",
    preview: {
      kind: "snippet",
      lines: [
        "hello%20world",
        "%26%20more%2F100%25",
      ],
    },
    seoTitle: "URL Encoder / Decoder Online, Free, No Upload",
    seoDescription: "Percent-encode text for URLs or decode URL-encoded strings in your browser. Useful for query values and links, with instant copy and download of results.",
    intro: "Encode query values, path segments, or form text with percent-encoding, or decode an encoded URL back to readable text. The conversion uses the browser's UTF-8 encoder and decoder, so non-ASCII characters work correctly.",
    howTo: [
      "Paste plain text to percent-encode or encoded text to decode.",
      "Click Encode URL or Decode URL.",
      "Check the result for spaces (%20) and reserved characters.",
      "Copy the result or download it as a text file.",
    ],
    related: ["base64-encoder-decoder", "jwt-decoder", "regex-tester", "json-formatter"],
    faqs: [
      {
        question: "Does encoding a full URL break its structure?",
        answer: "This encoder percent-encodes every reserved character, so use it on individual query values or path segments. Encoding a full URL with existing slashes and question marks will turn those separators into escapes.",
      },
      {
        question: "Why does decoding fail on some strings?",
        answer: "A percent sign must be followed by two hexadecimal digits. If the text contains an incomplete escape such as %E0%A4, the decoder reports invalid percent-encoding.",
      },
      {
        question: "Is the text sent anywhere?",
        answer: "No. Encoding and decoding run entirely in your browser tab.",
      },
    ],
  },
  {
    slug: "jwt-decoder",
    name: "JWT Decoder",
    shortDesc: "Decode a JSON Web Token header and payload locally, inspect claims and expiry, and copy the report.",
    category: "developer",
    keywords: ["jwt decoder", "decode jwt", "json web token", "jwt inspector", "jwt payload"],
    acceptedExtensions: [".txt", ".jwt"],
    acceptedMimeTypes: ["text/plain"],
    span: "md",
    iconName: "KeyRound",
    preview: {
      kind: "snippet",
      lines: [
        "header: HS256",
        "payload.sub: 1234567890",
        "expired: false",
      ],
    },
    seoTitle: "JWT Decoder Online, Free, No Upload",
    seoDescription: "Decode a JWT header and payload in your browser without sending the token anywhere. Inspect claims, issued-at and expiry times, and copy or download the report.",
    intro: "Inspect the header and payload of a JSON Web Token without verifying its signature or sending the token over the network. Decoding Base64URL parts reveals claims and timestamps for debugging authentication flows.",
    howTo: [
      "Paste a JWT in header.payload.signature format.",
      "Click Decode JWT to decode both Base64URL parts locally.",
      "Review the header, payload, signature, issued-at time, and expiry status.",
      "Copy the JSON report or download it for your debugging notes.",
    ],
    related: ["base64-encoder-decoder", "url-encoder-decoder", "json-formatter", "unix-timestamp-converter"],
    faqs: [
      {
        question: "Does this tool verify the JWT signature?",
        answer: "No. It only decodes the header and payload. You still need the issuer's public key or secret and a JWT verification library to trust the token.",
      },
      {
        question: "Is it safe to paste a real JWT?",
        answer: "Decoding happens entirely in your browser, so the token is not uploaded. Still, treat tokens as credentials and avoid sharing your screen while inspecting live production tokens.",
      },
      {
        question: "How are issued-at and expiry times calculated?",
        answer: "The iat and exp claims are Unix timestamps in seconds when present. They are converted to ISO date strings, and the token is marked expired when exp is earlier than the current time.",
      },
    ],
  },
  {
    slug: "uuid-generator",
    name: "UUID Generator",
    shortDesc: "Generate up to 100 random version 4 UUIDs locally, with uppercase option and copy or download.",
    category: "developer",
    keywords: ["uuid generator", "guid generator", "uuid v4", "random uuid", "generate uuid"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Fingerprint",
    preview: {
      kind: "snippet",
      lines: [
        "550e8400-e29b-41d4-",
        "a716-446655440000",
      ],
    },
    seoTitle: "UUID Generator Online, Free, No Upload",
    seoDescription: "Generate up to 100 random version 4 UUIDs locally in your browser. Choose uppercase output, copy individual values or all at once, and download as a text file.",
    intro: "Create random version 4 UUIDs for database keys, request IDs, or test fixtures using your browser's secure random generator. Choose how many you need, toggle uppercase output, and export the list.",
    howTo: [
      "Choose how many UUIDs to generate, from 1 to 100.",
      "Optionally enable uppercase letters for the generated values.",
      "Click Generate UUIDs to create new version 4 identifiers.",
      "Copy all values or download the list as a text file.",
    ],
    related: ["unix-timestamp-converter", "base64-encoder-decoder", "jwt-decoder", "cron-expression-generator"],
    faqs: [
      {
        question: "What version of UUID is generated?",
        answer: "The generator produces version 4 UUIDs, which are random 128-bit identifiers with the version and variant bits set according to RFC 4122.",
      },
      {
        question: "Are the UUIDs generated on a server?",
        answer: "No. They come from the browser's crypto.randomUUID or crypto.getRandomValues API, so no values are sent anywhere or logged.",
      },
      {
        question: "Can I generate uppercase UUIDs?",
        answer: "Yes. Toggle the uppercase option before generating. UUIDs are case-insensitive, but some databases and logs prefer uppercase hex.",
      },
    ],
  },
  {
    slug: "unix-timestamp-converter",
    name: "Unix Timestamp Converter",
    shortDesc: "Convert Unix timestamps to ISO, UTC, and local dates or turn dates into epoch seconds and milliseconds.",
    category: "developer",
    keywords: ["unix timestamp converter", "epoch converter", "timestamp to date", "date to timestamp", "unix time"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Clock",
    preview: {
      kind: "before-after",
      from: "1700000000",
      to: "2023-11-14 22:13 UTC",
    },
    seoTitle: "Unix Timestamp Converter Free, No Upload",
    seoDescription: "Convert Unix timestamps to UTC, ISO, and local dates or turn dates into epoch seconds and milliseconds in your browser, with copy and download options.",
    intro: "Translate between Unix epoch timestamps and human-readable dates in both directions. The converter supports seconds and milliseconds, shows ISO, UTC, and local time, and runs fully in your browser.",
    howTo: [
      "Enter a Unix timestamp, choose auto or a specific unit, and click Convert timestamp.",
      "Review ISO 8601, UTC, local time, Unix seconds, and milliseconds.",
      "To reverse it, enter an ISO date string with a timezone and click Convert date.",
      "Copy a result or download the timestamp details as JSON.",
    ],
    related: ["cron-expression-generator", "uuid-generator", "jwt-decoder", "json-formatter"],
    faqs: [
      {
        question: "How does auto-detect choose seconds or milliseconds?",
        answer: "Timestamps with an absolute value below 100 billion are treated as seconds, while larger values are treated as milliseconds. You can also force the unit explicitly.",
      },
      {
        question: "Why does local time differ from UTC?",
        answer: "Unix time is timezone-independent, but the Local time field is formatted in your browser's timezone. ISO and UTC values are timezone-independent references.",
      },
      {
        question: "What date range is supported?",
        answer: "Any date representable by JavaScript Date, roughly tens of thousands of years around 1970, though values outside the normal four-digit year range are rarely useful.",
      },
    ],
  },
  {
    slug: "cron-expression-generator",
    name: "Cron Expression Generator",
    shortDesc: "Build five-field cron expressions from simple schedule controls with a plain-English description.",
    category: "developer",
    keywords: ["cron expression generator", "cron generator", "cron schedule builder", "cron expression", "crontab generator"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "CalendarClock",
    preview: {
      kind: "snippet",
      lines: [
        "30 9 * * 1-5",
        "Weekdays at 09:30",
      ],
    },
    seoTitle: "Cron Expression Generator Online, Free",
    seoDescription: "Build a five-field cron expression from simple schedule controls in your browser. See a plain-English description and copy or download the generated expression.",
    intro: "Create standard five-field cron expressions for scheduled jobs without remembering the field order. Pick a frequency, time, weekday, or day of month, then copy the expression with a readable explanation.",
    howTo: [
      "Choose a schedule frequency such as daily, weekdays, weekly, or monthly.",
      "Set the hour, minute, weekday, or day of month fields that appear.",
      "Read the generated cron expression and plain-English description.",
      "Copy the expression or download it as a text file.",
    ],
    related: ["unix-timestamp-converter", "uuid-generator", "regex-tester", "json-formatter"],
    faqs: [
      {
        question: "What order do cron fields use?",
        answer: "The five fields are minute, hour, day of month, month, and day of week, matching standard crontab syntax used by most Unix schedulers.",
      },
      {
        question: "How are weekdays numbered?",
        answer: "Sunday is 0, Monday is 1, and so on through Saturday as 6. Weekday schedules use the range 1-5 for Monday through Friday.",
      },
      {
        question: "Does this work with every cron service?",
        answer: "It generates standard five-field cron expressions. Some hosted schedulers use six fields with seconds or use non-standard day numbering, so check your scheduler's documentation.",
      },
    ],
  },
  {
    slug: "diff-checker",
    name: "Diff Checker",
    shortDesc: "Compare two blocks of text line by line, highlighting added and removed lines with copy or download.",
    category: "developer",
    keywords: ["diff checker", "text diff", "compare text", "line diff", "text comparison"],
    acceptedExtensions: [".txt"],
    acceptedMimeTypes: ["text/plain"],
    span: "md",
    iconName: "Diff",
    preview: {
      kind: "snippet",
      lines: [
        "- Old value: 42",
        "+ New value: 43",
        "  2 unchanged",
      ],
    },
    seoTitle: "Diff Checker Online, Free, No Upload",
    seoDescription: "Compare two blocks of text line by line in your browser. Highlights added and removed lines, counts changes, and lets you copy or download the diff locally.",
    intro: "Spot exactly what changed between two versions of a document, config file, or code snippet. The checker computes a line-level diff in your browser and highlights additions and removals with line numbers.",
    howTo: [
      "Paste the original text on the left and the changed text on the right.",
      "Click Compare texts to compute the line diff.",
      "Review added, removed, and unchanged lines with their line numbers.",
      "Copy the diff summary or download it as a text file.",
    ],
    related: ["regex-tester", "json-formatter", "markdown-table-generator", "json-to-typescript"],
    faqs: [
      {
        question: "Does this compare files or pasted text?",
        answer: "Both. Paste text directly into either box, or type or paste file contents. The comparison is purely local and does not upload anything.",
      },
      {
        question: "What size texts can I compare?",
        answer: "The line diff works best under about 2,000 lines per side. Very large inputs are rejected with a message to keep the browser responsive.",
      },
      {
        question: "Does it show changes within a line?",
        answer: "No. This is a line-level diff. If a single line changes, the old line is marked removed and the new line is marked added.",
      },
    ],
  },
  {
    slug: "markdown-table-generator",
    name: "Markdown Table Generator",
    shortDesc: "Turn tab-separated or CSV rows into a clean Markdown table locally, with escaped pipes and download.",
    category: "developer",
    keywords: ["markdown table generator", "markdown table", "tsv to markdown", "csv to markdown table", "md table"],
    acceptedExtensions: [".tsv", ".csv", ".txt"],
    acceptedMimeTypes: ["text/tab-separated-values", "text/csv", "text/plain"],
    span: "md",
    iconName: "Table2",
    preview: {
      kind: "snippet",
      lines: [
        "| Name | Score |",
        "| --- | --- |",
        "| Ada | 10 |",
      ],
    },
    seoTitle: "Markdown Table Generator Online, Free",
    seoDescription: "Turn tab-separated or CSV rows into a Markdown table in your browser. Escapes pipe characters, adds the header separator, and lets you copy or download.",
    intro: "Convert pasted spreadsheet rows or CSV text into a GitHub-flavored Markdown table in seconds. The first row becomes the header, columns are padded to equal width, and pipe characters are escaped safely.",
    howTo: [
      "Paste tab-separated rows from a spreadsheet or CSV text with a header row.",
      "Click Generate Markdown table to build the header and separator.",
      "Check the table alignment and escaped pipe characters.",
      "Copy the Markdown or download it as a .md file.",
    ],
    related: ["json-to-csv", "csv-to-json", "diff-checker", "json-formatter"],
    faqs: [
      {
        question: "Does it accept spreadsheet copy-paste?",
        answer: "Yes. Copying cells from most spreadsheets places tabs between columns and newlines between rows, which is exactly the TSV format this tool reads.",
      },
      {
        question: "How are pipe characters handled?",
        answer: "Pipes inside a cell are escaped as \\| so they do not break the table structure. Line breaks inside cells become <br> tags.",
      },
      {
        question: "What if rows have different column counts?",
        answer: "Short rows are padded with empty cells to match the widest row, keeping the Markdown table valid.",
      },
    ],
  },
  {
    slug: "number-base-converter",
    name: "Number Base Converter",
    shortDesc: "Convert numbers between binary, octal, decimal, hexadecimal, or any base from 2 to 36 locally.",
    category: "developer",
    keywords: ["number base converter", "binary to decimal", "hex to decimal", "base converter", "radix converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Hash",
    preview: {
      kind: "snippet",
      lines: [
        "255 (base 10)",
        "= FF (base 16)",
      ],
    },
    seoTitle: "Number Base Converter Online, Free, No Upload",
    seoDescription: "Convert numbers between binary, octal, decimal, hexadecimal, or any base from 2 to 36 in your browser. Copy or download results without sending data anywhere.",
    intro: "Convert an integer from any base between 2 and 36 into another base, including binary, octal, decimal, and hexadecimal. Conversion uses BigInt in your browser, so very large integers stay exact.",
    howTo: [
      "Enter the number using digits valid in its current base.",
      "Set the from base and to base values, or press Swap to reverse them.",
      "Read the converted result and check for invalid-digit warnings.",
      "Copy the result or download it as a text file.",
    ],
    related: ["base64-encoder-decoder", "unix-timestamp-converter", "px-to-rem-converter", "uuid-generator"],
    faqs: [
      {
        question: "Can I convert numbers with decimals or fractions?",
        answer: "This converter handles integer values only. Fractional digits after a radix point are rejected because supporting them accurately needs a different conversion mode.",
      },
      {
        question: "How are bases above 10 written?",
        answer: "Digits 10 through 35 are represented by uppercase letters A through Z. For example, base 16 uses 0-9 and A-F.",
      },
      {
        question: "Can I enter a negative number?",
        answer: "Yes. A leading minus or plus sign is accepted, and the sign is kept on the converted result.",
      },
    ],
  },
  {
    slug: "px-to-rem-converter",
    name: "PX to REM Converter",
    shortDesc: "Convert pixels to REM or REM to pixels using a chosen root font size, ready to copy or download.",
    category: "developer",
    keywords: ["px to rem", "rem converter", "pixel to rem", "rem to px", "css unit converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Ruler",
    preview: {
      kind: "equation",
      lines: [
        "24px ÷ 16px",
        "= 1.5rem",
      ],
    },
    seoTitle: "PX to REM Converter Online, Free, No Upload",
    seoDescription: "Convert pixels to REM or REM to pixels in your browser using your chosen root font size. Get the exact CSS value and copy or download it instantly.",
    intro: "Translate between pixel values and rem units for responsive CSS typography and spacing. Enter the root font size if your project does not use the browser default of 16px, then copy the converted CSS value.",
    howTo: [
      "Keep the default PX to REM direction or switch to REM to PX.",
      "Enter the value you want to convert.",
      "Set the root font size in pixels, usually 16px.",
      "Copy the converted CSS value or download it as a text file.",
    ],
    related: ["number-base-converter", "css-formatter", "css-minifier", "color-picker"],
    faqs: [
      {
        question: "Why is the default root font size 16 pixels?",
        answer: "Most browsers use 16px as the default font size when html has no explicit font-size, so 1rem equals 16px unless your CSS changes it.",
      },
      {
        question: "When should I use rem instead of px?",
        answer: "REM units scale with the user's font-size preference and make responsive spacing and typography easier. Pixels are still useful for borders or fixed visual details.",
      },
      {
        question: "Does this converter round the result?",
        answer: "Values are rounded to four decimal places and trailing zeros are trimmed, which keeps the CSS value short while staying accurate.",
      },
    ],
  },
];

assertValidToolSlugs(TOOLS.map((tool) => tool.slug));

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
