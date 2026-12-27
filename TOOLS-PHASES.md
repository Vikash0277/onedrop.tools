# TOOLS-PHASES.md — Phased build roadmap

Single source of truth for what is built and what comes next. Use this file with `AGENTS.md`, `TOOLS-SEO.md`, `TOOL-CARDS.md` and `TOOLS-INDIA.md`. Every phase is a small, shippable batch of browser-only tools. Do not rename or delete an existing public slug.

## Status at phase 15

- **Registry:** 932 slugs — 642 catalog tools built in phases 1–15 plus 290 generated India presets from `indian-tools` (see `TOOLS-INDIA.md`).
- **Remaining browser-buildable backlog:** 504 tools, planned below as phases 16–35 (25 tools per phase, with the final phase at 29).
- **Out of scope for these phases:** Backend and Hybrid entries need a server, API or other non-browser capability. Do not add them unless the product scope changes explicitly.
- **Branch used for phases 12–15:** `indian-tools` (pushed to `origin/indian-tools`). `main` is still at phase 11; merge or branch from the current tip before starting phase 16.

## How another agent continues

1. Pick the first unfinished phase (currently **phase 16**). Check every slug in `src/config/tools.ts` first; if an entry already exists, skip it and keep the batch near 25.
2. Add pure logic in `src/lib/engines/` with tests (`node:test`) and a small client component in `src/components/tools/`. Reuse shared pieces: `MathCalcTool.tsx` for field-driven calculators, `SeoDefinitionTool.tsx` for field-driven generators, `UnitPairTools.tsx` for one-factor unit pairs, `TextTransformStudio.tsx` for text transforms, and `ResultActions.tsx` for copy/download.
3. Register each tool in `src/config/tools.ts` (`slug`, `name`, `shortDesc`, `category`, `keywords`, `span`, `iconName`, unique card `preview`, `seoTitle`, `seoDescription`, `intro`, `howTo`, `related`, `faqs`) and wire its component in `src/components/tools/ToolRenderer.tsx`.
4. Add all its slugs to `src/components/tools/ToolRenderer.tsx`, add a batch test in `src/config/tools.test.ts`, and add rows to `TOOLS-SEO.md`.
5. Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run check:slugs` and `npm run build`. Check at least one representative tool in `light`, `dark` and `sketch` at 1440, 900 and 390 px, with keyboard only, and confirm the Network tab stays empty of user data.
6. Commit with a conventional message (`feat: add phase N ...`) and push. Mark the phase complete in this file in the same commit.

### Non-negotiable quality gates per tool

- **SEO:** `seoTitle + " | tooldrop"` ≤ 60 chars, `seoDescription` 140–160 chars, `intro` > 80 chars, 3–5 `howTo` steps, 3–5 FAQs, 4–6 existing `related` slugs. The H1 (`name`) must be the exact search phrase.
- **Card preview:** unique per tool (no duplicate preview objects), every line ≤ 28 UTF-16 units, no hex colours, no “lorem”.
- **Themes/layout:** bento cards, semantic CSS tokens only, all three themes, no `dark:` colour classes, no Tailwind palette colours, no hardcoded colours. New tokens must be added to `:root`, `.dark` and `.sketch` together.
- **Privacy/offline:** no uploads, no user content in URLs, storage, logs or analytics; no runtime CDN or Google Fonts. Show inline errors and empty states. Copy and download actions belong in result cards.
- **Heavy work:** files over 50 MB run in a Web Worker with progress and cancel. Lazy-load heavy libraries only in the tool that needs them.
- **India tools:** follow `TOOLS-INDIA.md` rules — one dated data file for tax/GST/land/exam data, editable land factors, “not advice” notice, and never generate official documents or call unapproved APIs.

## Completed phases

| Phase | Theme | Tools | Status |
|---|---|---:|---|
| 1–7 | Core catalog (PDF, image, text, developer, security, QR, design, health, students, real estate, legal, data, finance, India business, utilities) | 446 | ✅ Built |
| 8 | Security utilities | 25 | ✅ Built |
| 9 | PDF tools | 22 | ✅ Built |
| 10 | Text tools | 25 | ✅ Built |
| 11 | Developer tools | 25 | ✅ Built |
| 12 | Text phase 4 | 24 | ✅ Built |
| 13 | Unit-pair converters | 25 | ✅ Built |
| 14 | Math and statistics calculators | 25 | ✅ Built |
| 15 | Geometry/number/electrical calculators + SEO/schema generators | 25 | ✅ Built |


### Phase 12 — text tools (24)

`glitch-text-generator`, `vaporwave-text-generator`, `remove-punctuation`, `remove-numbers-from-text`, `extract-emails-from-text`, `extract-urls-from-text`, `extract-numbers-from-text`, `extract-hashtags`, `word-frequency-counter`, `list-to-text`, `random-sentence-generator`, `text-splitter`, `text-joiner`, `text-truncator`, `text-padder`, `markdown-previewer`, `text-to-emoji`, `emoji-picker`, `unicode-character-lookup`, `unicode-to-text`, `zalgo-text-generator`, `tweet-character-counter`, `bio-character-counter`, `sms-character-counter`


### Phase 13 — unit-pair converters (25)

Implemented in `src/lib/engines/unitPairs.ts` + `src/components/tools/utilities/UnitPairTools.tsx`; tests in `unitPairs.test.ts`. Each pair links back to its main converter.


`km-to-m`, `km-to-feet`, `km-to-inches`, `km-to-cm`, `miles-to-feet`, `m-to-feet`, `feet-to-inches`, `cm-to-feet`, `kg-to-g`, `lbs-to-oz`, `lbs-to-g`, `g-to-oz`, `oz-to-g`, `liters-to-ml`, `gallons-to-liters`, `cups-to-ml`, `sq-ft-to-sq-yards`, `acres-to-sq-ft`, `hectares-to-sq-m`, `hours-to-minutes`, `minutes-to-seconds`, `days-to-hours`, `kb-to-mb`, `kmh-to-mph`, `celsius-to-kelvin`


### Phase 14 — math and statistics calculators (25)

Implemented in `src/lib/engines/mathPhase1.ts` + `src/components/tools/utilities/MathCalcTool.tsx`; tests in `mathPhase1.test.ts`.


`percentage-difference-calculator`, `percentage-increase-calculator`, `percentage-decrease-calculator`, `mean-median-mode-calculator`, `proportion-calculator`, `mixed-number-calculator`, `exponent-calculator`, `square-root-calculator`, `cube-root-calculator`, `log-calculator`, `factorial-calculator`, `prime-factorization-calculator`, `gcd-calculator`, `lcm-calculator`, `linear-equation-solver`, `system-of-equations-solver`, `variance-calculator`, `permutation-calculator`, `combination-calculator`, `probability-calculator`, `determinant-calculator`, `vector-calculator`, `triangle-calculator`, `pythagorean-theorem-calculator`, `circle-calculator`


### Phase 15 — geometry, number, electrical and SEO tools (25)

Math component: `src/lib/engines/mathPhase2.ts` (`MathCalcTool.tsx`); SEO component: `src/lib/engines/seoPhase2.ts` + `src/components/tools/utilities/SeoDefinitionTool.tsx`; tests in `mathPhase2.test.ts` and `seoPhase2.test.ts`.


`rectangle-area-calculator`, `triangle-area-calculator`, `sphere-volume-calculator`, `cylinder-volume-calculator`, `cone-volume-calculator`, `slope-calculator`, `distance-calculator`, `midpoint-calculator`, `random-number-picker`, `sig-fig-calculator`, `scientific-notation-converter`, `binary-calculator`, `hex-calculator`, `ohms-law-calculator`, `resistor-color-code-calculator`, `voltage-drop-calculator`, `twitter-card-generator`, `article-schema-generator`, `local-business-schema-generator`, `breadcrumb-schema-generator`, `sitemap-xml-generator-from-list`, `title-tag-length-checker`, `meta-description-length-checker`, `serp-snippet-preview`, `hreflang-tag-generator`


## Remaining browser backlog by phase

Category totals in the remaining backlog: Image 117, Converters 117, Developer 65, Finance 23, Random and Fun 23, Design 20, Date and Time 19, QR and Barcodes 17, Audio and Video 16, Sharing and Storage 14, Construction 13, Security 12, Education 12, Health 8, India Business 8, Network 8, Documents 6, SEO and Web 4, Text 2.


Each phase below lists `slug` — suggested H1/working title (category, base/variant). Titles not recovered from the old backlog list are derived from the slug; write an original H1 that follows `TOOLS-SEO.md` when building. Always check the live registry before starting because other agents may have completed a phase or added nearby tools.

### Phase 16 — 25 tools

**Image** (25)

- `add-background-to-image` — Add Background to Image (base)
- `add-shadow-to-image` — Add Shadow to Image (base)
- `amazon-product-image-resizer` — Amazon Product Image Resizer (variant)
- `avif-to-bmp` — AVIF to BMP (variant)
- `avif-to-gif` — AVIF to GIF (variant)
- `avif-to-ico` — AVIF to ICO (variant)
- `avif-to-png` — AVIF to PNG (variant)
- `avif-to-tiff` — AVIF to TIFF (variant)
- `avif-to-webp` — AVIF to WebP (variant)
- `banner-maker` — Banner Maker (base)
- `black-and-white-photo` — Black and White Photo (base)
- `bmp-to-avif` — BMP to AVIF (variant)
- `bmp-to-gif` — BMP to GIF (variant)
- `bmp-to-ico` — BMP to ICO (variant)
- `bmp-to-jpg` — BMP to JPG (variant)
- `bmp-to-png` — BMP to PNG (variant)
- `bmp-to-tiff` — BMP to TIFF (variant)
- `bmp-to-webp` — BMP to WebP (variant)
- `brightness-contrast-editor` — Brightness Contrast Editor (base)
- `change-image-dpi` — Change Image DPI (base)
- `circle-image-cropper` — Circle Image Cropper (base)
- `color-replace-in-image` — Color Replace in Image (base)
- `compress-gif` — Compress GIF (base)
- `compress-jpg-to-200kb` — Compress JPG to 200kb (variant)
- `compress-jpg-to-50kb` — Compress JPG to 50kb (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 17 — 25 tools

**Image** (25)

- `compress-png-to-200kb` — Compress PNG to 200kb (variant)
- `compress-webp` — Compress WebP (base)
- `discord-avatar-resizer` — Discord Avatar Resizer (variant)
- `duotone-image-maker` — Duotone Image Maker (base)
- `etsy-listing-image-resizer` — Etsy Listing Image Resizer (variant)
- `facebook-cover-photo-resizer` — Facebook Cover Photo Resizer (variant)
- `facebook-post-size-resizer` — Facebook Post Size Resizer (variant)
- `favicon-sizes-generator` — Favicon Sizes Generator (variant)
- `flipkart-product-image-resizer` — Flipkart Product Image Resizer (variant)
- `gif-to-avif` — GIF to AVIF (variant)
- `gif-to-bmp` — GIF to BMP (variant)
- `gif-to-ico` — GIF to ICO (variant)
- `gif-to-jpg` — GIF to JPG (variant)
- `gif-to-png` — GIF to PNG (variant)
- `gif-to-tiff` — GIF to TIFF (variant)
- `gif-to-webp` — GIF to WebP (variant)
- `google-business-photo-resizer` — Google Business Photo Resizer (variant)
- `heic-to-avif` — HEIC to AVIF (variant)
- `heic-to-bmp` — HEIC to BMP (variant)
- `heic-to-gif` — HEIC to GIF (variant)
- `heic-to-ico` — HEIC to ICO (variant)
- `heic-to-tiff` — HEIC to TIFF (variant)
- `heic-to-webp` — HEIC to WebP (variant)
- `image-aspect-ratio-changer` — Image Aspect Ratio Changer (base)
- `image-comparison-slider` — Image Comparison Slider (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 18 — 25 tools

**Image** (25)

- `image-cropper-by-ratio` — Image Cropper by Ratio (base)
- `image-dpi-checker` — Image DPI Checker (base)
- `image-flip-horizontal` — Image Flip Horizontal (base)
- `image-merger` — Image Merger (base)
- `image-sharpener` — Image Sharpener (base)
- `image-size-checker` — Image Size Checker (base)
- `image-splitter` — Image Splitter (base)
- `image-to-pixel-art` — Image to Pixel Art (base)
- `image-to-svg-tracer` — Image to SVG Tracer (base)
- `instagram-post-size-resizer` — Instagram Post Size Resizer (variant)
- `instagram-reel-cover-resizer` — Instagram Reel Cover Resizer (variant)
- `instagram-story-size-resizer` — Instagram Story Size Resizer (variant)
- `jpg-to-bmp` — JPG to BMP (variant)
- `jpg-to-gif` — JPG to GIF (variant)
- `jpg-to-ico` — JPG to ICO (variant)
- `jpg-to-tiff` — JPG to TIFF (variant)
- `linkedin-banner-resizer` — Linkedin Banner Resizer (variant)
- `linkedin-post-size-resizer` — Linkedin Post Size Resizer (variant)
- `mirror-image` — Mirror Image (base)
- `photo-filter-editor` — Photo Filter Editor (base)
- `pinterest-pin-size-resizer` — Pinterest Pin Size Resizer (variant)
- `png-to-avif` — PNG to AVIF (variant)
- `png-to-bmp` — PNG to BMP (variant)
- `png-to-gif` — PNG to GIF (variant)
- `png-to-ico` — PNG to ICO (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 19 — 25 tools

**Image** (25)

- `png-to-tiff` — PNG to TIFF (variant)
- `profile-picture-maker` — Profile Picture Maker (base)
- `resume-photo-resizer` — Resume Photo Resizer (variant)
- `reverse-gif` — Reverse GIF (base)
- `screenshot-beautifier` — Screenshot Beautifier (base)
- `sepia-filter` — Sepia Filter (base)
- `shopify-product-image-resizer` — Shopify Product Image Resizer (variant)
- `snapchat-geofilter-resizer` — Snapchat Geofilter Resizer (variant)
- `speed-up-gif` — Speed Up GIF (base)
- `svg-to-avif` — SVG to AVIF (variant)
- `svg-to-bmp` — SVG to BMP (variant)
- `svg-to-gif` — SVG to GIF (variant)
- `svg-to-ico` — SVG to ICO (variant)
- `svg-to-jpg` — SVG to JPG (variant)
- `svg-to-tiff` — SVG to TIFF (variant)
- `svg-to-webp` — SVG to WebP (variant)
- `telegram-sticker-resizer` — Telegram Sticker Resizer (variant)
- `thumbnail-maker` — Thumbnail Maker (base)
- `tiff-to-avif` — TIFF to AVIF (variant)
- `tiff-to-bmp` — TIFF to BMP (variant)
- `tiff-to-gif` — TIFF to GIF (variant)
- `tiff-to-ico` — TIFF to ICO (variant)
- `tiff-to-jpg` — TIFF to JPG (variant)
- `tiff-to-png` — TIFF to PNG (variant)
- `tiff-to-webp` — TIFF to WebP (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 20 — 25 tools

**Image** (17)

- `tiktok-cover-resizer` — Tiktok Cover Resizer (variant)
- `transparent-background-maker` — Transparent Background Maker (base)
- `twitch-banner-resizer` — Twitch Banner Resizer (variant)
- `twitter-header-resizer` — Twitter Header Resizer (variant)
- `twitter-post-size-resizer` — Twitter Post Size Resizer (variant)
- `vignette-effect-editor` — Vignette Effect Editor (base)
- `visa-photo-resizer` — Visa Photo Resizer (variant)
- `wallpaper-resizer` — Wallpaper Resizer (base)
- `webp-to-avif` — WebP to AVIF (variant)
- `webp-to-bmp` — WebP to BMP (variant)
- `webp-to-gif` — WebP to GIF (variant)
- `webp-to-ico` — WebP to ICO (variant)
- `webp-to-tiff` — WebP to TIFF (variant)
- `whatsapp-dp-resizer` — Whatsapp Dp Resizer (variant)
- `whatsapp-status-resizer` — Whatsapp Status Resizer (variant)
- `youtube-banner-resizer` — Youtube Banner Resizer (variant)
- `youtube-thumbnail-resizer` — Youtube Thumbnail Resizer (variant)

**Converters** (8)

- `acres-to-hectares` — Acres to Hectares (variant)
- `acres-to-sq-m` — Acres to Sq. M (variant)
- `acres-to-sq-yards` — Acres to Sq. Yards (variant)
- `angle-converter` — Angle Converter (base)
- `bandwidth-calculator` — Bandwidth Calculator (base)
- `bra-size-converter` — Bra Size Converter (base)
- `cm-to-km` — cm to km (variant)
- `cm-to-m` — cm to M (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 21 — 25 tools

**Converters** (25)

- `cm-to-miles` — cm to Miles (variant)
- `cmyk-to-rgb` — CMYK to RGB (base)
- `crore-to-billion` — Crore to Billion (base)
- `cups-to-gallons` — Cups to Gallons (variant)
- `cups-to-liters` — Cups to Liters (variant)
- `cups-to-pints` — Cups to Pints (variant)
- `days-to-minutes` — Days to Minutes (variant)
- `days-to-seconds` — Days to Seconds (variant)
- `days-to-weeks` — Days to Weeks (variant)
- `energy-converter` — Energy Converter (base)
- `fahrenheit-to-kelvin` — Fahrenheit to Kelvin (variant)
- `feet-to-km` — Feet to km (variant)
- `feet-to-m` — Feet to M (variant)
- `feet-to-miles` — Feet to Miles (variant)
- `file-download-time-calculator` — File Download Time Calculator (base)
- `frequency-converter` — Frequency Converter (base)
- `fuel-consumption-converter` — Fuel Consumption Converter (base)
- `g-to-kg` — G to kg (variant)
- `g-to-lbs` — G to lbs (variant)
- `g-to-tonnes` — G to Tonnes (variant)
- `gallons-to-cups` — Gallons to Cups (variant)
- `gallons-to-ml` — Gallons to ml (variant)
- `gallons-to-pints` — Gallons to Pints (variant)
- `gb-to-kb` — GB to KB (variant)
- `gb-to-tb` — GB to TB (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 22 — 25 tools

**Converters** (25)

- `grams-to-cups` — Grams to Cups (base)
- `hectares-to-acres` — Hectares to Acres (variant)
- `hectares-to-sq-ft` — Hectares to Sq. Ft (variant)
- `hectares-to-sq-yards` — Hectares to Sq. Yards (variant)
- `hours-to-days` — Hours to Days (variant)
- `hours-to-seconds` — Hours to Seconds (variant)
- `hours-to-weeks` — Hours to Weeks (variant)
- `hsl-to-rgb` — HSL to RGB (base)
- `inches-to-feet` — Inches to Feet (variant)
- `inches-to-km` — Inches to km (variant)
- `inches-to-m` — Inches to M (variant)
- `inches-to-miles` — Inches to Miles (variant)
- `kb-to-gb` — KB to GB (variant)
- `kb-to-tb` — KB to TB (variant)
- `kelvin-to-celsius` — Kelvin to Celsius (variant)
- `kelvin-to-fahrenheit` — Kelvin to Fahrenheit (variant)
- `kg-to-oz` — kg to oz (variant)
- `kg-to-tonnes` — kg to Tonnes (variant)
- `kmh-to-knots` — km/h to Knots (variant)
- `knots-to-kmh` — Knots to km/h (variant)
- `knots-to-mph` — Knots to mph (variant)
- `lakh-to-million` — Lakh to Million (base)
- `lbs-to-tonnes` — lbs to Tonnes (variant)
- `liters-to-cups` — Liters to Cups (variant)
- `liters-to-pints` — Liters to Pints (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 23 — 25 tools

**Converters** (25)

- `m-to-cm` — M to cm (variant)
- `m-to-inches` — M to Inches (variant)
- `m-to-km` — M to km (variant)
- `m-to-miles` — M to Miles (variant)
- `mb-to-kb` — MB to KB (variant)
- `mb-to-tb` — MB to TB (variant)
- `miles-to-cm` — Miles to cm (variant)
- `miles-to-inches` — Miles to Inches (variant)
- `miles-to-m` — Miles to M (variant)
- `minutes-to-days` — Minutes to Days (variant)
- `minutes-to-hours` — Minutes to Hours (variant)
- `minutes-to-weeks` — Minutes to Weeks (variant)
- `ml-to-cups` — ml to Cups (variant)
- `ml-to-gallons` — ml to Gallons (variant)
- `ml-to-liters` — ml to Liters (variant)
- `ml-to-pints` — ml to Pints (variant)
- `mph-to-kmh` — mph to km/h (variant)
- `mph-to-knots` — mph to Knots (variant)
- `number-to-indian-words` — Number to Indian Words (base)
- `oz-to-kg` — oz to kg (variant)
- `oz-to-lbs` — oz to lbs (variant)
- `oz-to-tonnes` — oz to Tonnes (variant)
- `paper-size-converter` — Paper Size Converter (base)
- `pints-to-cups` — Pints to Cups (variant)
- `pints-to-gallons` — Pints to Gallons (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 24 — 25 tools

**Converters** (25)

- `pints-to-liters` — Pints to Liters (variant)
- `pints-to-ml` — Pints to ml (variant)
- `power-converter` — Power Converter (base)
- `ppi-calculator` — Ppi Calculator (base)
- `pressure-converter` — Pressure Converter (base)
- `rgb-to-cmyk` — RGB to CMYK (base)
- `rgb-to-hsl` — RGB to HSL (base)
- `ring-size-converter` — Ring Size Converter (base)
- `screen-size-converter` — Screen Size Converter (base)
- `seconds-to-days` — Seconds to Days (variant)
- `seconds-to-hours` — Seconds to Hours (variant)
- `seconds-to-minutes` — Seconds to Minutes (variant)
- `seconds-to-weeks` — Seconds to Weeks (variant)
- `sq-ft-to-acres` — Sq. Ft to Acres (variant)
- `sq-ft-to-hectares` — Sq. Ft to Hectares (variant)
- `sq-m-to-acres` — Sq. M to Acres (variant)
- `sq-m-to-hectares` — Sq. M to Hectares (variant)
- `sq-m-to-sq-yards` — Sq. M to Sq. Yards (variant)
- `sq-yards-to-acres` — Sq. Yards to Acres (variant)
- `sq-yards-to-hectares` — Sq. Yards to Hectares (variant)
- `sq-yards-to-sq-ft` — Sq. Yards to Sq. Ft (variant)
- `sq-yards-to-sq-m` — Sq. Yards to Sq. M (variant)
- `tablespoons-to-ml` — Tablespoons to ml (base)
- `tb-to-gb` — TB to GB (variant)
- `tb-to-kb` — TB to KB (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 25 — 25 tools

**Converters** (9)

- `tb-to-mb` — TB to MB (variant)
- `tonnes-to-g` — Tonnes to G (variant)
- `tonnes-to-kg` — Tonnes to kg (variant)
- `tonnes-to-lbs` — Tonnes to lbs (variant)
- `tonnes-to-oz` — Tonnes to oz (variant)
- `weeks-to-days` — Weeks to Days (variant)
- `weeks-to-hours` — Weeks to Hours (variant)
- `weeks-to-minutes` — Weeks to Minutes (variant)
- `weeks-to-seconds` — Weeks to Seconds (variant)

**Developer** (16)

- `ascii-table-reference` — ASCII Table Reference (base)
- `basic-auth-generator` — Basic Auth Generator (base)
- `bitwise-calculator` — Bitwise Calculator (base)
- `color-blindness-simulator` — Color Blindness Simulator (base)
- `css-button-generator` — CSS Button Generator (base)
- `css-clamp-generator` — CSS Clamp Generator (base)
- `css-clip-path-generator` — CSS Clip Path Generator (base)
- `css-filter-generator` — CSS Filter Generator (base)
- `css-keyframes-generator` — CSS Keyframes Generator (base)
- `css-selector-tester` — CSS Selector Tester (base)
- `css-text-shadow-generator` — CSS Text Shadow Generator (base)
- `css-transform-generator` — CSS Transform Generator (base)
- `css-triangle-generator` — CSS Triangle Generator (base)
- `css-unit-converter` — CSS Unit Converter (base)
- `csv-cleaner` — CSV Cleaner (base)
- `csv-deduplicate` — CSV Deduplicate (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 26 — 25 tools

**Developer** (25)

- `csv-split` — CSV Split (base)
- `csv-to-html-table` — CSV to HTML Table (base)
- `csv-to-markdown-table` — CSV to Markdown Table (base)
- `csv-to-yaml` — CSV to YAML (variant)
- `csv-viewer` — CSV Viewer (base)
- `curl-to-python` — Curl to Python (base)
- `date-format-generator` — Date Format Generator (base)
- `decimal-to-hex` — Decimal to HEX (base)
- `epoch-converter` — Epoch Converter (base)
- `excel-to-json` — Excel to JSON (base)
- `fake-address-generator-india` — Fake Address Generator India (base)
- `fake-name-generator` — Fake Name Generator (base)
- `hex-to-decimal` — HEX to Decimal (base)
- `html-color-codes` — HTML Color Codes (base)
- `html-to-csv` — HTML to CSV (variant)
- `html-to-json` — HTML to JSON (variant)
- `html-to-xlsx` — HTML to XLSX (variant)
- `htpasswd-generator` — Htpasswd Generator (base)
- `http-headers-reference` — HTTP Headers Reference (base)
- `javascript-obfuscator` — JavaScript Obfuscator (base)
- `json-to-excel` — JSON to Excel (base)
- `json-to-go` — JSON to Go (base)
- `json-to-html` — JSON to HTML (variant)
- `json-to-java-class` — JSON to Java Class (base)
- `json-to-kotlin-class` — JSON to Kotlin Class (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 27 — 25 tools

**Developer** (24)

- `json-to-python-class` — JSON to Python Class (base)
- `json-to-sql` — JSON to SQL (base)
- `json-to-tsv` — JSON to TSV (variant)
- `jwt-generator` — JWT Generator (base)
- `keyboard-event-tester` — Keyboard Event Tester (base)
- `ksuid-generator` — Ksuid Generator (base)
- `mime-types-reference` — Mime Types Reference (base)
- `mock-data-generator` — Mock Data Generator (base)
- `nanoid-generator` — Nanoid Generator (base)
- `neumorphism-generator` — Neumorphism Generator (base)
- `nginx-config-generator` — Nginx Config Generator (base)
- `octal-to-decimal` — Octal to Decimal (base)
- `regex-cheat-sheet` — Regex Cheat Sheet (base)
- `screen-resolution-checker` — Screen Resolution Checker (base)
- `sql-to-csv` — SQL to CSV (base)
- `sql-to-json` — SQL to JSON (base)
- `svg-to-css-background` — SVG to CSS Background (base)
- `svg-to-jsx` — SVG to JSX (base)
- `text-compare` — Text Compare (base)
- `xlsx-to-html` — XLSX to HTML (variant)
- `xlsx-to-xml` — XLSX to XML (variant)
- `xml-to-xlsx` — XML to XLSX (variant)
- `xpath-tester` — XPath Tester (base)
- `yaml-to-csv` — YAML to CSV (variant)

**Finance** (1)

- `brokerage-calculator` — Brokerage Calculator (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 28 — 25 tools

**Finance** (22)

- `budget-planner` — Budget Planner (base)
- `cash-flow-calculator` — Cash Flow Calculator (base)
- `commission-calculator` — Commission Calculator (base)
- `credit-card-interest-calculator` — Credit Card Interest Calculator (base)
- `debt-payoff-calculator` — Debt Payoff Calculator (base)
- `dividend-yield-calculator` — Dividend Yield Calculator (base)
- `emergency-fund-calculator` — Emergency Fund Calculator (base)
- `expense-tracker` — Expense Tracker (base)
- `fire-calculator` — Fire Calculator (base)
- `gross-margin-calculator` — Gross Margin Calculator (base)
- `home-loan-tax-benefit-calculator` — Home Loan Tax Benefit Calculator (base)
- `irr-calculator` — IRR Calculator (base)
- `loan-eligibility-calculator` — Loan Eligibility Calculator (base)
- `net-worth-calculator` — Net Worth Calculator (base)
- `npv-calculator` — NPV Calculator (base)
- `retirement-calculator` — Retirement Calculator (base)
- `roi-calculator` — ROI Calculator (base)
- `sales-tax-calculator` — Sales Tax Calculator (base)
- `savings-goal-calculator` — Savings Goal Calculator (base)
- `stock-average-calculator` — Stock Average Calculator (base)
- `vat-calculator` — VAT Calculator (base)
- `xirr-calculator` — XIRR Calculator (base)

**Random and Fun** (3)

- `2048-game-lite` — 2048 Game Lite (base)
- `bingo-card-generator` — Bingo Card Generator (base)
- `click-counter` — Click Counter (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 29 — 25 tools

**Random and Fun** (20)

- `color-memory-game` — Color Memory Game (base)
- `crossword-maker` — Crossword Maker (base)
- `hashtag-ideas-local` — Hashtag Ideas Local (base)
- `lottery-number-generator` — Lottery Number Generator (base)
- `name-generator-baby` — Name Generator Baby (base)
- `name-generator-business` — Name Generator Business (base)
- `random-color-generator` — Random Color Generator (base)
- `random-joke-local` — Random Joke Local (base)
- `random-password-fun` — Random Password Fun (base)
- `random-quote-local` — Random Quote Local (base)
- `reaction-time-test` — Reaction Time Test (base)
- `rock-paper-scissors` — Rock Paper Scissors (base)
- `scoreboard-keeper` — Scoreboard Keeper (base)
- `sudoku-generator` — Sudoku Generator (base)
- `sudoku-solver` — Sudoku Solver (base)
- `tally-counter` — Tally Counter (base)
- `tic-tac-toe-online` — Tic Tac Toe Online (base)
- `truth-or-dare-generator` — Truth or Dare Generator (base)
- `username-ideas-generator` — Username Ideas Generator (base)
- `word-search-maker` — Word Search Maker (base)

**Design** (5)

- `blob-shape-generator` — Blob Shape Generator (base)
- `color-blindness-palette-checker` — Color Blindness Palette Checker (base)
- `color-tints-generator` — Color Tints Generator (base)
- `css-pattern-generator` — CSS Pattern Generator (base)
- `device-frame-generator` — Device Frame Generator (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 30 — 25 tools

**Design** (15)

- `favicon-from-text` — Favicon from Text (base)
- `flyer-maker-simple` — Flyer Maker Simple (base)
- `font-pairing-ideas` — Font Pairing Ideas (base)
- `instagram-story-maker` — Instagram Story Maker (base)
- `logo-text-maker` — Logo Text Maker (base)
- `mockup-phone-screenshot-frame` — Mockup Phone Screenshot Frame (base)
- `name-badge-maker` — Name Badge Maker (base)
- `noise-texture-generator` — Noise Texture Generator (base)
- `og-image-maker` — Og Image Maker (base)
- `poster-maker-simple` — Poster Maker Simple (base)
- `simple-logo-maker` — Simple Logo Maker (base)
- `svg-wave-generator` — SVG Wave Generator (base)
- `tailwind-color-shades-generator` — Tailwind Color Shades Generator (base)
- `wave-divider-generator` — Wave Divider Generator (base)
- `youtube-thumbnail-maker` — Youtube Thumbnail Maker (base)

**Date and Time** (10)

- `alarm-clock-online` — Alarm Clock Online (base)
- `anniversary-calculator` — Anniversary Calculator (base)
- `birthday-countdown-timer` — Birthday Countdown Timer (base)
- `date-to-day-converter` — Date to Day Converter (base)
- `day-of-week-calculator` — Day of Week Calculator (base)
- `hijri-date-converter` — Hijri Date Converter (base)
- `hours-calculator` — Hours Calculator (base)
- `julian-date-converter` — Julian Date Converter (base)
- `leap-year-checker` — Leap Year Checker (base)
- `military-time-converter` — Military Time Converter (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 31 — 25 tools

**Date and Time** (9)

- `moon-phase-calculator` — Moon Phase Calculator (base)
- `retirement-date-calculator` — Retirement Date Calculator (base)
- `subtract-days-from-date-calculator` — Subtract Days from Date Calculator (base)
- `sunrise-sunset-offline-table` — Sunrise Sunset Offline Table (base)
- `time-card-calculator` — Time Card Calculator (base)
- `time-duration-calculator` — Time Duration Calculator (base)
- `timer-online` — Timer Online (base)
- `unix-time-now` — Unix Time Now (base)
- `zodiac-sign-finder` — Zodiac Sign Finder (base)

**QR and Barcodes** (16)

- `bitcoin-qr-code-generator` — Bitcoin QR Code Generator (base)
- `code128-generator` — Code 128 Generator (base)
- `code39-generator` — Code 39 Generator (base)
- `data-matrix-generator` — Data Matrix Generator (base)
- `ean13-generator` — Ean13 Generator (base)
- `event-qr-code-generator` — Event QR Code Generator (base)
- `isbn-barcode-generator` — ISBN Barcode Generator (base)
- `location-qr-code-generator` — Location QR Code Generator (base)
- `mailto-link-generator` — Mailto Link Generator (base)
- `pdf-qr-code-generator-link` — PDF QR Code Generator Link (base)
- `pdf417-generator` — PDF417 Generator (base)
- `phone-qr-code-generator` — Phone QR Code Generator (base)
- `qr-code-from-image-reader` — QR Code from Image Reader (base)
- `qr-code-with-logo` — QR Code with Logo (base)
- `social-media-qr-code-generator` — Social Media QR Code Generator (base)
- `telegram-link-generator` — Telegram Link Generator (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 32 — 25 tools

**QR and Barcodes** (1)

- `upc-a-generator` — UPC a Generator (base)

**Audio and Video** (16)

- `audio-player-online` — Audio Player Online (base)
- `audio-visualizer` — Audio Visualizer (base)
- `bpm-counter` — Bpm Counter (base)
- `metronome` — Metronome (base)
- `online-piano` — Online Piano (base)
- `speaker-test` — Speaker Test (base)
- `srt-time-shifter` — SRT Time Shifter (base)
- `srt-to-vtt` — SRT to VTT (base)
- `subtitle-editor` — Subtitle Editor (base)
- `tone-generator` — Tone Generator (base)
- `tuner-guitar` — Tuner Guitar (base)
- `tuner-ukulele` — Tuner Ukulele (base)
- `video-player-online` — Video Player Online (base)
- `vtt-to-srt` — VTT to SRT (base)
- `webcam-recorder` — Webcam Recorder (base)
- `white-noise-generator` — White Noise Generator (base)

**Sharing and Storage** (8)

- `bookmark-manager-local` — Bookmark Manager Local (base)
- `clipboard-history-local` — Clipboard History Local (base)
- `drawing-pad` — Drawing Pad (base)
- `flowchart-maker-local` — Flowchart Maker Local (base)
- `habit-tracker-local` — Habit Tracker Local (base)
- `journal-local` — Journal Local (base)
- `kanban-board-local` — Kanban Board Local (base)
- `mind-map-maker-local` — Mind Map Maker Local (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 33 — 25 tools

**Sharing and Storage** (6)

- `online-notepad-local` — Online Notepad Local (base)
- `scratchpad-local` — Scratchpad Local (base)
- `sketch-pad` — Sketch Pad (base)
- `sticky-notes-local` — Sticky Notes Local (base)
- `to-do-list-local` — To Do List Local (base)
- `whiteboard-local` — Whiteboard Local (base)

**Construction** (13)

- `bigha-to-sq-ft-calculator` — Bigha to Sq Ft Calculator (base)
- `brick-calculator` — Brick Calculator (base)
- `carpet-area-calculator` — Carpet Area Calculator (base)
- `cement-calculator` — Cement Calculator (base)
- `concrete-calculator` — Concrete Calculator (base)
- `flooring-calculator` — Flooring Calculator (base)
- `paint-calculator` — Paint Calculator (base)
- `rebar-weight-calculator` — Rebar Weight Calculator (base)
- `roofing-calculator` — Roofing Calculator (base)
- `staircase-calculator` — Staircase Calculator (base)
- `tile-calculator` — Tile Calculator (base)
- `unit-converter-for-land-india` — Unit Converter for Land India (base)
- `wallpaper-calculator` — Wallpaper Calculator (base)

**Security** (6)

- `checksum-verifier` — Checksum Verifier (base)
- `file-decryptor` — File Decryptor (base)
- `file-encryptor` — File Encryptor (base)
- `image-steganography-encoder` — Image Steganography Encoder (base)
- `pgp-key-generator` — PGP Key Generator (base)
- `secure-note-encryptor` — Secure Note Encryptor (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 34 — 25 tools

**Security** (6)

- `sha1-generator` — SHA-1 Generator (base)
- `ssh-key-generator-lite` — SSH Key Generator Lite (base)
- `text-steganography` — Text Steganography (base)
- `two-factor-backup-codes-generator` — Two Factor Backup Codes Generator (base)
- `username-generator` — Username Generator (base)
- `wifi-password-generator` — WiFi Password Generator (base)

**Education** (12)

- `cgpa-calculator` — CGPA Calculator (base)
- `chemical-formula-balancer-lite` — Chemical Formula Balancer Lite (base)
- `final-grade-calculator` — Final Grade Calculator (base)
- `flashcard-maker` — Flashcard Maker (base)
- `gpa-calculator` — GPA Calculator (base)
- `molar-mass-calculator` — Molar Mass Calculator (base)
- `multiplication-table-generator` — Multiplication Table Generator (base)
- `periodic-table-lookup` — Periodic Table Lookup (base)
- `quiz-maker-local` — Quiz Maker Local (base)
- `reading-speed-test` — Reading Speed Test (base)
- `times-table-practice` — Times Table Practice (base)
- `typing-speed-test` — Typing Speed Test (base)

**Health** (7)

- `20-20-20-eye-timer` — 20 20 20 Eye Timer (base)
- `body-fat-calculator` — Body Fat Calculator (base)
- `breathing-exercise-timer` — Breathing Exercise Timer (base)
- `heart-rate-zone-calculator` — Heart Rate Zone Calculator (base)
- `hiit-timer` — Hiit Timer (base)
- `period-calculator` — Period Calculator (base)
- `step-to-km-calculator` — Step to Km Calculator (base)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

### Phase 35 — 29 tools

**Health** (1)

- `workout-timer` — Workout Timer (base)

**India Business** (8)

- `car-loan-emi-calculator-for-10-lakh` — Car Loan EMI Calculator for 10 Lakh (variant)
- `home-loan-emi-calculator-for-20-lakh` — Home Loan EMI Calculator for 20 Lakh (variant)
- `hourly-to-salary-calculator` — Hourly to Salary Calculator (base)
- `ppf-calculator-for-1-5-lakh` — PPF Calculator for 1 5 Lakh (variant)
- `salary-hike-calculator` — Salary Hike Calculator (base)
- `sip-calculator-for-10000-per-month` — SIP Calculator for 10000 Per Month (variant)
- `sip-calculator-for-5000-per-month` — SIP Calculator for 5000 Per Month (variant)
- `visiting-card-qr-maker` — Visiting Card QR Maker (base)

**Network** (8)

- `binary-to-ip` — Binary to IP (base)
- `cidr-calculator` — CIDR Calculator (base)
- `email-header-analyzer-paste` — Email Header Analyzer Paste (base)
- `ip-range-to-cidr` — IP Range to CIDR (base)
- `ip-to-binary` — IP to Binary (base)
- `ipv4-to-ipv6-converter` — IPv4 to IPv6 Converter (base)
- `port-number-reference` — Port Number Reference (base)
- `subnet-calculator` — Subnet Calculator (base)

**Documents** (6)

- `csv-to-xlsx` — CSV to XLSX (variant)
- `docx-to-txt` — DOCX to TXT (variant)
- `markdown-to-docx` — Markdown to DOCX (variant)
- `markdown-to-pdf` — Markdown to PDF (variant)
- `txt-to-docx` — TXT to DOCX (variant)
- `xlsx-to-csv` — XLSX to CSV (variant)

**SEO and Web** (4)

- `canonical-tag-generator` — Canonical Tag Generator (base)
- `cookie-policy-generator` — Cookie Policy Generator (base)
- `disclaimer-generator` — Disclaimer Generator (base)
- `headline-analyzer-local` — Headline Analyzer Local (base)

**Text** (2)

- `hindi-to-english-numerals-converter` — Hindi to English Numerals Converter (variant)
- `text-to-uppercase-hindi` — Text to Uppercase Hindi (variant)

**Done when:** tests, typecheck, lint, slug check and build pass; all three themes and breakpoints verified; `TOOLS-SEO.md` and this phase marked complete.

## Notes for specific categories

- **Image (117 left):** almost all can use the existing canvas/image engine patterns and run client-side. Split editing/filter tools from heavier format converters. Never upload files; provide before/after preview, dimensions, size and download. GIF tools need a lazy-loaded decoder/encoder and a size warning; large files over 50 MB use a Worker with progress/cancel.
- **Converters (117 left):** the 75 easy unit/math pages are done (phases 13–15). Remaining ones include pressure/energy/power/angle/fuel/frequency converters, colour-space pairs, recipe/ring/bra-size/paper/screen sizes, PPI/bandwidth/download-time calculators, and lakh/crore conversions. Use `UnitPairTools.tsx` for simple one-factor pairs and a table/form engine for multi-unit converters. Show the factor, rounding and assumptions; Indian land units belong in `TOOLS-INDIA.md` rules.
- **Developer (65 left):** JSON viewers/tree/sort/flatten/unflatten, schema and code generators, SQL/TOML/INI/ENV conversions, formatters, diff and encoding tools. Avoid `eval`; parse with real parsers, cap input size where needed and preserve numeric/string types. Keep formatting deterministic and copy/download friendly.
- **Finance (23 left):** keep formulas in pure engines with tests, show assumptions and a not-advice notice where relevant. No live rates or prices; any rate tables must be bundled with a visible “as of” date.
- **Random and fun (23 left):** use `crypto.getRandomValues` for anything presented as random; never imply cryptographic security where it is not. Seed/explain pickers where reproducibility matters.
- **Design (20 left):** all colour values must be computed from inputs; use canvas/SVG in the browser. Do not put hardcoded colours in previews (the preview validator rejects hex).
- **Date and time (19 left):** handle time zones with `Intl` and DST explicitly; accept local dates without silently shifting by UTC. Show ISO and human-readable output.
- **QR and barcodes (17 left):** generate locally with a lazy-loaded library, validate payload length, and offer PNG/SVG download. Scanning must run in-browser only.
- **Audio and video (16 left):** lazy-load WASM/ffmpeg only inside the tool, warn about bundle size, use a Worker with progress/cancel for long files, and never upload media. Browser support varies by codec; show a clear unsupported-codec error.
- **Sharing and storage (14 left), Network (8 left):** keep strictly browser-local unless a tool is a pure explainer/generator. Do not add URL shorteners, file-sharing uploads, IP lookups or any server-dependent utility; re-scope or skip such slugs and note the decision here. Network calculators like CIDR/subnet math are fine.
- **Construction (13), Education (12), Health (8), India Business (8), Documents (6), SEO and Web (4), Text (2):** apply the same field-driven and transform patterns. Health tools need a general-information notice; India business/tax tools need dated data files and the not-advice notice; document converters must not invent official certificates. Remaining SEO tools are simple generators/checks using `SeoDefinitionTool.tsx` when field-driven.
- **Backend/Hybrid backlog:** not listed here and not part of phases 16–35. If the product later allows paid/self-hosted server work, add a separate opt-in roadmap with privacy review first.

