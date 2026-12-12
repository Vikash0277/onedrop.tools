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
    | "Wand2";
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
    slug: "png-to-jpg",
    name: "PNG to JPG Converter",
    shortDesc: "Convert PNG images to JPG with quality control, transparency flattening, and batch export.",
    category: "image",
    keywords: ["png to jpg", "png to jpeg", "convert png", "transparent png", "image converter", "jpg"],
    acceptedExtensions: [".png"],
    acceptedMimeTypes: ["image/png"],
    span: "md",
    iconName: "ImageDown",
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
