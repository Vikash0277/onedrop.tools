# TOOLS-SEO.md — Tool names, slugs and SEO rules

Read this file before adding or renaming any tool. It is the source of truth for tool names, URLs and search targeting. It works together with `AGENTS.md`.

`{SITE}` = the site name (set in one place, `src/config/site.ts`). Never hard-code it.

---

## 1. Naming rules (mandatory)

1. **Name a tool by what people type into Google.** The slug and H1 are the plain search phrase: `merge-pdf`, `compress-image`, `gst-calculator`. No invented, cute or branded names.
2. **Original names, copy and UI.** We use generic search terms, but we never copy a competitor's tool list order, tool names, descriptions, icons, layouts or wording. Write your own copy for every tool.
3. **One tool = one URL = one search intent.** Canonical route: `/{slug}`. The legacy path `/tools/{slug}` must return a **301 permanent redirect** to `/{slug}`. Slug is lowercase, hyphenated, English, no stop words unless they are part of the phrase people search (`jpg-to-pdf`, `compress-pdf-to-100kb`).
4. **Format `X-to-Y` for converters.** Keep the order people search (`jpg-to-png`, not `png-from-jpg`).
5. **Never rename a live slug.** If it must change, add a 301 redirect in `next.config` and keep the old slug in `redirects`.
6. **No duplicates.** Before adding, search `src/config/tools.ts` for the slug and its near-synonyms (`compress-jpg` vs `jpg-compressor`). Pick the highest-volume phrase and put the other in `aliases`.
7. **Every tool must run fully in the browser.** No upload, no account, no server calls. A tool that needs a server or network data is not allowed (see "Not allowed").
8. **Never collide with a reserved route.** Slugs must not match the reserved list in `src/config/slugRules.ts` (for example `tools`, `favorites`, `recent`, `api`). The pre-build slug check fails on duplicates or reserved collisions.

### 1.1 Naming a tool that is NOT in the catalog

An agent never invents a name. Follow these steps in order:

1. **Find the search phrase.** Write the 2–3 phrases a person would type to find this tool, for example "convert csv to excel", "csv to xlsx". Do not use feature words ("advanced", "pro", "smart") or brand words.
2. **Pick the main one.** Choose the shortest, most common phrase. If unsure, check the autocomplete suggestions on Google (search the phrase and read the suggestions) and use the one that appears first.
3. **Build the slug from the pattern:**
   - Converter: `{from}-to-{to}` (`csv-to-xlsx`)
   - Action on a file type: `{verb}-{noun}` (`rotate-pdf`, `compress-image`)
   - Calculator: `{thing}-calculator` (`gst-calculator`)
   - Generator: `{thing}-generator` (`invoice-generator`)
   - Checker or validator: `{thing}-checker` or `{thing}-validator`
   - Formatter or minifier: `{language}-formatter`, `{language}-minifier`
   - Viewer or reference: `{thing}-viewer`, `{thing}-reference`
   - Slug is lowercase, hyphenated, English, no extra words.
4. **Make the H1** the same phrase in Title Case, using the pattern above (`CSV to XLSX`).
5. **Check for duplicates.** Search `src/config/tools.ts` and this catalog for the slug and for near-synonyms. If one exists, do not create a new tool. Add your phrase to its `aliases` instead.
6. **Add it to this catalog first** (right category, with phase), then to `src/config/tools.ts` with `keyword` and `aliases`. A tool that is in the registry but not in this file is a mistake.
7. **If you cannot find a clear search phrase, do not build the tool.** Ask the owner. Do not guess a name.

## 2. Per-tool SEO requirements

Every tool page needs all of these. A tool without them is not done.

| Element | Rule |
|---|---|
| `<title>` | `{H1} Online, Free, No Upload \| {SITE}` — max 60 chars. Drop "Online" or "Free" if over the limit. |
| Meta description | 140–160 chars. Say what it does, that it is free and runs in the browser. Unique per tool. |
| H1 | Exactly the H1 from the catalog below. One per page. |
| Intro | 1–2 original sentences under the H1 that include the primary keyword. |
| How to use | 3–5 numbered steps (real text, not an image). |
| FAQ | 3–5 questions, rendered as real HTML and as `FAQPage` JSON-LD. |
| Schema | `WebApplication` JSON-LD (free, browser, no sign-up) + `BreadcrumbList`. |
| Related tools | 4–6 internal links to tools in the same category or the next step in the workflow. |
| Canonical | Self-referencing canonical URL at `https://tooldrop.online/{slug}`. |
| Rendering | The page text (title, intro, steps, FAQ) must be in the pre-rendered HTML, not injected by client JS. |
| Sitemap | Every tool is in `sitemap.xml` (split into chunks of 500 URLs when the catalog grows). |

Registry fields every tool needs in `src/config/tools.ts`:

```ts
{
  slug: "merge-pdf",              // canonical route: /merge-pdf (from this catalog)
  title: "Merge PDF",             // H1
  category: "pdf",                // one of the category ids below
  keyword: "merge pdf",           // primary search keyword
  aliases: ["combine pdf", "join pdf files"], // secondary keywords for search + copy
  phase: 1,                       // 1, 2 or 3 (see section 3)
  description: "…",               // meta description, original copy
  load: () => import("@/tools/pdf/merge-pdf"), // lazy import, one chunk per tool
}

The legacy path `/tools/{slug}` must 301 redirect to `/{slug}` and must never be
used in canonical tags, sitemap entries, internal links, JSON-LD or Open Graph URLs.
Slugs must be unique, lowercase, hyphenated, and must not appear in the reserved
slug list in `src/config/slugRules.ts`. `npm run build` fails on a collision.
```

## 3. Phases and architecture

- **Phase 1**: high search volume, simple, light bundle. Ship first.
- **Phase 2**: medium volume or heavier logic.
- **Phase 3**: needs a large library or WASM (video, OCR, ML). Lazy load only, never in the shared bundle, and show a size warning before loading.

Architecture rules so the catalog can grow past 500 tools:

1. **One lazy chunk per tool** (`load: () => import(...)`). Never import tool code from the registry, layout or homepage.
2. **Registry is data only** (slug, title, keyword, category, phase). The homepage, search and sitemap read this, not tool code.
3. **Heavy libraries load on demand** inside the tool (`pdf-lib`, `ffmpeg.wasm`, `tesseract.js`). Cache them for offline use with the service worker.
4. **Use `generateStaticParams`** for `/[slug]` so every tool is a static HTML page. `/tools/[slug]` is only a 301 redirect route to `/[slug]`.
5. **Programmatic variants** (section 5) share one component, so 40 size or unit pages cost one component each, not 40.
6. **Build in batches by category.** Do not add more than ~25 tools in one change. Run `next build` and check route count and build time after each batch.

## 4. Catalog

Format: `slug` — H1 — phase. Statuses: ✅ = already in the registry (check `src/config/tools.ts`; do not duplicate).

### 4.1 PDF (`pdf`)

| Slug | H1 | P |
|---|---|---|
| `merge-pdf` ✅ | Merge PDF | 1 |
| `split-pdf` ✅ | Split PDF | 1 |
| `compress-pdf` ✅ | Compress PDF | 1 |
| `rotate-pdf` ✅ | Rotate PDF | 1 |
| `delete-pdf-pages` ✅ | Delete PDF Pages | 1 |
| `extract-pdf-pages` ✅ | Extract Pages from PDF | 1 |
| `reorder-pdf-pages` ✅ | Reorder PDF Pages | 1 |
| `jpg-to-pdf` ✅ | JPG to PDF | 1 |
| `png-to-pdf` ✅ | PNG to PDF | 1 |
| `image-to-pdf` ✅ | Image to PDF | 1 |
| `text-to-pdf` ✅ | Text to PDF | 1 |
| `pdf-to-jpg` ✅ | PDF to JPG | 1 |
| `pdf-to-png` ✅ | PDF to PNG | 1 |
| `add-page-numbers-to-pdf` ✅ | Add Page Numbers to PDF | 1 |
| `add-watermark-to-pdf` ✅ | Add Watermark to PDF | 1 |
| `sign-pdf` ✅ | Sign PDF | 2 |
| `crop-pdf` ✅ | Crop PDF | 2 |
| `resize-pdf-pages` ✅ | Resize PDF Pages | 2 |
| `pdf-to-text` ✅ | PDF to Text | 2 |
| `pdf-to-grayscale` ✅ | Convert PDF to Grayscale | 2 |
| `flatten-pdf` ✅ | Flatten PDF | 2 |
| `edit-pdf-metadata` ✅ | Edit PDF Metadata | 2 |
| `remove-pdf-metadata` ✅ | Remove PDF Metadata | 2 |
| `extract-images-from-pdf` ✅ | Extract Images from PDF | 2 |
| `combine-pdf-pages-on-one-sheet` ✅ | Combine PDF Pages on One Sheet | 2 |
| `protect-pdf-with-password` ✅ | Protect PDF with Password | 2 |
| `unlock-pdf` ✅ | Unlock PDF | 2 |
| `repair-pdf` ✅ | Repair PDF | 3 |
| `compare-pdfs` ✅ | Compare PDFs | 3 |
| `ocr-pdf` ✅ | OCR PDF (Make PDF Searchable) | 3 |
| `html-to-pdf` ✅ | HTML to PDF | 3 |

| `markdown-to-pdf` ✅ | Markdown to PDF | 35 |
### 4.2 Image (`image`)

| Slug | H1 | P |
|---|---|---|
| `compress-image` ✅ | Compress Image | 1 |
| `compress-jpg` ✅ | Compress JPG | 1 |
| `compress-png` ✅ | Compress PNG | 1 |
| `resize-image` ✅ | Resize Image | 1 |
| `crop-image` ✅ | Crop Image | 1 |
| `rotate-image` ✅ | Rotate Image | 1 |
| `flip-image` ✅ | Flip Image | 1 |
| `jpg-to-png` ✅ | JPG to PNG | 1 |
| `png-to-jpg` ✅ | PNG to JPG | 1 |
| `webp-to-jpg` ✅ | WebP to JPG | 1 |
| `webp-to-png` ✅ | WebP to PNG | 1 |
| `jpg-to-webp` ✅ | JPG to WebP | 1 |
| `png-to-webp` ✅ | PNG to WebP | 1 |
| `heic-to-jpg` ✅ | HEIC to JPG | 1 |
| `heic-to-png` ✅ | HEIC to PNG | 2 |
| `avif-to-jpg` ✅ | AVIF to JPG | 2 |
| `jpg-to-avif` ✅ | JPG to AVIF | 2 |
| `svg-to-png` ✅ | SVG to PNG | 1 |
| `image-to-base64` ✅ | Image to Base64 | 1 |
| `base64-to-image` ✅ | Base64 to Image | 1 |
| `passport-photo-maker` ✅ | Passport Photo Maker | 1 |
| `add-text-to-image` ✅ | Add Text to Image | 1 |
| `add-watermark-to-image` ✅ | Add Watermark to Image | 1 |
| `blur-image` ✅ | Blur Image | 2 |
| `pixelate-image` ✅ | Pixelate Image | 2 |
| `image-to-grayscale` ✅ | Convert Image to Grayscale | 2 |
| `invert-image-colors` ✅ | Invert Image Colors | 2 |
| `round-image-corners` ✅ | Round Image Corners | 2 |
| `add-border-to-image` ✅ | Add Border to Image | 2 |
| `image-color-picker` ✅ | Image Color Picker | 1 |
| `extract-colors-from-image` ✅ | Extract Colors from Image | 2 |
| `exif-viewer` ✅ | EXIF Data Viewer | 2 |
| `remove-exif-data` ✅ | Remove EXIF Data | 1 |
| `photo-collage-maker` ✅ | Photo Collage Maker | 2 |
| `meme-generator` ✅ | Meme Generator | 2 |
| `gif-maker` ✅ | GIF Maker | 2 |
| `split-gif-frames` ✅ | Split GIF into Frames | 2 |
| `image-to-ascii-art` ✅ | Image to ASCII Art | 2 |
| `social-media-image-resizer` ✅ | Social Media Image Resizer | 2 |
| `favicon-generator` ✅ | Favicon Generator | 1 |
| `ico-converter` ✅ | Image to ICO Converter | 2 |
| `remove-background` ✅ | Remove Image Background | 3 |
| `image-upscaler` ✅ | Image Upscaler | 3 |
| `avif-to-bmp` ✅ | AVIF to BMP Converter | 2 |
| `avif-to-gif` ✅ | AVIF to GIF Converter | 2 |
| `avif-to-ico` ✅ | AVIF to ICO Converter | 2 |
| `avif-to-png` ✅ | AVIF to PNG Converter | 2 |
| `avif-to-tiff` ✅ | AVIF to TIFF Converter | 2 |
| `avif-to-webp` ✅ | AVIF to WebP Converter | 2 |
| `bmp-to-avif` ✅ | BMP to AVIF Converter | 2 |
| `bmp-to-gif` ✅ | BMP to GIF Converter | 2 |
| `bmp-to-ico` ✅ | BMP to ICO Converter | 2 |
| `bmp-to-jpg` ✅ | BMP to JPG Converter | 2 |
| `bmp-to-png` ✅ | BMP to PNG Converter | 2 |
| `bmp-to-tiff` ✅ | BMP to TIFF Converter | 2 |
| `bmp-to-webp` ✅ | BMP to WebP Converter | 2 |
| `gif-to-avif` ✅ | GIF to AVIF Converter | 2 |
| `gif-to-bmp` ✅ | GIF to BMP Converter | 2 |
| `gif-to-ico` ✅ | GIF to ICO Converter | 2 |
| `gif-to-jpg` ✅ | GIF to JPG Converter | 2 |
| `gif-to-png` ✅ | GIF to PNG Converter | 2 |
| `gif-to-tiff` ✅ | GIF to TIFF Converter | 2 |
| `gif-to-webp` ✅ | GIF to WebP Converter | 2 |
| `heic-to-avif` ✅ | HEIC to AVIF Converter | 2 |
| `heic-to-bmp` ✅ | HEIC to BMP Converter | 2 |
| `heic-to-gif` ✅ | HEIC to GIF Converter | 2 |
| `heic-to-ico` ✅ | HEIC to ICO Converter | 2 |
| `heic-to-tiff` ✅ | HEIC to TIFF Converter | 2 |
| `heic-to-webp` ✅ | HEIC to WebP Converter | 2 |
| `jpg-to-bmp` ✅ | JPG to BMP Converter | 2 |
| `jpg-to-gif` ✅ | JPG to GIF Converter | 2 |
| `jpg-to-ico` ✅ | JPG to ICO Converter | 2 |
| `jpg-to-tiff` ✅ | JPG to TIFF Converter | 2 |
| `png-to-avif` ✅ | PNG to AVIF Converter | 2 |
| `png-to-bmp` ✅ | PNG to BMP Converter | 2 |
| `png-to-gif` ✅ | PNG to GIF Converter | 2 |
| `png-to-ico` ✅ | PNG to ICO Converter | 2 |
| `amazon-product-image-resizer` ✅ | Amazon Product Image Resizer | 1 |
| `discord-avatar-resizer` ✅ | Discord Avatar Resizer | 1 |
| `etsy-listing-image-resizer` ✅ | Etsy Listing Image Resizer | 1 |
| `facebook-cover-photo-resizer` ✅ | Facebook Cover Photo Resizer | 1 |
| `facebook-post-size-resizer` ✅ | Facebook Post Size Resizer | 1 |
| `flipkart-product-image-resizer` ✅ | Flipkart Product Image Resizer | 1 |
| `google-business-photo-resizer` ✅ | Google Business Photo Resizer | 1 |
| `instagram-post-size-resizer` ✅ | Instagram Post Size Resizer | 1 |
| `instagram-reel-cover-resizer` ✅ | Instagram Reel Cover Resizer | 1 |
| `instagram-story-size-resizer` ✅ | Instagram Story Size Resizer | 1 |
| `linkedin-banner-resizer` ✅ | Linkedin Banner Resizer | 1 |
| `linkedin-post-size-resizer` ✅ | Linkedin Post Size Resizer | 1 |
| `pinterest-pin-size-resizer` ✅ | Pinterest Pin Size Resizer | 1 |
| `compress-jpg-to-50kb` ✅ | Compress JPG to 50kb | 1 |
| `compress-jpg-to-200kb` ✅ | Compress JPG to 200kb | 1 |
| `compress-png-to-200kb` ✅ | Compress PNG to 200kb | 1 |
| `compress-gif` ✅ | Compress GIF | 1 |
| `compress-webp` ✅ | Compress WebP | 1 |
| `add-background-to-image` ✅ | Add Background to Image | 1 |
| `add-shadow-to-image` ✅ | Add Shadow to Image | 1 |
| `banner-maker` ✅ | Banner Maker | 2 |
| `black-and-white-photo` ✅ | Black and White Photo | 1 |
| `brightness-contrast-editor` ✅ | Brightness Contrast Editor | 1 |
| `change-image-dpi` ✅ | Change Image DPI | 1 |
| `circle-image-cropper` ✅ | Circle Image Cropper | 1 |
| `color-replace-in-image` ✅ | Color Replace in Image | 1 |
| `duotone-image-maker` ✅ | Duotone Image Maker | 1 |
| `image-aspect-ratio-changer` ✅ | Image Aspect Ratio Changer | 1 |
| `image-comparison-slider` ✅ | Image Comparison Slider | 2 |
| `image-cropper-by-ratio` ✅ | Image Cropper by Ratio | 1 |
| `image-dpi-checker` ✅ | Image DPI Checker | 1 |
| `image-flip-horizontal` ✅ | Image Flip Horizontal | 1 |
| `image-merger` ✅ | Image Merger | 2 |
| `image-sharpener` ✅ | Image Sharpener | 1 |
| `image-size-checker` ✅ | Image Size Checker | 1 |
| `image-splitter` ✅ | Image Splitter | 2 |
| `image-to-pixel-art` ✅ | Image to Pixel Art | 1 |
| `image-to-svg-tracer` ✅ | Image to SVG Tracer | 2 |
| `mirror-image` ✅ | Mirror Image | 1 |
| `photo-filter-editor` ✅ | Photo Filter Editor | 1 |
| `favicon-sizes-generator` ✅ | Favicon Sizes Generator | 1 |

| `png-to-tiff` ✅ | PNG to TIFF Converter | 2 |
| `profile-picture-maker` ✅ | Profile Picture Maker | 2 |
| `resume-photo-resizer` ✅ | Resume Photo Resizer | 2 |
| `reverse-gif` ✅ | Reverse GIF | 2 |
| `screenshot-beautifier` ✅ | Screenshot Beautifier | 2 |
| `sepia-filter` ✅ | Sepia Filter | 2 |
| `shopify-product-image-resizer` ✅ | Shopify Product Image Resizer | 2 |
| `snapchat-geofilter-resizer` ✅ | Snapchat Geofilter Resizer | 2 |
| `speed-up-gif` ✅ | Speed Up GIF | 2 |
| `svg-to-avif` ✅ | SVG to AVIF Converter | 2 |
| `svg-to-bmp` ✅ | SVG to BMP Converter | 2 |
| `svg-to-gif` ✅ | SVG to GIF Converter | 2 |
| `svg-to-ico` ✅ | SVG to ICO Converter | 2 |
| `svg-to-jpg` ✅ | SVG to JPG Converter | 2 |
| `svg-to-tiff` ✅ | SVG to TIFF Converter | 2 |
| `svg-to-webp` ✅ | SVG to WebP Converter | 2 |
| `telegram-sticker-resizer` ✅ | Telegram Sticker Resizer | 2 |
| `thumbnail-maker` ✅ | Thumbnail Maker | 2 |
| `tiff-to-avif` ✅ | TIFF to AVIF Converter | 2 |
| `tiff-to-bmp` ✅ | TIFF to BMP Converter | 2 |
| `tiff-to-gif` ✅ | TIFF to GIF Converter | 2 |
| `tiff-to-ico` ✅ | TIFF to ICO Converter | 2 |
| `tiff-to-jpg` ✅ | TIFF to JPG Converter | 2 |
| `tiff-to-png` ✅ | TIFF to PNG Converter | 2 |
| `tiff-to-webp` ✅ | TIFF to WebP Converter | 2 |
| `tiktok-cover-resizer` ✅ | TikTok Cover Resizer | 2 |
| `transparent-background-maker` ✅ | Transparent Background Maker | 2 |
| `twitch-banner-resizer` ✅ | Twitch Banner Resizer | 2 |
| `twitter-header-resizer` ✅ | Twitter Header Resizer | 2 |
| `twitter-post-size-resizer` ✅ | Twitter Post Size Resizer | 2 |
| `vignette-effect-editor` ✅ | Vignette Effect Editor | 2 |
| `visa-photo-resizer` ✅ | Visa Photo Resizer | 2 |
| `wallpaper-resizer` ✅ | Wallpaper Resizer | 2 |
| `webp-to-avif` ✅ | WebP to AVIF Converter | 2 |
| `webp-to-bmp` ✅ | WebP to BMP Converter | 2 |
| `webp-to-gif` ✅ | WebP to GIF Converter | 2 |
| `webp-to-ico` ✅ | WebP to ICO Converter | 2 |
| `webp-to-tiff` ✅ | WebP to TIFF Converter | 2 |
| `whatsapp-dp-resizer` ✅ | WhatsApp DP Resizer | 2 |
| `whatsapp-status-resizer` ✅ | WhatsApp Status Resizer | 2 |
| `youtube-banner-resizer` ✅ | YouTube Banner Resizer | 2 |
| `youtube-thumbnail-resizer` ✅ | YouTube Thumbnail Resizer | 2 |

### 4.3 Text (`text`)

| Slug | H1 | P |
|---|---|---|
| `word-counter` ✅ | Word Counter | 1 |
| `character-counter` ✅ | Character Counter | 1 |
| `sentence-counter` ✅ | Sentence Counter | 2 |
| `paragraph-counter` ✅ | Paragraph Counter | 2 |
| `case-converter` ✅ | Case Converter | 1 |
| `remove-duplicate-lines` ✅ | Remove Duplicate Lines | 1 |
| `sort-lines` ✅ | Sort Lines Alphabetically | 1 |
| `remove-extra-spaces` ✅ | Remove Extra Spaces | 1 |
| `remove-line-breaks` ✅ | Remove Line Breaks | 1 |
| `find-and-replace-text` ✅ | Find and Replace Text | 1 |
| `text-diff-checker` ✅ | Text Diff Checker | 1 |
| `lorem-ipsum-generator` ✅ | Lorem Ipsum Generator | 1 |
| `slug-generator` ✅ | Slug Generator | 1 |
| `reverse-text` ✅ | Reverse Text | 2 |
| `text-repeater` ✅ | Text Repeater | 2 |
| `upside-down-text` ✅ | Upside Down Text Generator | 2 |
| `fancy-text-generator` ✅ | Fancy Text Generator | 2 |
| `text-to-binary` ✅ | Text to Binary | 1 |
| `binary-to-text` ✅ | Binary to Text | 1 |
| `text-to-morse-code` ✅ | Text to Morse Code | 2 |
| `morse-code-translator` ✅ | Morse Code Translator | 2 |
| `rot13-encoder-decoder` ✅ | ROT13 Encoder / Decoder | 2 |
| `remove-accents` ✅ | Remove Accents from Text | 2 |
| `remove-emojis` ✅ | Remove Emojis from Text | 2 |
| `reading-time-calculator` ✅ | Reading Time Calculator | 1 |
| `readability-score-checker` ✅ | Readability Score Checker | 2 |
| `keyword-density-checker` ✅ | Keyword Density Checker | 2 |
| `text-to-list` ✅ | Text to List Converter | 2 |
| `list-randomizer` ✅ | List Randomizer | 2 |
| `random-word-generator` ✅ | Random Word Generator | 2 |
| `markdown-editor` ✅ | Markdown Editor | 1 |
| `markdown-to-html` ✅ | Markdown to HTML | 1 |
| `html-to-markdown` ✅ | HTML to Markdown | 2 |
| `text-to-handwriting` ✅ | Text to Handwriting | 2 |
| `text-to-speech` ✅ | Text to Speech | 2 |
| `speech-to-text` ✅ | Speech to Text | 3 |
| `line-counter` ✅ | Line Counter | 1 |
| `uppercase-converter` ✅ | Uppercase Converter | 1 |
| `lowercase-converter` ✅ | Lowercase Converter | 1 |
| `title-case-converter` ✅ | Title Case Converter | 1 |
| `sentence-case-converter` ✅ | Sentence Case Converter | 1 |
| `camel-case-converter` ✅ | Camel Case Converter | 1 |
| `snake-case-converter` ✅ | Snake Case Converter | 1 |
| `kebab-case-converter` ✅ | Kebab Case Converter | 1 |
| `add-line-numbers` ✅ | Add Line Numbers | 1 |
| `bold-text-generator` ✅ | Bold Text Generator | 1 |
| `italic-text-generator` ✅ | Italic Text Generator | 1 |
| `cursive-text-generator` ✅ | Cursive Text Generator | 1 |
| `gothic-text-generator` ✅ | Gothic Text Generator | 1 |
| `bubble-text-generator` ✅ | Bubble Text Generator | 1 |
| `strikethrough-text-generator` ✅ | Strikethrough Text Generator | 1 |
| `underline-text-generator` ✅ | Underline Text Generator | 1 |
| `small-text-generator` ✅ | Small Text Generator | 1 |
| `wide-text-generator` ✅ | Wide Text Generator | 1 |
| `text-to-hex` ✅ | Text to HEX | 1 |
| `hex-to-text` ✅ | HEX to Text | 1 |
| `text-to-octal` ✅ | Text to Octal | 1 |
| `text-to-ascii` ✅ | Text to ASCII | 1 |
| `ascii-to-text` ✅ | ASCII to Text | 1 |
| `atbash-cipher` ✅ | Atbash Cipher | 1 |
| `pig-latin-translator` ✅ | Pig Latin Translator | 1 |
| `glitch-text-generator` ✅ | Glitch Text Generator | 1 |
| `vaporwave-text-generator` ✅ | Vaporwave Text Generator | 1 |
| `remove-punctuation` ✅ | Remove Punctuation | 1 |
| `remove-numbers-from-text` ✅ | Remove Numbers from Text | 1 |
| `extract-emails-from-text` ✅ | Extract Emails from Text | 1 |
| `extract-urls-from-text` ✅ | Extract URLs from Text | 1 |
| `extract-numbers-from-text` ✅ | Extract Numbers from Text | 1 |
| `extract-hashtags` ✅ | Extract Hashtags | 1 |
| `word-frequency-counter` ✅ | Word Frequency Counter | 1 |
| `list-to-text` ✅ | List to Text | 1 |
| `random-sentence-generator` ✅ | Random Sentence Generator | 1 |
| `text-splitter` ✅ | Text Splitter | 1 |
| `text-joiner` ✅ | Text Joiner | 1 |
| `text-truncator` ✅ | Text Truncator | 1 |
| `text-padder` ✅ | Text Padder | 1 |
| `markdown-previewer` ✅ | Markdown Previewer | 1 |
| `text-to-emoji` ✅ | Text to Emoji | 1 |
| `emoji-picker` ✅ | Emoji Picker | 1 |
| `unicode-character-lookup` ✅ | Unicode Character Lookup | 1 |
| `unicode-to-text` ✅ | Unicode to Text | 1 |
| `zalgo-text-generator` ✅ | Zalgo Text Generator | 1 |
| `tweet-character-counter` ✅ | Tweet Character Counter | 1 |
| `bio-character-counter` ✅ | Bio Character Counter | 1 |
| `sms-character-counter` ✅ | SMS Character Counter | 1 |

| `hindi-to-english-numerals-converter` ✅ | Hindi to English Numerals Converter | 35 |
| `text-to-uppercase-hindi` ✅ | Text to Uppercase Hindi | 35 |
### 4.4 Developer (`developer`)

| Slug | H1 | P |
|---|---|---|
| `json-formatter` ✅ | JSON Formatter | 1 |
| `json-validator` ✅ | JSON Validator | 1 |
| `json-minifier` ✅ | JSON Minifier | 1 |
| `json-to-csv` ✅ | JSON to CSV | 1 |
| `csv-to-json` ✅ | CSV to JSON | 1 |
| `json-to-yaml` ✅ | JSON to YAML | 1 |
| `yaml-to-json` ✅ | YAML to JSON | 1 |
| `json-to-xml` ✅ | JSON to XML | 2 |
| `xml-to-json` ✅ | XML to JSON | 2 |
| `json-to-typescript` ✅ | JSON to TypeScript | 1 |
| `json-diff` ✅ | JSON Diff | 2 |
| `json-path-tester` ✅ | JSONPath Tester | 2 |
| `xml-formatter` ✅ | XML Formatter | 1 |
| `html-formatter` ✅ | HTML Formatter | 1 |
| `html-minifier` ✅ | HTML Minifier | 2 |
| `css-formatter` ✅ | CSS Formatter | 1 |
| `css-minifier` ✅ | CSS Minifier | 1 |
| `javascript-formatter` ✅ | JavaScript Formatter | 1 |
| `javascript-minifier` ✅ | JavaScript Minifier | 1 |
| `sql-formatter` ✅ | SQL Formatter | 1 |
| `regex-tester` ✅ | Regex Tester | 1 |
| `base64-encoder-decoder` ✅ | Base64 Encoder / Decoder | 1 |
| `url-encoder-decoder` ✅ | URL Encoder / Decoder | 1 |
| `html-entity-encoder-decoder` ✅ | HTML Entity Encoder / Decoder | 2 |
| `jwt-decoder` ✅ | JWT Decoder | 1 |
| `uuid-generator` ✅ | UUID Generator | 1 |
| `ulid-generator` ✅ | ULID Generator | 2 |
| `unix-timestamp-converter` ✅ | Unix Timestamp Converter | 1 |
| `cron-expression-generator` ✅ | Cron Expression Generator | 1 |
| `cron-expression-explainer` ✅ | Cron Expression Explainer | 2 |
| `diff-checker` ✅ | Diff Checker | 1 |
| `user-agent-parser` ✅ | User Agent Parser | 2 |
| `http-status-codes` ✅ | HTTP Status Codes Reference | 2 |
| `chmod-calculator` ✅ | Chmod Calculator | 2 |
| `gitignore-generator` ✅ | .gitignore Generator | 2 |
| `htaccess-generator` ✅ | .htaccess Generator | 3 |
| `curl-to-fetch` ✅ | cURL to Fetch Converter | 2 |
| `query-string-parser` ✅ | Query String Parser | 2 |
| `url-parser` ✅ | URL Parser | 2 |
| `markdown-table-generator` ✅ | Markdown Table Generator | 1 |
| `escape-unescape-json-string` ✅ | JSON Escape / Unescape | 2 |
| `number-base-converter` ✅ | Number Base Converter | 1 |
| `svg-optimizer` ✅ | SVG Optimizer | 2 |
| `px-to-rem-converter` ✅ | PX to REM Converter | 1 |
| `css-gradient-generator` ✅ | CSS Gradient Generator | 1 |
| `box-shadow-generator` ✅ | CSS Box Shadow Generator | 1 |
| `border-radius-generator` ✅ | CSS Border Radius Generator | 2 |
| `flexbox-generator` ✅ | CSS Flexbox Generator | 2 |
| `css-grid-generator` ✅ | CSS Grid Generator | 2 |
| `glassmorphism-generator` ✅ | Glassmorphism CSS Generator | 2 |
| `ascii-table-reference` ✅ | ASCII Table Reference | 3 |
| `basic-auth-generator` ✅ | Basic Auth Generator | 3 |
| `bitwise-calculator` ✅ | Bitwise Calculator | 3 |
| `color-blindness-simulator` ✅ | Color Blindness Simulator | 3 |
| `css-button-generator` ✅ | CSS Button Generator | 3 |
| `css-clamp-generator` ✅ | CSS Clamp Generator | 3 |
| `css-clip-path-generator` ✅ | CSS Clip Path Generator | 3 |
| `css-filter-generator` ✅ | CSS Filter Generator | 3 |
| `css-keyframes-generator` ✅ | CSS Keyframes Generator | 3 |
| `css-selector-tester` ✅ | CSS Selector Tester | 3 |
| `css-text-shadow-generator` ✅ | CSS Text Shadow Generator | 3 |
| `css-transform-generator` ✅ | CSS Transform Generator | 3 |
| `css-triangle-generator` ✅ | CSS Triangle Generator | 3 |
| `css-unit-converter` ✅ | CSS Unit Converter | 3 |

| `json-viewer` ✅ | JSON Viewer | 1 |
| `json-tree-viewer` ✅ | JSON Tree Viewer | 1 |
| `json-sort-keys` ✅ | JSON Sort Keys | 1 |
| `json-flatten` ✅ | JSON Flatten | 1 |
| `json-unflatten` ✅ | JSON Unflatten | 1 |
| `json-to-table` ✅ | JSON to Table | 1 |
| `json-schema-generator` ✅ | JSON Schema Generator | 1 |
| `json-to-toml` ✅ | JSON to TOML | 1 |
| `toml-to-json` ✅ | TOML to JSON | 1 |
| `ini-to-json` ✅ | INI to JSON | 1 |
| `env-to-json` ✅ | ENV to JSON | 1 |
| `properties-to-json` ✅ | Properties to JSON | 1 |
| `yaml-validator` ✅ | YAML Validator | 1 |
| `yaml-formatter` ✅ | YAML Formatter | 1 |
| `html-to-text` ✅ | HTML to Text | 1 |
| `html-to-jsx` ✅ | HTML to JSX | 1 |
| `html-table-generator` ✅ | HTML Table Generator | 1 |
| `base64url-encoder-decoder` ✅ | Base64URL Encoder / Decoder | 1 |
| `base58-encoder-decoder` ✅ | Base58 Encoder / Decoder | 1 |
| `hex-encoder-decoder` ✅ | Hex Encoder / Decoder | 1 |
| `utf8-encoder-decoder` ✅ | UTF-8 Encoder / Decoder | 1 |
| `sql-minifier` ✅ | SQL Minifier | 1 |
| `graphql-formatter` ✅ | GraphQL Formatter | 1 |
| `binary-to-decimal` ✅ | Binary to Decimal | 1 |
| `decimal-to-binary` ✅ | Decimal to Binary | 1 |
| `csv-split` ✅ | CSV Split | 2 |
| `csv-to-html-table` ✅ | CSV to HTML Table | 2 |
| `csv-to-markdown-table` ✅ | CSV to Markdown Table | 2 |
| `csv-to-yaml` ✅ | CSV to YAML | 2 |
| `csv-viewer` ✅ | CSV Viewer | 2 |
| `curl-to-python` ✅ | Curl to Python | 2 |
| `date-format-generator` ✅ | Date Format Generator | 2 |
| `decimal-to-hex` ✅ | Decimal to HEX | 2 |
| `epoch-converter` ✅ | Epoch Converter | 2 |
| `excel-to-json` ✅ | Excel to JSON | 2 |
| `fake-address-generator-india` ✅ | Fake Address Generator India | 2 |
| `fake-name-generator` ✅ | Fake Name Generator | 2 |
| `hex-to-decimal` ✅ | HEX to Decimal | 2 |
| `html-color-codes` ✅ | HTML Color Codes | 2 |
| `html-to-csv` ✅ | HTML to CSV | 2 |
| `html-to-json` ✅ | HTML to JSON | 2 |
| `html-to-xlsx` ✅ | HTML to XLSX | 2 |
| `htpasswd-generator` ✅ | Htpasswd Generator | 2 |
| `http-headers-reference` ✅ | HTTP Headers Reference | 2 |
| `javascript-obfuscator` ✅ | JavaScript Obfuscator | 2 |
| `json-to-excel` ✅ | JSON to Excel | 2 |
| `json-to-go` ✅ | JSON to Go | 2 |
| `json-to-html` ✅ | JSON to HTML | 2 |
| `json-to-java-class` ✅ | JSON to Java Class | 2 |
| `json-to-kotlin-class` ✅ | JSON to Kotlin Class | 2 |
| `json-to-python-class` ✅ | JSON to Python Class | 2 |
| `json-to-sql` ✅ | JSON to SQL | 2 |
| `json-to-tsv` ✅ | JSON to TSV | 2 |
| `jwt-generator` ✅ | JWT Generator | 2 |
| `keyboard-event-tester` ✅ | Keyboard Event Tester | 2 |
| `ksuid-generator` ✅ | KSUID Generator | 2 |
| `mime-types-reference` ✅ | MIME Types Reference | 2 |
| `mock-data-generator` ✅ | Mock Data Generator | 2 |
| `nanoid-generator` ✅ | Nanoid Generator | 2 |
| `neumorphism-generator` ✅ | Neumorphism Generator | 2 |
| `nginx-config-generator` ✅ | Nginx Config Generator | 2 |
| `octal-to-decimal` ✅ | Octal to Decimal | 2 |
| `regex-cheat-sheet` ✅ | Regex Cheat Sheet | 2 |
| `screen-resolution-checker` ✅ | Screen Resolution Checker | 2 |
| `sql-to-csv` ✅ | SQL to CSV | 2 |
| `sql-to-json` ✅ | SQL to JSON | 2 |
| `svg-to-css-background` ✅ | SVG to CSS Background | 2 |
| `svg-to-jsx` ✅ | SVG to JSX | 2 |
| `text-compare` ✅ | Text Compare | 2 |
| `xlsx-to-html` ✅ | XLSX to HTML | 2 |
| `xlsx-to-xml` ✅ | XLSX to XML | 2 |
| `xml-to-xlsx` ✅ | XML to XLSX | 2 |
| `xpath-tester` ✅ | XPath Tester | 2 |
| `yaml-to-csv` ✅ | YAML to CSV | 2 |

| `binary-to-ip` ✅ | Binary to IP | 35 |
| `cidr-calculator` ✅ | CIDR Calculator | 35 |
| `email-header-analyzer-paste` ✅ | Email Header Analyzer Paste | 35 |
| `ip-range-to-cidr` ✅ | IP Range to CIDR | 35 |
| `ip-to-binary` ✅ | IP to Binary | 35 |
| `ipv4-to-ipv6-converter` ✅ | IPv4 to IPv6 Converter | 35 |
| `port-number-reference` ✅ | Port Number Reference | 35 |
| `subnet-calculator` ✅ | Subnet Calculator | 35 |
### 4.5 Security and generators (`security`)

| Slug | H1 | P |
|---|---|---|
| `password-generator` ✅ | Password Generator | 1 |
| `passphrase-generator` ✅ | Passphrase Generator | 2 |
| `password-strength-checker` ✅ | Password Strength Checker | 1 |
| `random-string-generator` ✅ | Random String Generator | 1 |
| `random-number-generator` ✅ | Random Number Generator | 1 |
| `random-pin-generator` ✅ | Random PIN Generator | 2 |
| `hash-generator` ✅ | Hash Generator (MD5, SHA-1, SHA-256) | 1 |
| `md5-generator` ✅ | MD5 Hash Generator | 1 |
| `sha256-generator` ✅ | SHA-256 Hash Generator | 1 |
| `hmac-generator` ✅ | HMAC Generator | 2 |
| `bcrypt-generator` ✅ | Bcrypt Hash Generator | 2 |
| `file-hash-checker` ✅ | File Hash Checker | 1 |
| `aes-encrypt-decrypt-text` ✅ | AES Text Encrypt / Decrypt | 2 |
| `totp-code-generator` ✅ | TOTP Code Generator | 2 |
| `sha384-generator` ✅ | SHA-384 Hash Generator | 1 |
| `sha512-generator` ✅ | SHA-512 Hash Generator | 1 |
| `hash-identifier` ✅ | Hash Identifier | 1 |
| `crc32-calculator` ✅ | CRC32 Calculator | 1 |
| `password-entropy-calculator` ✅ | Password Entropy Calculator | 1 |
| `pbkdf2-key-derivation` ✅ | PBKDF2 Key Derivation | 1 |
| `jwt-encoder` ✅ | JWT Encoder | 1 |
| `jwt-verifier` ✅ | JWT Verifier | 1 |
| `jwt-secret-generator` ✅ | JWT Secret Generator | 1 |
| `api-key-generator` ✅ | API Key Generator | 1 |
| `pem-to-der-converter` ✅ | PEM to DER Converter | 1 |
| `der-to-pem-converter` ✅ | DER to PEM Converter | 1 |
| `rsa-key-generator` ✅ | RSA Key Generator | 1 |
| `rsa-encrypt-decrypt` ✅ | RSA Encrypt and Decrypt | 1 |
| `ipv4-subnet-calculator` ✅ | IPv4 Subnet Calculator | 1 |
| `ipv6-expand-compress` ✅ | IPv6 Expand and Compress | 1 |
| `mac-address-generator` ✅ | MAC Address Generator | 1 |
| `x509-certificate-decoder` ✅ | X.509 Certificate Decoder | 1 |
| `totp-secret-generator` ✅ | TOTP Secret Generator | 1 |
| `totp-qr-generator` ✅ | TOTP QR Code Generator | 1 |
| `port-lookup` ✅ | Port Lookup | 1 |
| `caesar-cipher` ✅ | Caesar Cipher | 1 |
| `vigenere-cipher` ✅ | Vigenere Cipher | 1 |
| `base32-encoder-decoder` ✅ | Base32 Encoder / Decoder | 1 |
| `hex-base64-converter` ✅ | Hex to Base64 Converter | 1 |

| `checksum-verifier` ✅ | Checksum Verifier | 33 |
| `file-decryptor` ✅ | File Decryptor | 33 |
| `file-encryptor` ✅ | File Encryptor | 33 |
| `image-steganography-encoder` ✅ | Image Steganography Encoder | 33 |
| `pgp-key-generator` ✅ | PGP Key Generator | 33 |
| `secure-note-encryptor` ✅ | Secure Note Encryptor | 33 |
| `sha1-generator` ✅ | SHA-1 Generator | 34 |
| `ssh-key-generator-lite` ✅ | SSH Key Generator Lite | 34 |
| `text-steganography` ✅ | Text Steganography | 34 |
| `two-factor-backup-codes-generator` ✅ | Two Factor Backup Codes Generator | 34 |
| `username-generator` ✅ | Username Generator | 34 |
| `wifi-password-generator` ✅ | WiFi Password Generator | 34 |
### 4.6 QR and barcodes (`qr`)

| Slug | H1 | P |
|---|---|---|
| `qr-code-generator` ✅ | QR Code Generator | 1 |
| `link-to-qr-generator` ✅ | Link to QR Code Generator | 1 |
| `wifi-qr-code-generator` ✅ | WiFi QR Code Generator | 1 |
| `upi-qr-code-generator` ✅ | UPI QR Code Generator | 1 |
| `whatsapp-qr-code-generator` ✅ | WhatsApp QR Code Generator | 1 |
| `vcard-qr-code-generator` ✅ | vCard QR Code Generator | 2 |
| `email-qr-code-generator` ✅ | Email QR Code Generator | 2 |
| `sms-qr-code-generator` ✅ | SMS QR Code Generator | 2 |
| `text-to-qr-code` ✅ | Text to QR Code | 2 |
| `qr-code-scanner` ✅ | QR Code Scanner | 1 |
| `barcode-generator` ✅ | Barcode Generator | 1 |
| `barcode-scanner` ✅ | Barcode Scanner | 2 |
| `whatsapp-link-generator` ✅ | WhatsApp Link Generator | 1 |

| `bitcoin-qr-code-generator` ✅ | Bitcoin QR Code Generator | 31 |
| `code128-generator` ✅ | Code 128 Generator | 31 |
| `code39-generator` ✅ | Code 39 Generator | 31 |
| `data-matrix-generator` ✅ | Data Matrix Generator | 31 |
| `ean13-generator` ✅ | EAN-13 Generator | 31 |
| `event-qr-code-generator` ✅ | Event QR Code Generator | 31 |
| `isbn-barcode-generator` ✅ | ISBN Barcode Generator | 31 |
| `location-qr-code-generator` ✅ | Location QR Code Generator | 31 |
| `mailto-link-generator` ✅ | Mailto Link Generator | 31 |
| `pdf-qr-code-generator-link` ✅ | PDF QR Code Generator Link | 31 |
| `pdf417-generator` ✅ | PDF417 Generator | 31 |
| `phone-qr-code-generator` ✅ | Phone QR Code Generator | 31 |
| `qr-code-from-image-reader` ✅ | QR Code from Image Reader | 31 |
| `qr-code-with-logo` ✅ | QR Code with Logo | 31 |
| `social-media-qr-code-generator` ✅ | Social Media QR Code Generator | 31 |
| `telegram-link-generator` ✅ | Telegram Link Generator | 31 |
| `upc-a-generator` ✅ | UPC-A Generator | 32 |
### 4.7 Converters and units (`converters`)

| Slug | H1 | P |
|---|---|---|
| `unit-converter` ✅ | Unit Converter | 1 |
| `length-converter` ✅ | Length Converter | 1 |
| `weight-converter` ✅ | Weight Converter | 1 |
| `temperature-converter` ✅ | Temperature Converter | 1 |
| `area-converter` ✅ | Area Converter | 1 |
| `volume-converter` ✅ | Volume Converter | 1 |
| `speed-converter` ✅ | Speed Converter | 2 |
| `time-converter` ✅ | Time Converter | 2 |
| `data-storage-converter` ✅ | Data Storage Converter (MB to GB) | 1 |
| `number-to-words` ✅ | Number to Words | 1 |
| `roman-numeral-converter` ✅ | Roman Numeral Converter | 1 |
| `decimal-to-fraction` ✅ | Decimal to Fraction | 1 |
| `fraction-to-decimal` ✅ | Fraction to Decimal | 1 |
| `hex-to-rgb` ✅ | HEX to RGB | 1 |
| `rgb-to-hex` ✅ | RGB to HEX | 1 |
| `color-converter` ✅ | Color Converter (HEX, RGB, HSL, CMYK) | 1 |
| `timezone-converter` ✅ | Time Zone Converter | 1 |
| `cooking-measurement-converter` ✅ | Cooking Measurement Converter | 2 |
| `cups-to-grams` ✅ | Cups to Grams | 2 |
| `shoe-size-converter` ✅ | Shoe Size Converter | 2 |
| `clothing-size-converter` ✅ | Clothing Size Converter | 3 |
| `acres-to-square-feet` ✅ | Acres to Square Feet | 2 |
| `sq-ft-to-sq-m` ✅ | Square Feet to Square Meters | 2 |
| `km-to-m` ✅ | km to M | 1 |
| `km-to-feet` ✅ | km to Feet | 1 |
| `km-to-inches` ✅ | km to Inches | 1 |
| `km-to-cm` ✅ | km to cm | 1 |
| `miles-to-feet` ✅ | Miles to Feet | 1 |
| `m-to-feet` ✅ | M to Feet | 1 |
| `feet-to-inches` ✅ | Feet to Inches | 1 |
| `cm-to-feet` ✅ | cm to Feet | 1 |
| `kg-to-g` ✅ | kg to G | 1 |
| `lbs-to-oz` ✅ | lbs to oz | 1 |
| `lbs-to-g` ✅ | lbs to G | 1 |
| `g-to-oz` ✅ | G to oz | 1 |
| `oz-to-g` ✅ | oz to G | 1 |
| `liters-to-ml` ✅ | Liters to ml | 1 |
| `gallons-to-liters` ✅ | Gallons to Liters | 1 |
| `cups-to-ml` ✅ | Cups to ml | 1 |
| `sq-ft-to-sq-yards` ✅ | Sq. Ft to Sq. Yards | 1 |
| `acres-to-sq-ft` ✅ | Acres to Sq. Ft | 1 |
| `hectares-to-sq-m` ✅ | Hectares to Sq. M | 1 |
| `hours-to-minutes` ✅ | Hours to Minutes | 1 |
| `minutes-to-seconds` ✅ | Minutes to Seconds | 1 |
| `days-to-hours` ✅ | Days to Hours | 1 |
| `kb-to-mb` ✅ | KB to MB | 1 |
| `kmh-to-mph` ✅ | km/h to mph | 1 |
| `celsius-to-kelvin` ✅ | Celsius to Kelvin | 1 |

| `acres-to-hectares` ✅ | Acres to Hectares | 2 |
| `acres-to-sq-m` ✅ | Acres to Sq. M | 2 |
| `acres-to-sq-yards` ✅ | Acres to Sq. Yards | 2 |
| `angle-converter` ✅ | Angle Converter | 2 |
| `bandwidth-calculator` ✅ | Bandwidth Calculator | 2 |
| `bra-size-converter` ✅ | Bra Size Converter | 2 |
| `cm-to-km` ✅ | cm to km | 2 |
| `cm-to-m` ✅ | cm to M | 2 |
| `cm-to-miles` ✅ | cm to Miles | 2 |
| `cmyk-to-rgb` ✅ | CMYK to RGB Converter | 2 |
| `crore-to-billion` ✅ | Crore to Billion Converter | 2 |
| `cups-to-gallons` ✅ | Cups to Gallons | 2 |
| `cups-to-liters` ✅ | Cups to Liters | 2 |
| `cups-to-pints` ✅ | Cups to Pints | 2 |
| `days-to-minutes` ✅ | Days to Minutes | 2 |
| `days-to-seconds` ✅ | Days to Seconds | 2 |
| `days-to-weeks` ✅ | Days to Weeks | 2 |
| `energy-converter` ✅ | Energy Converter | 2 |
| `fahrenheit-to-kelvin` ✅ | Fahrenheit to Kelvin | 2 |
| `feet-to-km` ✅ | Feet to km | 2 |
| `feet-to-m` ✅ | Feet to M | 2 |
| `feet-to-miles` ✅ | Feet to Miles | 2 |
| `file-download-time-calculator` ✅ | File Download Time Calculator | 2 |
| `frequency-converter` ✅ | Frequency Converter | 2 |
| `fuel-consumption-converter` ✅ | Fuel Consumption Converter | 2 |
| `g-to-kg` ✅ | g to kg | 2 |
| `g-to-lbs` ✅ | g to lbs | 2 |
| `g-to-tonnes` ✅ | g to Tonnes | 2 |
| `gallons-to-cups` ✅ | Gallons to Cups | 2 |
| `gallons-to-ml` ✅ | Gallons to ml | 2 |
| `gallons-to-pints` ✅ | Gallons to Pints | 2 |
| `gb-to-kb` ✅ | GB to KB | 2 |
| `gb-to-tb` ✅ | GB to TB | 2 |
| `grams-to-cups` ✅ | Grams to Cups | 2 |
| `hectares-to-acres` ✅ | Hectares to Acres | 2 |
| `hectares-to-sq-ft` ✅ | Hectares to Sq. Ft | 2 |
| `hectares-to-sq-yards` ✅ | Hectares to Sq. Yards | 2 |
| `hours-to-days` ✅ | Hours to Days | 2 |
| `hours-to-seconds` ✅ | Hours to Seconds | 2 |
| `hours-to-weeks` ✅ | Hours to Weeks | 2 |
| `hsl-to-rgb` ✅ | HSL to RGB | 2 |
| `inches-to-feet` ✅ | Inches to Feet | 2 |
| `inches-to-km` ✅ | Inches to km | 2 |
| `inches-to-m` ✅ | Inches to M | 2 |
| `inches-to-miles` ✅ | Inches to Miles | 2 |
| `kb-to-gb` ✅ | KB to GB | 2 |
| `kb-to-tb` ✅ | KB to TB | 2 |
| `kelvin-to-celsius` ✅ | Kelvin to Celsius | 2 |
| `kelvin-to-fahrenheit` ✅ | Kelvin to Fahrenheit | 2 |
| `kg-to-oz` ✅ | kg to oz | 2 |
| `kg-to-tonnes` ✅ | kg to Tonnes | 2 |
| `kmh-to-knots` ✅ | km/h to Knots | 2 |
| `knots-to-kmh` ✅ | Knots to km/h | 2 |
| `knots-to-mph` ✅ | Knots to mph | 2 |
| `lakh-to-million` ✅ | Lakh to Million | 2 |
| `lbs-to-tonnes` ✅ | lbs to Tonnes | 2 |
| `liters-to-cups` ✅ | Liters to Cups | 2 |
| `liters-to-pints` ✅ | Liters to Pints | 2 |
| `m-to-cm` ✅ | M to cm | 3 |
| `m-to-inches` ✅ | M to Inches | 3 |
| `m-to-km` ✅ | M to km | 3 |
| `m-to-miles` ✅ | M to Miles | 3 |
| `mb-to-kb` ✅ | MB to KB | 3 |
| `mb-to-tb` ✅ | MB to TB | 3 |
| `miles-to-cm` ✅ | Miles to cm | 3 |
| `miles-to-inches` ✅ | Miles to Inches | 3 |
| `miles-to-m` ✅ | Miles to M | 3 |
| `minutes-to-days` ✅ | Minutes to Days | 3 |
| `minutes-to-hours` ✅ | Minutes to Hours | 3 |
| `minutes-to-weeks` ✅ | Minutes to Weeks | 3 |
| `ml-to-cups` ✅ | ml to Cups | 3 |
| `ml-to-gallons` ✅ | ml to Gallons | 3 |
| `ml-to-liters` ✅ | ml to Liters | 3 |
| `ml-to-pints` ✅ | ml to Pints | 3 |
| `mph-to-kmh` ✅ | mph to km/h | 3 |
| `mph-to-knots` ✅ | mph to Knots | 3 |
| `number-to-indian-words` ✅ | Number to Indian Words | 3 |
| `oz-to-kg` ✅ | oz to kg | 3 |
| `oz-to-lbs` ✅ | oz to lbs | 3 |
| `oz-to-tonnes` ✅ | oz to Tonnes | 3 |
| `paper-size-converter` ✅ | Paper Size Converter | 3 |
| `pints-to-cups` ✅ | Pints to Cups | 3 |
| `pints-to-gallons` ✅ | Pints to Gallons | 3 |
| `pints-to-liters` ✅ | Pints to Liters | 3 |
| `pints-to-ml` ✅ | Pints to ml | 3 |
| `power-converter` ✅ | Power Converter | 3 |
| `ppi-calculator` ✅ | PPI Calculator | 3 |
| `pressure-converter` ✅ | Pressure Converter | 3 |
| `rgb-to-cmyk` ✅ | RGB to CMYK | 3 |
| `rgb-to-hsl` ✅ | RGB to HSL | 3 |
| `ring-size-converter` ✅ | Ring Size Converter | 3 |
| `screen-size-converter` ✅ | Screen Size Converter | 3 |
| `seconds-to-days` ✅ | Seconds to Days | 3 |
| `seconds-to-hours` ✅ | Seconds to Hours | 3 |
| `seconds-to-minutes` ✅ | Seconds to Minutes | 3 |
| `seconds-to-weeks` ✅ | Seconds to Weeks | 3 |
| `sq-ft-to-acres` ✅ | Sq. Ft to Acres | 3 |
| `sq-ft-to-hectares` ✅ | Sq. Ft to Hectares | 3 |
| `sq-m-to-acres` ✅ | Sq. M to Acres | 3 |
| `sq-m-to-hectares` ✅ | Sq. M to Hectares | 3 |
| `sq-m-to-sq-yards` ✅ | Sq. M to Sq. Yards | 3 |
| `sq-yards-to-acres` ✅ | Sq. Yards to Acres | 3 |
| `sq-yards-to-hectares` ✅ | Sq. Yards to Hectares | 3 |
| `sq-yards-to-sq-ft` ✅ | Sq. Yards to Sq. Ft | 3 |
| `sq-yards-to-sq-m` ✅ | Sq. Yards to Sq. M | 3 |
| `tablespoons-to-ml` ✅ | Tablespoons to ml | 3 |
| `tb-to-gb` ✅ | TB to GB | 3 |
| `tb-to-kb` ✅ | TB to KB | 3 |
| `tb-to-mb` ✅ | TB to MB | 3 |
| `tonnes-to-g` ✅ | Tonnes to G | 3 |
| `tonnes-to-kg` ✅ | Tonnes to kg | 3 |
| `tonnes-to-lbs` ✅ | Tonnes to lbs | 3 |
| `tonnes-to-oz` ✅ | Tonnes to oz | 3 |
| `weeks-to-days` ✅ | Weeks to Days | 3 |
| `weeks-to-hours` ✅ | Weeks to Hours | 3 |
| `weeks-to-minutes` ✅ | Weeks to Minutes | 3 |
| `weeks-to-seconds` ✅ | Weeks to Seconds | 3 |

### 4.8 Calculators and math (`calculators`)

| Slug | H1 | P |
|---|---|---|
| `percentage-calculator` ✅ | Percentage Calculator | 1 |
| `percentage-change-calculator` ✅ | Percentage Change Calculator | 1 |
| `discount-calculator` ✅ | Discount Calculator | 1 |
| `tip-calculator` ✅ | Tip Calculator | 1 |
| `average-calculator` ✅ | Average Calculator | 1 |
| `ratio-calculator` ✅ | Ratio Calculator | 2 |
| `scientific-calculator` ✅ | Scientific Calculator | 1 |
| `fraction-calculator` ✅ | Fraction Calculator | 2 |
| `grade-calculator` ✅ | Grade Calculator | 2 |
| `cgpa-to-percentage-calculator` ✅ | CGPA to Percentage Calculator | 1 |
| `percentage-to-cgpa-calculator` ✅ | Percentage to CGPA Calculator | 2 |
| `aspect-ratio-calculator` ✅ | Aspect Ratio Calculator | 1 |
| `bmi-calculator` ✅ | BMI Calculator | 1 |
| `bmr-calculator` ✅ | BMR Calculator | 2 |
| `calorie-calculator` ✅ | Calorie Calculator | 2 |
| `water-intake-calculator` ✅ | Water Intake Calculator | 2 |
| `prime-number-checker` ✅ | Prime Number Checker | 2 |
| `gcd-lcm-calculator` ✅ | GCD and LCM Calculator | 2 |
| `quadratic-equation-solver` ✅ | Quadratic Equation Solver | 2 |
| `standard-deviation-calculator` ✅ | Standard Deviation Calculator | 2 |
| `permutation-combination-calculator` ✅ | Permutation and Combination Calculator | 2 |
| `matrix-calculator` ✅ | Matrix Calculator | 3 |
| `percentage-difference-calculator` ✅ | Percentage Difference Calculator | 1 |
| `percentage-increase-calculator` ✅ | Percentage Increase Calculator | 1 |
| `percentage-decrease-calculator` ✅ | Percentage Decrease Calculator | 1 |
| `mean-median-mode-calculator` ✅ | Mean Median Mode Calculator | 1 |
| `proportion-calculator` ✅ | Proportion Calculator | 1 |
| `mixed-number-calculator` ✅ | Mixed Number Calculator | 1 |
| `exponent-calculator` ✅ | Exponent Calculator | 1 |
| `square-root-calculator` ✅ | Square Root Calculator | 1 |
| `cube-root-calculator` ✅ | Cube Root Calculator | 1 |
| `log-calculator` ✅ | Log Calculator | 1 |
| `factorial-calculator` ✅ | Factorial Calculator | 1 |
| `prime-factorization-calculator` ✅ | Prime Factorization Calculator | 1 |
| `gcd-calculator` ✅ | GCD Calculator | 1 |
| `lcm-calculator` ✅ | LCM Calculator | 1 |
| `linear-equation-solver` ✅ | Linear Equation Solver | 1 |
| `system-of-equations-solver` ✅ | System of Equations Solver | 1 |
| `variance-calculator` ✅ | Variance Calculator | 1 |
| `permutation-calculator` ✅ | Permutation Calculator | 1 |
| `combination-calculator` ✅ | Combination Calculator | 1 |
| `probability-calculator` ✅ | Probability Calculator | 1 |
| `determinant-calculator` ✅ | Determinant Calculator | 1 |
| `vector-calculator` ✅ | Vector Calculator | 1 |
| `triangle-calculator` ✅ | Triangle Calculator | 1 |
| `pythagorean-theorem-calculator` ✅ | Pythagorean Theorem Calculator | 1 |
| `circle-calculator` ✅ | Circle Calculator | 1 |
| `rectangle-area-calculator` ✅ | Rectangle Area Calculator | 1 |
| `triangle-area-calculator` ✅ | Triangle Area Calculator | 1 |
| `sphere-volume-calculator` ✅ | Sphere Volume Calculator | 1 |
| `cylinder-volume-calculator` ✅ | Cylinder Volume Calculator | 1 |
| `cone-volume-calculator` ✅ | Cone Volume Calculator | 1 |
| `slope-calculator` ✅ | Slope Calculator | 1 |
| `distance-calculator` ✅ | Distance Calculator | 1 |
| `midpoint-calculator` ✅ | Midpoint Calculator | 1 |
| `random-number-picker` ✅ | Random Number Picker | 1 |
| `sig-fig-calculator` ✅ | Sig Fig Calculator | 1 |
| `scientific-notation-converter` ✅ | Scientific Notation Converter | 1 |
| `binary-calculator` ✅ | Binary Calculator | 1 |
| `hex-calculator` ✅ | HEX Calculator | 1 |
| `ohms-law-calculator` ✅ | Ohms Law Calculator | 1 |
| `resistor-color-code-calculator` ✅ | Resistor Color Code Calculator | 1 |
| `voltage-drop-calculator` ✅ | Voltage Drop Calculator | 1 |

### 4.9 Finance (`finance`)

| Slug | H1 | P |
|---|---|---|
| `emi-calculator` ✅ | EMI Calculator | 1 |
| `loan-calculator` ✅ | Loan Calculator | 1 |
| `sip-calculator` ✅ | SIP Calculator | 1 |
| `lumpsum-calculator` ✅ | Lumpsum Calculator | 2 |
| `fd-calculator` ✅ | FD Calculator | 1 |
| `rd-calculator` ✅ | RD Calculator | 2 |
| `ppf-calculator` ✅ | PPF Calculator | 2 |
| `compound-interest-calculator` ✅ | Compound Interest Calculator | 1 |
| `simple-interest-calculator` ✅ | Simple Interest Calculator | 1 |
| `cagr-calculator` ✅ | CAGR Calculator | 1 |
| `mortgage-calculator` ✅ | Mortgage Calculator | 2 |
| `inflation-calculator` ✅ | Inflation Calculator | 2 |
| `income-tax-calculator-india` ✅ | Income Tax Calculator (India) | 1 |
| `hra-calculator` ✅ | HRA Calculator | 2 |
| `gratuity-calculator` ✅ | Gratuity Calculator | 2 |
| `salary-calculator-india` ✅ | In-Hand Salary Calculator (India) | 2 |
| `tds-calculator` ✅ | TDS Calculator | 2 |
| `break-even-calculator` ✅ | Break-Even Calculator | 2 |
| `profit-margin-calculator` ✅ | Profit Margin Calculator | 1 |
| `markup-calculator` ✅ | Markup Calculator | 2 |
| `brokerage-calculator` ✅ | Brokerage Calculator | 2 |
| `budget-planner` ✅ | Budget Planner | 2 |
| `cash-flow-calculator` ✅ | Cash Flow Calculator | 2 |
| `commission-calculator` ✅ | Commission Calculator | 2 |
| `credit-card-interest-calculator` ✅ | Credit Card Interest Calculator | 2 |
| `debt-payoff-calculator` ✅ | Debt Payoff Calculator | 2 |
| `dividend-yield-calculator` ✅ | Dividend Yield Calculator | 2 |
| `emergency-fund-calculator` ✅ | Emergency Fund Calculator | 2 |
| `expense-tracker` ✅ | Expense Tracker | 2 |
| `fire-calculator` ✅ | FIRE Calculator | 2 |
| `gross-margin-calculator` ✅ | Gross Margin Calculator | 2 |
| `home-loan-tax-benefit-calculator` ✅ | Home Loan Tax Benefit Calculator | 2 |
| `irr-calculator` ✅ | IRR Calculator | 2 |
| `loan-eligibility-calculator` ✅ | Loan Eligibility Calculator | 2 |
| `net-worth-calculator` ✅ | Net Worth Calculator | 2 |
| `npv-calculator` ✅ | NPV Calculator | 2 |
| `retirement-calculator` ✅ | Retirement Calculator | 2 |
| `roi-calculator` ✅ | ROI Calculator | 2 |
| `sales-tax-calculator` ✅ | Sales Tax Calculator | 2 |
| `savings-goal-calculator` ✅ | Savings Goal Calculator | 2 |
| `stock-average-calculator` ✅ | Stock Average Calculator | 2 |
| `vat-calculator` ✅ | VAT Calculator | 2 |
| `xirr-calculator` ✅ | XIRR Calculator | 2 |

### 4.10 India business and GST (`business`)

| Slug | H1 | P |
|---|---|---|
| `gst-calculator` ✅ | GST Calculator | 1 |
| `reverse-gst-calculator` ✅ | Reverse GST Calculator | 1 |
| `gst-invoice-generator` ✅ | GST Invoice Generator | 1 |
| `invoice-generator` ✅ | Invoice Generator | 1 |
| `quotation-generator` ✅ | Quotation Generator | 1 |
| `delivery-challan-generator` ✅ | Delivery Challan Generator | 2 |
| `credit-note-generator` ✅ | Credit Note Generator | 2 |
| `purchase-order-generator` ✅ | Purchase Order Generator | 2 |
| `receipt-generator` ✅ | Receipt Generator | 1 |
| `rent-receipt-generator` ✅ | Rent Receipt Generator | 1 |
| `salary-slip-generator` ✅ | Salary Slip Generator | 2 |
| `amount-in-words-converter` ✅ | Amount in Words Converter (INR) | 1 |
| `hsn-code-finder` ✅ | HSN Code Finder | 2 |
| `gstin-validator` ✅ | GSTIN Validator | 2 |
| `pan-number-validator` ✅ | PAN Number Validator | 2 |
| `barcode-label-maker` ✅ | Barcode Label Maker | 2 |

Notes: HSN data must be bundled as a static JSON file (no API calls). Tax rates change, so keep them in one data file with a "last updated" date shown on the page.

| `car-loan-emi-calculator-for-10-lakh` ✅ | Car Loan EMI Calculator for 10 Lakh | 35 |
| `home-loan-emi-calculator-for-20-lakh` ✅ | Home Loan EMI Calculator for 20 Lakh | 35 |
| `hourly-to-salary-calculator` ✅ | Hourly to Salary Calculator | 35 |
| `ppf-calculator-for-1-5-lakh` ✅ | PPF Calculator for 1 5 Lakh | 35 |
| `salary-hike-calculator` ✅ | Salary Hike Calculator | 35 |
| `sip-calculator-for-10000-per-month` ✅ | SIP Calculator for 10000 Per Month | 35 |
| `sip-calculator-for-5000-per-month` ✅ | SIP Calculator for 5000 Per Month | 35 |
| `visiting-card-qr-maker` ✅ | Visiting Card QR Maker | 35 |
### 4.11 Date and time (`datetime`)

| Slug | H1 | P |
|---|---|---|
| `age-calculator` ✅ | Age Calculator | 1 |
| `date-difference-calculator` ✅ | Date Difference Calculator | 1 |
| `days-between-dates-calculator` ✅ | Days Between Dates Calculator | 1 |
| `add-days-to-date-calculator` ✅ | Add Days to Date Calculator | 2 |
| `business-days-calculator` ✅ | Business Days Calculator | 2 |
| `countdown-timer` ✅ | Countdown Timer | 1 |
| `stopwatch` ✅ | Online Stopwatch | 1 |
| `pomodoro-timer` ✅ | Pomodoro Timer | 1 |
| `world-clock` ✅ | World Clock | 2 |
| `calendar-generator` ✅ | Printable Calendar Generator | 2 |
| `week-number-calculator` ✅ | Week Number Calculator | 2 |

| `alarm-clock-online` ✅ | Alarm Clock Online | 30 |
| `anniversary-calculator` ✅ | Anniversary Calculator | 30 |
| `birthday-countdown-timer` ✅ | Birthday Countdown Timer | 30 |
| `date-to-day-converter` ✅ | Date to Day Converter | 30 |
| `day-of-week-calculator` ✅ | Day of Week Calculator | 30 |
| `hijri-date-converter` ✅ | Hijri Date Converter | 30 |
| `hours-calculator` ✅ | Hours Calculator | 30 |
| `julian-date-converter` ✅ | Julian Date Converter | 30 |
| `leap-year-checker` ✅ | Leap Year Checker | 30 |
| `military-time-converter` ✅ | Military Time Converter | 30 |
| `moon-phase-calculator` ✅ | Moon Phase Calculator | 31 |
| `retirement-date-calculator` ✅ | Retirement Date Calculator | 31 |
| `subtract-days-from-date-calculator` ✅ | Subtract Days from Date Calculator | 31 |
| `sunrise-sunset-offline-table` ✅ | Sunrise Sunset Offline Table | 31 |
| `time-card-calculator` ✅ | Time Card Calculator | 31 |
| `time-duration-calculator` ✅ | Time Duration Calculator | 31 |
| `timer-online` ✅ | Timer Online | 31 |
| `unix-time-now` ✅ | Unix Time Now | 31 |
| `zodiac-sign-finder` ✅ | Zodiac Sign Finder | 31 |
### 4.12 Color and design (`design`)

| Slug | H1 | P |
|---|---|---|
| `color-picker` ✅ | Color Picker | 1 |
| `color-palette-generator` ✅ | Color Palette Generator | 1 |
| `color-shades-generator` ✅ | Color Shades Generator | 2 |
| `color-contrast-checker` ✅ | Color Contrast Checker | 1 |
| `gradient-generator` ✅ | Gradient Generator | 1 |
| `mesh-gradient-generator` ✅ | Mesh Gradient Generator | 2 |
| `placeholder-image-generator` ✅ | Placeholder Image Generator | 2 |
| `app-icon-generator` ✅ | App Icon Generator | 3 |
| `svg-pattern-generator` ✅ | SVG Pattern Generator | 2 |
| `blob-shape-generator` ✅ | Blob Shape Generator | 2 |
| `color-blindness-palette-checker` ✅ | Color Blindness Palette Checker | 2 |
| `color-tints-generator` ✅ | Color Tints Generator | 2 |
| `css-pattern-generator` ✅ | CSS Pattern Generator | 2 |
| `device-frame-generator` ✅ | Device Frame Generator | 2 |

| `favicon-from-text` ✅ | Favicon from Text | 30 |
| `flyer-maker-simple` ✅ | Flyer Maker Simple | 30 |
| `font-pairing-ideas` ✅ | Font Pairing Ideas | 30 |
| `instagram-story-maker` ✅ | Instagram Story Maker | 30 |
| `logo-text-maker` ✅ | Logo Text Maker | 30 |
| `mockup-phone-screenshot-frame` ✅ | Mockup Phone Screenshot Frame | 30 |
| `name-badge-maker` ✅ | Name Badge Maker | 30 |
| `noise-texture-generator` ✅ | Noise Texture Generator | 30 |
| `og-image-maker` ✅ | OG Image Maker | 30 |
| `poster-maker-simple` ✅ | Poster Maker Simple | 30 |
| `simple-logo-maker` ✅ | Simple Logo Maker | 30 |
| `svg-wave-generator` ✅ | SVG Wave Generator | 30 |
| `tailwind-color-shades-generator` ✅ | Tailwind Color Shades Generator | 30 |
| `wave-divider-generator` ✅ | Wave Divider Generator | 30 |
| `youtube-thumbnail-maker` ✅ | YouTube Thumbnail Maker | 30 |
### 4.13 SEO and web (`seo`)

| Slug | H1 | P |
|---|---|---|
| `meta-tag-generator` ✅ | Meta Tag Generator | 1 |
| `open-graph-tag-generator` ✅ | Open Graph Tag Generator | 1 |
| `robots-txt-generator` ✅ | Robots.txt Generator | 1 |
| `utm-link-builder` ✅ | UTM Link Builder | 1 |
| `schema-markup-generator` ✅ | Schema Markup Generator | 2 |
| `faq-schema-generator` ✅ | FAQ Schema Generator | 2 |
| `sitemap-xml-generator` ✅ | Sitemap XML Generator | 2 |
| `social-post-preview` ✅ | Social Media Post Preview | 3 |
| `twitter-card-generator` ✅ | Twitter Card Generator | 1 |
| `article-schema-generator` ✅ | Article Schema Generator | 1 |
| `local-business-schema-generator` ✅ | Local Business Schema Generator | 1 |
| `breadcrumb-schema-generator` ✅ | Breadcrumb Schema Generator | 1 |
| `sitemap-xml-generator-from-list` ✅ | Sitemap XML Generator from List | 1 |
| `title-tag-length-checker` ✅ | Title Tag Length Checker | 1 |
| `meta-description-length-checker` ✅ | Meta Description Length Checker | 1 |
| `serp-snippet-preview` ✅ | SERP Snippet Preview | 1 |
| `hreflang-tag-generator` ✅ | Hreflang Tag Generator | 1 |

| `canonical-tag-generator` ✅ | Canonical Tag Generator | 35 |
| `headline-analyzer-local` ✅ | Headline Analyzer Local | 35 |
### 4.14 Random and fun (`fun`)

| Slug | H1 | P |
|---|---|---|
| `random-name-picker` ✅ | Random Name Picker | 1 |
| `wheel-spinner` ✅ | Spin the Wheel | 1 |
| `coin-flip` ✅ | Coin Flip | 1 |
| `dice-roller` ✅ | Dice Roller | 1 |
| `random-team-generator` ✅ | Random Team Generator | 2 |
| `secret-santa-generator` ✅ | Secret Santa Generator | 2 |
| `yes-or-no-picker` ✅ | Yes or No Picker | 2 |
| `2048-game-lite` ✅ | 2048 Game Lite | 2 |
| `bingo-card-generator` ✅ | Bingo Card Generator | 2 |
| `click-counter` ✅ | Click Counter | 2 |
| `color-memory-game` ✅ | Color Memory Game | 2 |
| `crossword-maker` ✅ | Crossword Maker | 2 |
| `hashtag-ideas-local` ✅ | Hashtag Ideas Local | 2 |
| `lottery-number-generator` ✅ | Lottery Number Generator | 2 |
| `name-generator-baby` ✅ | Name Generator Baby | 2 |
| `name-generator-business` ✅ | Name Generator Business | 2 |
| `random-color-generator` ✅ | Random Color Generator | 2 |
| `random-joke-local` ✅ | Random Joke Local | 2 |
| `random-password-fun` ✅ | Random Password Fun | 2 |
| `random-quote-local` ✅ | Random Quote Local | 2 |
| `reaction-time-test` ✅ | Reaction Time Test | 2 |
| `rock-paper-scissors` ✅ | Rock Paper Scissors | 2 |
| `scoreboard-keeper` ✅ | Scoreboard Keeper | 2 |
| `sudoku-generator` ✅ | Sudoku Generator | 2 |
| `sudoku-solver` ✅ | Sudoku Solver | 2 |
| `tally-counter` ✅ | Tally Counter | 2 |
| `tic-tac-toe-online` ✅ | Tic Tac Toe Online | 2 |
| `truth-or-dare-generator` ✅ | Truth or Dare Generator | 2 |
| `username-ideas-generator` ✅ | Username Ideas Generator | 2 |
| `word-search-maker` ✅ | Word Search Maker | 2 |

### 4.15 Audio and video (`media`) — phase 3, lazy only

| Slug | H1 | P |
|---|---|---|
| `compress-video` ✅ | Compress Video | 3 |
| `trim-video` ✅ | Trim Video | 3 |
| `video-to-mp3` ✅ | Video to MP3 | 3 |
| `video-to-gif` ✅ | Video to GIF | 3 |
| `gif-to-mp4` ✅ | GIF to MP4 | 3 |
| `mp4-to-webm` ✅ | MP4 to WebM | 3 |
| `mute-video` ✅ | Mute Video | 3 |
| `compress-audio` ✅ | Compress Audio | 3 |
| `trim-audio` ✅ | Trim Audio | 3 |
| `mp3-to-wav` ✅ | MP3 to WAV | 3 |
| `wav-to-mp3` ✅ | WAV to MP3 | 3 |
| `voice-recorder` ✅ | Voice Recorder | 2 |
| `screen-recorder` ✅ | Screen Recorder | 2 |
| `microphone-test` ✅ | Microphone Test | 2 |
| `webcam-test` ✅ | Webcam Test | 2 |

| `audio-player-online` ✅ | Audio Player Online | 32 |
| `audio-visualizer` ✅ | Audio Visualizer | 32 |
| `bpm-counter` ✅ | BPM Counter | 32 |
| `metronome` ✅ | Metronome | 32 |
| `online-piano` ✅ | Online Piano | 32 |
| `speaker-test` ✅ | Speaker Test | 32 |
| `srt-time-shifter` ✅ | SRT Time Shifter | 32 |
| `srt-to-vtt` ✅ | SRT to VTT | 32 |
| `subtitle-editor` ✅ | Subtitle Editor | 32 |
| `tone-generator` ✅ | Tone Generator | 32 |
| `tuner-guitar` ✅ | Tuner Guitar | 32 |
| `tuner-ukulele` ✅ | Tuner Ukulele | 32 |
| `video-player-online` ✅ | Video Player Online | 32 |
| `vtt-to-srt` ✅ | VTT to SRT | 32 |
| `webcam-recorder` ✅ | Webcam Recorder | 32 |
| `white-noise-generator` ✅ | White Noise Generator | 32 |
### 4.15b Sharing and storage (`storage`)

| Slug | H1 | P |
|---|---|---|
| `bookmark-manager-local` ✅ | Bookmark Manager Local | 32 |
| `clipboard-history-local` ✅ | Clipboard History Local | 32 |
| `drawing-pad` ✅ | Drawing Pad | 32 |
| `flowchart-maker-local` ✅ | Flowchart Maker Local | 32 |
| `habit-tracker-local` ✅ | Habit Tracker Local | 32 |
| `journal-local` ✅ | Journal Local | 32 |
| `kanban-board-local` ✅ | Kanban Board Local | 32 |
| `mind-map-maker-local` ✅ | Mind Map Maker Local | 32 |

| `online-notepad-local` ✅ | Online Notepad Local | 33 |
| `scratchpad-local` ✅ | Scratchpad Local | 33 |
| `sketch-pad` ✅ | Sketch Pad | 33 |
| `sticky-notes-local` ✅ | Sticky Notes Local | 33 |
| `to-do-list-local` ✅ | To Do List Local | 33 |
| `whiteboard-local` ✅ | Whiteboard Local | 33 |
### 4.16 Health (`health`)

| Slug | H1 | P |
|---|---|---|
| `bmi-calculator` ✅ | BMI Calculator | 1 |
| `bmr-calculator` ✅ | BMR Calculator | 1 |
| `calorie-calculator` ✅ | Calorie Calculator | 1 |
| `water-intake-calculator` ✅ | Water Intake Calculator | 1 |
| `body-fat-percentage-calculator` ✅ | Body Fat Percentage Calculator | 2 |
| `ideal-weight-calculator` ✅ | Ideal Weight Calculator | 2 |
| `protein-intake-calculator` ✅ | Protein Intake Calculator | 2 |
| `pregnancy-due-date-calculator` ✅ | Pregnancy Due Date Calculator | 2 |
| `ovulation-calculator` ✅ | Ovulation Calculator | 2 |
| `heart-rate-zones-calculator` ✅ | Heart Rate Zones Calculator | 2 |
| `sleep-calculator` ✅ | Sleep Calculator | 2 |
| `macro-calculator` ✅ | Macro Calculator | 2 |
| `tdee-calculator` ✅ | TDEE Calculator | 2 |
| `waist-to-hip-ratio-calculator` ✅ | Waist to Hip Ratio Calculator | 2 |
| `running-pace-calculator` ✅ | Running Pace Calculator | 2 |
| `one-rep-max-calculator` ✅ | One Rep Max Calculator | 2 |

| `20-20-20-eye-timer` ✅ | 20 20 20 Eye Timer | 34 |
| `body-fat-calculator` ✅ | Body Fat Calculator | 34 |
| `breathing-exercise-timer` ✅ | Breathing Exercise Timer | 34 |
| `heart-rate-zone-calculator` ✅ | Heart Rate Zone Calculator | 34 |
| `hiit-timer` ✅ | HIIT Timer | 34 |
| `period-calculator` ✅ | Period Calculator | 34 |
| `step-to-km-calculator` ✅ | Step to Km Calculator | 34 |
| `workout-timer` ✅ | Workout Timer | 35 |
### 4.17 Students (`students`)

| Slug | H1 | P |
|---|---|---|
| `cgpa-to-percentage-calculator` ✅ | CGPA to Percentage Calculator | 1 |
| `grade-calculator` ✅ | Grade Calculator | 1 |
| `percentage-to-cgpa-calculator` ✅ | Percentage to CGPA Calculator | 1 |
| `final-exam-grade-calculator` ✅ | Final Exam Grade Calculator | 2 |
| `semester-gpa-calculator` ✅ | Semester GPA Calculator | 2 |
| `attendance-percentage-calculator` ✅ | Attendance Percentage Calculator | 2 |
| `exam-study-planner` ✅ | Exam Study Planner | 2 |
| `marks-percentage-calculator` ✅ | Marks Percentage Calculator | 2 |
| `exam-score-calculator` ✅ | Exam Score Calculator | 2 |
| `weighted-grade-calculator` ✅ | Weighted Grade Calculator | 2 |
| `exam-percentile-calculator` ✅ | Exam Percentile Calculator | 2 |
| `curved-grade-calculator` ✅ | Curved Grade Calculator | 2 |
| `gpa-goal-calculator` ✅ | GPA Goal Calculator | 2 |
| `exam-countdown-calculator` ✅ | Exam Countdown Calculator | 2 |
| `ielts-band-calculator` ✅ | IELTS Band Calculator | 2 |

| `cgpa-calculator` ✅ | CGPA Calculator | 34 |
| `chemical-formula-balancer-lite` ✅ | Chemical Formula Balancer Lite | 34 |
| `final-grade-calculator` ✅ | Final Grade Calculator | 34 |
| `flashcard-maker` ✅ | Flashcard Maker | 34 |
| `gpa-calculator` ✅ | GPA Calculator | 34 |
| `molar-mass-calculator` ✅ | Molar Mass Calculator | 34 |
| `multiplication-table-generator` ✅ | Multiplication Table Generator | 34 |
| `periodic-table-lookup` ✅ | Periodic Table Lookup | 34 |
| `quiz-maker-local` ✅ | Quiz Maker Local | 34 |
| `reading-speed-test` ✅ | Reading Speed Test | 34 |
| `times-table-practice` ✅ | Times Table Practice | 34 |
| `typing-speed-test` ✅ | Typing Speed Test | 34 |
### 4.18 Real estate (`real-estate`)

| Slug | H1 | P |
|---|---|---|
| `rental-yield-calculator` ✅ | Rental Yield Calculator | 2 |
| `price-per-square-foot-calculator` ✅ | Price per Square Foot Calculator | 2 |
| `rent-vs-buy-calculator` ✅ | Rent vs Buy Calculator | 2 |
| `home-affordability-calculator` ✅ | Home Affordability Calculator | 2 |
| `property-appreciation-calculator` ✅ | Property Appreciation Calculator | 2 |
| `stamp-duty-calculator` ✅ | Stamp Duty Calculator | 2 |
| `cap-rate-calculator` ✅ | Cap Rate Calculator | 2 |
| `cash-on-cash-return-calculator` ✅ | Cash on Cash Return Calculator | 2 |
| `down-payment-calculator` ✅ | Down Payment Calculator | 2 |
| `home-equity-calculator` ✅ | Home Equity Calculator | 2 |
| `real-estate-commission-calculator` ✅ | Real Estate Commission Calculator | 2 |
| `loan-to-value-calculator` ✅ | Loan to Value Calculator | 2 |

### 4.19 Legal (`legal`)

| Slug | H1 | P |
|---|---|---|
| `nda-generator` ✅ | NDA Generator | 2 |
| `privacy-policy-generator` ✅ | Privacy Policy Generator | 2 |
| `terms-and-conditions-generator` ✅ | Terms and Conditions Generator | 2 |
| `rent-agreement-generator` ✅ | Rent Agreement Generator | 2 |
| `freelance-contract-generator` ✅ | Freelance Contract Generator | 2 |
| `legal-notice-generator` ✅ | Legal Notice Generator | 2 |
| `power-of-attorney-generator` ✅ | Power of Attorney Generator | 2 |
| `last-will-and-testament-generator` ✅ | Last Will and Testament Generator | 2 |
| `affidavit-generator` ✅ | Affidavit Generator | 2 |
| `partnership-agreement-generator` ✅ | Partnership Agreement Generator | 2 |
| `llc-operating-agreement-generator` ✅ | LLC Operating Agreement Generator | 2 |
| `cease-and-desist-letter-generator` ✅ | Cease and Desist Letter Generator | 2 |
| `reverse-pdf-pages` ✅ | Reverse PDF Pages | 2 |
| `interleave-pdf-pages` ✅ | Interleave PDF Pages | 2 |
| `webp-to-pdf` ✅ | WebP to PDF | 2 |
| `pdf-to-webp` ✅ | PDF to WebP | 2 |
| `pdf-to-bmp` ✅ | PDF to BMP | 2 |
| `pdf-to-base64` ✅ | PDF to Base64 | 2 |
| `base64-to-pdf` ✅ | Base64 to PDF | 2 |
| `add-header-footer-to-pdf` ✅ | Add Header Footer to PDF | 2 |
| `add-text-to-pdf` ✅ | Add Text to PDF | 2 |
| `add-image-to-pdf` ✅ | Add Image to PDF | 2 |
| `add-margins-to-pdf` ✅ | Add Margins to PDF | 2 |
| `fill-pdf-form` ✅ | Fill PDF Form | 2 |
| `redact-pdf` ✅ | Redact PDF | 2 |
| `pdf-booklet-maker` ✅ | PDF Booklet Maker | 2 |
| `pdf-page-counter` ✅ | PDF Page Counter | 2 |
| `pdf-reader` ✅ | PDF Reader | 2 |
| `pdf-bookmark-editor` ✅ | PDF Bookmark Editor | 2 |
| `split-pdf-by-size` ✅ | Split PDF by Size | 2 |
| `split-pdf-every-n-pages` ✅ | Split PDF Every N Pages | 2 |
| `remove-blank-pages-from-pdf` ✅ | Remove Blank Pages from PDF | 2 |
| `merge-pdf-and-images` ✅ | Merge PDF and Images | 2 |
| `pdf-file-size-checker` ✅ | PDF File Size Checker | 2 |

| `cookie-policy-generator` ✅ | Cookie Policy Generator | 35 |
| `disclaimer-generator` ✅ | Disclaimer Generator | 35 |
### 4.20 Data (`data`)

| Slug | H1 | P |
|---|---|---|
| `csv-formatter` ✅ | CSV Formatter | 2 |
| `csv-to-tsv` ✅ | CSV to TSV | 2 |
| `tsv-to-csv` ✅ | TSV to CSV | 2 |
| `csv-to-sql` ✅ | CSV to SQL | 2 |
| `csv-to-xml` ✅ | CSV to XML | 2 |
| `xml-to-csv` ✅ | XML to CSV | 2 |
| `csv-to-markdown` ✅ | CSV to Markdown | 2 |
| `markdown-to-csv` ✅ | Markdown to CSV | 2 |
| `csv-to-html` ✅ | CSV to HTML | 2 |
| `html-table-to-csv` ✅ | HTML Table to CSV | 2 |
| `csv-column-extractor` ✅ | CSV Column Extractor | 2 |
| `csv-sorter` ✅ | CSV Sorter | 2 |
| `csv-filter` ✅ | CSV Filter | 2 |
| `csv-deduplicator` ✅ | CSV Deduplicator | 2 |
| `csv-transposer` ✅ | CSV Transposer | 2 |
| `csv-statistics-calculator` ✅ | CSV Statistics Calculator | 2 |
| `csv-chart-generator` ✅ | CSV Chart Generator | 2 |
| `csv-validator` ✅ | CSV Validator | 2 |
| `tsv-to-json` ✅ | TSV to JSON | 2 |
| `xml-to-yaml` ✅ | XML to YAML | 2 |
| `yaml-to-xml` ✅ | YAML to XML | 2 |
| `xml-validator` ✅ | XML Validator | 2 |
| `csv-diff-checker` ✅ | CSV Diff Checker | 2 |
| `csv-merge` ✅ | CSV Merge | 2 |
| `csv-cleaner` ✅ | CSV Cleaner | 3 |
| `csv-deduplicate` → `csv-deduplicator` | Redirect alias, no duplicate page | 3 |

### 4.21 Construction and utilities (`utilities`)

| Slug | H1 | P |
|---|---|---|
| `bigha-to-sq-ft-calculator` ✅ | Bigha to Sq Ft Calculator | 33 |
| `brick-calculator` ✅ | Brick Calculator | 33 |
| `carpet-area-calculator` ✅ | Carpet Area Calculator | 33 |
| `cement-calculator` ✅ | Cement Calculator | 33 |
| `concrete-calculator` ✅ | Concrete Calculator | 33 |
| `flooring-calculator` ✅ | Flooring Calculator | 33 |
| `paint-calculator` ✅ | Paint Calculator | 33 |
| `rebar-weight-calculator` ✅ | Rebar Weight Calculator | 33 |
| `roofing-calculator` ✅ | Roofing Calculator | 33 |
| `staircase-calculator` ✅ | Staircase Calculator | 33 |
| `tile-calculator` ✅ | Tile Calculator | 33 |
| `unit-converter-for-land-india` ✅ | Unit Converter for Land India | 33 |
| `wallpaper-calculator` ✅ | Wallpaper Calculator | 33 |

| `csv-to-xlsx` ✅ | CSV to XLSX | 35 |
| `docx-to-txt` ✅ | DOCX to TXT | 35 |
| `markdown-to-docx` ✅ | Markdown to DOCX | 35 |
| `txt-to-docx` ✅ | TXT to DOCX | 35 |
| `xlsx-to-csv` ✅ | XLSX to CSV | 35 |
## 5. Programmatic variants (long-tail pages from one component)

These pages reuse one component with a preset. Each gets its own URL, title, H1, intro and FAQ, so they rank for the exact phrase. Store the presets in the registry, not in separate components. Each variant must have its own original intro text; do not ship identical pages with only the number changed.

**File size targets (PDF and image):**
- `compress-pdf-to-50kb`, `-100kb`, `-200kb`, `-300kb`, `-500kb`, `-1mb`, `-2mb`
- `resize-image-to-20kb`, `-30kb`, `-50kb`, `-100kb`, `-200kb`, `-500kb`
- `compress-jpg-to-100kb`, `compress-png-to-100kb`

**Photo sizes (India forms):**
- `passport-size-photo-maker` (35 x 45 mm), `resize-photo-for-aadhaar`, `resize-photo-for-pan-card`, `resize-signature-for-form`

**Unit pairs (each links back to the main converter):**
- `kg-to-lbs`, `lbs-to-kg`, `cm-to-inches`, `inches-to-cm`, `feet-to-cm`, `celsius-to-fahrenheit`, `fahrenheit-to-celsius`, `km-to-miles`, `miles-to-km`, `mb-to-gb`, `gb-to-mb`, `liters-to-gallons`, `sq-ft-to-sq-m`

**GST rate pages:**
- `gst-calculator-5-percent`, `-12-percent`, `-18-percent`, `-28-percent`

**Loan and SIP presets:**
- `home-loan-emi-calculator`, `car-loan-emi-calculator`, `personal-loan-emi-calculator`, `sip-calculator-for-1000-per-month`

Rule of thumb: add a variant only if people search that exact phrase and the page can say something useful that is specific to it.

## 6. Not allowed

- Tools that need a server, an API key or a network call (live currency rates, IP lookup, YouTube downloaders, social-media downloaders, URL shorteners, AI text generators).
- Tools that upload user files anywhere.
- Copying competitor names, copy, tool order, layouts or icons.
- Keyword stuffing, hidden text, or pages with the same body text under different titles.
- Tool names that are not search phrases (mascots, puns, brand names).

## 7. Checklist for every new tool

- [ ] Slug and H1 match this catalog (or the new tool is added here first, with phase and category).
- [ ] Added to `src/config/tools.ts` with keyword, aliases, phase, description and lazy `load`.
- [ ] Title, meta description, intro, steps, FAQ and JSON-LD present and original.
- [ ] 4–6 related-tool links.
- [ ] Works offline with no network request (check the Network tab).
- [ ] Added to the sitemap, and the page is pre-rendered in the HTML.
- [ ] Uses the bento card, all three themes (light, dark, sketch) and CSS variables only, per `AGENTS.md`.
- [ ] `next build` passes and route count and build time were checked.

## 8. Counts

1435 registry slugs after phase 35: 1145 catalog tools from phases 1–35 and 290 generated India presets. Phases 33–35 add 79 registry tools (25 + 25 + 29). The browser-buildable backlog is now 0; any future backend or hybrid tools need a separate scoped plan and privacy review.
