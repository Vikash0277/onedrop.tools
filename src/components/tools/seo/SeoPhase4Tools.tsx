"use client";

import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { analyzeHeadline, generateCanonicalTag, generateCookiePolicy, generateDisclaimer } from "@/lib/engines/phase35";

const CONFIGS: Record<string, FormToolConfig> = {
  "canonical-tag-generator": {
    live: true,
    fields: [
      { id: "url", label: "Page URL", type: "text", defaultValue: "https://example.com/blog/post", placeholder: "https://example.com/page", wide: true },
      { id: "slash", label: "Trailing slash", type: "select", defaultValue: "keep", options: [{ value: "keep", label: "Keep as entered" }, { value: "add", label: "Add trailing slash" }, { value: "remove", label: "Remove trailing slash" }] },
      { id: "https", label: "Force https", type: "checkbox", defaultValue: "true" },
      { id: "lower", label: "Lowercase hostname", type: "checkbox", defaultValue: "true" },
    ],
    run: (v) => {
      const r = generateCanonicalTag({
        url: v.url,
        trailingSlash: v.slash === "add" || v.slash === "remove" ? v.slash : "keep",
        forceHttps: v.https === "true",
        forceLowercaseHost: v.lower === "true",
      });
      return [`HTML tag:`, r.html, "", `Normalised URL:`, r.href, "", `Next.js metadata snippet:`, r.nextMetadata, "", "Use one canonical URL per page and make internal links point to it."].join("\n");
    },
    outputLabel: "Canonical tag",
    fileName: "canonical-tag.txt",
  },
  "cookie-policy-generator": {
    live: true,
    fields: [
      { id: "name", label: "Website or company name", type: "text", defaultValue: "ToolDrop" },
      { id: "url", label: "Website URL", type: "text", defaultValue: "https://tooldrop.online" },
      { id: "email", label: "Contact email", type: "text", defaultValue: "privacy@example.com" },
      { id: "cookies", label: "Cookies used", type: "select", defaultValue: "essential", options: [{ value: "essential", label: "Strictly necessary only" }, { value: "analytics", label: "Essential + analytics" }, { value: "marketing", label: "Essential + analytics + marketing" }] },
    ],
    run: (v) => generateCookiePolicy({ websiteName: v.name, websiteUrl: v.url, contactEmail: v.email, storesCookies: v.cookies === "analytics" || v.cookies === "marketing" ? v.cookies : "essential" }),
    outputLabel: "Cookie policy draft",
    fileName: "cookie-policy.txt",
  },
  "disclaimer-generator": {
    live: true,
    fields: [
      { id: "name", label: "Website or company name", type: "text", defaultValue: "ToolDrop" },
      { id: "url", label: "Website URL", type: "text", defaultValue: "https://tooldrop.online" },
      { id: "email", label: "Contact email", type: "text", defaultValue: "hello@example.com" },
      { id: "kind", label: "Website type", type: "select", defaultValue: "general", options: [{ value: "general", label: "General" }, { value: "health", label: "Health information" }, { value: "finance", label: "Finance and calculators" }, { value: "legal", label: "Legal templates" }] },
    ],
    run: (v) => generateDisclaimer({ websiteName: v.name, websiteUrl: v.url, contactEmail: v.email, kind: v.kind === "health" || v.kind === "finance" || v.kind === "legal" ? v.kind : "general" }),
    outputLabel: "Disclaimer draft",
    fileName: "disclaimer.txt",
  },
  "headline-analyzer-local": {
    live: true,
    fields: [
      { id: "headline", label: "Headline to analyze", type: "text", defaultValue: "7 Easy Ways to Save Money in 2026", placeholder: "Type your headline", wide: true },
    ],
    run: (v) => {
      const r = analyzeHeadline(v.headline);
      return [
        `Score: ${r.score} / 100 (${r.grade})`,
        `Words: ${r.wordCount} · Characters: ${r.charCount} · Average word length: ${r.avgWordLength}`,
        `Power words: ${r.powerWords.length ? r.powerWords.join(", ") : "none detected"}`,
        `Emotional words: ${r.emotionalWords.length ? r.emotionalWords.join(", ") : "none detected"}`,
        `Has a number: ${r.hasNumber ? "yes" : "no"} · Colon/dash: ${r.hasColonOrDash ? "yes" : "no"} · Title case: ${r.titleCase ? "yes" : "no"}`,
        "",
        "Suggestions:",
        ...(r.suggestions.length ? r.suggestions.map((item) => `- ${item}`) : ["- Nice balance. Test it against a few alternatives before publishing."]),
        "",
        "The score is a simple readability and copywriting heuristic, not a prediction of search or social performance.",
      ].join("\n");
    },
    outputLabel: "Headline analysis",
    fileName: "headline-analysis.txt",
  },
};

export function SeoPhase4Tool({ slug }: { slug: string }) {
  const config = CONFIGS[slug];
  if (!config) return null;
  return <ConfigFormTool slug={slug} config={config} />;
}
