import test from "node:test";
import assert from "node:assert/strict";
import {
  buildArticleSchemaJsonLd,
  buildCalendarWeeks,
  buildEmailQrUri,
  buildFaqSchemaJsonLd,
  buildIcoFromPngEntries,
  buildRgb332Palette,
  buildSitemapXml,
  buildSmsQrUri,
  buildVcardPayload,
  calculateBusinessDays,
  calculateSalarySlipTotals,
  generateRandomTeams,
  generateSecretSantaPairs,
  getIsoWeekNumber,
  pickYesOrNo,
  pixelsToAsciiArt,
  quantizeRgbaRgb332,
  validatePanNumber,
} from "./phase2Batch4";

test("image helpers convert ASCII, ICO headers and RGB332 palette", () => {
  const rgba = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]);
  const ascii = pixelsToAsciiArt(rgba, 2, 1);
  assert.equal(ascii, "@ ");

  const ico = buildIcoFromPngEntries([{ size: 32, pngBytes: new Uint8Array([1, 2, 3, 4]) }]);
  assert.equal(ico[2], 1); // ICO type
  assert.equal(ico[4], 1); // 1 entry
  assert.equal(ico.length, 6 + 16 + 4);

  assert.equal(buildRgb332Palette().length, 256);
  assert.equal(quantizeRgbaRgb332(rgba, 2).length, 2);
});

test("QR payload builders build vCard, email and SMS URIs", () => {
  const vcard = buildVcardPayload({ firstName: "Ada", lastName: "Lovelace", email: "ada@example.com" });
  assert.match(vcard, /BEGIN:VCARD/);
  assert.match(vcard, /FN:Ada Lovelace/);

  assert.equal(
    buildEmailQrUri({ to: "hi@example.com", subject: "Hello World" }),
    "mailto:hi@example.com?subject=Hello%20World"
  );
  assert.equal(buildSmsQrUri("+91 98765 43210", "Hi"), "SMSTO:+919876543210:Hi");
});

test("PAN validator and salary slip totals work", () => {
  const valid = validatePanNumber("aaacb2894g");
  assert.equal(valid.isValid, true);
  assert.equal(valid.entityType, "Company");

  assert.equal(validatePanNumber("12345").isValid, false);

  const slip = calculateSalarySlipTotals({
    basic: 40000,
    hra: 20000,
    specialAllowance: 10000,
    pfDeduction: 1800,
    professionalTax: 200,
    tds: 3000,
  });
  assert.equal(slip.grossEarnings, 70000);
  assert.equal(slip.totalDeductions, 5000);
  assert.equal(slip.netPay, 65000);
});

test("business days, ISO week number and calendar matrix work", () => {
  const biz = calculateBusinessDays("2026-12-21", "2026-12-27");
  assert.equal(biz.totalDays, 7);
  assert.equal(biz.businessDays, 5);
  assert.equal(biz.weekendDays, 2);

  const week = getIsoWeekNumber("2026-01-01");
  assert.equal(week.isoWeek, 1);
  assert.equal(week.dayOfYear, 1);

  const weeks = buildCalendarWeeks(2026, 11);
  assert.ok(weeks.length >= 4 && weeks.length <= 6);
});

test("SEO generators and fun randomizers work", () => {
  const schema = buildArticleSchemaJsonLd({
    type: "Article",
    name: "Guide",
    description: "Test guide",
    url: "https://example.com/guide",
  });
  assert.match(schema, /"@type": "Article"/);

  const faq = buildFaqSchemaJsonLd([{ question: "Q1?", answer: "A1." }]);
  assert.match(faq, /"@type": "FAQPage"/);

  const sitemap = buildSitemapXml("https://example.com/\nhttps://example.com/about");
  assert.match(sitemap, /<urlset/);
  assert.match(sitemap, /https:\/\/example\.com\/about/);

  const teams = generateRandomTeams(["A", "B", "C", "D"], 2, () => 0.1);
  assert.equal(teams.length, 2);

  const pairs = generateSecretSantaPairs(["Alice", "Bob", "Carol"], () => 0.2);
  assert.equal(pairs.length, 3);
  for (const p of pairs) assert.notEqual(p.giver, p.receiver);

  assert.equal(pickYesOrNo(() => 0.1), "YES");
  assert.equal(pickYesOrNo(() => 0.9), "NO");
});
