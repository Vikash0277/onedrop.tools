import test from "node:test";
import assert from "node:assert/strict";
import { TOOLS, type ToolDefinition, type ToolPreview } from "./tools";
import { PHASE_23_SLUGS, PHASE_24_SLUGS, PHASE_25_SLUGS } from "./phase23Tools";
import { PHASE_26_SLUGS, PHASE_27_SLUGS, PHASE_28_SLUGS, PHASE_29_SLUGS } from "./phase26to29Tools";
import { PHASE_30_SLUGS, PHASE_31_SLUGS, PHASE_32_SLUGS } from "./phase30to32Tools";
import { PHASE_33_SLUGS, PHASE_34_SLUGS, PHASE_35_SLUGS } from "./phase33to35Tools";
import { TOOL_REDIRECTS } from "./toolRedirects";

const PREVIEW_KINDS: ToolPreview["kind"][] = [
  "equation",
  "before-after",
  "mini-doc",
  "search",
  "badge",
  "pages",
  "snippet",
  "swatches",
  "grid",
];

function previewStrings(preview: ToolPreview): string[] {
  switch (preview.kind) {
    case "equation":
    case "snippet":
      return preview.lines;
    case "before-after":
      return [
        ...(preview.fromLabel ? [preview.fromLabel] : []),
        preview.from,
        ...(preview.toLabel ? [preview.toLabel] : []),
        preview.to,
      ];
    case "mini-doc":
      return [
        preview.title,
        ...(preview.total ? [preview.total] : []),
        ...(preview.stamp ? [preview.stamp] : []),
      ];
    case "search":
      return [preview.query, preview.result];
    case "badge":
      return [preview.value];
    case "pages":
      return [String(preview.from), String(preview.to), ...(preview.label ? [preview.label] : [])];
    case "swatches":
      return preview.colors;
    case "grid":
      return preview.cells;
  }
}

function assertToolBatch(
  slugs: string[],
  registeredCount: number,
  categoryFor: ToolDefinition["category"] | ((slug: string) => ToolDefinition["category"])
) {
  const batchSlugs = new Set(slugs);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, registeredCount);
  for (const tool of tools) {
    const expectedCategory = typeof categoryFor === "function" ? categoryFor(tool.slug) : categoryFor;
    assert.equal(tool.category, expectedCategory, `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(!tool.seoTitle.endsWith("| tooldrop"), `${tool.slug} title duplicates the site name`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok((tool.intro?.length ?? 0) > 80, `${tool.slug} needs an intro`);
    assert.ok((tool.howTo?.length ?? 0) >= 3 && (tool.howTo?.length ?? 0) <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    const related = tool.related ?? [];
    assert.ok(related.length >= 4 && related.length <= 6, `${tool.slug} needs 4-6 related links`);
    assert.equal(new Set(related).size, related.length, `${tool.slug} has duplicate related links`);
  }
}

test("every tool has a valid preview kind", () => {
  for (const tool of TOOLS) {
    assert.ok(tool.preview, `${tool.slug} is missing a preview`);
    assert.ok(
      PREVIEW_KINDS.includes(tool.preview.kind),
      `${tool.slug} has an unknown preview kind: ${tool.preview.kind}`
    );
  }
});

test("no two tools share the same preview content", () => {
  const seen = new Map<string, string>();
  for (const tool of TOOLS) {
    const key = JSON.stringify(tool.preview);
    const existing = seen.get(key);
    assert.equal(existing, undefined, `${tool.slug} duplicates preview of ${existing}`);
    seen.set(key, tool.slug);
  }
});

test("preview strings stay within the card limits", () => {
  for (const tool of TOOLS) {
    for (const line of previewStrings(tool.preview)) {
      assert.ok(
        line.length <= 28,
        `${tool.slug} preview line is ${line.length} chars (max 28): ${line}`
      );
      assert.doesNotMatch(line, /#[0-9a-fA-F]{3,8}\b/, `${tool.slug} preview contains a hex colour`);
      assert.doesNotMatch(line, /\blorem\b/i, `${tool.slug} preview contains Lorem`);
    }
  }
});

test("every tool description has at least 8 words", () => {
  for (const tool of TOOLS) {
    assert.ok(
      tool.shortDesc.trim().split(/\s+/).length >= 8,
      `${tool.slug} shortDesc has fewer than 8 words`
    );
  }
});

test("tool SEO titles and descriptions are present and unique", () => {
  for (const field of ["seoTitle", "seoDescription"] as const) {
    const seen = new Set<string>();
    for (const tool of TOOLS) {
      const value = tool[field].trim();
      assert.ok(value, `${tool.slug} is missing ${field}`);
      assert.ok(!seen.has(value), `${tool.slug} duplicates ${field}: ${value}`);
      if (field === "seoTitle") {
        assert.ok(
          `${value} | tooldrop`.length <= 60,
          `${tool.slug} rendered title exceeds 60 characters`
        );
      }
      seen.add(value);
    }
  }
});

test("every tool links to existing related tools", () => {
  const slugs = new Set(TOOLS.map((tool) => tool.slug));
  for (const tool of TOOLS) {
    assert.ok(
      tool.related && tool.related.length > 0,
      `${tool.slug} needs related tools`
    );
    for (const relatedSlug of tool.related) {
      assert.notEqual(relatedSlug, tool.slug, `${tool.slug} links to itself`);
      assert.ok(
        slugs.has(relatedSlug),
        `${tool.slug} related slug missing: ${relatedSlug}`
      );
    }
  }
});

test("new developer tools meet the SEO content requirements", () => {
  const newSlugs = new Set([
    "json-validator",
    "json-minifier",
    "json-to-csv",
    "csv-to-json",
    "json-to-yaml",
    "yaml-to-json",
    "json-to-typescript",
    "xml-formatter",
    "html-formatter",
    "css-formatter",
    "css-minifier",
    "javascript-formatter",
    "javascript-minifier",
    "sql-formatter",
    "regex-tester",
    "base64-encoder-decoder",
    "url-encoder-decoder",
    "jwt-decoder",
    "uuid-generator",
    "unix-timestamp-converter",
    "cron-expression-generator",
    "diff-checker",
    "markdown-table-generator",
    "number-base-converter",
    "px-to-rem-converter",
  ]);
  const tools = TOOLS.filter((tool) => newSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((t) => t.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});


test("phase 1 batch 2 tools meet the SEO content requirements", () => {
  const batchSlugs = new Set([
    "css-gradient-generator",
    "box-shadow-generator",
    "word-counter",
    "character-counter",
    "case-converter",
    "remove-duplicate-lines",
    "sort-lines",
    "remove-extra-spaces",
    "remove-line-breaks",
    "find-and-replace-text",
    "text-diff-checker",
    "slug-generator",
    "text-to-binary",
    "binary-to-text",
    "reading-time-calculator",
    "markdown-editor",
    "markdown-to-html",
    "password-generator",
    "password-strength-checker",
    "random-string-generator",
    "random-number-generator",
    "hash-generator",
    "md5-generator",
    "sha256-generator",
    "file-hash-checker",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((t) => t.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});


test("phase 1 batch 3 tools meet the SEO content requirements", () => {
  const batchSlugs = new Set([
    "unit-converter",
    "length-converter",
    "weight-converter",
    "temperature-converter",
    "area-converter",
    "volume-converter",
    "data-storage-converter",
    "number-to-words",
    "roman-numeral-converter",
    "decimal-to-fraction",
    "fraction-to-decimal",
    "hex-to-rgb",
    "rgb-to-hex",
    "color-converter",
    "percentage-calculator",
    "percentage-change-calculator",
    "discount-calculator",
    "tip-calculator",
    "average-calculator",
    "aspect-ratio-calculator",
    "bmi-calculator",
    "age-calculator",
    "date-difference-calculator",
    "color-palette-generator",
    "color-contrast-checker",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((t) => t.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});


test("phase 1 batch 4 pdf and image tools meet the SEO content requirements", () => {
  const batchSlugs = new Set([
    "merge-pdf",
    "split-pdf",
    "rotate-pdf",
    "delete-pdf-pages",
    "extract-pdf-pages",
    "reorder-pdf-pages",
    "jpg-to-pdf",
    "png-to-pdf",
    "image-to-pdf",
    "text-to-pdf",
    "pdf-to-jpg",
    "pdf-to-png",
    "add-page-numbers-to-pdf",
    "add-watermark-to-pdf",
    "compress-image",
    "compress-jpg",
    "compress-png",
    "resize-image",
    "crop-image",
    "rotate-image",
    "flip-image",
    "webp-to-jpg",
    "jpg-to-webp",
    "png-to-webp",
    "heic-to-jpg",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 1 batch 5 image, qr, time, seo and fun tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "svg-to-png",
    "passport-photo-maker",
    "add-text-to-image",
    "add-watermark-to-image",
    "image-color-picker",
    "remove-exif-data",
    "qr-code-generator",
    "wifi-qr-code-generator",
    "upi-qr-code-generator",
    "whatsapp-qr-code-generator",
    "qr-code-scanner",
    "barcode-generator",
    "whatsapp-link-generator",
    "timezone-converter",
    "countdown-timer",
    "stopwatch",
    "pomodoro-timer",
    "meta-tag-generator",
    "open-graph-tag-generator",
    "robots-txt-generator",
    "utm-link-builder",
    "random-name-picker",
    "wheel-spinner",
    "coin-flip",
    "dice-roller",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 1 batch 6 plus finance and date tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "base64-to-image",
    "scientific-calculator",
    "cgpa-to-percentage-calculator",
    "emi-calculator",
    "loan-calculator",
    "sip-calculator",
    "fd-calculator",
    "compound-interest-calculator",
    "simple-interest-calculator",
    "cagr-calculator",
    "income-tax-calculator-india",
    "profit-margin-calculator",
    "invoice-generator",
    "quotation-generator",
    "receipt-generator",
    "rent-receipt-generator",
    "amount-in-words-converter",
    "days-between-dates-calculator",
    "gradient-generator",
    "rd-calculator",
    "lumpsum-calculator",
    "ppf-calculator",
    "markup-calculator",
    "ratio-calculator",
    "add-days-to-date-calculator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 1 batch 7 pdf and image tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "sign-pdf",
    "crop-pdf",
    "resize-pdf-pages",
    "pdf-to-text",
    "pdf-to-grayscale",
    "flatten-pdf",
    "edit-pdf-metadata",
    "remove-pdf-metadata",
    "extract-images-from-pdf",
    "combine-pdf-pages-on-one-sheet",
    "protect-pdf-with-password",
    "unlock-pdf",
    "heic-to-png",
    "avif-to-jpg",
    "jpg-to-avif",
    "blur-image",
    "pixelate-image",
    "image-to-grayscale",
    "invert-image-colors",
    "round-image-corners",
    "add-border-to-image",
    "extract-colors-from-image",
    "exif-viewer",
    "photo-collage-maker",
    "meme-generator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 2 batch 1 text and security tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "sentence-counter",
    "paragraph-counter",
    "reverse-text",
    "text-repeater",
    "upside-down-text",
    "fancy-text-generator",
    "text-to-morse-code",
    "morse-code-translator",
    "rot13-encoder-decoder",
    "remove-accents",
    "remove-emojis",
    "readability-score-checker",
    "keyword-density-checker",
    "text-to-list",
    "list-randomizer",
    "random-word-generator",
    "html-to-markdown",
    "text-to-handwriting",
    "text-to-speech",
    "passphrase-generator",
    "random-pin-generator",
    "hmac-generator",
    "bcrypt-generator",
    "aes-encrypt-decrypt-text",
    "totp-code-generator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 2 batch 2 developer and design tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "json-to-xml",
    "xml-to-json",
    "json-diff",
    "json-path-tester",
    "html-minifier",
    "html-entity-encoder-decoder",
    "ulid-generator",
    "cron-expression-explainer",
    "user-agent-parser",
    "http-status-codes",
    "chmod-calculator",
    "gitignore-generator",
    "curl-to-fetch",
    "query-string-parser",
    "url-parser",
    "escape-unescape-json-string",
    "svg-optimizer",
    "border-radius-generator",
    "flexbox-generator",
    "css-grid-generator",
    "glassmorphism-generator",
    "color-shades-generator",
    "mesh-gradient-generator",
    "placeholder-image-generator",
    "svg-pattern-generator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 2 batch 3 converters, calculators and finance tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "speed-converter",
    "time-converter",
    "cooking-measurement-converter",
    "cups-to-grams",
    "shoe-size-converter",
    "acres-to-square-feet",
    "sq-ft-to-sq-m",
    "fraction-calculator",
    "grade-calculator",
    "percentage-to-cgpa-calculator",
    "bmr-calculator",
    "calorie-calculator",
    "water-intake-calculator",
    "prime-number-checker",
    "gcd-lcm-calculator",
    "quadratic-equation-solver",
    "standard-deviation-calculator",
    "permutation-combination-calculator",
    "mortgage-calculator",
    "inflation-calculator",
    "hra-calculator",
    "gratuity-calculator",
    "salary-calculator-india",
    "tds-calculator",
    "break-even-calculator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 2 batch 4 image, qr, business, date, seo and fun tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "gif-maker",
    "split-gif-frames",
    "image-to-ascii-art",
    "social-media-image-resizer",
    "ico-converter",
    "vcard-qr-code-generator",
    "email-qr-code-generator",
    "sms-qr-code-generator",
    "text-to-qr-code",
    "barcode-scanner",
    "purchase-order-generator",
    "salary-slip-generator",
    "hsn-code-finder",
    "gstin-validator",
    "pan-number-validator",
    "business-days-calculator",
    "world-clock",
    "calendar-generator",
    "week-number-calculator",
    "schema-markup-generator",
    "faq-schema-generator",
    "sitemap-xml-generator",
    "random-team-generator",
    "secret-santa-generator",
    "yes-or-no-picker",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 3 batch 1 tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "repair-pdf",
    "compare-pdfs",
    "ocr-pdf",
    "html-to-pdf",
    "remove-background",
    "image-upscaler",
    "speech-to-text",
    "htaccess-generator",
    "clothing-size-converter",
    "matrix-calculator",
    "app-icon-generator",
    "social-post-preview",
    "voice-recorder",
    "screen-recorder",
    "microphone-test",
    "webcam-test",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 16);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 3 batch 2 ffmpeg media tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "compress-video",
    "trim-video",
    "video-to-mp3",
    "video-to-gif",
    "gif-to-mp4",
    "mp4-to-webm",
    "mute-video",
    "compress-audio",
    "trim-audio",
    "mp3-to-wav",
    "wav-to-mp3",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 11);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long (${tool.seoTitle.length})`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("programmatic variant tools meet SEO and preset requirements", () => {
  const variantSlugs = new Set([
    "compress-pdf-to-50kb",
    "compress-pdf-to-100kb",
    "compress-pdf-to-200kb",
    "compress-pdf-to-300kb",
    "compress-pdf-to-500kb",
    "compress-pdf-to-1mb",
    "compress-pdf-to-2mb",
    "resize-image-to-20kb",
    "resize-image-to-30kb",
    "resize-image-to-50kb",
    "resize-image-to-100kb",
    "resize-image-to-200kb",
    "resize-image-to-500kb",
    "compress-jpg-to-100kb",
    "compress-png-to-100kb",
    "passport-size-photo-maker",
    "resize-photo-for-aadhaar",
    "resize-photo-for-pan-card",
    "resize-signature-for-form",
    "kg-to-lbs",
    "lbs-to-kg",
    "cm-to-inches",
    "inches-to-cm",
    "feet-to-cm",
    "celsius-to-fahrenheit",
    "fahrenheit-to-celsius",
    "km-to-miles",
    "miles-to-km",
    "mb-to-gb",
    "gb-to-mb",
    "liters-to-gallons",
    "gst-calculator-5-percent",
    "gst-calculator-12-percent",
    "gst-calculator-18-percent",
    "gst-calculator-28-percent",
    "home-loan-emi-calculator",
    "car-loan-emi-calculator",
    "personal-loan-emi-calculator",
    "sip-calculator-for-1000-per-month",
  ]);
  const tools = TOOLS.filter((tool) => variantSlugs.has(tool.slug));
  assert.equal(tools.length, variantSlugs.size);
  for (const tool of tools) {
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    assert.ok(tool.preset, `${tool.slug} needs a preset`);
    const template = tool.preset?.template;
    assert.ok(
      template && TOOLS.some((entry) => entry.slug === template),
      `${tool.slug} preset template missing: ${template}`
    );
  }
});

test("phase 4 health, students, real estate and legal tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "body-fat-percentage-calculator",
    "ideal-weight-calculator",
    "protein-intake-calculator",
    "pregnancy-due-date-calculator",
    "ovulation-calculator",
    "heart-rate-zones-calculator",
    "final-exam-grade-calculator",
    "semester-gpa-calculator",
    "attendance-percentage-calculator",
    "exam-study-planner",
    "marks-percentage-calculator",
    "exam-score-calculator",
    "rental-yield-calculator",
    "price-per-square-foot-calculator",
    "rent-vs-buy-calculator",
    "home-affordability-calculator",
    "property-appreciation-calculator",
    "stamp-duty-calculator",
    "nda-generator",
    "privacy-policy-generator",
    "terms-and-conditions-generator",
    "rent-agreement-generator",
    "freelance-contract-generator",
    "legal-notice-generator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 24);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 5 health, students, real estate and legal tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "sleep-calculator",
    "macro-calculator",
    "tdee-calculator",
    "waist-to-hip-ratio-calculator",
    "running-pace-calculator",
    "one-rep-max-calculator",
    "weighted-grade-calculator",
    "exam-percentile-calculator",
    "curved-grade-calculator",
    "gpa-goal-calculator",
    "exam-countdown-calculator",
    "ielts-band-calculator",
    "cap-rate-calculator",
    "cash-on-cash-return-calculator",
    "down-payment-calculator",
    "home-equity-calculator",
    "real-estate-commission-calculator",
    "loan-to-value-calculator",
    "power-of-attorney-generator",
    "last-will-and-testament-generator",
    "affidavit-generator",
    "partnership-agreement-generator",
    "llc-operating-agreement-generator",
    "cease-and-desist-letter-generator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 24);
  for (const tool of tools) {
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 7 data tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "csv-formatter",
    "csv-to-tsv",
    "tsv-to-csv",
    "csv-to-sql",
    "csv-to-xml",
    "xml-to-csv",
    "csv-to-markdown",
    "markdown-to-csv",
    "csv-to-html",
    "html-table-to-csv",
    "csv-column-extractor",
    "csv-sorter",
    "csv-filter",
    "csv-deduplicator",
    "csv-transposer",
    "csv-statistics-calculator",
    "csv-chart-generator",
    "csv-validator",
    "tsv-to-json",
    "xml-to-yaml",
    "yaml-to-xml",
    "xml-validator",
    "csv-diff-checker",
    "csv-merge",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 24);
  for (const tool of tools) {
    assert.equal(tool.category, "data", `${tool.slug} should be in the data category`);
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 8 security tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "sha384-generator",
    "sha512-generator",
    "hash-identifier",
    "crc32-calculator",
    "password-entropy-calculator",
    "pbkdf2-key-derivation",
    "jwt-encoder",
    "jwt-verifier",
    "jwt-secret-generator",
    "api-key-generator",
    "pem-to-der-converter",
    "der-to-pem-converter",
    "rsa-key-generator",
    "rsa-encrypt-decrypt",
    "ipv4-subnet-calculator",
    "ipv6-expand-compress",
    "mac-address-generator",
    "x509-certificate-decoder",
    "totp-secret-generator",
    "totp-qr-generator",
    "port-lookup",
    "caesar-cipher",
    "vigenere-cipher",
    "base32-encoder-decoder",
    "hex-base64-converter",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "security", `${tool.slug} should be in the security category`);
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    for (const related of tool.related) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 9 PDF tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "reverse-pdf-pages",
    "interleave-pdf-pages",
    "webp-to-pdf",
    "pdf-to-webp",
    "pdf-to-bmp",
    "pdf-to-base64",
    "base64-to-pdf",
    "add-header-footer-to-pdf",
    "add-text-to-pdf",
    "add-image-to-pdf",
    "add-margins-to-pdf",
    "fill-pdf-form",
    "redact-pdf",
    "pdf-booklet-maker",
    "pdf-page-counter",
    "pdf-reader",
    "pdf-bookmark-editor",
    "split-pdf-by-size",
    "split-pdf-every-n-pages",
    "remove-blank-pages-from-pdf",
    "merge-pdf-and-images",
    "pdf-file-size-checker",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 22);
  for (const tool of tools) {
    assert.equal(tool.category, "pdf", `${tool.slug} should be in the pdf category`);
    assert.ok(tool.seoTitle.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(
      tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5,
      `${tool.slug} needs 3-5 how-to steps`
    );
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(
      tool.related && tool.related.length >= 4 && tool.related.length <= 6,
      `${tool.slug} needs 4-6 related links`
    );
    assert.ok(!tool.related?.includes(tool.slug), `${tool.slug} should not relate to itself`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 10 text tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "line-counter",
    "uppercase-converter",
    "lowercase-converter",
    "title-case-converter",
    "sentence-case-converter",
    "camel-case-converter",
    "snake-case-converter",
    "kebab-case-converter",
    "add-line-numbers",
    "bold-text-generator",
    "italic-text-generator",
    "cursive-text-generator",
    "gothic-text-generator",
    "bubble-text-generator",
    "strikethrough-text-generator",
    "underline-text-generator",
    "small-text-generator",
    "wide-text-generator",
    "text-to-hex",
    "hex-to-text",
    "text-to-octal",
    "text-to-ascii",
    "ascii-to-text",
    "atbash-cipher",
    "pig-latin-translator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "text", `${tool.slug} should be in the text category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 11 developer tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "json-viewer",
    "json-tree-viewer",
    "json-sort-keys",
    "json-flatten",
    "json-unflatten",
    "json-to-table",
    "json-schema-generator",
    "json-to-toml",
    "toml-to-json",
    "ini-to-json",
    "env-to-json",
    "properties-to-json",
    "yaml-validator",
    "yaml-formatter",
    "html-to-text",
    "html-to-jsx",
    "html-table-generator",
    "base64url-encoder-decoder",
    "base58-encoder-decoder",
    "hex-encoder-decoder",
    "utf8-encoder-decoder",
    "sql-minifier",
    "graphql-formatter",
    "binary-to-decimal",
    "decimal-to-binary",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "developer", `${tool.slug} should be in the developer category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 12 text tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "glitch-text-generator",
    "vaporwave-text-generator",
    "remove-punctuation",
    "remove-numbers-from-text",
    "extract-emails-from-text",
    "extract-urls-from-text",
    "extract-numbers-from-text",
    "extract-hashtags",
    "word-frequency-counter",
    "list-to-text",
    "random-sentence-generator",
    "text-splitter",
    "text-joiner",
    "text-truncator",
    "text-padder",
    "markdown-previewer",
    "text-to-emoji",
    "emoji-picker",
    "unicode-character-lookup",
    "unicode-to-text",
    "zalgo-text-generator",
    "tweet-character-counter",
    "bio-character-counter",
    "sms-character-counter",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 24);
  for (const tool of tools) {
    assert.equal(tool.category, "text", `${tool.slug} should be in the text category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 13 unit converter tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "km-to-m",
    "km-to-feet",
    "km-to-inches",
    "km-to-cm",
    "miles-to-feet",
    "m-to-feet",
    "feet-to-inches",
    "cm-to-feet",
    "kg-to-g",
    "lbs-to-oz",
    "lbs-to-g",
    "g-to-oz",
    "oz-to-g",
    "liters-to-ml",
    "gallons-to-liters",
    "cups-to-ml",
    "sq-ft-to-sq-yards",
    "acres-to-sq-ft",
    "hectares-to-sq-m",
    "hours-to-minutes",
    "minutes-to-seconds",
    "days-to-hours",
    "kb-to-mb",
    "kmh-to-mph",
    "celsius-to-kelvin",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "utilities", `${tool.slug} should be in the utilities category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 14 math calculator tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "percentage-difference-calculator",
    "percentage-increase-calculator",
    "percentage-decrease-calculator",
    "mean-median-mode-calculator",
    "proportion-calculator",
    "mixed-number-calculator",
    "exponent-calculator",
    "square-root-calculator",
    "cube-root-calculator",
    "log-calculator",
    "factorial-calculator",
    "prime-factorization-calculator",
    "gcd-calculator",
    "lcm-calculator",
    "linear-equation-solver",
    "system-of-equations-solver",
    "variance-calculator",
    "permutation-calculator",
    "combination-calculator",
    "probability-calculator",
    "determinant-calculator",
    "vector-calculator",
    "triangle-calculator",
    "pythagorean-theorem-calculator",
    "circle-calculator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "utilities", `${tool.slug} should be in the utilities category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 15 math and SEO tools meet SEO requirements", () => {
  const expectedCategories: Record<string, string> = {
    "rectangle-area-calculator": "utilities",
    "triangle-area-calculator": "utilities",
    "sphere-volume-calculator": "utilities",
    "cylinder-volume-calculator": "utilities",
    "cone-volume-calculator": "utilities",
    "slope-calculator": "utilities",
    "distance-calculator": "utilities",
    "midpoint-calculator": "utilities",
    "random-number-picker": "utilities",
    "sig-fig-calculator": "utilities",
    "scientific-notation-converter": "utilities",
    "binary-calculator": "utilities",
    "hex-calculator": "utilities",
    "ohms-law-calculator": "utilities",
    "resistor-color-code-calculator": "utilities",
    "voltage-drop-calculator": "utilities",
    "twitter-card-generator": "developer",
    "article-schema-generator": "developer",
    "local-business-schema-generator": "developer",
    "breadcrumb-schema-generator": "developer",
    "sitemap-xml-generator-from-list": "developer",
    "title-tag-length-checker": "developer",
    "meta-description-length-checker": "developer",
    "serp-snippet-preview": "developer",
    "hreflang-tag-generator": "developer",
  };
  const batchSlugs = new Set([
    "rectangle-area-calculator",
    "triangle-area-calculator",
    "sphere-volume-calculator",
    "cylinder-volume-calculator",
    "cone-volume-calculator",
    "slope-calculator",
    "distance-calculator",
    "midpoint-calculator",
    "random-number-picker",
    "sig-fig-calculator",
    "scientific-notation-converter",
    "binary-calculator",
    "hex-calculator",
    "ohms-law-calculator",
    "resistor-color-code-calculator",
    "voltage-drop-calculator",
    "twitter-card-generator",
    "article-schema-generator",
    "local-business-schema-generator",
    "breadcrumb-schema-generator",
    "sitemap-xml-generator-from-list",
    "title-tag-length-checker",
    "meta-description-length-checker",
    "serp-snippet-preview",
    "hreflang-tag-generator",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, expectedCategories[tool.slug], `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});


test("phase 16 image tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "add-background-to-image",
    "add-shadow-to-image",
    "amazon-product-image-resizer",
    "avif-to-bmp",
    "avif-to-gif",
    "avif-to-ico",
    "avif-to-png",
    "avif-to-tiff",
    "avif-to-webp",
    "banner-maker",
    "black-and-white-photo",
    "bmp-to-avif",
    "bmp-to-gif",
    "bmp-to-ico",
    "bmp-to-jpg",
    "bmp-to-png",
    "bmp-to-tiff",
    "bmp-to-webp",
    "brightness-contrast-editor",
    "change-image-dpi",
    "circle-image-cropper",
    "color-replace-in-image",
    "compress-gif",
    "compress-jpg-to-200kb",
    "compress-jpg-to-50kb",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "image", `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 17 image tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "compress-png-to-200kb",
    "compress-webp",
    "discord-avatar-resizer",
    "duotone-image-maker",
    "etsy-listing-image-resizer",
    "facebook-cover-photo-resizer",
    "facebook-post-size-resizer",
    "favicon-sizes-generator",
    "flipkart-product-image-resizer",
    "gif-to-avif",
    "gif-to-bmp",
    "gif-to-ico",
    "gif-to-jpg",
    "gif-to-png",
    "gif-to-tiff",
    "gif-to-webp",
    "google-business-photo-resizer",
    "heic-to-avif",
    "heic-to-bmp",
    "heic-to-gif",
    "heic-to-ico",
    "heic-to-tiff",
    "heic-to-webp",
    "image-aspect-ratio-changer",
    "image-comparison-slider",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "image", `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 18 image tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "image-cropper-by-ratio",
    "image-dpi-checker",
    "image-flip-horizontal",
    "image-merger",
    "image-sharpener",
    "image-size-checker",
    "image-splitter",
    "image-to-pixel-art",
    "image-to-svg-tracer",
    "instagram-post-size-resizer",
    "instagram-reel-cover-resizer",
    "instagram-story-size-resizer",
    "jpg-to-bmp",
    "jpg-to-gif",
    "jpg-to-ico",
    "jpg-to-tiff",
    "linkedin-banner-resizer",
    "linkedin-post-size-resizer",
    "mirror-image",
    "photo-filter-editor",
    "pinterest-pin-size-resizer",
    "png-to-avif",
    "png-to-bmp",
    "png-to-gif",
    "png-to-ico",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "image", `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 19 image tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "png-to-tiff",
    "profile-picture-maker",
    "resume-photo-resizer",
    "reverse-gif",
    "screenshot-beautifier",
    "sepia-filter",
    "shopify-product-image-resizer",
    "snapchat-geofilter-resizer",
    "speed-up-gif",
    "svg-to-avif",
    "svg-to-bmp",
    "svg-to-gif",
    "svg-to-ico",
    "svg-to-jpg",
    "svg-to-tiff",
    "svg-to-webp",
    "telegram-sticker-resizer",
    "thumbnail-maker",
    "tiff-to-avif",
    "tiff-to-bmp",
    "tiff-to-gif",
    "tiff-to-ico",
    "tiff-to-jpg",
    "tiff-to-png",
    "tiff-to-webp",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "image", `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 20 image and converter tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "tiktok-cover-resizer",
    "transparent-background-maker",
    "twitch-banner-resizer",
    "twitter-header-resizer",
    "twitter-post-size-resizer",
    "vignette-effect-editor",
    "visa-photo-resizer",
    "wallpaper-resizer",
    "webp-to-avif",
    "webp-to-bmp",
    "webp-to-gif",
    "webp-to-ico",
    "webp-to-tiff",
    "whatsapp-dp-resizer",
    "whatsapp-status-resizer",
    "youtube-banner-resizer",
    "youtube-thumbnail-resizer",
    "acres-to-hectares",
    "acres-to-sq-m",
    "acres-to-sq-yards",
    "angle-converter",
    "bandwidth-calculator",
    "bra-size-converter",
    "cm-to-km",
    "cm-to-m",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  const imageSlugs = new Set([
    "tiktok-cover-resizer",
    "transparent-background-maker",
    "twitch-banner-resizer",
    "twitter-header-resizer",
    "twitter-post-size-resizer",
    "vignette-effect-editor",
    "visa-photo-resizer",
    "wallpaper-resizer",
    "webp-to-avif",
    "webp-to-bmp",
    "webp-to-gif",
    "webp-to-ico",
    "webp-to-tiff",
    "whatsapp-dp-resizer",
    "whatsapp-status-resizer",
    "youtube-banner-resizer",
    "youtube-thumbnail-resizer",
  ]);
  for (const tool of tools) {
    const expected = imageSlugs.has(tool.slug) ? "image" : "utilities";
    assert.equal(tool.category, expected, `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 21 converter tools meet SEO requirements", () => {
  const batchSlugs = new Set([
    "cm-to-miles",
    "cmyk-to-rgb",
    "crore-to-billion",
    "cups-to-gallons",
    "cups-to-liters",
    "cups-to-pints",
    "days-to-minutes",
    "days-to-seconds",
    "days-to-weeks",
    "energy-converter",
    "fahrenheit-to-kelvin",
    "feet-to-km",
    "feet-to-m",
    "feet-to-miles",
    "file-download-time-calculator",
    "frequency-converter",
    "fuel-consumption-converter",
    "g-to-kg",
    "g-to-lbs",
    "g-to-tonnes",
    "gallons-to-cups",
    "gallons-to-ml",
    "gallons-to-pints",
    "gb-to-kb",
    "gb-to-tb",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "utilities", `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160, `${tool.slug} seoDescription length is ${tool.seoDescription.length}`);
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 22 converters meet SEO requirements", () => {
  const batchSlugs = new Set([
    "grams-to-cups",
    "hectares-to-acres",
    "hectares-to-sq-ft",
    "hectares-to-sq-yards",
    "hours-to-days",
    "hours-to-seconds",
    "hours-to-weeks",
    "hsl-to-rgb",
    "inches-to-feet",
    "inches-to-km",
    "inches-to-m",
    "inches-to-miles",
    "kb-to-gb",
    "kb-to-tb",
    "kelvin-to-celsius",
    "kelvin-to-fahrenheit",
    "kg-to-oz",
    "kg-to-tonnes",
    "kmh-to-knots",
    "knots-to-kmh",
    "knots-to-mph",
    "lakh-to-million",
    "lbs-to-tonnes",
    "liters-to-cups",
    "liters-to-pints",
  ]);
  const tools = TOOLS.filter((tool) => batchSlugs.has(tool.slug));
  assert.equal(tools.length, 25);
  for (const tool of tools) {
    assert.equal(tool.category, "utilities", `${tool.slug} is in the wrong category`);
    assert.ok(`${tool.seoTitle} | tooldrop`.length <= 60, `${tool.slug} seoTitle is too long`);
    assert.ok(
      tool.seoDescription.length >= 140 && tool.seoDescription.length <= 160,
      `${tool.slug} seoDescription length is ${tool.seoDescription.length}`
    );
    assert.ok(tool.intro && tool.intro.length > 80, `${tool.slug} needs an intro`);
    assert.ok(tool.howTo && tool.howTo.length >= 3 && tool.howTo.length <= 5, `${tool.slug} needs 3-5 how-to steps`);
    assert.ok(tool.faqs.length >= 3 && tool.faqs.length <= 5, `${tool.slug} needs 3-5 FAQs`);
    assert.ok(tool.related && tool.related.length >= 4 && tool.related.length <= 6, `${tool.slug} needs 4-6 related links`);
    for (const related of tool.related ?? []) {
      assert.ok(TOOLS.some((entry) => entry.slug === related), `${tool.slug} related slug missing: ${related}`);
    }
  }
});

test("phase 23 converters meet SEO requirements", () => {
  assert.equal(PHASE_23_SLUGS.length, 25);
  assertToolBatch(PHASE_23_SLUGS, 25, "utilities");
});

test("phase 24 converters meet SEO requirements", () => {
  assert.equal(PHASE_24_SLUGS.length, 25);
  assertToolBatch(PHASE_24_SLUGS, 25, "utilities");
});

test("phase 25 tools meet SEO requirements and duplicate CSV slug redirects canonically", () => {
  assert.equal(PHASE_25_SLUGS.length, 25);
  assertToolBatch(PHASE_25_SLUGS, 24, (slug) =>
    slug === "csv-cleaner" ? "data" : slug.includes("-to-") ? "utilities" : "developer"
  );
  assert.equal(TOOLS.some((tool) => tool.slug === "csv-deduplicate"), false);
  assert.ok(TOOLS.some((tool) => tool.slug === "csv-deduplicator" && tool.keywords.includes("csv deduplicate")));
  assert.deepEqual(
    TOOL_REDIRECTS.find((redirect) => redirect.source === "/csv-deduplicate"),
    { source: "/csv-deduplicate", destination: "/csv-deduplicator", permanent: true }
  );
});


test("phase 26 to 29 tools meet SEO and card requirements", () => {
  assertToolBatch(PHASE_26_SLUGS, 25, "developer");
  assertToolBatch(PHASE_27_SLUGS, 25, (slug) => (slug === "brokerage-calculator" ? "utilities" : "developer"));
  assertToolBatch(PHASE_28_SLUGS, 25, "utilities");
  assertToolBatch(PHASE_29_SLUGS, 25, (slug) =>
    [
      "blob-shape-generator",
      "color-blindness-palette-checker",
      "color-tints-generator",
      "css-pattern-generator",
      "device-frame-generator",
    ].includes(slug)
      ? "design"
      : "utilities"
  );
});


test("phase 30 to 32 tools meet SEO and card requirements", () => {
  assert.equal(PHASE_30_SLUGS.length, 25);
  assert.equal(PHASE_31_SLUGS.length, 25);
  assert.equal(PHASE_32_SLUGS.length, 25);
  assertToolBatch(PHASE_30_SLUGS, 25, (slug) =>
    [
      "favicon-from-text",
      "flyer-maker-simple",
      "font-pairing-ideas",
      "instagram-story-maker",
      "logo-text-maker",
      "mockup-phone-screenshot-frame",
      "name-badge-maker",
      "noise-texture-generator",
      "og-image-maker",
      "poster-maker-simple",
      "simple-logo-maker",
      "svg-wave-generator",
      "tailwind-color-shades-generator",
      "wave-divider-generator",
      "youtube-thumbnail-maker",
    ].includes(slug)
      ? "design"
      : "utilities"
  );
  assertToolBatch(PHASE_31_SLUGS, 25, "utilities");
  assertToolBatch(PHASE_32_SLUGS, 25, "utilities");
});

test("phase 33 to 35 tools meet SEO and card requirements", () => {
  assert.equal(PHASE_33_SLUGS.length, 25);
  assert.equal(PHASE_34_SLUGS.length, 25);
  assert.equal(PHASE_35_SLUGS.length, 29);
  const security33 = ["checksum-verifier", "file-decryptor", "file-encryptor", "image-steganography-encoder", "pgp-key-generator", "secure-note-encryptor"];
  assertToolBatch(PHASE_33_SLUGS, 25, (slug) => (security33.includes(slug) ? "security" : "utilities"));
  const security34 = ["sha1-generator", "ssh-key-generator-lite", "text-steganography", "two-factor-backup-codes-generator", "username-generator", "wifi-password-generator"];
  const health34 = ["20-20-20-eye-timer", "body-fat-calculator", "breathing-exercise-timer", "heart-rate-zone-calculator", "hiit-timer", "period-calculator", "step-to-km-calculator"];
  assertToolBatch(PHASE_34_SLUGS, 25, (slug) => (security34.includes(slug) ? "security" : health34.includes(slug) ? "health" : "students"));
  const business35 = ["car-loan-emi-calculator-for-10-lakh", "home-loan-emi-calculator-for-20-lakh", "hourly-to-salary-calculator", "ppf-calculator-for-1-5-lakh", "salary-hike-calculator", "sip-calculator-for-10000-per-month", "sip-calculator-for-5000-per-month", "visiting-card-qr-maker"];
  const network35 = ["binary-to-ip", "cidr-calculator", "email-header-analyzer-paste", "ip-range-to-cidr", "ip-to-binary", "ipv4-to-ipv6-converter", "port-number-reference", "subnet-calculator"];
  const docs35 = ["csv-to-xlsx", "docx-to-txt", "markdown-to-docx", "txt-to-docx", "xlsx-to-csv"];
  const legal35 = ["cookie-policy-generator", "disclaimer-generator"];
  const text35 = ["hindi-to-english-numerals-converter", "text-to-uppercase-hindi"];
  assertToolBatch(PHASE_35_SLUGS, 29, (slug) => {
    if (slug === "workout-timer") return "health";
    if (business35.includes(slug)) return "business";
    if (network35.includes(slug)) return "developer";
    if (slug === "markdown-to-pdf") return "pdf";
    if (docs35.includes(slug)) return "data";
    if (legal35.includes(slug)) return "legal";
    if (text35.includes(slug)) return "text";
    return "developer";
  });
});
