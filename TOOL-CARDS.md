# TOOL-CARDS.md — Tool card previews

Read this file before creating or changing any tool card, tool grid or category page. It works with `AGENTS.md` (bento cards, three themes, CSS variables only) and `TOOLS-SEO.md` (names and slugs).

## 1. The rule

**A person must be able to guess what a tool does by looking at its card, before reading the title.**

Every tool card shows a **tool-specific preview** in its banner: a tiny picture of the input and the output. A banner that contains only an icon, an empty colour block, or text shared by many cards is not allowed.

### 1.1 Visual standard: the "mini-tool" card (reference = the current home dashboard)

The cards on the home dashboard (JSON Formatter, QR Code, Color Picker, Image Converter, PDF Compressor, Lorem Ipsum) are the **visual standard for every tool card, now and in the future**. Copy that pattern for all tools, existing and new:

1. **Header row:** small tool icon + tool name on the left, a short status or detail on the right (`ready`, `112 px`, `PNG to WebP`, `4.2 MB → 1.6 MB`).
2. **Body = a miniature of the real tool at work**, filled with real sample data, not a generic icon or coloured block. Examples of what is already right on the dashboard:
   - JSON Formatter: a formatted JSON snippet with Beautify / Minify / Validate chips.
   - QR Code: a real QR image plus the URL field.
   - Color Picker: a big colour swatch with its HEX and RGB values.
   - Image Converter: a before/after split with a checkerboard for transparency.
   - PDF Compressor: file name, progress bar, struck-through old size and new size.
   - Lorem Ipsum: a text sample.
3. **Optional action chips** under the body (`Beautify`, `Minify`, `Compress`, `Optimize`) that show what the tool can do.
4. **The body looks like the tool's own result**, so a visitor recognises the tool from the card alone.

Two card layouts share this body:

| Layout | Where | Contains |
|---|---|---|
| `widget` | Home dashboard, "Recent", "Favorites" | Header row + mini body + optional chips. Whole card is the link. |
| `listing` | Category pages, search results | Same mini body, then the tool title (with optional "Featured" tag), a one-line description, and "Open tool". |

Use `widget` on the dashboard and `listing` on category pages. The previews described in sections 3 to 5 are the **body** of both layouts. The old empty green banner with only an icon is removed everywhere.

## 2. What is forbidden

- Empty banners (a coloured box with only a small icon).
- The same tagline, slogan or decoration repeated on every card (for example "A little more done, in a click").
- Previews that are the same for different tools in a category.
- Large blank areas in a card. If a card is tall (for example a featured card), the preview must fill it or the card must be shorter.
- Hex colours, built-in Tailwind palette colours, or `dark:` colour variants in previews. Use CSS variables only.
- Animation that is needed to understand the tool. Previews are static. Subtle hover motion is fine and must respect `prefers-reduced-motion`.
- Emoji as the preview.

## 3. Preview data (registry)

Every tool in `src/config/tools.ts` has a required `preview` field. A tool without it fails the build test (section 8).

```ts
export type ToolPreview =
  | { kind: "equation"; lines: string[] }
  // Calculators. 2–3 short lines, the last line is the result.
  // ["₹1,000 + 18% GST", "= ₹1,180"]

  | { kind: "before-after"; from: string; to: string; fromLabel?: string; toLabel?: string }
  // Converters, formatters, text transforms, image effects.
  // from: "12,500"  to: "Twelve Thousand Five Hundred"

  | { kind: "mini-doc"; title: string; rows: number; total?: string; stamp?: string }
  // Documents and generators: invoice, quotation, challan, credit note, receipt, salary slip.
  // { title: "TAX INVOICE", rows: 3, total: "₹11,800" }

  | { kind: "search"; query: string; result: string }
  // Finders and lookups.
  // { query: "mobile phone", result: "HSN 8517 · 18%" }

  | { kind: "badge"; value: string; status: "ok" | "error" }
  // Validators and checkers.
  // { value: "27ABCDE1234F1Z5", status: "ok" }

  | { kind: "pages"; from: number; to: number; label?: string }
  // PDF operations: merge (3 → 1), split (1 → 3), compress (size down).

  | { kind: "snippet"; lines: string[] }
  // Developer tools: 3–4 short lines of the formatted output.

  | { kind: "swatches"; colors: string[] }
  // Colour tools. Colours here must be tokens or computed from user-free sample values
  // that are defined once in `src/config/preview-colors.ts`, never inline hex in JSX.

  | { kind: "grid"; cells: string[] };
  // QR, barcode and pattern tools (static decorative cells).
```

Choose the kind by what the tool does, not by its category. Add a new kind only after adding it here with an example.

### 3.1 Extra kinds and common fields (needed to match the dashboard cards)

Add these kinds to the union above:

```ts
  | { kind: "progress"; file: string; fromSize: string; toSize: string; percent: number }
  // Compressors and optimisers. The PDF Compressor card: report.pdf, bar at 62%, 4.2 MB struck out, 1.6 MB.

  | { kind: "image-compare"; leftLabel: string; rightLabel: string; transparency?: boolean }
  // Image converters, resizers, background tools. Split before/after; checkerboard on the transparent side.
  // The sample image is a local file in /public/previews/ (original or generated), never a competitor's or a stock photo.

  | { kind: "qr"; value: string }
  // QR tools. Render a real QR for `value` with the same local QR code library the tool uses.

  | { kind: "color"; hex: string; rgb: string }
  // Colour tools. Big swatch, HEX badge, RGB line. Colours come from `src/config/preview-colors.ts`.

  | { kind: "text-sample"; lines: string[] }
  // Text tools (Lorem Ipsum, word counter, case converter): 2–3 lines of sample text.
```

Every preview may also carry these common fields:

```ts
type PreviewCommon = {
  status?: string;      // right side of the header row: "ready", "112 px", "PNG to WebP"
  actions?: string[];   // action chips under the body: ["Beautify", "Minify", "Validate"], max 3
};
```

Rules:
- `status` is max 16 characters. `actions` are verbs, max 3, each max 12 characters.
- Sample images, QR codes and colours must be generated locally or stored in `/public/previews/` (small, under 20 KB each, WebP or SVG). No remote images.
- Previews are static. They show a fixed good example, and they never run the real tool on the card.
- Sample data must be believable and consistent with what the tool really outputs.

## 4. Preview content rules

1. **Use a real, small example.** Real numbers, real words, a real file name. Not "Lorem" and not "Input → Output".
2. **Keep it short.** Max 3 lines of text, max 28 characters per line. It must fit the narrowest card without wrapping badly.
3. **Show the transformation.** The viewer should see the before and after, or the input and the result.
4. **Use ₹ and Indian formats** for India tools (₹1,00,000, lakh, crore, GSTIN, HSN).
5. **No claims.** No "fast", "best" or "free" in a preview.
6. **Unique.** No two tools share the same preview text.
7. **Decorative to assistive tech.** The preview wrapper has `aria-hidden="true"`. The card title and description carry the real meaning.

## 5. Reference previews for the current India tools

| Tool | Preview |
|---|---|
| GST Calculator | `{ kind: "equation", lines: ["₹1,000 + 18% GST", "= ₹1,180"] }` |
| Reverse GST Calculator | `{ kind: "equation", lines: ["₹1,180 incl. 18%", "= ₹1,000 + ₹180"] }` |
| Amount in Words | `{ kind: "before-after", from: "₹12,500", to: "Twelve Thousand Five Hundred Rupees" }` |
| GST Invoice Generator | `{ kind: "mini-doc", title: "TAX INVOICE", rows: 3, total: "₹11,800" }` |
| Quotation / Estimate Generator | `{ kind: "mini-doc", title: "QUOTATION", rows: 3, total: "₹8,500", stamp: "Valid 15 days" }` |
| Delivery Challan Generator | `{ kind: "mini-doc", title: "DELIVERY CHALLAN", rows: 3, stamp: "Goods sent" }` |
| Credit Note Generator | `{ kind: "mini-doc", title: "CREDIT NOTE", rows: 2, total: "−₹1,180" }` |
| HSN/SAC Code Finder | `{ kind: "search", query: "mobile phone", result: "HSN 8517 · 18%" }` |
| GSTIN Format Checker | `{ kind: "badge", value: "27ABCDE1234F1Z5", status: "ok" }` |

Defaults for other categories:

| Category | Kind |
|---|---|
| PDF | `pages` |
| Images | `before-after` (short text such as `4.2 MB → 180 KB`, `JPG → PNG`) |
| Developer | `snippet` |
| Text | `before-after` |
| Security | `badge` or `before-after` |
| Design | `swatches` |
| Calculators and finance | `equation` |
| QR and barcodes | `grid` |

### 5.1 Writing a preview for any tool NOT listed above (existing or new)

This applies to all existing tools without a reference preview and to every tool an agent builds later. Agents never leave a preview empty and never copy another tool's preview text.

1. **Pick the kind** with this table (first match wins):

   | If the tool… | Use |
   |---|---|
   | calculates a number from inputs | `equation` |
   | turns one value or file format into another | `before-after` |
   | produces a document, form or receipt | `mini-doc` |
   | looks something up in data | `search` |
   | checks if something is valid | `badge` |
   | works on PDF pages | `pages` |
   | formats, minifies or converts code or data | `snippet` |
   | works with colours | `swatches` |
   | generates a QR, barcode or pattern | `grid` |
   | none of these | `before-after` with a short real example |

2. **Write a real example** the tool would actually produce. Run the tool's own logic on a sample input and copy the real output. Do not invent a result the tool would not give.
3. **Keep it within the limits** in section 4 (max 3 lines, max 28 characters per line).
4. **Check uniqueness.** Search `src/config/tools.ts` for the example text. If another tool uses the same or a near-identical example, change yours.
5. **Write the description** (one or two lines, at least 8 words): what the tool takes and what it gives.
6. **Look at the card** in light, dark and sketch before finishing.

Example. New tool `csv-to-json`:
`preview: { kind: "before-after", from: "name,age", to: "[{ \"name\": … }]" }`
Example. New tool `percentage-calculator`:
`preview: { kind: "equation", lines: ["20% of 450", "= 90"] }`

## 6. Component

Create `src/components/bento/ToolPreview.tsx`. One component, one `switch` on `kind`. It renders inside the card banner and nowhere else.

```tsx
import type { ToolPreview as Preview } from "@/config/tools";

export function ToolPreview({ preview }: { preview: Preview }) {
  return (
    <div className="tool-preview" aria-hidden="true" data-kind={preview.kind}>
      {render(preview)}
    </div>
  );
}

function render(p: Preview) {
  switch (p.kind) {
    case "equation":
      return (
        <div className="tp-eq">
          {p.lines.map((l, i) => (
            <div key={l} className={i === p.lines.length - 1 ? "tp-result" : "tp-line"}>{l}</div>
          ))}
        </div>
      );
    case "before-after":
      return (
        <div className="tp-ba">
          <span className="tp-from">{p.from}</span>
          <span className="tp-arrow">→</span>
          <span className="tp-to">{p.to}</span>
        </div>
      );
    case "mini-doc":
      return (
        <div className="tp-doc">
          <div className="tp-doc-title">{p.title}</div>
          {Array.from({ length: p.rows }).map((_, i) => <div key={i} className="tp-doc-row" />)}
          {p.total && <div className="tp-doc-total">{p.total}</div>}
          {p.stamp && <div className="tp-doc-stamp">{p.stamp}</div>}
        </div>
      );
    case "search":
      return (
        <div className="tp-search">
          <div className="tp-search-box">{p.query}</div>
          <div className="tp-search-result">{p.result}</div>
        </div>
      );
    case "badge":
      return (
        <div className="tp-badge" data-status={p.status}>
          <span>{p.value}</span>
          <span className="tp-badge-mark">{p.status === "ok" ? "✓" : "✕"}</span>
        </div>
      );
    // pages, snippet, swatches, grid: implement the same way, one small block each
    default:
      return null;
  }
}
```

The card uses it like this:

```tsx
<div className="tool-card-banner">
  <ToolPreview preview={tool.preview} />
</div>
```

The old icon moves to a small corner badge (top-left, 28–32 px). It never replaces the preview.

## 7. Styles (CSS variables only, three themes)

Add to `globals.css`. The tokens already exist in `:root`, `.dark` and `.sketch`, so no per-theme colour code is needed.

```css
.tool-card-banner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 112px;               /* every banner is at least this tall */
  padding: 14px;
  background: var(--accent-soft);
  border: var(--bw, 1px) solid var(--border-subtle);
  border-radius: var(--radius-ctl, 12px);
  overflow: hidden;
}

.tool-preview {
  width: 100%;
  max-width: 280px;
  font-family: var(--font-code, ui-monospace, monospace);
  font-size: 0.8rem;
  line-height: 1.35;
  color: var(--text-primary);
}

/* equation */
.tp-eq { display: grid; gap: 2px; text-align: center; }
.tp-line   { color: var(--text-secondary); }
.tp-result { color: var(--accent-primary); font-weight: 700; font-size: 1rem; }

/* before / after */
.tp-ba { display: flex; align-items: center; gap: 8px; justify-content: center; flex-wrap: wrap; text-align: center; }
.tp-from { color: var(--text-secondary); }
.tp-to   { color: var(--accent-primary); font-weight: 700; }
.tp-arrow { color: var(--text-muted); }

/* mini document */
.tp-doc {
  background: var(--bg-card);
  border: var(--bw, 1px) solid var(--border-subtle);
  border-radius: 6px;
  padding: 8px 10px;
  display: grid;
  gap: 5px;
  max-width: 190px;
  margin-inline: auto;
}
.tp-doc-title { font-size: 0.65rem; letter-spacing: 0.08em; color: var(--text-secondary); }
.tp-doc-row   { height: 5px; border-radius: 3px; background: var(--border-subtle); opacity: 0.35; }
.tp-doc-total { justify-self: end; font-weight: 700; color: var(--accent-primary); }
.tp-doc-stamp {
  justify-self: start;
  font-size: 0.6rem;
  padding: 1px 6px;
  border: var(--bw, 1px) solid var(--accent-primary);
  color: var(--accent-primary);
  border-radius: 4px;
}

/* search */
.tp-search { display: grid; gap: 6px; }
.tp-search-box {
  background: var(--bg-card);
  border: var(--bw, 1px) solid var(--border-subtle);
  border-radius: 999px;
  padding: 4px 12px;
  color: var(--text-secondary);
}
.tp-search-result { text-align: center; color: var(--accent-primary); font-weight: 700; }

/* badge */
.tp-badge {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  background: var(--bg-card);
  border: var(--bw, 1px) solid var(--border-subtle);
  border-radius: 8px;
  padding: 6px 10px;
}
.tp-badge-mark { font-weight: 700; color: var(--accent-primary); }
.tp-badge[data-status="error"] .tp-badge-mark { color: var(--text-muted); }

/* sketch theme: same classes, hand-drawn feel */
.sketch .tp-doc,
.sketch .tp-badge,
.sketch .tp-search-box {
  border-radius: var(--sk-radius-sm, 14px 6px 14px 6px);
  box-shadow: 2px 2px 0 var(--sk-ink, var(--border-subtle));
}
.sketch .tool-preview { font-family: var(--font-code); }
```

Extra styles for the `widget` header row, chips and the new kinds (same rules: variables only):

```css
.tool-widget { display: grid; gap: 10px; padding: 14px; }
.tool-widget-head { display: flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--text-primary); }
.tool-widget-head .tw-icon { width: 16px; height: 16px; color: var(--text-secondary); }
.tool-widget-head .tw-status { margin-left: auto; font-family: var(--font-code); font-size: 0.7rem; color: var(--text-muted); }

.tp-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.tp-chip {
  font-size: 0.7rem; padding: 2px 10px;
  border: var(--bw, 1px) solid var(--border-subtle);
  border-radius: 999px; background: var(--bg-card); color: var(--text-secondary);
}

/* progress */
.tp-progress-file { font-family: var(--font-code); font-size: 0.8rem; }
.tp-progress-bar { height: 6px; border-radius: 999px; background: var(--border-subtle); opacity: 1; overflow: hidden; }
.tp-progress-bar > i { display: block; height: 100%; background: var(--accent-primary); }
.tp-progress-sizes { display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); }
.tp-progress-sizes s { opacity: 0.7; }
.tp-progress-sizes b { color: var(--accent-primary); }

/* image compare */
.tp-compare { position: relative; display: grid; grid-template-columns: 1fr 1fr; min-height: 96px; overflow: hidden;
  border-radius: var(--radius-ctl, 12px); border: var(--bw, 1px) solid var(--border-subtle); }
.tp-compare .tp-checker {
  background-image: conic-gradient(var(--border-subtle) 25%, transparent 0 50%, var(--border-subtle) 0 75%, transparent 0);
  background-size: 12px 12px; opacity: 0.5;
}

/* qr + color */
.tp-qr { display: grid; place-items: center; padding: 8px; background: var(--bg-card); border-radius: var(--radius-ctl, 12px); border: var(--bw, 1px) solid var(--border-subtle); }
.tp-swatch { height: 72px; border-radius: var(--radius-ctl, 12px); border: var(--bw, 1px) solid var(--border-subtle); }
```

The colour of `.tp-swatch` is set from the data (`style={{ background: preview.hex }}`) because it is user-facing sample data, the one allowed use of an inline colour. It must come from `preview-colors.ts`, never typed in a component.

If a `--accent-danger` token is added later, use it for error states. Until then, do not add new colours.

## 8. Card layout rules

1. **`widget` layout** (dashboard): header row (icon, name, `status`) → mini body → optional `actions` chips. No description, no "Open tool" row. The whole card is the link.
   **`listing` layout** (category pages, search): mini body → title (with optional "Featured" tag) → one-line description → footer ("Open tool" + arrow).
2. Body height is similar on every normal card (`min-height: 112px`). A featured card may be taller, but its preview must scale up (larger text and more rows), not leave empty space.
3. The description is one or two lines, written specifically for this tool. It must include what the tool takes and what it gives, for example "Add or remove GST at 5, 12, 18 or 28% with CGST/SGST split".
4. The card icon is a small badge in the banner corner. It does not replace the preview.
5. No tagline or marketing line inside the banner.
6. Cards in the same grid must not all have the same banner layout. Different `kind`s naturally give variety.

## 9. Tests (must pass before merge)

Add a test (for example `src/config/tools.test.ts`):

- Every tool has a `preview`.
- Every `preview.kind` is one of the allowed kinds.
- No two tools have identical preview content.
- No preview line is longer than 28 characters.
- No preview contains a hex colour string or the word "Lorem".
- Every tool description has at least 8 words.

## 10. Definition of done

- [ ] Dashboard cards use the `widget` layout and look like the current home dashboard (section 1.1).
- [ ] Category and search cards use the `listing` layout.
- [ ] All existing tools have a `preview` written from section 5 or the category defaults.
- [ ] `ToolPreview` component is the only place previews are rendered.
- [ ] Previews look right in light, dark and sketch themes (check all three).
- [ ] The repeated banner tagline is removed.
- [ ] Featured card has no large empty area.
- [ ] Tests in section 9 pass.
- [ ] `next build` passes.

## 11. For every new tool (mandatory, no exceptions)

A tool is not finished until its card is finished. In the same change that adds a tool:

1. Add it to `TOOLS-SEO.md` (slug, H1, category, phase).
2. Add its registry entry in `src/config/tools.ts` with `keyword`, `aliases`, `description` and **`preview`** (follow section 5.1).
3. Check the card in light, dark and sketch.
4. Run the tests in section 9. A missing or duplicate `preview` fails the build, so the change cannot ship without it.

An agent that adds a tool without a `preview` has not completed the task.

## 12. Existing tools (one-time migration)

Every tool already in the registry must get a `preview` now, using section 5 or 5.1. Do the migration in one change, separate from any new tools, so the card grid can be reviewed on its own. List which kind each tool got in the change description.