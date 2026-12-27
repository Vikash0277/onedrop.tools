import test from "node:test";
import assert from "node:assert/strict";
import { SEO_PHASE2, getSeoDefinition } from "./seoPhase2";

function run(slug: string, overrides: Record<string, string> = {}): string {
  const def = getSeoDefinition(slug);
  return def.compute({ ...def.sample, ...overrides });
}

test("all phase 15 SEO tools produce output from samples", () => {
  assert.equal(Object.keys(SEO_PHASE2).length, 9);
  for (const def of Object.values(SEO_PHASE2)) {
    assert.ok(def.compute(def.sample).length > 0, `${def.slug} returned empty output`);
  }
});

test("social and schema generators emit valid markup", () => {
  const card = run("twitter-card-generator");
  assert.match(card, /twitter:card" content="summary_large_image"/);
  assert.match(card, /twitter:site" content="@tooldrop"/);
  const article = JSON.parse(run("article-schema-generator").replace(/^<script[^>]*>\n/, "").replace(/\n<\/script>$/, ""));
  assert.equal(article["@type"], "Article");
  assert.equal(article.author.name, "Asha Sharma");
  const local = JSON.parse(run("local-business-schema-generator").replace(/^<script[^>]*>\n/, "").replace(/\n<\/script>$/, ""));
  assert.equal(local["@type"], "LocalBusiness");
  assert.equal(local.address.addressLocality, "Pune");
  const breadcrumb = JSON.parse(run("breadcrumb-schema-generator").replace(/^<script[^>]*>\n/, "").replace(/\n<\/script>$/, ""));
  assert.equal(breadcrumb.itemListElement.length, 3);
  assert.equal(breadcrumb.itemListElement[2].position, 3);
});

test("sitemap, length checkers and previews", () => {
  const sitemap = run("sitemap-xml-generator-from-list");
  assert.match(sitemap, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.match(sitemap, /<loc>https:\/\/example.com\/about<\/loc>/);
  assert.match(sitemap, /<lastmod>2026-01-15<\/lastmod>/);
  assert.match(run("title-tag-length-checker"), /Characters: 47/);
  assert.match(run("title-tag-length-checker", { title: "x".repeat(80) }), /Too long/);
  assert.match(run("meta-description-length-checker"), /Status: Good/);
  const serp = run("serp-snippet-preview");
  assert.match(serp, /Search result preview/);
  assert.match(serp, /Title length: 36\/60/);
});

test("hreflang generator validates codes and duplicates", () => {
  const tags = run("hreflang-tag-generator");
  assert.match(tags, /hreflang="x-default" href="https:\/\/example.com\/"/);
  assert.match(tags, /hreflang="hi-IN"/);
  assert.throws(() => run("hreflang-tag-generator", { alternates: "x-default | https://example.com/" }), /Duplicate/);
  assert.throws(() => run("hreflang-tag-generator", { alternates: "english | https://example.com/" }), /Invalid hreflang/);
  assert.throws(() => run("sitemap-xml-generator-from-list", { urls: "example.com" }), /http/);
  assert.throws(() => run("twitter-card-generator", { url: "not a url" }), /http/);
});
