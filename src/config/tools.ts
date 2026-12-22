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
    shortDesc: "Generate custom QR codes with your logo and export as PNG or SVG.",
    category: "utilities",
    keywords: ["qr", "qr code", "logo", "link", "url", "barcode", "svg", "png"],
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
      "Create high-resolution QR codes with a company logo from URLs or text in your browser. Customize error correction, size, and colors, and export as PNG or SVG.",
    faqs: [
      {
        question: "Can I export QR codes as vector SVG?",
        answer: "Yes, you can download both crisp PNG images and scalable SVG files.",
      },
      {
        question: "Can I add my company logo to a QR code?",
        answer: "Yes. Add a PNG, JPEG, or WebP logo and it will appear in the QR code preview and both exports. Your logo is processed locally in your browser.",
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

  {
    slug: "css-gradient-generator",
    name: "CSS Gradient Generator",
    shortDesc: "Design linear and radial CSS gradients with multiple colour stops and copy the ready-to-use CSS.",
    category: "developer",
    keywords: ["css gradient generator", "linear gradient", "radial gradient", "css background", "gradient maker"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Palette",
    preview: {
      kind: "swatches",
      colors: ["var(--tone-design)", "var(--tone-business)", "var(--tone-text)"],
    },
    seoTitle: "CSS Gradient Generator Online, Free, No Upload",
    seoDescription: "Build linear or radial CSS gradients with custom colour stops and angles in your browser. Preview the result live and copy or download the CSS.",
    intro: "Create a smooth CSS gradient background visually and copy production-ready code. Adjust the angle, colour stops and positions while the preview updates instantly in your browser.",
    howTo: [
      "Choose a linear or radial gradient type.",
      "Set the angle for linear gradients or keep the centred radial layout.",
      "Edit each colour stop and drag its position, or add up to six stops.",
      "Copy the generated background declaration or download it as a CSS file.",
    ],
    related: ["box-shadow-generator", "color-picker", "css-formatter", "css-minifier"],
    faqs: [
      {
        question: "Does the generated CSS work in all modern browsers?",
        answer: "Yes. Standard linear-gradient() and radial-gradient() syntax is supported in current Chrome, Firefox, Safari and Edge without vendor prefixes.",
      },
      {
        question: "How many colour stops can I add?",
        answer: "You can use between two and six stops. Each stop has its own colour and percentage position, and stops are sorted by position in the output.",
      },
      {
        question: "Is the gradient uploaded anywhere?",
        answer: "No. The preview and CSS are generated locally in your browser. Your chosen colours and settings never leave the page.",
      },
    ],
  },
  {
    slug: "box-shadow-generator",
    name: "CSS Box Shadow Generator",
    shortDesc: "Tune horizontal and vertical offsets, blur, spread, colour and inset shadows, then copy the CSS.",
    category: "developer",
    keywords: ["box shadow generator", "css box shadow", "drop shadow", "inset shadow", "css shadow"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Wand2",
    preview: {
      kind: "snippet",
      lines: ["box-shadow:", "0 12px 28px -6px…"],
    },
    seoTitle: "CSS Box Shadow Generator Online, Free",
    seoDescription: "Create CSS box shadows visually with offset, blur, spread, colour, opacity and inset controls. Preview live and copy or download the box-shadow rule.",
    intro: "Dial in a natural CSS box shadow without memorising the property order. Sliders control each length and opacity while a live sample box shows the final depth and softness.",
    howTo: [
      "Move the horizontal and vertical offset sliders to position the shadow.",
      "Adjust blur and spread until the edge looks right.",
      "Pick a shadow colour and opacity, or enable the inset option.",
      "Copy the box-shadow declaration or download it as a CSS file.",
    ],
    related: ["css-gradient-generator", "css-formatter", "css-minifier", "px-to-rem-converter"],
    faqs: [
      {
        question: "What order do box-shadow values use?",
        answer: "The generated shorthand is inset (optional), offset-x, offset-y, blur radius, spread radius and colour, which is the standard CSS order.",
      },
      {
        question: "Can I make an inner shadow?",
        answer: "Yes. Tick the inset shadow checkbox and the preview and generated CSS add the inset keyword to the start of the value.",
      },
      {
        question: "Does the tool add vendor prefixes?",
        answer: "No prefix is needed today. Unprefixed box-shadow is supported by every modern browser, so the copied rule works as shown.",
      },
    ],
  },
  {
    slug: "word-counter",
    name: "Word Counter",
    shortDesc: "Count words, characters, sentences, paragraphs and estimated reading time from pasted text.",
    category: "text",
    keywords: ["word counter", "count words", "word count", "text statistics", "reading time"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "md",
    iconName: "AlignLeft",
    preview: {
      kind: "before-after",
      from: "146 words",
      to: "1 min read",
    },
    seoTitle: "Word Counter Online, Free, No Upload",
    seoDescription: "Count words, characters, sentences, paragraphs and reading time in your browser. Paste or upload text and copy or download a clear statistics report.",
    intro: "Measure the length of an article, essay, caption or script as you edit. The word counter reports words alongside characters, sentences, paragraphs and reading time, all locally.",
    howTo: [
      "Paste or type your text into the input box, or upload a plain text file.",
      "Press Count words to run the analysis in your browser.",
      "Review words, characters, sentences, paragraphs, lines and reading time.",
      "Copy the report or download it as a text file.",
    ],
    related: ["character-counter", "reading-time-calculator", "remove-extra-spaces", "case-converter"],
    faqs: [
      {
        question: "How does the tool define a word?",
        answer: "A word is any run of non-whitespace characters separated by spaces, tabs or line breaks, so hyphenated terms and numbers each count as one word.",
      },
      {
        question: "How is reading time estimated?",
        answer: "Reading time assumes an average pace of 225 words per minute. Speaking time uses a slower 130 words per minute pace for scripts and presentations.",
      },
      {
        question: "Is my text sent to a server?",
        answer: "No. Counting happens entirely in your browser tab, so drafts and unpublished text remain private on your device.",
      },
    ],
  },
  {
    slug: "character-counter",
    name: "Character Counter",
    shortDesc: "Count characters with and without spaces, plus words, lines and paragraphs for social or form limits.",
    category: "text",
    keywords: ["character counter", "count characters", "character count", "letter counter", "text length"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "sm",
    iconName: "FileType",
    preview: {
      kind: "equation",
      lines: ["Hello, tooldrop!", "= 15 characters"],
    },
    seoTitle: "Character Counter Online, Free, No Upload",
    seoDescription: "Count characters with and without spaces along with words, lines and paragraphs. Paste text or upload a file and copy a clean character report.",
    intro: "Check whether a bio, meta description, message or form field fits its character limit. The character counter shows total characters and characters without spaces, alongside word and line counts.",
    howTo: [
      "Paste or type text into the input area.",
      "Press Count characters to calculate the totals locally.",
      "Compare total characters and characters without spaces against your limit.",
      "Copy the report or download it for your records.",
    ],
    related: ["word-counter", "reading-time-calculator", "case-converter", "remove-extra-spaces"],
    faqs: [
      {
        question: "What is the difference between the two character counts?",
        answer: "Total characters includes every letter, punctuation mark, symbol and space. The without-spaces count ignores spaces, tabs and line breaks.",
      },
      {
        question: "Do emoji count as one character?",
        answer: "The count uses JavaScript string length, so an emoji outside the basic plane counts as two code units, matching how many browser fields measure length.",
      },
      {
        question: "Can I count characters in a file?",
        answer: "Yes. Upload a .txt, .md, .csv or .log file and its contents load into the input box for counting without leaving your browser.",
      },
    ],
  },
  {
    slug: "case-converter",
    name: "Case Converter",
    shortDesc: "Switch text between Title Case, UPPERCASE, lowercase and Sentence case, then copy or download it.",
    category: "text",
    keywords: ["case converter", "title case converter", "uppercase converter", "lowercase", "sentence case"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "md",
    iconName: "FileType",
    preview: {
      kind: "before-after",
      from: "hello world",
      to: "Hello World",
    },
    seoTitle: "Case Converter Online, Free, No Upload",
    seoDescription: "Convert text to Title Case, UPPERCASE, lowercase or Sentence case in your browser. Paste or upload text, then copy or download the converted result.",
    intro: "Fix inconsistent capitalisation in headings, labels, messages or imported copy. Choose Title Case, uppercase, lowercase or Sentence case and convert the whole text locally in one click.",
    howTo: [
      "Paste or type the text you want to change.",
      "Choose Title Case, UPPERCASE, lowercase or Sentence case.",
      "Inspect the converted result in the output box.",
      "Copy the text or download it as a plain text file.",
    ],
    related: ["slug-generator", "remove-extra-spaces", "find-and-replace-text", "word-counter"],
    faqs: [
      {
        question: "How does Title Case handle accented letters?",
        answer: "Title Case capitalises the first letter of each word, including accented Latin letters, and lowercases the remaining letters in that word.",
      },
      {
        question: "Does Sentence case fix grammar?",
        answer: "No. Sentence case lowercases the text and capitalises the first letter of each sentence, but it does not correct spelling, punctuation or grammar.",
      },
      {
        question: "Can I convert a text file?",
        answer: "Yes. Upload a plain text or Markdown file, choose a case option and download the converted copy. All processing stays on your device.",
      },
    ],
  },
  {
    slug: "remove-duplicate-lines",
    name: "Remove Duplicate Lines",
    shortDesc: "Remove repeated lines from a list while keeping the first occurrence, with case-sensitive or insensitive matching.",
    category: "text",
    keywords: ["remove duplicate lines", "deduplicate list", "unique lines", "delete duplicates", "clean list"],
    acceptedExtensions: [".txt", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/csv"],
    span: "md",
    iconName: "ListChecks",
    preview: {
      kind: "before-after",
      from: "apple × 3",
      to: "apple × 1",
    },
    seoTitle: "Remove Duplicate Lines Online, Free, No Upload",
    seoDescription: "Delete duplicate lines from lists, logs and exports while preserving line order. Choose case-sensitive or insensitive matching and copy the unique result.",
    intro: "Clean up pasted lists, keyword exports or log lines by removing repeated entries. The first occurrence of each line is kept in its original order, while later duplicates are dropped.",
    howTo: [
      "Paste the list or log text with one entry per line.",
      "Press Remove duplicates for exact matching, or Ignore letter case for case-insensitive cleanup.",
      "Review the deduplicated lines in the output box.",
      "Copy the result or download it as a text file.",
    ],
    related: ["sort-lines", "remove-extra-spaces", "remove-line-breaks", "find-and-replace-text"],
    faqs: [
      {
        question: "Which copy of a duplicate line is kept?",
        answer: "The first occurrence is kept and later copies are removed, so the original order of your list stays intact.",
      },
      {
        question: "What does Ignore letter case do?",
        answer: "It treats lines that differ only by upper and lowercase letters as duplicates, keeping the first spelling it encounters.",
      },
      {
        question: "Are blank lines removed as duplicates?",
        answer: "Blank lines are compared like any other line, so multiple empty lines collapse into one and a single blank line is preserved.",
      },
    ],
  },
  {
    slug: "sort-lines",
    name: "Sort Lines Alphabetically",
    shortDesc: "Sort lines from A to Z or Z to A with natural number ordering and optional whitespace trimming.",
    category: "text",
    keywords: ["sort lines", "alphabetical sorter", "sort list", "a to z sorter", "line sorter"],
    acceptedExtensions: [".txt", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/csv"],
    span: "sm",
    iconName: "ListChecks",
    preview: {
      kind: "snippet",
      lines: ["apple", "banana", "cherry"],
    },
    seoTitle: "Sort Lines Alphabetically Online, Free",
    seoDescription: "Sort a list of lines alphabetically from A to Z or Z to A in your browser. Natural number ordering keeps item 2 before item 10, ready to copy or download.",
    intro: "Put names, tags, file paths or any line-based list into order without a spreadsheet. The sorter supports ascending and descending order and compares numbers naturally.",
    howTo: [
      "Paste your list with one item per line.",
      "Choose Sort A to Z or Sort Z to A.",
      "Check the sorted list in the output box.",
      "Copy the sorted text or download it as a file.",
    ],
    related: ["remove-duplicate-lines", "remove-extra-spaces", "remove-line-breaks", "case-converter"],
    faqs: [
      {
        question: "How are numbers sorted?",
        answer: "Numbers are compared naturally, so item 2 appears before item 10 instead of being treated as plain text characters.",
      },
      {
        question: "Is sorting case sensitive?",
        answer: "The comparison ignores case, so apple and Apple sort together alphabetically. Leading and trailing spaces are trimmed before comparing.",
      },
      {
        question: "Does sorting remove duplicate lines?",
        answer: "No. Every line is kept. To remove repeated entries first, use the Remove Duplicate Lines tool.",
      },
    ],
  },
  {
    slug: "remove-extra-spaces",
    name: "Remove Extra Spaces",
    shortDesc: "Collapse repeated spaces and tabs, trim line edges and tidy excessive blank lines in pasted text.",
    category: "text",
    keywords: ["remove extra spaces", "space remover", "collapse spaces", "trim whitespace", "clean text"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "md",
    iconName: "Eraser",
    preview: {
      kind: "before-after",
      from: "a   b    c",
      to: "a b c",
    },
    seoTitle: "Remove Extra Spaces Online, Free, No Upload",
    seoDescription: "Collapse multiple spaces and tabs, trim each line and tidy extra blank lines in your text. Paste or upload content and copy the cleaned result instantly.",
    intro: "Tidy copied text by replacing runs of spaces and tabs with a single space and trimming the edges of every line. Extra blank lines are reduced so paragraphs read consistently.",
    howTo: [
      "Paste the messy text or upload a plain text file.",
      "Press Remove extra spaces to normalise whitespace locally.",
      "Inspect the cleaned paragraphs in the output box.",
      "Copy the cleaned text or download it as a file.",
    ],
    related: ["remove-line-breaks", "find-and-replace-text", "case-converter", "word-counter"],
    faqs: [
      {
        question: "Does it remove all blank lines?",
        answer: "No. A single blank line between paragraphs is kept, while runs of three or more line breaks are reduced to one blank line.",
      },
      {
        question: "Are newlines inside a paragraph kept?",
        answer: "Each line is cleaned separately, so intentional line breaks remain. Use Remove Line Breaks if you want one continuous paragraph.",
      },
      {
        question: "What happens to tabs?",
        answer: "Tabs are treated as whitespace and collapsed with neighbouring spaces into a single space, then line edges are trimmed.",
      },
    ],
  },
  {
    slug: "remove-line-breaks",
    name: "Remove Line Breaks",
    shortDesc: "Join multi-line text into one continuous line with single spaces between trimmed segments.",
    category: "text",
    keywords: ["remove line breaks", "remove newlines", "join lines", "single line text", "line break remover"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "sm",
    iconName: "AlignLeft",
    preview: {
      kind: "before-after",
      from: "line one ↵ line two",
      to: "line one line two",
    },
    seoTitle: "Remove Line Breaks Online, Free, No Upload",
    seoDescription: "Join multi-line text into one continuous line by removing line breaks and extra spaces. Paste or upload text and copy or download the single-line result.",
    intro: "Turn wrapped paragraphs, copied PDF lines or CSV excerpts into one clean line. Every line break is replaced with a single space and surrounding whitespace is trimmed.",
    howTo: [
      "Paste the multi-line text into the input box.",
      "Press Remove line breaks to join the lines locally.",
      "Check the single-line result in the output box.",
      "Copy the joined text or download it as a plain text file.",
    ],
    related: ["remove-extra-spaces", "find-and-replace-text", "word-counter", "case-converter"],
    faqs: [
      {
        question: "Does it keep spaces between words?",
        answer: "Yes. Each line is trimmed and joined with one space, so words at the join stay separated and no double spaces are introduced.",
      },
      {
        question: "Are empty lines removed too?",
        answer: "Yes. Blank lines contain no text, so they are skipped while the surrounding text is joined into one line.",
      },
      {
        question: "Can I join paragraphs into one line?",
        answer: "Paste all the paragraphs together and the tool joins them into a single continuous line suitable for titles, snippets or form fields.",
      },
    ],
  },
  {
    slug: "find-and-replace-text",
    name: "Find and Replace Text",
    shortDesc: "Find text and replace every match, with options for case sensitivity, whole words and empty replacements.",
    category: "text",
    keywords: ["find and replace", "text replacer", "replace text", "search and replace", "bulk replace"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "md",
    iconName: "SearchCode",
    preview: {
      kind: "before-after",
      from: "cat sat",
      to: "dog sat",
    },
    seoTitle: "Find and Replace Text Online, Free, No Upload",
    seoDescription: "Find and replace text across your draft with case-sensitive and whole-word options. Paste text, replace every match locally and copy or download the result.",
    intro: "Rename terms, fix typos or swap labels across a block of text in one pass. Enter the search phrase and replacement, choose matching rules, and review the result before copying.",
    howTo: [
      "Paste the text you want to edit into the input box.",
      "Enter the text to find and what it should be replaced with.",
      "Optionally enable Match case or Whole words only.",
      "Press Replace all, then copy or download the updated text.",
    ],
    related: ["case-converter", "remove-extra-spaces", "remove-duplicate-lines", "text-diff-checker"],
    faqs: [
      {
        question: "How do I delete matches instead of replacing them?",
        answer: "Leave the Replace with field empty. Every match of the search text is removed from the output.",
      },
      {
        question: "What does Whole words only do?",
        answer: "It matches the search text only when it appears as a complete word, so replacing cat will not change scatter.",
      },
      {
        question: "Can I replace text in a file?",
        answer: "Yes. The input can be typed, pasted or loaded from a text file, and the result can be copied or downloaded without uploading anything.",
      },
    ],
  },
  {
    slug: "text-diff-checker",
    name: "Text Diff Checker",
    shortDesc: "Compare two blocks of text line by line and highlight additions, removals and unchanged lines.",
    category: "text",
    keywords: ["text diff", "diff checker", "compare text", "text comparison", "find differences"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "md",
    iconName: "Diff",
    preview: {
      kind: "snippet",
      lines: ["- old price: 499", "+ new price: 399"],
    },
    seoTitle: "Text Diff Checker Online, Free, No Upload",
    seoDescription: "Compare two versions of a document or code snippet line by line. See added and removed lines with line numbers and copy a summary, all in your browser.",
    intro: "See exactly what changed between an older and newer version of a text or document. The checker aligns both inputs, marks added and removed lines, and summarises the differences locally.",
    howTo: [
      "Paste the original text on the left and the revised text on the right.",
      "Press Compare texts to run a local line-by-line diff.",
      "Review added, removed and unchanged lines with their line numbers.",
      "Copy or download the diff report for your notes.",
    ],
    related: ["find-and-replace-text", "word-counter", "case-converter", "json-formatter"],
    faqs: [
      {
        question: "Does this compare words within a line?",
        answer: "No. The comparison works at line level. A changed line is shown as one removed line and one added line, which is easy to review for code and configs.",
      },
      {
        question: "How large can each text be?",
        answer: "The diff works best under 2,000 lines per side. Very large inputs are rejected with a clear message so the browser stays responsive.",
      },
      {
        question: "Is my text uploaded for comparison?",
        answer: "No. Both texts are processed entirely in your browser using a local diff algorithm.",
      },
    ],
  },
  {
    slug: "slug-generator",
    name: "Slug Generator",
    shortDesc: "Turn titles and headlines into clean lowercase URL slugs with accents, punctuation and spaces removed.",
    category: "text",
    keywords: ["slug generator", "url slug", "seo slug", "slugify", "permalink generator"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "sm",
    iconName: "Link2",
    preview: {
      kind: "before-after",
      from: "Crème Brûlée Café",
      to: "creme-brulee-cafe",
    },
    seoTitle: "Slug Generator Online, Free, No Upload",
    seoDescription: "Convert a page title, headline or product name into a clean lowercase URL slug. Accents are romanised, punctuation removed and words joined with hyphens.",
    intro: "Create readable URL slugs for blog posts, products and documentation pages. The generator lowercases text, transliterates accented letters and collapses spaces and punctuation into single hyphens.",
    howTo: [
      "Type or paste the page title or headline into the input box.",
      "Press Generate slug to normalise the text locally.",
      "Review the lowercase hyphenated result in the output box.",
      "Copy the slug or download it as a text file.",
    ],
    related: ["url-encoder-decoder", "case-converter", "remove-extra-spaces", "link-to-qr-generator"],
    faqs: [
      {
        question: "What happens to accented characters?",
        answer: "Accents are stripped using Unicode decomposition, so Crème becomes creme and Café becomes cafe for stable ASCII URLs.",
      },
      {
        question: "Are underscores and punctuation removed?",
        answer: "Yes. Only lowercase letters, digits and single hyphens remain. Leading and trailing hyphens are also removed.",
      },
      {
        question: "Can I use the output directly in a URL?",
        answer: "The result is already lowercase and hyphenated, which is the common SEO-friendly format. Paste it after the slash in your canonical path.",
      },
    ],
  },
  {
    slug: "text-to-binary",
    name: "Text to Binary",
    shortDesc: "Convert text and unicode characters into 8-bit binary groups based on their UTF-8 bytes.",
    category: "text",
    keywords: ["text to binary", "binary converter", "text to binary code", "utf8 binary", "binary encoder"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "sm",
    iconName: "Binary",
    preview: {
      kind: "before-after",
      from: "Hi",
      to: "01001000 01101001",
    },
    seoTitle: "Text to Binary Online, Free, No Upload",
    seoDescription: "Convert letters, numbers and unicode text into 8-bit binary groups using UTF-8 encoding. Type or paste text and copy or download the binary output locally.",
    intro: "Encode words into binary numbers for puzzles, lessons or debugging. Each character is converted to its UTF-8 bytes and written as space-separated 8-bit groups.",
    howTo: [
      "Type or paste the text you want to encode.",
      "Press To binary to convert it locally.",
      "Read the space-separated 8-bit groups in the output box.",
      "Copy the binary output or download it as a text file.",
    ],
    related: ["binary-to-text", "base64-encoder-decoder", "number-base-converter", "url-encoder-decoder"],
    faqs: [
      {
        question: "Which encoding does the converter use?",
        answer: "It uses UTF-8. Basic English letters map to one byte, while accented characters, symbols and emoji use multiple bytes and produce multiple binary groups.",
      },
      {
        question: "Why do some characters produce more than eight bits?",
        answer: "Each UTF-8 byte is shown as eight bits. A unicode character can need two to four bytes, so it appears as several eight-bit groups.",
      },
      {
        question: "Can I decode the binary back to text?",
        answer: "Yes. Copy the output into the Binary to Text tool to recover the original characters, including unicode text.",
      },
    ],
  },
  {
    slug: "binary-to-text",
    name: "Binary to Text",
    shortDesc: "Decode 8-bit binary groups or a continuous bit string back into readable UTF-8 text.",
    category: "text",
    keywords: ["binary to text", "binary decoder", "binary translator", "decode binary", "binary converter"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "sm",
    iconName: "Binary",
    preview: {
      kind: "before-after",
      from: "01001000 01101001",
      to: "Hi",
    },
    seoTitle: "Binary to Text Converter Online, Free",
    seoDescription: "Decode space-separated 8-bit binary groups or a continuous bit string into readable UTF-8 text. Paste binary, validate locally and copy or download the result.",
    intro: "Translate binary code back into letters and unicode characters. The decoder accepts space-separated 8-bit groups or a continuous string that is a multiple of eight bits and validates the UTF-8 output.",
    howTo: [
      "Paste binary digits as 8-bit groups or one continuous bit string.",
      "Press To text to decode the bits locally.",
      "Review the recovered characters in the output box.",
      "Copy the text or download it as a plain text file.",
    ],
    related: ["text-to-binary", "base64-encoder-decoder", "number-base-converter", "url-encoder-decoder"],
    faqs: [
      {
        question: "Does the decoder accept spaces and commas?",
        answer: "Yes. Spaces, line breaks and commas can separate groups. A continuous string without separators is also accepted when its length is a multiple of eight.",
      },
      {
        question: "What happens with invalid bits?",
        answer: "Any character other than 0 or 1, or a group that is not exactly eight bits, produces a clear error instead of garbled output.",
      },
      {
        question: "Does it support unicode?",
        answer: "Yes. Decoded bytes are interpreted as UTF-8 with fatal error checking, so multi-byte characters and emoji decode correctly while invalid byte sequences are rejected.",
      },
    ],
  },
  {
    slug: "reading-time-calculator",
    name: "Reading Time Calculator",
    shortDesc: "Estimate reading and speaking time for an article, script or document from its word count.",
    category: "text",
    keywords: ["reading time calculator", "reading time", "words per minute", "speaking time", "speech duration"],
    acceptedExtensions: [".txt", ".md", ".csv", ".log"],
    acceptedMimeTypes: ["text/plain", "text/markdown", "text/csv"],
    span: "sm",
    iconName: "Clock",
    preview: {
      kind: "equation",
      lines: ["1,200 words @ 225 wpm", "≈ 5 min 20 sec"],
    },
    seoTitle: "Reading Time Calculator Online, Free",
    seoDescription: "Estimate how long text takes to read silently and aloud. Paste an article or script, get reading time at 225 wpm and speaking time at 130 wpm locally.",
    intro: "Estimate how long readers will spend on an article or how long a script takes to deliver aloud. The calculator uses 225 words per minute for silent reading and 130 words per minute for speaking.",
    howTo: [
      "Paste the article, blog post or speech into the input box.",
      "Press Estimate reading time to count words locally.",
      "Compare the reading estimate with the speaking estimate.",
      "Copy the report or download it as a text file.",
    ],
    related: ["word-counter", "character-counter", "remove-extra-spaces", "case-converter"],
    faqs: [
      {
        question: "What reading speed does the estimate assume?",
        answer: "It assumes 225 words per minute, a common average for general non-fiction and online articles. Technical material may take longer.",
      },
      {
        question: "Why is speaking time longer than reading time?",
        answer: "Speaking includes pauses, pronunciation and delivery, so the calculator uses a slower 130 words per minute pace for scripts and presentations.",
      },
      {
        question: "How are words counted?",
        answer: "Words are runs of non-whitespace characters, matching the Word Counter tool. The estimate is a guideline rather than an exact stopwatch.",
      },
    ],
  },
  {
    slug: "markdown-editor",
    name: "Markdown Editor",
    shortDesc: "Write Markdown with a live formatted preview, then copy the source or download Markdown and HTML files.",
    category: "text",
    keywords: ["markdown editor", "online markdown editor", "markdown preview", "md editor", "write markdown"],
    acceptedExtensions: [".md", ".markdown", ".txt"],
    acceptedMimeTypes: ["text/markdown", "text/plain"],
    span: "md",
    iconName: "FileCode2",
    preview: {
      kind: "snippet",
      lines: ["# Release notes", "- **Offline** ready"],
    },
    seoTitle: "Markdown Editor Online, Free, No Upload",
    seoDescription: "Write Markdown in your browser with a live HTML preview. Copy the Markdown source or download it as a .md file or a complete HTML page, with no uploads.",
    intro: "Draft README files, notes and documentation in Markdown while watching the formatted result update as you type. Copy the source or export either Markdown or a complete HTML document.",
    howTo: [
      "Type or paste Markdown into the source editor on the left.",
      "Watch the live preview update on the right as you edit.",
      "Use Copy Markdown or Download .md to keep the source.",
      "Use Download HTML to export a standalone rendered page.",
    ],
    related: ["markdown-to-html", "markdown-table-generator", "word-counter", "find-and-replace-text"],
    faqs: [
      {
        question: "Which Markdown features are supported?",
        answer: "The editor handles headings, bold, italics, strikethrough, inline code, fenced code blocks, links, images, blockquotes, ordered and unordered lists and horizontal rules.",
      },
      {
        question: "Is raw HTML allowed in the preview?",
        answer: "No. Markdown text is escaped before formatting, so pasted angle brackets appear as text instead of executing as HTML or scripts.",
      },
      {
        question: "Does my draft leave the browser?",
        answer: "No. Editing, preview rendering and downloads all happen locally in the page. Nothing is uploaded or saved to an account.",
      },
    ],
  },
  {
    slug: "markdown-to-html",
    name: "Markdown to HTML",
    shortDesc: "Convert Markdown headings, lists, links, emphasis and code blocks into clean escaped HTML.",
    category: "text",
    keywords: ["markdown to html", "md to html", "markdown converter", "convert markdown", "html generator"],
    acceptedExtensions: [".md", ".markdown", ".txt"],
    acceptedMimeTypes: ["text/markdown", "text/plain"],
    span: "md",
    iconName: "FileCode2",
    preview: {
      kind: "before-after",
      from: "## Hello",
      to: "<h2>Hello</h2>",
    },
    seoTitle: "Markdown to HTML Converter Online, Free",
    seoDescription: "Convert Markdown into clean HTML with headings, lists, links, emphasis and fenced code blocks. Paste or upload a file and copy or download the HTML output.",
    intro: "Turn Markdown notes into ready-to-paste HTML without installing a converter. The tool escapes raw HTML first, then builds semantic headings, lists, links, emphasis and code blocks.",
    howTo: [
      "Paste Markdown into the input box or upload a .md file.",
      "Press Convert to HTML to parse the document locally.",
      "Review the generated HTML in the output box.",
      "Copy the HTML or download it as an .html file.",
    ],
    related: ["markdown-editor", "markdown-table-generator", "html-formatter", "diff-checker"],
    faqs: [
      {
        question: "Does the converter sanitise raw HTML?",
        answer: "Yes. Raw HTML characters are escaped before Markdown formatting, and links only keep http, https, mailto, tel, relative paths or anchors.",
      },
      {
        question: "What happens when a code fence is not closed?",
        answer: "The converter stops with a clear error explaining that the fenced code block is missing its closing triple-backtick line, so broken markup is not silently produced.",
      },
      {
        question: "Can I format the generated HTML?",
        answer: "Yes. Copy the output into the HTML Formatter tool to indent it for readability before publishing.",
      },
    ],
  },
  {
    slug: "password-generator",
    name: "Password Generator",
    shortDesc: "Generate strong random passwords with custom length, character sets and optional similar-character exclusion.",
    category: "security",
    keywords: ["password generator", "random password", "strong password", "secure password", "password maker"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "KeyRound",
    preview: {
      kind: "before-after",
      from: "16 chars",
      to: "vQ7!mN2#xR9@kL4$",
    },
    seoTitle: "Password Generator Online, Free, No Upload",
    seoDescription: "Create strong random passwords from 4 to 64 characters using your browser's secure random generator. Choose letters, numbers and symbols, then copy securely.",
    intro: "Generate unique passwords for accounts without relying on a remote service. Pick a length and character types, and the browser's cryptographic random generator builds a shuffled password locally.",
    howTo: [
      "Choose a password length between 4 and 64 characters with the slider.",
      "Select lowercase, uppercase, numbers and symbols as needed.",
      "Optionally exclude similar characters such as 0, O, 1 and l.",
      "Press Generate password, then copy it to your password manager.",
    ],
    related: ["password-strength-checker", "random-string-generator", "random-number-generator", "hash-generator"],
    faqs: [
      {
        question: "How are the passwords generated?",
        answer: "Characters are chosen with the Web Crypto API using rejection sampling to avoid modulo bias, then shuffled so every selected character type appears.",
      },
      {
        question: "Should I use symbols in my password?",
        answer: "Symbols increase the possible character pool and make guessing harder, as long as the service accepts them and your password manager stores them reliably.",
      },
      {
        question: "Are generated passwords sent anywhere?",
        answer: "No. Generation happens entirely in your browser tab. Nothing is logged, stored or transmitted to a server.",
      },
    ],
  },
  {
    slug: "password-strength-checker",
    name: "Password Strength Checker",
    shortDesc: "Check password length, character variety, repetition and estimated entropy, with clear improvement tips.",
    category: "security",
    keywords: ["password strength checker", "password checker", "test password strength", "password entropy", "strong password test"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "ShieldCheck",
    preview: {
      kind: "badge",
      value: "Very strong · 4/4",
      status: "ok",
    },
    seoTitle: "Password Strength Checker Online, Free",
    seoDescription: "Check how strong a password is with a local entropy estimate, length and character checks, and practical improvement suggestions. Nothing leaves your browser.",
    intro: "Estimate how resistant a password might be to guessing and see which habits are missing. The checker looks at length, character variety and repeated characters, then gives plain suggestions.",
    howTo: [
      "Type or paste the password you want to evaluate into the field.",
      "Review the strength label, entropy estimate and five-bar meter.",
      "Check which character requirements pass and read the suggestions.",
      "Edit the password to improve weak spots; nothing is saved or sent.",
    ],
    related: ["password-generator", "random-string-generator", "hash-generator", "random-number-generator"],
    faqs: [
      {
        question: "Is it safe to type my real password?",
        answer: "The check runs entirely in your browser with no network request or storage. Still, testing a similar password rather than a live one is a good habit.",
      },
      {
        question: "How is entropy calculated?",
        answer: "It estimates bits from password length multiplied by the log base two of the possible character pool. It is a rough guide because predictable patterns reduce real strength.",
      },
      {
        question: "Why does length matter more than symbols?",
        answer: "Every extra character multiplies the number of possible combinations, so a long passphrase usually beats a short password with a few substitutions.",
      },
    ],
  },
  {
    slug: "random-string-generator",
    name: "Random String Generator",
    shortDesc: "Generate random strings of letters, numbers and symbols for tokens, IDs, coupons, seeds or test data.",
    category: "security",
    keywords: ["random string generator", "random string", "random token", "random id", "string generator"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Fingerprint",
    preview: {
      kind: "before-after",
      from: "24 chars",
      to: "xK9mP2qR7tV4wZ8n",
    },
    seoTitle: "Random String Generator Online, Free",
    seoDescription: "Generate secure random strings from 1 to 128 characters with selectable lowercase, uppercase, numbers and symbols. Copy or download the result locally.",
    intro: "Produce random strings for API tokens, request IDs, coupon codes, salt values or test fixtures. Pick a length and character sets, and the browser generates the string with cryptographic randomness.",
    howTo: [
      "Set the string length from 1 to 128 characters.",
      "Choose lowercase, uppercase, numbers and symbols.",
      "Press Generate string to create the value in your browser.",
      "Copy the string or download it as a text file.",
    ],
    related: ["password-generator", "random-number-generator", "uuid-generator", "hash-generator"],
    faqs: [
      {
        question: "Is the output suitable for security tokens?",
        answer: "The tool uses the Web Crypto API for randomness, which is suitable for tokens. For high-value production secrets, generate them server-side and follow your security policy.",
      },
      {
        question: "Why does every selected character set appear in a password but not always here?",
        answer: "The random string generator draws each character independently from the combined pool, so a set might not appear in a short string by chance.",
      },
      {
        question: "Can I generate several strings?",
        answer: "Generate one at a time and download each, or use the UUID Generator when you need a list of standard identifiers in one click.",
      },
    ],
  },
  {
    slug: "random-number-generator",
    name: "Random Number Generator",
    shortDesc: "Draw random whole numbers between a minimum and maximum with optional unique values and sorting.",
    category: "security",
    keywords: ["random number generator", "random numbers", "number picker", "random integer", "lottery numbers"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Hash",
    preview: {
      kind: "equation",
      lines: ["Pick 6 from 1–49", "7, 12, 19, 28, 33, 41"],
    },
    seoTitle: "Random Number Generator Online, Free",
    seoDescription: "Generate random whole numbers between any minimum and maximum. Pick how many you need, enforce unique values, sort the results and copy or download them.",
    intro: "Draw random integers for giveaways, classroom activities, sampling or quick games. Set the range and count, choose whether duplicates are allowed, and optionally sort the list.",
    howTo: [
      "Enter how many numbers to draw and the minimum and maximum values.",
      "Choose whether values must be unique and whether to sort them.",
      "Press Generate numbers to draw from your browser's secure random source.",
      "Copy the result or download it as a text file.",
    ],
    related: ["random-string-generator", "password-generator", "uuid-generator", "number-base-converter"],
    faqs: [
      {
        question: "Are the numbers cryptographically random?",
        answer: "Yes. Each value is selected with the Web Crypto API using rejection sampling so every integer in the range is equally likely.",
      },
      {
        question: "Can minimum and maximum be negative?",
        answer: "Yes. Any whole-number bounds work as long as the minimum is no larger than the maximum, including negative ranges such as -50 to 50.",
      },
      {
        question: "What happens if I ask for more unique numbers than the range holds?",
        answer: "The tool stops and explains how many unique whole numbers exist in that range, so it never loops forever.",
      },
    ],
  },
  {
    slug: "hash-generator",
    name: "Hash Generator (MD5, SHA-1, SHA-256)",
    shortDesc: "Generate MD5, SHA-1 and SHA-256 hashes from text in your browser and copy or download the digest report.",
    category: "security",
    keywords: ["hash generator", "md5 generator", "sha1 generator", "sha256 generator", "text hash"],
    acceptedExtensions: [".txt", ".md", ".json", ".csv"],
    acceptedMimeTypes: ["text/plain", "application/json", "text/csv"],
    span: "md",
    iconName: "Hash",
    preview: {
      kind: "snippet",
      lines: ["MD5: 900150983cd24fb0…", "SHA-256: ba7816bf8f01…"],
    },
    seoTitle: "Hash Generator (MD5, SHA-1, SHA-256) Online, Free",
    seoDescription: "Generate MD5, SHA-1 and SHA-256 hashes from any text locally in your browser. Choose the algorithms you need and copy or download the digest report.",
    intro: "Create checksums for text snippets, config values or test vectors without sending them to a third-party service. Select MD5, SHA-1 and SHA-256 and get lowercase hexadecimal digests instantly.",
    howTo: [
      "Paste or type the text you want to hash.",
      "Tick the hash algorithms to include: MD5, SHA-1 and SHA-256.",
      "Press Generate hashes to compute the digests in your browser.",
      "Copy the report or download it as a text file.",
    ],
    related: ["md5-generator", "sha256-generator", "file-hash-checker", "password-generator"],
    faqs: [
      {
        question: "Which hash algorithms are available?",
        answer: "The generator supports MD5, SHA-1 and SHA-256. MD5 and SHA-1 are provided for compatibility and checksums, while SHA-256 is recommended for security-sensitive integrity checks.",
      },
      {
        question: "Is MD5 secure for passwords?",
        answer: "No. MD5 and SHA-1 are fast and unsuitable for password storage. Use a dedicated slow password hashing scheme such as Argon2 or bcrypt for passwords.",
      },
      {
        question: "Does my text leave the browser?",
        answer: "No. SHA hashes use the Web Crypto API and MD5 runs in local JavaScript, so the input stays on your device.",
      },
    ],
  },
  {
    slug: "md5-generator",
    name: "MD5 Hash Generator",
    shortDesc: "Generate a lowercase MD5 digest from text or files locally for checksums and legacy compatibility.",
    category: "security",
    keywords: ["md5 generator", "md5 hash", "generate md5", "md5 checksum", "md5 converter"],
    acceptedExtensions: [".txt", ".md", ".json", ".csv"],
    acceptedMimeTypes: ["text/plain", "application/json", "text/csv"],
    span: "sm",
    iconName: "Fingerprint",
    preview: {
      kind: "snippet",
      lines: ["abc", "900150983cd24fb0d6963f7d"],
    },
    seoTitle: "MD5 Hash Generator Online, Free, No Upload",
    seoDescription: "Generate an MD5 hash from pasted text in your browser. Get the 32-character lowercase hexadecimal digest and copy or download it with no uploads.",
    intro: "Compute an MD5 checksum from text for legacy systems, file naming or quick integrity checks. The digest is calculated entirely in the browser and shown as 32 lowercase hexadecimal characters.",
    howTo: [
      "Paste or type the text you want to hash.",
      "Press Generate MD5 hash to compute the digest locally.",
      "Review the 32-character hexadecimal output.",
      "Copy the digest or download it as a text file.",
    ],
    related: ["hash-generator", "sha256-generator", "file-hash-checker", "base64-encoder-decoder"],
    faqs: [
      {
        question: "How long is an MD5 digest?",
        answer: "MD5 always produces 128 bits, shown here as 32 lowercase hexadecimal characters. The same input always gives the same digest.",
      },
      {
        question: "Should I use MD5 for security?",
        answer: "No. MD5 is broken for collision resistance and is too fast for password hashing. Use SHA-256 for integrity or a dedicated password hash for credentials.",
      },
      {
        question: "Is text hashed on a server?",
        answer: "No. The MD5 implementation runs in local JavaScript inside your browser, so your input is never transmitted.",
      },
    ],
  },
  {
    slug: "sha256-generator",
    name: "SHA-256 Hash Generator",
    shortDesc: "Generate a lowercase SHA-256 digest from text using the browser's Web Crypto API.",
    category: "security",
    keywords: ["sha256 generator", "sha256 hash", "generate sha256", "sha 256 checksum", "sha256 converter"],
    acceptedExtensions: [".txt", ".md", ".json", ".csv"],
    acceptedMimeTypes: ["text/plain", "application/json", "text/csv"],
    span: "sm",
    iconName: "ShieldCheck",
    preview: {
      kind: "snippet",
      lines: ["abc", "ba7816bf8f01cfea414140…"],
    },
    seoTitle: "SHA-256 Hash Generator Online, Free",
    seoDescription: "Generate a SHA-256 hash from text with the browser's native Web Crypto API. Get the 64-character hexadecimal digest and copy or download it locally.",
    intro: "Create a SHA-256 digest for verifying text integrity or comparing values. The hash is computed with the browser's built-in Web Crypto API and returned as 64 lowercase hexadecimal characters.",
    howTo: [
      "Paste or type the text you want to hash.",
      "Press Generate SHA-256 hash to compute it locally.",
      "Review the 64-character hexadecimal digest.",
      "Copy the hash or download it as a text file.",
    ],
    related: ["hash-generator", "md5-generator", "file-hash-checker", "base64-encoder-decoder"],
    faqs: [
      {
        question: "Why is SHA-256 output 64 characters long?",
        answer: "SHA-256 produces a 256-bit digest. Each hexadecimal character represents four bits, so 64 characters display the full value.",
      },
      {
        question: "Does SHA-256 need a secure context?",
        answer: "The Web Crypto API is available on HTTPS and localhost. On an older plain HTTP origin except localhost, the tool shows a clear error instead of a weak fallback.",
      },
      {
        question: "Can I hash a file instead?",
        answer: "Yes. Use the File Hash Checker tool to calculate MD5, SHA-1 and SHA-256 digests for an entire file without uploading it.",
      },
    ],
  },
  {
    slug: "file-hash-checker",
    name: "File Hash Checker",
    shortDesc: "Calculate MD5, SHA-1 and SHA-256 hashes for a local file and compare against an expected digest.",
    category: "security",
    keywords: ["file hash checker", "checksum checker", "verify sha256", "file checksum", "md5 file"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "FileJson",
    preview: {
      kind: "before-after",
      from: "report.pdf",
      to: "SHA-256 verified",
    },
    seoTitle: "File Hash Checker Online, Free, No Upload",
    seoDescription: "Calculate MD5, SHA-1 and SHA-256 checksums for a file in your browser and compare them with an expected hash. Verify downloads without uploading the file.",
    intro: "Verify that a downloaded installer, archive or document matches its published checksum. Pick a file, and the tool reads it locally to calculate MD5, SHA-1 and SHA-256 digests you can compare instantly.",
    howTo: [
      "Choose the file you want to verify from your device.",
      "Wait while MD5, SHA-1 and SHA-256 hashes are calculated in memory.",
      "Paste the expected checksum into the comparison field to see which algorithm matches.",
      "Copy or download the hash report for your records.",
    ],
    related: ["hash-generator", "md5-generator", "sha256-generator", "diff-checker"],
    faqs: [
      {
        question: "Is the file uploaded to calculate its hash?",
        answer: "No. The browser reads the file into memory and hashes the bytes locally. The file never leaves your device.",
      },
      {
        question: "Which hash should I compare against a download page?",
        answer: "Match the algorithm the publisher lists. SHA-256 is the most common strong checksum today, while MD5 and SHA-1 are also calculated for legacy downloads.",
      },
      {
        question: "Why does the expected hash comparison ignore case?",
        answer: "Hexadecimal digests are case-insensitive, so uppercase and lowercase letters represent the same value. Surrounding whitespace is ignored as well.",
      },
    ],
  },

  {
    slug: "unit-converter",
    name: "Unit Converter",
    shortDesc: "Convert length, weight, temperature, area, volume and data storage units with live results.",
    category: "utilities",
    keywords: ["unit converter", "measurement converter", "metric converter", "unit conversion", "convert units"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "ArrowLeftRight",
    preview: { kind: "before-after", from: "5 km", to: "3.11 mi" },
    seoTitle: "Unit Converter Online for Length, Weight & More",
    seoDescription: "Convert length, weight, temperature, area, volume and data storage units in your browser. Pick units, swap direction and copy the live result instantly.",
    intro: "Switch between metric and imperial measurements across six categories in one place. Choose a category, enter a value and select the source and target units to see the converted result update immediately.",
    howTo: [
      "Choose a conversion category such as length, weight or temperature.",
      "Enter the value you want to convert.",
      "Select the source unit and target unit, or press the swap button.",
      "Copy the converted result or download a short summary.",
    ],
    related: ["length-converter", "weight-converter", "temperature-converter", "area-converter", "volume-converter"],
    faqs: [
      {
        question: "Which conversion categories are included?",
        answer: "The converter covers length, weight, temperature, area, volume and data storage, including both decimal and binary data units.",
      },
      {
        question: "How precise are the results?",
        answer: "Results are calculated from standard definitions and shown with up to six decimal places. Very small or very large values switch to scientific notation.",
      },
      {
        question: "Does the converter send values anywhere?",
        answer: "No. Every calculation runs locally in your browser, so the numbers you enter never leave your device.",
      },
    ],
  },
  {
    slug: "length-converter",
    name: "Length Converter",
    shortDesc: "Convert millimetres, centimetres, metres, kilometres, inches, feet, yards and miles instantly.",
    category: "utilities",
    keywords: ["length converter", "cm to inches", "km to miles", "m to feet", "distance converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Ruler",
    preview: { kind: "before-after", from: "12 in", to: "30.48 cm" },
    seoTitle: "Length Converter — cm, Inches, Feet, Metres",
    seoDescription: "Convert lengths between millimetres, centimetres, metres, kilometres, inches, feet, yards and miles. Swap units, see live results and copy or download them.",
    intro: "Translate distances between metric and imperial length units without memorising conversion factors. Enter a value, choose from and to units, and swap them with one click when you need the reverse direction.",
    howTo: [
      "Enter the length value you want to convert.",
      "Select the source unit such as metres or feet.",
      "Select the target unit such as miles or centimetres.",
      "Use the swap button to reverse the units, then copy or download the result.",
    ],
    related: ["unit-converter", "weight-converter", "temperature-converter", "area-converter", "data-storage-converter"],
    faqs: [
      {
        question: "How many centimetres are in one inch?",
        answer: "One inch is defined as exactly 2.54 centimetres, so 12 inches converts to 30.48 centimetres and 1 inch is 25.4 millimetres.",
      },
      {
        question: "How do I convert kilometres to miles?",
        answer: "Select kilometres as the source unit and miles as the target unit. One kilometre equals about 0.621371 miles using the exact mile definition.",
      },
      {
        question: "Can I convert fractional lengths?",
        answer: "Yes. Enter decimals such as 2.5 feet or 0.75 inches. The converter accepts any decimal number and returns a formatted result with up to six decimal places.",
      },
    ],
  },
  {
    slug: "weight-converter",
    name: "Weight Converter",
    shortDesc: "Convert milligrams, grams, kilograms, tonnes, ounces, pounds and stone with live output.",
    category: "utilities",
    keywords: ["weight converter", "kg to lbs", "grams to ounces", "mass converter", "pounds to kg"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Ruler",
    preview: { kind: "before-after", from: "70 kg", to: "154.32 lb" },
    seoTitle: "Weight Converter — kg to lbs, Grams, Ounces",
    seoDescription: "Convert weights between milligrams, grams, kilograms, tonnes, ounces, pounds and stone. Enter a value, swap units and copy or download the converted mass.",
    intro: "Switch between metric and imperial mass measurements for cooking, shipping, fitness or travel. The converter covers milligrams through metric tonnes, plus ounces, pounds and stone.",
    howTo: [
      "Enter the weight value to convert.",
      "Pick the source unit, for example kilograms or ounces.",
      "Pick the target unit, for example pounds or grams.",
      "Review the live result, then copy it or download a text summary.",
    ],
    related: ["unit-converter", "length-converter", "temperature-converter", "volume-converter", "bmi-calculator"],
    faqs: [
      {
        question: "How many pounds are in one kilogram?",
        answer: "One kilogram equals about 2.20462 pounds based on the international avoirdupois pound of exactly 0.45359237 kilograms.",
      },
      {
        question: "What is the difference between a tonne and a stone?",
        answer: "A metric tonne is 1,000 kilograms, while one stone is 14 pounds or about 6.35 kilograms. Both are available as units in the converter.",
      },
      {
        question: "Is the weight conversion done locally?",
        answer: "Yes. All arithmetic happens in your browser tab, so your values are never uploaded or stored on a server.",
      },
    ],
  },
  {
    slug: "temperature-converter",
    name: "Temperature Converter",
    shortDesc: "Convert temperatures between Celsius, Fahrenheit and Kelvin with instant formatted results.",
    category: "utilities",
    keywords: ["temperature converter", "celsius to fahrenheit", "fahrenheit to celsius", "kelvin converter", "temp converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Calculator",
    preview: { kind: "before-after", from: "100 °C", to: "212 °F" },
    seoTitle: "Temperature Converter — Celsius, Fahrenheit, Kelvin",
    seoDescription: "Convert temperatures between Celsius, Fahrenheit and Kelvin in your browser. Enter any value, swap units if needed and copy or download the exact result.",
    intro: "Check oven settings, weather forecasts, lab values or travel temperatures across scales. Enter a value in Celsius, Fahrenheit or Kelvin and the other scales update as you type.",
    howTo: [
      "Enter the temperature value you want to convert.",
      "Select the source scale from Celsius, Fahrenheit or Kelvin.",
      "Select the target scale, or press the swap button to reverse it.",
      "Copy the converted result or download it as a text file.",
    ],
    related: ["unit-converter", "length-converter", "weight-converter", "area-converter", "volume-converter"],
    faqs: [
      {
        question: "What formula converts Celsius to Fahrenheit?",
        answer: "Multiply the Celsius temperature by 9, divide by 5, then add 32. For example, 100 degrees Celsius becomes 212 degrees Fahrenheit.",
      },
      {
        question: "How do I convert Celsius to Kelvin?",
        answer: "Add 273.15 to the Celsius value. Absolute zero is 0 Kelvin, which equals minus 273.15 degrees Celsius.",
      },
      {
        question: "Does the converter accept negative temperatures?",
        answer: "Yes. Negative values such as minus 40 degrees work in all three scales, and the result is shown with up to six decimal places.",
      },
    ],
  },
  {
    slug: "area-converter",
    name: "Area Converter",
    shortDesc: "Convert square millimetres, centimetres, metres, kilometres, inches, feet, yards, acres and hectares.",
    category: "utilities",
    keywords: ["area converter", "square feet to square meters", "acres to hectares", "area conversion", "sq m to sq ft"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Ruler",
    preview: { kind: "before-after", from: "1 acre", to: "4,046.86 m²" },
    seoTitle: "Area Converter — Sq Ft, Sq M, Acres, Hectares",
    seoDescription: "Convert land and floor areas between square millimetres, metres, kilometres, inches, feet, yards, acres and hectares with live results you can copy.",
    intro: "Compare property listings, floor plans and land measurements across metric and imperial area units. Enter a figure and choose any source and target unit from nine common area measurements.",
    howTo: [
      "Enter the area value to convert.",
      "Choose the source unit, such as square feet or acres.",
      "Choose the target unit, such as square metres or hectares.",
      "Swap the units if needed, then copy or download the converted value.",
    ],
    related: ["unit-converter", "length-converter", "volume-converter", "aspect-ratio-calculator", "data-storage-converter"],
    faqs: [
      {
        question: "How many square feet are in one acre?",
        answer: "One acre equals 43,560 square feet, which is also about 4,046.86 square metres or 0.404686 hectares.",
      },
      {
        question: "How do I convert square metres to square feet?",
        answer: "Select square metres as the source and square feet as the target. One square metre equals about 10.7639 square feet.",
      },
      {
        question: "Why do area factors use squared lengths?",
        answer: "Area scales with the square of length, so converting square inches to square centimetres multiplies by 2.54 squared, which is 6.4516.",
      },
    ],
  },
  {
    slug: "volume-converter",
    name: "Volume Converter",
    shortDesc: "Convert millilitres, litres, cubic metres and common US kitchen and liquid volume units.",
    category: "utilities",
    keywords: ["volume converter", "liters to gallons", "ml to cups", "volume conversion", "cubic meter converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Ruler",
    preview: { kind: "before-after", from: "1 gal (US)", to: "3.785412 l" },
    seoTitle: "Volume Converter — Litres, Gallons, Cups, ml",
    seoDescription: "Convert volumes between millilitres, litres, cubic metres, teaspoons, tablespoons, fluid ounces, cups, pints and US gallons with live results.",
    intro: "Scale recipes, fuel estimates or storage tank volumes between metric and US customary units. The converter includes millilitres through cubic metres, plus teaspoons, cups, pints and gallons.",
    howTo: [
      "Enter the volume value you want to convert.",
      "Choose the source unit such as litres or cups.",
      "Choose the target unit such as US gallons or millilitres.",
      "Inspect the live result, then copy it or download it as a text file.",
    ],
    related: ["unit-converter", "length-converter", "area-converter", "weight-converter", "temperature-converter"],
    faqs: [
      {
        question: "Are the gallon and cup values US or imperial?",
        answer: "The kitchen and liquid units use US customary definitions: one US gallon is 3.785411784 litres and one US cup is about 236.59 millilitres.",
      },
      {
        question: "How many millilitres are in one litre?",
        answer: "One litre contains exactly 1,000 millilitres. One cubic metre equals 1,000 litres as well.",
      },
      {
        question: "Can I convert very small or large volumes?",
        answer: "Yes. Enter any decimal number. Tiny or very large values are displayed in scientific notation so the result stays readable.",
      },
    ],
  },
  {
    slug: "data-storage-converter",
    name: "Data Storage Converter (MB to GB)",
    shortDesc: "Convert between bytes, KB, MB, GB, TB and binary KiB, MiB, GiB and TiB units.",
    category: "utilities",
    keywords: ["data storage converter", "mb to gb", "gb to mb", "byte converter", "kib to kb"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Database",
    preview: { kind: "before-after", from: "1 GB", to: "1,000 MB" },
    seoTitle: "Data Storage Converter — MB to GB, Bytes to TB",
    seoDescription: "Convert data sizes between bytes, KB, MB, GB, TB and binary KiB, MiB, GiB and TiB. See decimal and binary results instantly and copy or download them.",
    intro: "Compare file sizes, cloud storage plans and memory capacities across decimal and binary units. Enter a value and choose both the source and target unit to see the converted size right away.",
    howTo: [
      "Enter the data size you want to convert.",
      "Choose the source unit, using decimal KB/MB/GB or binary KiB/MiB/GiB.",
      "Choose the target unit, for example GB or MiB.",
      "Copy the result or download it for a storage calculation note.",
    ],
    related: ["unit-converter", "length-converter", "weight-converter", "number-base-converter", "number-to-words"],
    faqs: [
      {
        question: "Why does 1 GB show as 1,000 MB here?",
        answer: "This converter uses the decimal SI definition where 1 GB equals 1,000 MB. For the 1,024-based convention, choose GiB and MiB instead.",
      },
      {
        question: "What is the difference between MB and MiB?",
        answer: "One megabyte is 1,000,000 bytes, while one mebibyte is 1,048,576 bytes. Operating systems sometimes label the binary value as MB.",
      },
      {
        question: "How many bytes are in one tebibyte?",
        answer: "One tebibyte is 1,024 to the fourth power bytes, or 1,099,511,627,776 bytes. The decimal terabyte is 1,000,000,000,000 bytes.",
      },
    ],
  },
  {
    slug: "number-to-words",
    name: "Number to Words",
    shortDesc: "Convert numbers into English words for cheques, invoices, teaching and accessibility notes.",
    category: "utilities",
    keywords: ["number to words", "numbers to words converter", "convert number to words", "spell number", "number in words"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "FileType",
    preview: { kind: "before-after", from: "42", to: "Forty-Two" },
    seoTitle: "Number to Words Converter Online, Free",
    seoDescription: "Convert any number up to one quadrillion into English words, including negatives and decimals. Type a number and copy or download the spelled-out result.",
    intro: "Write numbers out in English for forms, invoices, cheques, teaching material or screen-reader friendly content. The converter handles whole numbers, negatives and decimal digits locally.",
    howTo: [
      "Type or paste a number into the input field.",
      "View the English words update as you type.",
      "Check hyphens and scale words such as thousand or million.",
      "Copy the words or download them as a plain text file.",
    ],
    related: ["amount-in-words", "number-base-converter", "roman-numeral-converter", "decimal-to-fraction", "fraction-to-decimal"],
    faqs: [
      {
        question: "How are decimals read?",
        answer: "The whole part is written normally and the decimal digits are read one by one after the word Point. For example, 3.14 becomes Three Point One Four.",
      },
      {
        question: "What is the largest number supported?",
        answer: "The converter supports values below one quadrillion, using the short scale names thousand, million, billion and trillion.",
      },
      {
        question: "Does this tool use Indian lakh and crore words?",
        answer: "No. It uses international short-scale words. For rupees with lakh and crore formatting, use the Amount in Words tool instead.",
      },
    ],
  },
  {
    slug: "roman-numeral-converter",
    name: "Roman Numeral Converter",
    shortDesc: "Convert numbers between 1 and 3999 to Roman numerals and translate valid numerals back to numbers.",
    category: "utilities",
    keywords: ["roman numeral converter", "roman numerals", "number to roman", "roman to number", "roman numeral translator"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Languages",
    preview: { kind: "before-after", from: "2026", to: "MMXXVI" },
    seoTitle: "Roman Numeral Converter Online, Free",
    seoDescription: "Translate numbers from 1 to 3999 into Roman numerals or decode Roman numerals back to numbers. Switch direction, copy the result and download it locally.",
    intro: "Convert years, chapter numbers, clock faces and puzzle clues between Arabic numbers and Roman numerals. The tool supports both directions and validates that numerals follow the subtractive rules.",
    howTo: [
      "Choose Number to Roman or Roman to Number.",
      "Enter a whole number from 1 to 3999 or a Roman numeral.",
      "Read the converted value as it updates live.",
      "Copy the result or download it as a text file.",
    ],
    related: ["number-to-words", "number-base-converter", "decimal-to-fraction", "fraction-to-decimal", "unit-converter"],
    faqs: [
      {
        question: "Which numbers can be converted to Roman numerals?",
        answer: "Standard Roman numerals cover whole numbers from 1 to 3999. Values outside that range are rejected with a short message.",
      },
      {
        question: "Why is IIII rejected?",
        answer: "The converter requires standard subtractive notation, so four is IV and nine is IX. Invalid patterns such as IIII or VV are not accepted.",
      },
      {
        question: "Does the tool handle lowercase Roman numerals?",
        answer: "Yes. Lowercase input such as xiv is treated as uppercase XIV and decoded to 14. The output is always uppercase.",
      },
    ],
  },
  {
    slug: "decimal-to-fraction",
    name: "Decimal to Fraction",
    shortDesc: "Convert terminating decimals into reduced fractions and mixed numbers with exact results.",
    category: "utilities",
    keywords: ["decimal to fraction", "decimal to fraction converter", "convert decimal to fraction", "fraction calculator", "mixed number"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Hash",
    preview: { kind: "before-after", from: "0.375", to: "3/8" },
    seoTitle: "Decimal to Fraction Converter Online, Free",
    seoDescription: "Turn decimals such as 0.375 or 1.25 into reduced fractions and mixed numbers. Enter any decimal, see the exact fraction and copy or download the result.",
    intro: "Convert measurements, recipe amounts and probability values from decimal form into simple fractions. The converter reduces the result using the greatest common divisor and also shows a mixed number.",
    howTo: [
      "Enter a decimal number such as 0.375 or 1.25.",
      "Read the reduced fraction and mixed number as they update.",
      "Check the decimal value alongside the fraction for accuracy.",
      "Copy the fraction report or download it as a text file.",
    ],
    related: ["fraction-to-decimal", "roman-numeral-converter", "number-to-words", "percentage-calculator", "average-calculator"],
    faqs: [
      {
        question: "Does the converter simplify fractions?",
        answer: "Yes. The numerator and denominator are divided by their greatest common divisor, so 0.50 is shown as 1/2 rather than 50/100.",
      },
      {
        question: "How are decimals longer than four digits handled?",
        answer: "Exact decimal digits are used up to a denominator of 10,000. Longer decimals are approximated with the closest fraction within that limit.",
      },
      {
        question: "Can it convert repeating decimals?",
        answer: "Because browsers enter finite decimals, repeating values are approximated. For example, 0.3333 is close to 1/3 but is shown as 3333/10000.",
      },
    ],
  },
  {
    slug: "fraction-to-decimal",
    name: "Fraction to Decimal",
    shortDesc: "Convert simple fractions and mixed numbers into decimal and percentage values instantly.",
    category: "utilities",
    keywords: ["fraction to decimal", "fraction to decimal converter", "convert fraction to decimal", "mixed number to decimal", "percentage from fraction"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Hash",
    preview: { kind: "before-after", from: "3/4", to: "0.75" },
    seoTitle: "Fraction to Decimal Converter Online, Free",
    seoDescription: "Convert fractions such as 3/4, 6/8 or 1 1/2 into decimal and percentage form. See the reduced fraction, decimal value and copy or download the result.",
    intro: "Turn fractions used in recipes, measurements and maths homework into decimals and percentages. The converter accepts proper fractions, improper fractions and mixed numbers, and simplifies the result.",
    howTo: [
      "Type a fraction such as 3/4, -2/5 or 1 1/2.",
      "Read the decimal and percentage results as they update.",
      "Check the reduced fraction shown with the result.",
      "Copy the conversion report or download it as a text file.",
    ],
    related: ["decimal-to-fraction", "percentage-calculator", "percentage-change-calculator", "average-calculator", "number-to-words"],
    faqs: [
      {
        question: "How do I enter a mixed number?",
        answer: "Leave a space between the whole number and the fraction, for example 1 1/2. A minus sign before the whole number applies to the entire mixed value.",
      },
      {
        question: "What happens if the denominator is zero?",
        answer: "Division by zero is undefined, so the tool shows a clear error instead of a decimal result.",
      },
      {
        question: "How many decimal places are shown?",
        answer: "The decimal is rounded to ten places and trailing zeros are removed, while the percentage is shown with up to six decimal places.",
      },
    ],
  },
  {
    slug: "hex-to-rgb",
    name: "HEX to RGB",
    shortDesc: "Convert HEX colour codes into RGB channel values with a live colour preview.",
    category: "utilities",
    keywords: ["hex to rgb", "hex color to rgb", "convert hex to rgb", "color converter", "hex rgb converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Palette",
    preview: { kind: "before-after", from: "FF5733", to: "rgb(255, 87, 51)" },
    seoTitle: "HEX to RGB Converter Online, Free",
    seoDescription: "Convert 3 or 6 digit HEX colour codes into rgb() values and separate red, green and blue channels. Preview the colour live and copy the RGB result.",
    intro: "Translate design tokens and colour picker codes into RGB values for CSS, canvas or UI code. Enter a HEX code with or without a leading hash and the preview and channels update immediately.",
    howTo: [
      "Type or paste a 3 or 6 digit HEX colour code.",
      "Or use the colour picker to choose a shade visually.",
      "Review the rgb() value and individual R, G and B channels.",
      "Copy the RGB value or download it as a text file.",
    ],
    related: ["rgb-to-hex", "color-converter", "color-picker", "color-palette-generator", "color-contrast-checker"],
    faqs: [
      {
        question: "Are shorthand 3-digit HEX codes supported?",
        answer: "Yes. Codes such as F53 are expanded to FF5533 before conversion, so shorthand and full six-digit codes work the same way.",
      },
      {
        question: "Does the hash symbol matter?",
        answer: "No. You can enter FF5733 or #FF5733. Uppercase and lowercase letters are both accepted.",
      },
      {
        question: "Can I use the result in CSS?",
        answer: "Yes. The output is a standard rgb() function value that can be pasted directly into a CSS colour property.",
      },
    ],
  },
  {
    slug: "rgb-to-hex",
    name: "RGB to HEX",
    shortDesc: "Convert red, green and blue channel values into a lowercase HEX colour code with preview.",
    category: "utilities",
    keywords: ["rgb to hex", "rgb to hex converter", "convert rgb to hex", "rgb color converter", "hex color"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Palette",
    preview: { kind: "before-after", from: "rgb(255, 87, 51)", to: "HEX FF5733" },
    seoTitle: "RGB to HEX Converter Online, Free",
    seoDescription: "Convert RGB channel values from 0 to 255 into a HEX colour code with a live swatch preview. Enter red, green and blue values and copy the HEX result.",
    intro: "Turn RGB values from CSS, design tools or screenshots into compact HEX codes. Enter each channel from 0 to 255 and the converter validates the range, shows a colour preview and outputs the six-digit code.",
    howTo: [
      "Enter the red channel value from 0 to 255.",
      "Enter the green and blue channel values.",
      "Check the live colour preview and generated HEX code.",
      "Copy the HEX code or download it as a text file.",
    ],
    related: ["hex-to-rgb", "color-converter", "color-picker", "color-palette-generator", "color-contrast-checker"],
    faqs: [
      {
        question: "What happens if a channel is above 255?",
        answer: "The converter shows a clear error because RGB channels must stay between 0 and 255. Decimal values are rounded to the nearest whole number.",
      },
      {
        question: "Is the HEX output uppercase or lowercase?",
        answer: "The generated code uses six lowercase hexadecimal digits with a leading hash, matching common CSS conventions. The preview label is shown in uppercase for readability.",
      },
      {
        question: "Does the tool support alpha transparency?",
        answer: "No. It converts opaque RGB colours only. Use the Color Converter for standard HEX, RGB, HSL and CMYK values without alpha.",
      },
    ],
  },
  {
    slug: "color-converter",
    name: "Color Converter (HEX, RGB, HSL, CMYK)",
    shortDesc: "Convert a colour between HEX, RGB, HSL and CMYK formats in one place with live preview.",
    category: "utilities",
    keywords: ["color converter", "hex to hsl", "rgb to cmyk", "hsl converter", "cmyk converter"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Palette",
    preview: { kind: "before-after", from: "FF5733", to: "HSL 11 100% 60%" },
    seoTitle: "Color Converter — HEX, RGB, HSL, CMYK Online",
    seoDescription: "Convert colours between HEX, RGB, HSL and CMYK formats in your browser. Enter any supported format, preview the shade and copy or download all values.",
    intro: "Move a colour between screen and print formats without switching tools. Paste HEX, rgb(), hsl() or cmyk() values and the converter displays all four representations with a live swatch.",
    howTo: [
      "Enter a colour in HEX, rgb(), hsl() or cmyk() format.",
      "Or click one of the example chips to load a sample value.",
      "Review the swatch and all four colour format cards.",
      "Copy the combined report or download it as a text file.",
    ],
    related: ["color-picker", "hex-to-rgb", "rgb-to-hex", "color-palette-generator", "color-contrast-checker"],
    faqs: [
      {
        question: "Which input formats are recognised?",
        answer: "The tool accepts three or six digit HEX codes, rgb() or plain comma-separated channels, hsl() values with percentage saturation and lightness, and cmyk() values.",
      },
      {
        question: "Why does CMYK differ from the screen colour?",
        answer: "CMYK is converted mathematically from RGB using the standard formula. Real printing also depends on ink, paper and colour profiles, so treat the values as a starting point.",
      },
      {
        question: "Is any colour data transmitted?",
        answer: "No. Conversion happens entirely in your browser, so colours you paste stay on your device.",
      },
    ],
  },
  {
    slug: "percentage-calculator",
    name: "Percentage Calculator",
    shortDesc: "Find a percentage of a number, express one number as a percentage of another, or apply a percentage change.",
    category: "utilities",
    keywords: ["percentage calculator", "percent calculator", "what percent of", "percentage of a number", "percentage increase"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Calculator",
    preview: { kind: "equation", lines: ["20% of 450", "= 90"] },
    seoTitle: "Percentage Calculator — Percent Of, Ratio & Change",
    seoDescription: "Calculate percentages in three modes: percent of a number, one value as a percent of another, or a percentage increase or decrease. See the formula and copy it.",
    intro: "Solve everyday percentage questions with the formula shown alongside each answer. Switch between finding a percent of a value, finding what percent one number is of another, and applying a percentage increase or decrease.",
    howTo: [
      "Choose the percentage question type you want to solve.",
      "Enter the two numbers into the labelled fields.",
      "Review the result, formula and plain-language explanation.",
      "Copy the result or download the report as a text file.",
    ],
    related: ["percentage-change-calculator", "discount-calculator", "tip-calculator", "average-calculator", "fraction-to-decimal"],
    faqs: [
      {
        question: "How do I calculate 20% of 450?",
        answer: "Convert 20% to 0.2 and multiply by 450, which gives 90. Choose the X% of Y mode to see the same calculation with your own numbers.",
      },
      {
        question: "How do I find what percent 45 is of 450?",
        answer: "Divide the part by the whole and multiply by 100. In this example 45 divided by 450 is 0.1, so the answer is 10%.",
      },
      {
        question: "Can I decrease a value by a percentage?",
        answer: "Yes. Choose the change mode and enter a negative percentage. For example, 200 with a change of minus 10% gives 180.",
      },
    ],
  },
  {
    slug: "percentage-change-calculator",
    name: "Percentage Change Calculator",
    shortDesc: "Compare an original and new value to find the percentage increase or decrease.",
    category: "utilities",
    keywords: ["percentage change calculator", "percent change", "percentage increase calculator", "percentage decrease", "percentage difference"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Calculator",
    preview: { kind: "equation", lines: ["80 → 100", "= +25%"] },
    seoTitle: "Percentage Change Calculator Online, Free",
    seoDescription: "Calculate the percentage increase or decrease between an original and new value. See the absolute change, direction and formula, then copy or download it.",
    intro: "Measure growth or decline between two figures, such as prices, traffic or test scores. Enter the starting value and the new value to get the signed percentage change, absolute change and direction.",
    howTo: [
      "Enter the original value before the change.",
      "Enter the new value after the change.",
      "Review the signed percentage, absolute difference and direction.",
      "Copy the calculated summary or download it as a text file.",
    ],
    related: ["percentage-calculator", "discount-calculator", "average-calculator", "tip-calculator", "decimal-to-fraction"],
    faqs: [
      {
        question: "What is the percentage change formula?",
        answer: "Subtract the original from the new value, divide by the absolute original value, then multiply by 100. Positive results are increases and negative results are decreases.",
      },
      {
        question: "Why can the original value not be zero?",
        answer: "Division by zero is undefined, so there is no meaningful percentage change from zero. The calculator shows an error when the original value is zero.",
      },
      {
        question: "How is a decrease shown?",
        answer: "A decrease is shown as a negative percentage and the direction card displays Decrease. The absolute change is also negative for clarity.",
      },
    ],
  },
  {
    slug: "discount-calculator",
    name: "Discount Calculator",
    shortDesc: "Work out the sale price and money saved from any original price and discount percentage.",
    category: "utilities",
    keywords: ["discount calculator", "sale price calculator", "percent off calculator", "discount percentage", "markdown calculator"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Calculator",
    preview: { kind: "equation", lines: ["₹1,200 − 25%", "= ₹900"] },
    seoTitle: "Discount Calculator — Sale Price & Savings",
    seoDescription: "Calculate the final sale price and savings for any discount percentage. Enter the original price or use a quick preset, then copy or download the breakdown.",
    intro: "Check whether a sale, coupon or seasonal offer is worth it before paying. Enter the original price and discount percentage to see the amount saved and the final price, with quick percentage chips for common offers.",
    howTo: [
      "Enter the original price of the item.",
      "Enter the discount percentage or click a preset chip.",
      "Review the final price and the amount saved.",
      "Copy the discount breakdown or download it as a text file.",
    ],
    related: ["percentage-calculator", "percentage-change-calculator", "tip-calculator", "average-calculator", "bmi-calculator"],
    faqs: [
      {
        question: "How do I calculate a 25% discount on 1,200?",
        answer: "Multiply 1,200 by 25% to get 300 saved, then subtract 300 from 1,200 for a final price of 900.",
      },
      {
        question: "Can discounts be more than 100%?",
        answer: "No. The calculator accepts discounts from 0% to 100%, because a larger discount would produce a negative price.",
      },
      {
        question: "Does the calculator support Indian rupees?",
        answer: "It works with any currency. The numbers are shown without a currency symbol, matching the price format you enter.",
      },
    ],
  },
  {
    slug: "tip-calculator",
    name: "Tip Calculator",
    shortDesc: "Calculate the tip, total bill and amount per person when splitting a restaurant bill.",
    category: "utilities",
    keywords: ["tip calculator", "gratuity calculator", "split bill calculator", "tip split", "restaurant tip"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Calculator",
    preview: { kind: "equation", lines: ["₹2,000 bill · 10%", "Tip ₹200 · Total ₹2,200"] },
    seoTitle: "Tip Calculator — Split Bill & Gratuity Online",
    seoDescription: "Calculate the tip amount, total bill and share per person for any restaurant bill. Choose a tip percentage and number of people, then copy or download results.",
    intro: "Work out a fair tip and split the final total among friends without mental arithmetic. Enter the bill, pick a tip percentage and set how many people are sharing the cost.",
    howTo: [
      "Enter the bill amount before the tip.",
      "Choose a tip percentage with the preset chips or type a custom value.",
      "Set how many people are splitting the bill.",
      "Review the tip, total and per-person amount, then copy or download the summary.",
    ],
    related: ["discount-calculator", "percentage-calculator", "average-calculator", "percentage-change-calculator", "date-difference-calculator"],
    faqs: [
      {
        question: "How do I split a bill with a tip?",
        answer: "The calculator adds the tip to the bill and divides the total by the number of people. Each person's share includes both their food portion and tip portion.",
      },
      {
        question: "Can I enter a custom tip percentage?",
        answer: "Yes. Type any non-negative percentage in the tip field or click one of the presets from 5% to 25%.",
      },
      {
        question: "Is the people field required to be a whole number?",
        answer: "Yes. The number of diners must be a whole number of at least one, and a clear error appears otherwise.",
      },
    ],
  },
  {
    slug: "average-calculator",
    name: "Average Calculator",
    shortDesc: "Find the mean, median, mode, sum, minimum, maximum and range of a list of numbers.",
    category: "utilities",
    keywords: ["average calculator", "mean calculator", "median calculator", "mode calculator", "statistics calculator"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Calculator",
    preview: { kind: "equation", lines: ["12, 18, 25, 18, 30", "Mean = 20.6"] },
    seoTitle: "Average Calculator — Mean, Median & Mode",
    seoDescription: "Calculate the mean, median, mode, sum, range, minimum and maximum of any number list. Paste numbers separated by commas, spaces or lines and copy the summary.",
    intro: "Summarise a set of scores, expenses or measurements in one pass. Paste numbers separated by commas, spaces or line breaks to see the average, middle value, most common value and spread side by side.",
    howTo: [
      "Paste or type your numbers separated by commas, spaces or new lines.",
      "Review the count, sum, mean, median and mode.",
      "Check the minimum, maximum and range for the spread.",
      "Copy the statistics report or download it as a text file.",
    ],
    related: ["percentage-calculator", "percentage-change-calculator", "discount-calculator", "tip-calculator", "aspect-ratio-calculator"],
    faqs: [
      {
        question: "What is the difference between mean and median?",
        answer: "The mean adds all values and divides by the count, while the median is the middle value when sorted. The median is less affected by extreme outliers.",
      },
      {
        question: "What does the mode show when no number repeats?",
        answer: "When every value appears once, there is no mode. The result card displays No repeats so the output stays clear.",
      },
      {
        question: "Can the calculator handle negative numbers and decimals?",
        answer: "Yes. Negative values, decimals and scientific notation are accepted as long as they are separated clearly from each other.",
      },
    ],
  },
  {
    slug: "aspect-ratio-calculator",
    name: "Aspect Ratio Calculator",
    shortDesc: "Simplify any width and height into its reduced aspect ratio, decimal ratio and preset comparison.",
    category: "utilities",
    keywords: ["aspect ratio calculator", "ratio simplifier", "screen ratio calculator", "16:9 calculator", "image aspect ratio"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Scaling",
    preview: { kind: "equation", lines: ["1920 × 1080", "Ratio 16:9"] },
    seoTitle: "Aspect Ratio Calculator — Simplify Width & Height",
    seoDescription: "Calculate the simplified aspect ratio and decimal ratio from any width and height. Try common presets such as 16:9 or 4:3, then copy or download the result.",
    intro: "Find the reduced ratio of a video, image, screen or container size. Enter the pixel or unit width and height to get a simplified ratio like 16:9, a decimal ratio and the original dimensions in a copyable report.",
    howTo: [
      "Enter the width and height in the same unit.",
      "Read the simplified aspect ratio and decimal ratio.",
      "Click a preset such as 16:9, 4:3 or 1:1 to load common dimensions.",
      "Copy the aspect ratio report or download it as a text file.",
    ],
    related: ["average-calculator", "unit-converter", "length-converter", "percentage-calculator", "color-palette-generator"],
    faqs: [
      {
        question: "How is the simplified ratio calculated?",
        answer: "Both dimensions are divided by their greatest common divisor. For example, 1920 and 1080 share a divisor of 120, producing 16:9.",
      },
      {
        question: "Can I enter decimals as width or height?",
        answer: "Yes. Decimal values are scaled by 1,000 and rounded to whole numbers before simplification, which works well for CSS and design measurements.",
      },
      {
        question: "Does the ratio calculator resize images?",
        answer: "No. It only reports the ratio. Use the Image Resizer when you need to change the actual pixel dimensions of a file.",
      },
    ],
  },
  {
    slug: "bmi-calculator",
    name: "BMI Calculator",
    shortDesc: "Calculate Body Mass Index from metric or imperial height and weight with category guidance.",
    category: "utilities",
    keywords: ["bmi calculator", "body mass index calculator", "bmi calculator metric", "bmi imperial", "healthy bmi"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "Calculator",
    preview: { kind: "equation", lines: ["60 kg · 170 cm", "BMI 20.8 · Healthy"] },
    seoTitle: "BMI Calculator — Metric & Imperial Body Mass",
    seoDescription: "Calculate Body Mass Index from kilograms and centimetres or pounds and inches. See your BMI, weight category and healthy range note, then copy the result.",
    intro: "Estimate Body Mass Index from height and weight in metric or imperial units. The calculator returns a one-decimal BMI and a broad category, with a reminder that BMI is only a screening measure.",
    howTo: [
      "Choose Metric or Imperial units.",
      "Enter your weight and height in the shown units.",
      "Review the calculated BMI and category.",
      "Copy the result or download it for your health notes.",
    ],
    related: ["unit-converter", "weight-converter", "length-converter", "average-calculator", "age-calculator"],
    faqs: [
      {
        question: "What is the BMI formula?",
        answer: "BMI is weight in kilograms divided by height in metres squared. Imperial inputs are converted to kilograms and centimetres before applying the same formula.",
      },
      {
        question: "What are the BMI categories used?",
        answer: "The tool labels results below 18.5 as Underweight, 18.5 to 24.9 as Healthy weight, 25 to 29.9 as Overweight and 30 or above as Obesity.",
      },
      {
        question: "Is BMI accurate for athletes and children?",
        answer: "BMI does not distinguish muscle from fat and has separate charts for children. Treat this adult screening estimate as a general guide, not a medical diagnosis.",
      },
    ],
  },
  {
    slug: "age-calculator",
    name: "Age Calculator",
    shortDesc: "Calculate exact age in years, months and days from a date of birth to any chosen date.",
    category: "utilities",
    keywords: ["age calculator", "date of birth calculator", "how old am i", "age in days", "birthday calculator"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "CalendarClock",
    preview: { kind: "equation", lines: ["Born 1995-06-15", "Age 31 · 6 mo · 7 d"] },
    seoTitle: "Age Calculator — Exact Age in Years, Months, Days",
    seoDescription: "Find exact age in years, months and days from a date of birth, including total days lived and countdown to the next birthday. Works for any as-of date locally.",
    intro: "Work out an exact age for forms, school admissions, milestones or curiosity. Enter a date of birth and optionally an as-of date to see the age broken into years, months and days plus total days lived.",
    howTo: [
      "Enter the date of birth using the date picker.",
      "Optionally choose an as-of date; leave it blank to use today.",
      "Review the age in years, months and days.",
      "Check total days lived and days until the next birthday, then copy the report.",
    ],
    related: ["date-difference-calculator", "unix-timestamp-converter", "average-calculator", "bmi-calculator", "percentage-calculator"],
    faqs: [
      {
        question: "How are leap-year birthdays handled?",
        answer: "A 29 February birthday is treated as 1 March in non-leap years when counting down to the next birthday, while day counts use the real calendar.",
      },
      {
        question: "Which time zone does the calculator use?",
        answer: "Dates are compared as calendar dates using UTC arithmetic, so the result does not shift because of local daylight saving changes.",
      },
      {
        question: "Can I calculate age on a past or future date?",
        answer: "Yes. Enter any as-of date on or after the date of birth to see the age on that day, along with the next birthday countdown from that date.",
      },
    ],
  },
  {
    slug: "date-difference-calculator",
    name: "Date Difference Calculator",
    shortDesc: "Count days between two dates with calendar breakdown, weeks and business-day totals.",
    category: "utilities",
    keywords: ["date difference calculator", "days between dates", "date calculator", "business days calculator", "weeks between dates"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "sm",
    iconName: "CalendarClock",
    preview: { kind: "equation", lines: ["2026-01-01 → 2026-01-31", "30 days · 22 business"] },
    seoTitle: "Date Difference Calculator — Days & Business Days",
    seoDescription: "Calculate the number of days, weeks, calendar months and business days between two dates. Pick a start and end date, then copy or download the full breakdown.",
    intro: "Measure the gap between two calendar dates for planning, billing or project schedules. The calculator reports total days, a years-months-days breakdown, decimal weeks and Monday-to-Friday business days.",
    howTo: [
      "Select the start date and end date using the date fields.",
      "Review total days, weeks and the calendar breakdown.",
      "Check the business-day count excluding Saturdays and Sundays.",
      "Copy the full difference report or download it as a text file.",
    ],
    related: ["age-calculator", "unix-timestamp-converter", "average-calculator", "percentage-calculator", "cron-expression-generator"],
    faqs: [
      {
        question: "Are both start and end dates counted?",
        answer: "The total shows the elapsed number of days between the dates, so 1 January to 31 January is 30 days. The business-day count includes both dates when they fall on weekdays.",
      },
      {
        question: "Are public holidays excluded from business days?",
        answer: "No. Business days count Mondays through Fridays only because public holidays differ by country and region.",
      },
      {
        question: "What happens if the end date is earlier?",
        answer: "The tool asks for the end date to be on or after the start date so the difference stays positive. Swap the dates if you entered them in reverse.",
      },
    ],
  },
  {
    slug: "color-palette-generator",
    name: "Color Palette Generator",
    shortDesc: "Create five-colour palettes from a base HEX colour using analogous, complementary, triadic or monochrome harmony.",
    category: "design",
    keywords: ["color palette generator", "palette generator", "color scheme generator", "harmony colors", "design palette"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Palette",
    preview: {
      kind: "swatches",
      colors: ["var(--tone-design)", "var(--tone-developer)", "var(--tone-business)", "var(--tone-image)", "var(--tone-text)"],
    },
    seoTitle: "Color Palette Generator — Harmony Schemes",
    seoDescription: "Make five-colour palettes from a base HEX colour using analogous, complementary, triadic or monochrome harmony. Preview swatches and copy or download HEX codes.",
    intro: "Build a balanced colour scheme for a website, slide deck or brand board from one starting colour. Choose a harmony mode and the generator produces five coordinated HEX values with swatches you can copy as a list.",
    howTo: [
      "Enter a base HEX colour or pick one with the colour input.",
      "Choose a harmony mode: analogous, complementary, triadic or monochrome.",
      "Review the five generated swatches and HEX codes.",
      "Copy the HEX list or download it as a text file.",
    ],
    related: ["color-picker", "color-contrast-checker", "color-converter", "css-gradient-generator", "hex-to-rgb"],
    faqs: [
      {
        question: "What does each harmony mode do?",
        answer: "Analogous uses nearby hues, complementary pairs the base with its opposite, triadic spreads hues around the wheel and monochrome varies lightness at the same hue.",
      },
      {
        question: "Is the base colour always included?",
        answer: "Yes. The exact base HEX colour appears in the generated palette so you can build the scheme around an existing brand colour.",
      },
      {
        question: "Will the palette be identical every time?",
        answer: "Yes. The generator is deterministic: the same base colour and harmony mode always produce the same five HEX values.",
      },
    ],
  },
  {
    slug: "color-contrast-checker",
    name: "Color Contrast Checker",
    shortDesc: "Check WCAG contrast ratio between text and background colours with AA and AAA pass badges.",
    category: "design",
    keywords: ["color contrast checker", "wcag contrast checker", "contrast ratio calculator", "accessibility contrast", "text contrast"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: "Palette",
    preview: { kind: "equation", lines: ["Black text on white", "Contrast 21:1"] },
    seoTitle: "Color Contrast Checker — WCAG AA & AAA",
    seoDescription: "Check the WCAG contrast ratio between text and background colours. Preview sample text, see AA and AAA pass or fail badges and copy the contrast report.",
    intro: "Test whether foreground and background colours are readable enough for accessibility guidelines. Enter both HEX colours to get the exact contrast ratio, AA and AAA pass status, and a live text preview.",
    howTo: [
      "Enter the text colour and background colour as HEX codes.",
      "Or pick colours visually with the colour inputs.",
      "Review the live sample text and contrast ratio.",
      "Check the AA and AAA badges, then copy or download the report.",
    ],
    related: ["color-picker", "color-palette-generator", "color-converter", "hex-to-rgb", "rgb-to-hex"],
    faqs: [
      {
        question: "What contrast ratio do I need for normal text?",
        answer: "WCAG AA requires at least 4.5:1 for normal text and 3:1 for large text. AAA asks for 7:1 for normal text and 4.5:1 for large text.",
      },
      {
        question: "How is contrast ratio calculated?",
        answer: "Each colour is converted to relative luminance using the WCAG formula, then the lighter luminance plus 0.05 is divided by the darker luminance plus 0.05.",
      },
      {
        question: "Can I swap foreground and background?",
        answer: "Yes. The swap button exchanges the two colours. Contrast ratio is symmetric, so swapping does not change the number, but the live preview updates.",
      },
    ],
  },

  {
    slug: "merge-pdf",
    name: "Merge PDF",
    shortDesc: "Combine two or more PDF files into one document in any order you choose.",
    category: "pdf",
    keywords: ["merge pdf", "combine pdf", "join pdf", "pdf merger", "merge pdf files"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "md",
    iconName: "FileArchive",
    preview: { kind: "pages", from: 1, to: 12, label: "3 PDFs merged" },
    seoTitle: "Merge PDF Files Online — Free, Private",
    seoDescription: "Merge two or more PDF files into one organised document. Reorder files, combine pages in seconds and download the result entirely in your browser.",
    intro: "Join contracts, reports, scans and receipts into a single PDF without uploading anything. Add your files, arrange them in the right order and download one combined document with every page preserved.",
    howTo: [
      "Drop two or more PDF files into the upload area.",
      "Use the up and down arrows to arrange the final order.",
      "Click Merge PDFs to combine the documents.",
      "Download the merged PDF to your device.",
    ],
    related: ["split-pdf", "reorder-pdf-pages", "compress-pdf", "delete-pdf-pages", "extract-pdf-pages"],
    faqs: [
      {
        question: "How many PDFs can I merge at once?",
        answer: "There is no hard limit in the tool, but very large batches depend on your device memory. Merge in groups of dozens if you have hundreds of files.",
      },
      {
        question: "Are bookmarks and form fields kept?",
        answer: "Pages are copied with their visual content, annotations and embedded fonts. Document outlines and interactive form behaviour may be simplified by the merge.",
      },
      {
        question: "Are my PDFs uploaded to a server?",
        answer: "No. Files are read and combined locally in your browser tab, so confidential documents never leave your device.",
      },
    ],
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    shortDesc: "Split a PDF into separate files by page, fixed chunks or custom page ranges.",
    category: "pdf",
    keywords: ["split pdf", "pdf splitter", "split pdf pages", "extract pdf pages", "divide pdf"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "md",
    iconName: "FileArchive",
    preview: { kind: "pages", from: 1, to: 5, label: "One file per page" },
    seoTitle: "Split PDF Online — Extract Pages Free",
    seoDescription: "Split a PDF into separate files by page or custom ranges. Choose one file per page, fixed chunks or your own ranges and download each result locally.",
    intro: "Break a large PDF into smaller, easier-to-share pieces. Create one file per page, slice the document into fixed-size chunks or type exact ranges such as 1-3, 4-6 and 7.",
    howTo: [
      "Drop a PDF file to load its page count.",
      "Choose one file per page, every N pages or custom ranges.",
      "Click Split PDF to generate the separate documents.",
      "Download each file individually or download all of them.",
    ],
    related: ["merge-pdf", "extract-pdf-pages", "delete-pdf-pages", "reorder-pdf-pages", "pdf-to-jpg"],
    faqs: [
      {
        question: "What does custom ranges do?",
        answer: "Each comma-separated range becomes its own PDF. For example, 1-3,4-6,7 creates three files: pages 1 to 3, pages 4 to 6 and page 7.",
      },
      {
        question: "Can I split encrypted PDFs?",
        answer: "Password-protected PDFs must be unlocked first. The tool shows a clear message if a file cannot be opened.",
      },
      {
        question: "Will splitting reduce quality?",
        answer: "No. Pages are copied into new PDF documents without recompressing text, images or vector graphics.",
      },
    ],
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    shortDesc: "Rotate all or selected PDF pages by 90, 180 or 270 degrees and save the result.",
    category: "pdf",
    keywords: ["rotate pdf", "rotate pdf pages", "turn pdf", "pdf rotation", "fix scanned pdf orientation"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "RotateCw",
    preview: { kind: "equation", lines: ["Page rotation 90°", "Portrait → Landscape"] },
    seoTitle: "Rotate PDF Pages Online — Free & Private",
    seoDescription: "Rotate PDF pages clockwise or counter-clockwise by 90, 180 or 270 degrees. Fix sideways scans, rotate selected pages and download the corrected PDF locally.",
    intro: "Fix sideways scans, upside-down forms or mixed-orientation reports without expensive PDF software. Rotate every page or pick specific pages with a range such as 2, 5-7.",
    howTo: [
      "Drop the PDF whose pages need rotating.",
      "Pick a rotation direction and optionally enter page numbers.",
      "Click Rotate PDF to apply the change.",
      "Download the rotated PDF with the corrected orientation.",
    ],
    related: ["merge-pdf", "split-pdf", "delete-pdf-pages", "rotate-image", "compress-pdf"],
    faqs: [
      {
        question: "Does rotation change the page size?",
        answer: "Rotation changes the displayed orientation of each page. Viewers that honour rotation metadata display the page sideways or upside down as requested.",
      },
      {
        question: "Can I rotate only one page?",
        answer: "Yes. Enter a page number or range such as 3 or 1, 4-6 in the pages field. Leave it blank to rotate every page.",
      },
      {
        question: "Is the original file modified?",
        answer: "No. A new rotated PDF is created for download while your original file stays untouched on your device.",
      },
    ],
  },
  {
    slug: "delete-pdf-pages",
    name: "Delete PDF Pages",
    shortDesc: "Remove unwanted pages from a PDF by page number or range and download the result.",
    category: "pdf",
    keywords: ["delete pdf pages", "remove pages from pdf", "pdf page remover", "erase pdf page", "pdf delete"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "FileArchive",
    preview: { kind: "before-after", from: "12 pages", to: "9 pages", toLabel: "Removed 2, 5, 7" },
    seoTitle: "Delete Pages from PDF Online, Free",
    seoDescription: "Delete unwanted pages from any PDF by page number or range. Enter pages such as 2, 5-7, remove them instantly and download the cleaned PDF in your browser.",
    intro: "Strip blank pages, advertisements, cover sheets or outdated sections from a PDF. Enter the pages you want gone using commas and ranges, and the tool rebuilds the document with the remaining pages.",
    howTo: [
      "Drop the PDF you want to shorten.",
      "Enter pages to remove, for example 2, 5-7.",
      "Click Delete pages to rebuild the document.",
      "Download the new PDF with those pages removed.",
    ],
    related: ["extract-pdf-pages", "split-pdf", "reorder-pdf-pages", "merge-pdf", "compress-pdf"],
    faqs: [
      {
        question: "Can I delete multiple pages at once?",
        answer: "Yes. Separate individual pages with commas and use hyphens for ranges, such as 1, 4, 8-10. Duplicate page numbers are ignored automatically.",
      },
      {
        question: "What if I try to delete every page?",
        answer: "A PDF cannot contain zero pages, so the tool stops with a clear error and asks you to keep at least one page.",
      },
      {
        question: "Does deleting pages change the others?",
        answer: "No. The remaining pages keep their original dimensions, formatting, images and text.",
      },
    ],
  },
  {
    slug: "extract-pdf-pages",
    name: "Extract Pages from PDF",
    shortDesc: "Pull selected pages out of a PDF into a new document in the order you specify.",
    category: "pdf",
    keywords: ["extract pdf pages", "pdf page extractor", "pull pages from pdf", "select pdf pages", "pdf extract"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "FileArchive",
    preview: { kind: "before-after", from: "12 pages", to: "Pages 2–4" },
    seoTitle: "Extract Pages from PDF Online, Free",
    seoDescription: "Extract selected pages from a PDF into a brand-new file. Choose pages or ranges such as 1-3, 7 and download only the pages you need, right in your browser.",
    intro: "Keep only the pages that matter for a meeting, application or handout. Pick the pages you need from a larger PDF and receive a clean new document containing just those pages in your chosen order.",
    howTo: [
      "Drop the PDF that contains the pages you need.",
      "Type the pages to keep, for example 1-3, 7.",
      "Click Extract pages to create a new PDF.",
      "Download the extracted document to your device.",
    ],
    related: ["split-pdf", "delete-pdf-pages", "reorder-pdf-pages", "merge-pdf", "pdf-to-png"],
    faqs: [
      {
        question: "Can I reorder pages while extracting?",
        answer: "Yes. Pages are included in the order you type them, so 3,1,2 creates a PDF with page 3 first, then pages 1 and 2.",
      },
      {
        question: "Does extraction preserve quality?",
        answer: "Yes. Pages are copied directly at their original size and resolution without rasterising or recompressing them.",
      },
      {
        question: "Can I extract the same page twice?",
        answer: "Each page number is included once. If you need duplicates, extract the page once and merge the files.",
      },
    ],
  },
  {
    slug: "reorder-pdf-pages",
    name: "Reorder PDF Pages",
    shortDesc: "Rearrange PDF pages into a new sequence by typing the order you want and downloading it.",
    category: "pdf",
    keywords: ["reorder pdf pages", "rearrange pdf", "sort pdf pages", "move pdf pages", "pdf page order"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "FileArchive",
    preview: { kind: "snippet", lines: ["New order: 3, 1, 2", "Output: page 3, 1, 2"] },
    seoTitle: "Reorder PDF Pages Online — Free",
    seoDescription: "Rearrange the pages of any PDF by entering the new order, such as 3, 1, 2. Every page must appear once, and the reordered document downloads instantly.",
    intro: "Put scanned chapters, forms or presentation slides back in the right sequence. Enter every page number once in the order you want and download a rebuilt PDF with the new page order.",
    howTo: [
      "Drop the PDF whose pages you want to rearrange.",
      "Edit the page order field with your preferred sequence.",
      "Click Reorder pages to build the new PDF.",
      "Download the reordered document.",
    ],
    related: ["merge-pdf", "split-pdf", "extract-pdf-pages", "delete-pdf-pages", "rotate-pdf"],
    faqs: [
      {
        question: "What order format should I use?",
        answer: "List page numbers separated by commas or spaces. For a five-page PDF, 5, 4, 3, 2, 1 reverses every page.",
      },
      {
        question: "What if I miss a page number?",
        answer: "The reorder is rejected with an error until every page from 1 to the last page appears exactly once, so you cannot lose a page by accident.",
      },
      {
        question: "Can I reverse the whole PDF quickly?",
        answer: "Yes. Type the page numbers from the last page down to 1 in the order field and apply the reorder.",
      },
    ],
  },
  {
    slug: "jpg-to-pdf",
    name: "JPG to PDF",
    shortDesc: "Convert JPG and JPEG photos into a single PDF with page size and margin controls.",
    category: "pdf",
    keywords: ["jpg to pdf", "jpeg to pdf", "convert jpg to pdf", "photo to pdf", "jpg pdf converter"],
    acceptedExtensions: [".jpg", ".jpeg"],
    acceptedMimeTypes: ["image/jpeg"],
    span: "md",
    iconName: "ImageDown",
    preview: { kind: "before-after", from: "photo.jpg", to: "photo.pdf" },
    seoTitle: "JPG to PDF Converter Online, Free",
    seoDescription: "Convert JPG or JPEG photos into a single PDF document. Choose A4, Letter or fit-to-image pages, set margins and download the PDF without uploading any files.",
    intro: "Turn photos of receipts, whiteboards or documents into a shareable PDF. Add one or many JPG images, pick the page size and orientation, and download a combined PDF with each image centred on its own page.",
    howTo: [
      "Drop one or more JPG or JPEG images in the order you want.",
      "Choose page size, orientation and margin.",
      "Click Convert to PDF to assemble the document.",
      "Download the finished PDF to your device.",
    ],
    related: ["png-to-pdf", "image-to-pdf", "pdf-to-jpg", "compress-pdf", "jpg-to-webp"],
    faqs: [
      {
        question: "Can I combine several JPGs into one PDF?",
        answer: "Yes. Select multiple images and each one becomes its own PDF page in the order shown in the file list.",
      },
      {
        question: "Should I choose A4 or fit image size?",
        answer: "A4 or Letter is best for printing. Fit image size makes each PDF page exactly match the image aspect ratio plus your chosen margin, avoiding empty borders.",
      },
      {
        question: "Are my photos uploaded?",
        answer: "No. Images are embedded into the PDF directly inside your browser.",
      },
    ],
  },
  {
    slug: "png-to-pdf",
    name: "PNG to PDF",
    shortDesc: "Combine PNG screenshots or graphics into one PDF with custom page size and margins.",
    category: "pdf",
    keywords: ["png to pdf", "convert png to pdf", "screenshot to pdf", "image to pdf", "png pdf converter"],
    acceptedExtensions: [".png"],
    acceptedMimeTypes: ["image/png"],
    span: "sm",
    iconName: "ImageDown",
    preview: { kind: "before-after", from: "scan.png", to: "scan.pdf" },
    seoTitle: "PNG to PDF Converter Online, Free",
    seoDescription: "Convert PNG images and screenshots into one PDF file. Pick A4, Letter or fit-to-image pages, adjust margins and download the result locally with no uploads.",
    intro: "Package screenshots, diagrams or scanned pages as a polished PDF. Multiple PNG files are embedded losslessly, each on its own page, with controls for paper size, orientation and margin.",
    howTo: [
      "Drop one or more PNG images in the desired order.",
      "Pick the page size, orientation and margin.",
      "Click Convert to PDF to create the document.",
      "Download the generated PDF.",
    ],
    related: ["jpg-to-pdf", "image-to-pdf", "png-to-webp", "pdf-to-png", "compress-png"],
    faqs: [
      {
        question: "Are transparent parts of my PNG preserved?",
        answer: "PNG transparency is preserved in the PDF, which displays as white on typical viewers and printouts because PDF pages have no inherent background colour.",
      },
      {
        question: "Can I add multiple PNGs to one document?",
        answer: "Yes. Select several PNG files and they become sequential pages of a single PDF.",
      },
      {
        question: "Does this compress my PNG images?",
        answer: "No. The PNG data is embedded without re-encoding, so quality stays identical to the source. Use Compress PNG before converting if you need smaller files.",
      },
    ],
  },
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    shortDesc: "Convert PNG, JPG, WebP, GIF, BMP or SVG images into one downloadable PDF document.",
    category: "pdf",
    keywords: ["image to pdf", "photo to pdf", "convert image to pdf", "pictures to pdf", "img to pdf"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".svg"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp", "image/svg+xml"],
    span: "md",
    iconName: "Images",
    preview: { kind: "before-after", from: "4 images", to: "1 PDF" },
    seoTitle: "Image to PDF Converter — PNG, JPG, WebP",
    seoDescription: "Convert PNG, JPG, WebP, GIF, BMP or SVG images into a single PDF. Choose paper size, orientation and margins, then download the combined PDF with no uploads.",
    intro: "Merge mixed image formats into one PDF without installing software. JPG and PNG files are embedded directly, while WebP, GIF, BMP and SVG are decoded in your browser first and placed cleanly on their own pages.",
    howTo: [
      "Drop any mix of PNG, JPG, WebP, GIF, BMP or SVG images.",
      "Set the page size, orientation and margin.",
      "Click Convert to PDF to build the document.",
      "Download the final PDF.",
    ],
    related: ["jpg-to-pdf", "png-to-pdf", "pdf-to-jpg", "compress-image", "resize-image"],
    faqs: [
      {
        question: "Which image formats are supported?",
        answer: "PNG, JPG, JPEG, WebP, GIF, BMP and SVG are supported. Other formats that your browser can display are also decoded and converted automatically.",
      },
      {
        question: "How are non-JPG or PNG images handled?",
        answer: "They are drawn onto a canvas in your browser and embedded as PNG, so transparency is kept and no server is involved.",
      },
      {
        question: "Can I change the image order?",
        answer: "Images are added to the list in the order selected. Remove any image and re-add it if you want a different sequence.",
      },
    ],
  },
  {
    slug: "text-to-pdf",
    name: "Text to PDF",
    shortDesc: "Turn notes, plain text or pasted content into a neatly wrapped multi-page PDF document.",
    category: "pdf",
    keywords: ["text to pdf", "txt to pdf", "text file to pdf", "convert text to pdf", "note to pdf"],
    acceptedExtensions: [".txt", ".md"],
    acceptedMimeTypes: ["text/plain"],
    span: "sm",
    iconName: "FileArchive",
    preview: { kind: "snippet", lines: ["Paste notes or docs", "Download formatted PDF"] },
    seoTitle: "Text to PDF Converter Online, Free",
    seoDescription: "Convert plain text, notes or pasted content into a clean PDF. Adjust page size, font size, line height and margins, then download the multi-page file locally.",
    intro: "Save plain text as a printable, shareable PDF in seconds. Type or paste your content, choose paper size, font size, line spacing and margins, and the tool wraps long lines and adds pages automatically.",
    howTo: [
      "Type or paste your text into the content box.",
      "Adjust page size, font size, line height and margin.",
      "Click Create PDF from text.",
      "Download the generated PDF document.",
    ],
    related: ["pdf-to-jpg", "compress-pdf", "merge-pdf", "word-counter", "add-page-numbers-to-pdf"],
    faqs: [
      {
        question: "Does long text span multiple pages?",
        answer: "Yes. Lines wrap at the margin width and a new page starts automatically whenever the current page runs out of vertical space.",
      },
      {
        question: "Which characters are supported?",
        answer: "The built-in Helvetica font covers Latin text and common punctuation. Smart quotes and dashes are normalised, while unsupported emoji or non-Latin scripts become question marks.",
      },
      {
        question: "Is there a text length limit?",
        answer: "Very long documents work but may take a moment to lay out. For best performance keep a single conversion under a few thousand lines.",
      },
    ],
  },
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    shortDesc: "Render every page of a PDF as a high-quality JPG image with selectable resolution and quality.",
    category: "pdf",
    keywords: ["pdf to jpg", "pdf to jpeg", "convert pdf to image", "pdf page to jpg", "pdf screenshot"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "md",
    iconName: "ImageDown",
    preview: { kind: "before-after", from: "report.pdf", to: "page-1.jpg" },
    seoTitle: "PDF to JPG Converter Online, Free",
    seoDescription: "Convert each PDF page to a JPG image. Pick the render scale and JPG quality, preview thumbnails and download individual pages or all images locally.",
    intro: "Turn PDF pages into shareable JPG pictures for slides, previews or chat messages. Pages are rendered with the embedded pdf.js engine at 1× to 3× scale, with adjustable JPEG quality and live progress.",
    howTo: [
      "Drop the PDF you want to convert.",
      "Choose a render scale and JPG quality.",
      "Click Convert to JPG and watch the page progress.",
      "Download individual pages or all rendered JPGs.",
    ],
    related: ["pdf-to-png", "jpg-to-pdf", "image-to-pdf", "compress-jpg", "split-pdf"],
    faqs: [
      {
        question: "What resolution should I choose?",
        answer: "1.5× or 2× suits most screen previews. Choose 3× when you need crisp text for printing or zooming into detailed diagrams.",
      },
      {
        question: "How are pages named?",
        answer: "Files are named after the source PDF with the page number, for example report-page-1.jpg, report-page-2.jpg and so on.",
      },
      {
        question: "Why does rendering take a few seconds?",
        answer: "Each page is rasterised in your browser at full quality. Progress is shown per page, and you can cancel at any time without uploading the file.",
      },
    ],
  },
  {
    slug: "pdf-to-png",
    name: "PDF to PNG",
    shortDesc: "Convert PDF pages into lossless PNG images at selectable render scales with previews.",
    category: "pdf",
    keywords: ["pdf to png", "pdf to image", "convert pdf to png", "pdf page png", "pdf render"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "ImageDown",
    preview: { kind: "before-after", from: "slides.pdf", to: "page-1.png" },
    seoTitle: "PDF to PNG Converter Online, Free",
    seoDescription: "Render every PDF page as a crisp, lossless PNG image. Choose the render scale, preview each page and download single pages or all images without uploads.",
    intro: "Export PDF pages as sharp PNG images for design mockups, documentation or high-quality previews. Rendering happens locally with pdf.js at up to 3× scale, preserving text and line art cleanly.",
    howTo: [
      "Drop the PDF file to load it.",
      "Choose a render scale from 1× to 3×.",
      "Click Convert to PNG to render all pages.",
      "Download pages individually or use Download all.",
    ],
    related: ["pdf-to-jpg", "png-to-pdf", "png-to-webp", "compress-png", "image-to-pdf"],
    faqs: [
      {
        question: "Why choose PNG over JPG for PDF pages?",
        answer: "PNG is lossless, so text, charts and thin lines stay crisp without compression artefacts. JPG is smaller for photo-heavy pages.",
      },
      {
        question: "Does the PDF have to be uploaded?",
        answer: "No. Both the PDF parser and renderer run in your browser using self-hosted assets, so documents stay private.",
      },
      {
        question: "Can I render only the first page?",
        answer: "The tool renders every page. After rendering finishes, download just the page you need and clear the rest.",
      },
    ],
  },
  {
    slug: "add-page-numbers-to-pdf",
    name: "Add Page Numbers to PDF",
    shortDesc: "Stamp page numbers on every PDF page with selectable position, format and start number.",
    category: "pdf",
    keywords: ["add page numbers to pdf", "number pdf pages", "pdf pagination", "page numbering pdf", "insert page numbers"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "Hash",
    preview: { kind: "equation", lines: ["12 pages", "Footer: 1 of 12"] },
    seoTitle: "Add Page Numbers to PDF Online, Free",
    seoDescription: "Add page numbers to every PDF page. Choose a top or bottom position, number format, starting number, font size and margin, then download the numbered file.",
    intro: "Number a report, legal bundle or manuscript in seconds. Pick where the number appears, choose plain numbers, N of total or Page N, and set a starting number for documents that continue from another file.",
    howTo: [
      "Drop the PDF you want to number.",
      "Pick position, format, start number and margin.",
      "Click Add page numbers to stamp every page.",
      "Download the numbered PDF.",
    ],
    related: ["add-watermark-to-pdf", "rotate-pdf", "merge-pdf", "compress-pdf", "text-to-pdf"],
    faqs: [
      {
        question: "Can numbering start at a number other than 1?",
        answer: "Yes. Enter any starting number of 1 or more, such as 15 for a document that follows a 14-page chapter.",
      },
      {
        question: "What number formats are available?",
        answer: "Plain numbers such as 1, 2, 3, full counts such as 1 of 12, or the word Page followed by the number.",
      },
      {
        question: "Will numbers cover existing content?",
        answer: "Numbers sit inside the margin you choose. Increase the margin value if the bottom or top of your pages already contains text.",
      },
    ],
  },
  {
    slug: "add-watermark-to-pdf",
    name: "Add Watermark to PDF",
    shortDesc: "Overlay confidential text across PDF pages with custom size, angle, colour and opacity.",
    category: "pdf",
    keywords: ["add watermark to pdf", "pdf watermark", "watermark pdf online", "stamp confidential pdf", "draft watermark"],
    acceptedExtensions: [".pdf"],
    acceptedMimeTypes: ["application/pdf"],
    span: "sm",
    iconName: "FileArchive",
    preview: { kind: "snippet", lines: ["CONFIDENTIAL", "45° · 22% opacity"] },
    seoTitle: "Add Watermark to PDF Online, Free",
    seoDescription: "Add a diagonal text watermark such as DRAFT or CONFIDENTIAL to a PDF. Control opacity, size, rotation, colour and pages, then download the watermarked file.",
    intro: "Mark drafts, confidential reports or review copies with a clear text watermark. Tune the text, colour, opacity, size and angle, and apply it to every page or only the pages you list.",
    howTo: [
      "Drop the PDF you want to watermark.",
      "Enter watermark text and adjust opacity, size, angle and colour.",
      "Optionally list specific pages to stamp.",
      "Click Add watermark, then download the result.",
    ],
    related: ["add-page-numbers-to-pdf", "rotate-pdf", "merge-pdf", "compress-pdf", "split-pdf"],
    faqs: [
      {
        question: "Is the watermark removable in PDF editors?",
        answer: "The watermark is drawn as text content on each page. It is not encrypted, so a PDF editor could remove it, but casual viewers cannot toggle it off.",
      },
      {
        question: "Can I watermark only selected pages?",
        answer: "Yes. Enter page numbers or ranges such as 1, 3-5 in the pages field. Leave it empty to watermark the entire document.",
      },
      {
        question: "Which characters can the watermark use?",
        answer: "Latin letters, digits and common punctuation work with the built-in bold Helvetica font. Unsupported symbols are replaced with question marks.",
      },
    ],
  },
  {
    slug: "compress-image",
    name: "Compress Image",
    shortDesc: "Reduce PNG, JPG and WebP image file sizes with quality and max width controls.",
    category: "image",
    keywords: ["compress image", "image compressor", "reduce image size", "optimize image", "compress photo"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Minimize2",
    preview: { kind: "before-after", from: "4.2 MB PNG", to: "680 KB WebP" },
    seoTitle: "Compress Image Online — JPG, PNG, WebP",
    seoDescription: "Compress PNG, JPG and WebP images in your browser. Pick output format, quality and maximum width, compare before and after sizes and download smaller images.",
    intro: "Shrink photos, screenshots and web graphics for faster uploads and smaller storage. Batch-compress images with adjustable quality, optional resizing and a choice of WebP, JPG, PNG or keeping the original format.",
    howTo: [
      "Drop one or more PNG, JPG or WebP images.",
      "Pick the output format, quality and optional max width.",
      "Click Compress with settings and review the size savings.",
      "Download images individually or use Download all.",
    ],
    related: ["compress-jpg", "compress-png", "resize-image", "image-converter", "image-compressor"],
    faqs: [
      {
        question: "Which format gives the smallest file?",
        answer: "WebP usually produces the smallest file at similar visual quality for photos and screenshots. Use PNG only when you need lossless output.",
      },
      {
        question: "Does compression remove metadata?",
        answer: "Yes. Re-encoding through the canvas removes EXIF data, GPS coordinates and other embedded metadata along with the size reduction.",
      },
      {
        question: "Can I compress many images at once?",
        answer: "Yes. Drop a batch and each file is processed in turn, with per-file size comparisons and one Download all button.",
      },
    ],
  },
  {
    slug: "compress-jpg",
    name: "Compress JPG",
    shortDesc: "Compress JPG and JPEG photos while keeping them as JPG files with quality control.",
    category: "image",
    keywords: ["compress jpg", "compress jpeg", "reduce jpg size", "jpg compressor", "shrink jpg"],
    acceptedExtensions: [".jpg", ".jpeg"],
    acceptedMimeTypes: ["image/jpeg"],
    span: "sm",
    iconName: "Minimize2",
    preview: { kind: "before-after", from: "2.8 MB JPG", to: "520 KB JPG" },
    seoTitle: "Compress JPG Online — Reduce JPG Size Free",
    seoDescription: "Compress JPG and JPEG photos in your browser. Adjust quality and maximum width to cut file size while keeping JPG format, see the savings and download results.",
    intro: "Make JPG photos easier to email, upload or attach to forms. Choose a quality level and optional max width, and the tool re-encodes each image as JPG with a clear before-and-after size comparison.",
    howTo: [
      "Drop one or more JPG or JPEG images.",
      "Set the quality slider and optional maximum width.",
      "Click Compress with settings to process them.",
      "Download each compressed JPG or all of them together.",
    ],
    related: ["compress-image", "compress-png", "jpg-to-webp", "resize-image", "image-compressor"],
    faqs: [
      {
        question: "What quality setting should I use?",
        answer: "60% to 80% often cuts file size by half or more with little visible difference on screen. Use 85% or higher for photos that will be printed.",
      },
      {
        question: "Does it change the image dimensions?",
        answer: "Only if you enter a maximum width smaller than the original. Leave the field empty to keep the original pixel dimensions.",
      },
      {
        question: "Are my photos uploaded?",
        answer: "No. Compression happens entirely in your browser via canvas encoding.",
      },
    ],
  },
  {
    slug: "compress-png",
    name: "Compress PNG",
    shortDesc: "Re-encode PNG images in your browser and optionally resize them to reduce file size.",
    category: "image",
    keywords: ["compress png", "reduce png size", "png compressor", "optimize png", "shrink png"],
    acceptedExtensions: [".png"],
    acceptedMimeTypes: ["image/png"],
    span: "sm",
    iconName: "Minimize2",
    preview: { kind: "before-after", from: "3.1 MB PNG", to: "1.4 MB PNG" },
    seoTitle: "Compress PNG Online — Reduce PNG Size Free",
    seoDescription: "Compress PNG files locally by re-encoding and optionally limiting width. See the original and new file size, keep transparency and download smaller PNG images.",
    intro: "Reduce PNG screenshots, icons and diagrams without installing software. The tool re-encodes each PNG and lets you set a maximum width when images are much larger than needed, while keeping transparency intact.",
    howTo: [
      "Drop one or more PNG files.",
      "Optionally enter a maximum width to downscale large images.",
      "Click Compress with settings to re-encode them.",
      "Download the smaller PNG files individually or together.",
    ],
    related: ["compress-image", "compress-jpg", "png-to-webp", "resize-image", "image-compressor"],
    faqs: [
      {
        question: "Why is my PNG sometimes larger after compression?",
        answer: "PNG is lossless, so canvas re-encoding depends on the encoder and image content. If a file grows, lower the maximum width or convert to WebP for much smaller photos.",
      },
      {
        question: "Is transparency preserved?",
        answer: "Yes. PNG alpha transparency is kept through the re-encode process.",
      },
      {
        question: "Does re-encoding remove metadata?",
        answer: "Yes. Canvas-encoded files drop text chunks, colour profiles and other ancillary metadata.",
      },
    ],
  },
  {
    slug: "resize-image",
    name: "Resize Image",
    shortDesc: "Resize PNG, JPG and WebP images to exact dimensions or a percentage with aspect lock.",
    category: "image",
    keywords: ["resize image", "image resizer", "change image size", "scale image", "photo resizer"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "md",
    iconName: "Scaling",
    preview: { kind: "before-after", from: "4032 × 3024 px", to: "1600 × 1200 px" },
    seoTitle: "Resize Image Online — Free Pixel Resizer",
    seoDescription: "Resize PNG, JPG and WebP images to exact pixel width and height or by percentage. Lock the aspect ratio, pick an output format and download the resized image.",
    intro: "Scale photos and graphics for websites, social profiles or email attachments. Enter exact dimensions or use percentage presets, lock the aspect ratio to avoid stretching, and export as PNG, JPG or WebP.",
    howTo: [
      "Drop a PNG, JPG or WebP image.",
      "Enter a new width or height, or pick a percentage preset.",
      "Choose the output format and quality.",
      "Apply and download the resized image.",
    ],
    related: ["crop-image", "compress-image", "aspect-ratio-calculator", "image-resizer", "rotate-image"],
    faqs: [
      {
        question: "Does resizing up make an image sharper?",
        answer: "No. Enlarging interpolates existing pixels and cannot add real detail. For best quality start from the highest-resolution source you have.",
      },
      {
        question: "How does aspect lock work?",
        answer: "When enabled, changing the width automatically updates the height (and vice versa) using the original image ratio so the picture is not distorted.",
      },
      {
        question: "Can I export to a different format?",
        answer: "Yes. Choose PNG, JPG or WebP before applying. JPG uses the selected background colour for transparent areas.",
      },
    ],
  },
  {
    slug: "crop-image",
    name: "Crop Image",
    shortDesc: "Crop images with drag handles or fixed aspect ratios and download the trimmed result.",
    category: "image",
    keywords: ["crop image", "image cropper", "crop photo", "trim image", "aspect ratio crop"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "sm",
    iconName: "Crop",
    preview: { kind: "before-after", from: "1920 × 1080 px", to: "1080 × 1080 px" },
    seoTitle: "Crop Image Online — Free Photo Cropper",
    seoDescription: "Crop PNG, JPG or WebP images with a visual box and optional 1:1, 4:3, 16:9 or 3:2 aspect locks. Pick an output format and download the cropped image locally.",
    intro: "Remove distracting edges or frame a photo for a profile picture, thumbnail or banner. Drag the crop box or resize from any corner, lock a common aspect ratio, and export the selected region in your preferred format.",
    howTo: [
      "Drop the image you want to crop.",
      "Drag the crop area or pick an aspect ratio preset.",
      "Choose output format and quality.",
      "Apply and download the cropped image.",
    ],
    related: ["resize-image", "rotate-image", "aspect-ratio-calculator", "compress-image", "image-cropper"],
    faqs: [
      {
        question: "Which aspect ratios are available?",
        answer: "The cropper offers freeform selection plus 1:1 square, 4:3, 16:9 widescreen and 3:2 photo ratios.",
      },
      {
        question: "Can I move the crop area after drawing it?",
        answer: "Yes. Drag inside the crop rectangle to move it, or drag any corner handle to resize it while keeping it inside the image.",
      },
      {
        question: "Is cropping destructive?",
        answer: "No. The original file is not changed; the cropped result is downloaded as a new file.",
      },
    ],
  },
  {
    slug: "rotate-image",
    name: "Rotate Image",
    shortDesc: "Rotate photos left or right by 90 degrees or turn them upside down by 180 degrees.",
    category: "image",
    keywords: ["rotate image", "rotate photo", "turn image", "rotate picture online", "rotate 90 degrees"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "sm",
    iconName: "RotateCw",
    preview: { kind: "equation", lines: ["Rotate left or right", "90° · 180° · 270°"] },
    seoTitle: "Rotate Image Online — 90°, 180°, 270°",
    seoDescription: "Rotate an image 90 degrees left or right, or turn it upside down. Preview live, pick PNG, JPG or WebP output and download the rotated photo from your browser.",
    intro: "Fix sideways phone photos or reorient graphics in one click. Rotate left, rotate right or flip upside down with a live preview, then export as PNG, JPG or WebP with adjustable quality.",
    howTo: [
      "Drop the image you want to rotate.",
      "Use Rotate left, Rotate right or the 180° button.",
      "Pick the output format and quality.",
      "Apply and download the rotated image.",
    ],
    related: ["flip-image", "crop-image", "resize-image", "rotate-pdf", "compress-image"],
    faqs: [
      {
        question: "Does rotation lose quality?",
        answer: "Rotating by 90 or 180 degrees redraws pixels without blur, but choosing JPG recompresses them. Select PNG to keep the output lossless.",
      },
      {
        question: "What happens to portrait images after rotation?",
        answer: "Width and height swap automatically, so a portrait photo becomes landscape and vice versa.",
      },
      {
        question: "Are my images uploaded anywhere?",
        answer: "No. Rotation and export happen locally using the browser canvas.",
      },
    ],
  },
  {
    slug: "flip-image",
    name: "Flip Image",
    shortDesc: "Mirror images horizontally, vertically or both with a live preview and format options.",
    category: "image",
    keywords: ["flip image", "mirror image", "flip horizontal", "flip vertical", "reverse image"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    span: "sm",
    iconName: "RotateCw",
    preview: { kind: "snippet", lines: ["Flip horizontal", "Flip vertical"] },
    seoTitle: "Flip Image Online — Mirror Horizontal/Vertical",
    seoDescription: "Flip an image horizontally or vertically to mirror it. Preview changes live, choose PNG, JPG or WebP output and download the flipped file locally.",
    intro: "Mirror selfies, fix text on scanned pages or create symmetrical artwork. Toggle horizontal and vertical flips independently, preview the result instantly and export it in PNG, JPG or WebP.",
    howTo: [
      "Drop the image you want to mirror.",
      "Click Flip horizontal, Flip vertical or both.",
      "Choose the output format and quality.",
      "Apply and download the flipped image.",
    ],
    related: ["rotate-image", "crop-image", "resize-image", "compress-image", "rotate-flip-image"],
    faqs: [
      {
        question: "What does horizontal flip do?",
        answer: "It mirrors the image left to right, like looking at it in a mirror. Text and faces appear reversed.",
      },
      {
        question: "Can I flip both directions at once?",
        answer: "Yes. Enable both Flip horizontal and Flip vertical to rotate the image 180 degrees by reflection.",
      },
      {
        question: "Does flipping keep transparency?",
        answer: "Yes. Transparency is preserved when exporting to PNG or WebP. JPG flattens transparent areas onto your chosen background colour.",
      },
    ],
  },
  {
    slug: "webp-to-jpg",
    name: "WebP to JPG",
    shortDesc: "Convert WebP images to JPG for compatibility with older apps and devices.",
    category: "image",
    keywords: ["webp to jpg", "convert webp to jpg", "webp to jpeg", "webp converter", "convert webp"],
    acceptedExtensions: [".webp"],
    acceptedMimeTypes: ["image/webp"],
    span: "sm",
    iconName: "Images",
    preview: { kind: "before-after", from: "banner.webp", to: "banner.jpg" },
    seoTitle: "WebP to JPG Converter Online, Free",
    seoDescription: "Convert WebP images to JPG for older apps and devices. Choose JPG quality and a background colour for transparency, then download converted images locally.",
    intro: "Convert downloaded WebP graphics into widely supported JPG files. Adjust JPG quality, choose a background colour for transparent areas and batch-convert images directly in your browser.",
    howTo: [
      "Drop one or more WebP files.",
      "Set JPG quality and choose a transparency background.",
      "Click Apply & re-convert to process them.",
      "Download each JPG or use Download all.",
    ],
    related: ["jpg-to-webp", "png-to-webp", "compress-jpg", "image-converter", "png-to-jpg"],
    faqs: [
      {
        question: "Will transparency be kept?",
        answer: "JPG does not support transparency, so transparent pixels are filled with the background colour you select, white by default.",
      },
      {
        question: "Can I convert multiple WebP files?",
        answer: "Yes. Batch upload is supported, and each file gets its own download button plus a Download all option.",
      },
      {
        question: "Does conversion upload my images?",
        answer: "No. WebP files are decoded and encoded in your browser only.",
      },
    ],
  },
  {
    slug: "jpg-to-webp",
    name: "JPG to WebP",
    shortDesc: "Convert JPG photos to modern WebP images that are typically smaller at the same quality.",
    category: "image",
    keywords: ["jpg to webp", "jpeg to webp", "convert jpg to webp", "webp converter", "convert jpg"],
    acceptedExtensions: [".jpg", ".jpeg"],
    acceptedMimeTypes: ["image/jpeg"],
    span: "sm",
    iconName: "Images",
    preview: { kind: "before-after", from: "hero.jpg", to: "hero.webp" },
    seoTitle: "JPG to WebP Converter Online, Free",
    seoDescription: "Convert JPG or JPEG images to WebP in your browser. Choose quality, compare original and converted sizes and batch-download smaller web-ready images.",
    intro: "Prepare photos for faster websites by converting JPG files to WebP. Pick the quality level, inspect how much smaller each file becomes and download the WebP output without sending anything to a server.",
    howTo: [
      "Drop one or more JPG or JPEG photos.",
      "Adjust WebP quality as needed.",
      "Click Apply & re-convert to encode the images.",
      "Download the WebP files individually or all together.",
    ],
    related: ["webp-to-jpg", "png-to-webp", "compress-image", "compress-jpg", "image-converter"],
    faqs: [
      {
        question: "Is WebP supported in all browsers?",
        answer: "Yes. Modern Chrome, Firefox, Safari and Edge all support WebP. Very old software may not, so keep a JPG fallback if you target legacy systems.",
      },
      {
        question: "How much smaller is WebP?",
        answer: "Savings depend on the photo, but WebP often reduces JPG size by 25% to 50% at similar visual quality, especially around 75% to 85% quality.",
      },
      {
        question: "Does conversion strip metadata?",
        answer: "Yes. Re-encoding removes EXIF data such as camera details and GPS location.",
      },
    ],
  },
  {
    slug: "png-to-webp",
    name: "PNG to WebP",
    shortDesc: "Convert PNG images and screenshots to WebP while preserving transparency.",
    category: "image",
    keywords: ["png to webp", "convert png to webp", "png converter", "webp converter", "optimize png webp"],
    acceptedExtensions: [".png"],
    acceptedMimeTypes: ["image/png"],
    span: "sm",
    iconName: "Images",
    preview: { kind: "before-after", from: "logo.png", to: "logo.webp" },
    seoTitle: "PNG to WebP Converter Online, Free",
    seoDescription: "Convert PNG images to WebP with transparency preserved. Choose WebP quality, see size savings for each file and download one or many converted images locally.",
    intro: "Turn heavy PNG graphics, icons and screenshots into compact WebP files for the web. Transparency is preserved, quality is adjustable and every conversion runs locally with a clear size comparison.",
    howTo: [
      "Drop one or more PNG images.",
      "Choose the WebP quality level.",
      "Click Apply & re-convert to encode them.",
      "Download each WebP file or download all.",
    ],
    related: ["webp-to-jpg", "jpg-to-webp", "compress-png", "image-converter", "png-to-pdf"],
    faqs: [
      {
        question: "Is transparency preserved in WebP?",
        answer: "Yes. WebP supports full alpha transparency, so transparent PNG backgrounds remain transparent.",
      },
      {
        question: "Can WebP replace PNG for icons and logos?",
        answer: "Often yes. WebP usually produces smaller files at comparable quality, though SVG remains better for resolution-independent vector logos.",
      },
      {
        question: "Is quality adjustable?",
        answer: "Yes. Use the quality slider to balance sharpness against file size. Higher values keep more detail with larger files.",
      },
    ],
  },
  {
    slug: "heic-to-jpg",
    name: "HEIC to JPG",
    shortDesc: "Convert iPhone HEIC or HEIF photos to JPG images in your browser with quality control.",
    category: "image",
    keywords: ["heic to jpg", "heif to jpg", "iphone photo converter", "convert heic", "heic to jpeg"],
    acceptedExtensions: [".heic", ".heif"],
    acceptedMimeTypes: ["image/heic", "image/heif"],
    span: "sm",
    iconName: "Images",
    preview: { kind: "before-after", from: "IMG_2048.heic", to: "IMG_2048.jpg" },
    seoTitle: "HEIC to JPG Converter Online, Free",
    seoDescription: "Convert iPhone HEIC or HEIF photos to JPG in your browser. Choose JPG quality, batch-convert files, preview results and download images without any uploads.",
    intro: "Make iPhone photos open on Windows, Android and older apps by converting HEIC or HEIF files to standard JPG. Decoding uses a bundled WebAssembly decoder, so photos stay on your device while converting in batches.",
    howTo: [
      "Drop one or more HEIC or HEIF files from your iPhone or iPad.",
      "Set the JPG quality slider if needed.",
      "Wait while each photo is decoded and converted in your browser.",
      "Download each JPG or use Download all.",
    ],
    related: ["webp-to-jpg", "compress-jpg", "resize-image", "image-converter", "png-to-jpg"],
    faqs: [
      {
        question: "Why does my iPhone photo use HEIC?",
        answer: "Apple devices default to HEIC/HEIF because it stores high-quality photos in roughly half the space of JPG. Many non-Apple apps cannot open HEIC, so converting to JPG improves compatibility.",
      },
      {
        question: "Are Live Photos or burst images supported?",
        answer: "The converter exports the primary still image as JPG. Live Photo video and burst sequences are not preserved.",
      },
      {
        question: "Is any file uploaded to decode HEIC?",
        answer: "No. The HEIC decoder runs as bundled WebAssembly inside your browser tab, so nothing leaves your device.",
      },
    ],
  },
];

assertValidToolSlugs(TOOLS.map((tool) => tool.slug));

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
