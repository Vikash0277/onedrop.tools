export interface SeoField {
  id: string;
  label: string;
  type?: "text" | "url" | "textarea" | "select";
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
}

export interface SeoDefinition {
  slug: string;
  title: string;
  fields: SeoField[];
  sample: Record<string, string>;
  compute: (values: Record<string, string>) => string;
}

function required(values: Record<string, string>, id: string, label: string): string {
  const value = (values[id] ?? "").trim();
  if (!value) throw new Error(`Enter ${label.toLowerCase()}.`);
  return value;
}

function optional(values: Record<string, string>, id: string): string {
  return (values[id] ?? "").trim();
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function requireUrl(value: string, label: string): string {
  const trimmed = value.trim();
  if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) throw new Error(`${label} must start with http:// or https://.`);
  return trimmed;
}

function parseLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function jsonLdScript(data: unknown): string {
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`;
}

export const SEO_PHASE2: Record<string, SeoDefinition> = {
  "twitter-card-generator": {
    slug: "twitter-card-generator",
    title: "Twitter Card Generator",
    fields: [
      {
        id: "card",
        label: "Card type",
        type: "select",
        options: [
          { value: "summary", label: "Summary" },
          { value: "summary_large_image", label: "Summary with large image" },
        ],
      },
      { id: "title", label: "Page title", placeholder: "e.g. Free Browser Tools" },
      { id: "description", label: "Description", type: "textarea", placeholder: "Short summary shown on the card" },
      { id: "url", label: "Page URL", type: "url", placeholder: "https://example.com/page" },
      { id: "image", label: "Image URL (optional)", type: "url", placeholder: "https://example.com/card.png" },
      { id: "site", label: "Site @handle (optional)", placeholder: "@yoursite" },
    ],
    sample: {
      card: "summary_large_image",
      title: "Free Browser Tools",
      description: "Private, fast utilities that run entirely in your browser.",
      url: "https://tooldrop.online/",
      image: "https://tooldrop.online/og.png",
      site: "@tooldrop",
    },
    compute: (v) => {
      const card = v.card || "summary_large_image";
      const title = required(v, "title", "Page title");
      const description = required(v, "description", "Description");
      const url = requireUrl(required(v, "url", "Page URL"), "Page URL");
      const lines = [
        `<meta name="twitter:card" content="${escapeAttr(card)}">`,
        `<meta name="twitter:title" content="${escapeAttr(title)}">`,
        `<meta name="twitter:description" content="${escapeAttr(description)}">`,
        `<meta name="twitter:url" content="${escapeAttr(url)}">`,
      ];
      const image = optional(v, "image");
      if (image) lines.push(`<meta name="twitter:image" content="${escapeAttr(requireUrl(image, "Image URL"))}">`);
      const site = optional(v, "site");
      if (site) lines.push(`<meta name="twitter:site" content="${escapeAttr(site)}">`);
      return lines.join("\n");
    },
  },
  "article-schema-generator": {
    slug: "article-schema-generator",
    title: "Article Schema Generator",
    fields: [
      { id: "headline", label: "Headline", placeholder: "e.g. How to Resize Images" },
      { id: "author", label: "Author name", placeholder: "e.g. Asha Sharma" },
      { id: "datePublished", label: "Published date (YYYY-MM-DD)", placeholder: "2026-01-15" },
      { id: "dateModified", label: "Modified date (optional)", placeholder: "2026-02-01" },
      { id: "publisher", label: "Publisher", placeholder: "e.g. Example Media" },
      { id: "image", label: "Image URL", type: "url", placeholder: "https://example.com/cover.jpg" },
      { id: "url", label: "Article URL", type: "url", placeholder: "https://example.com/article" },
    ],
    sample: {
      headline: "How to Resize Images in Your Browser",
      author: "Asha Sharma",
      datePublished: "2026-01-15",
      dateModified: "",
      publisher: "Example Media",
      image: "https://example.com/cover.jpg",
      url: "https://example.com/article",
    },
    compute: (v) => {
      const headline = required(v, "headline", "Headline");
      const author = required(v, "author", "Author name");
      const datePublished = required(v, "datePublished", "Published date");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datePublished)) throw new Error("Published date must use YYYY-MM-DD.");
      const dateModified = optional(v, "dateModified");
      if (dateModified && !/^\d{4}-\d{2}-\d{2}$/.test(dateModified)) throw new Error("Modified date must use YYYY-MM-DD.");
      const data: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline,
        author: { "@type": "Person", name: author },
        datePublished,
        ...(dateModified ? { dateModified } : {}),
      };
      const publisher = optional(v, "publisher");
      if (publisher) data.publisher = { "@type": "Organization", name: publisher };
      const image = optional(v, "image");
      if (image) data.image = [requireUrl(image, "Image URL")];
      const url = optional(v, "url");
      if (url) data.mainEntityOfPage = requireUrl(url, "Article URL");
      return jsonLdScript(data);
    },
  },
  "local-business-schema-generator": {
    slug: "local-business-schema-generator",
    title: "Local Business Schema Generator",
    fields: [
      { id: "name", label: "Business name", placeholder: "e.g. Corner Bakery" },
      { id: "street", label: "Street address", placeholder: "e.g. 12 Market Road" },
      { id: "city", label: "City", placeholder: "e.g. Pune" },
      { id: "region", label: "State or region", placeholder: "e.g. Maharashtra" },
      { id: "postalCode", label: "Postal code", placeholder: "e.g. 411001" },
      { id: "country", label: "Country code", placeholder: "IN" },
      { id: "phone", label: "Phone", placeholder: "+91 20 1234 5678" },
      { id: "url", label: "Website URL", type: "url", placeholder: "https://example.com" },
      { id: "hours", label: "Opening hours (optional)", type: "textarea", placeholder: "Mo-Sa 09:00-21:00" },
    ],
    sample: {
      name: "Corner Bakery",
      street: "12 Market Road",
      city: "Pune",
      region: "Maharashtra",
      postalCode: "411001",
      country: "IN",
      phone: "+91 20 1234 5678",
      url: "https://example.com",
      hours: "Mo-Sa 09:00-21:00",
    },
    compute: (v) => {
      const name = required(v, "name", "Business name");
      const street = required(v, "street", "Street address");
      const city = required(v, "city", "City");
      const url = requireUrl(required(v, "url", "Website URL"), "Website URL");
      const address: Record<string, string> = {
        "@type": "PostalAddress",
        streetAddress: street,
        addressLocality: city,
      };
      const region = optional(v, "region"), postalCode = optional(v, "postalCode"), country = optional(v, "country");
      if (region) address.addressRegion = region;
      if (postalCode) address.postalCode = postalCode;
      if (country) address.addressCountry = country;
      const data: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name,
        address,
        url,
      };
      const phone = optional(v, "phone");
      if (phone) data.telephone = phone;
      const hours = optional(v, "hours");
      if (hours) data.openingHours = parseLines(hours);
      return jsonLdScript(data);
    },
  },
  "breadcrumb-schema-generator": {
    slug: "breadcrumb-schema-generator",
    title: "Breadcrumb Schema Generator",
    fields: [
      {
        id: "items",
        label: "Breadcrumb items (one per line: Name | URL)",
        type: "textarea",
        placeholder: "Home | https://example.com\nGuides | https://example.com/guides",
      },
    ],
    sample: {
      items: "Home | https://example.com\nGuides | https://example.com/guides\nImage Resize | https://example.com/guides/image-resize",
    },
    compute: (v) => {
      const lines = parseLines(required(v, "items", "Breadcrumb items"));
      if (lines.length < 2) throw new Error("Add at least two breadcrumb items in Name | URL format.");
      const items = lines.map((line, index) => {
        const [namePart, urlPart] = line.split("|").map((part) => part.trim());
        if (!namePart || !urlPart) throw new Error(`Line ${index + 1} must use Name | URL format.`);
        return {
          "@type": "ListItem",
          position: index + 1,
          name: namePart,
          item: requireUrl(urlPart, `Line ${index + 1} URL`),
        };
      });
      return jsonLdScript({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items });
    },
  },
  "sitemap-xml-generator-from-list": {
    slug: "sitemap-xml-generator-from-list",
    title: "Sitemap XML Generator from List",
    fields: [
      { id: "urls", label: "URLs (one per line)", type: "textarea", placeholder: "https://example.com/\nhttps://example.com/about" },
      { id: "lastmod", label: "Last modified date (optional, YYYY-MM-DD)", placeholder: "2026-01-15" },
    ],
    sample: {
      urls: "https://example.com/\nhttps://example.com/about\nhttps://example.com/contact",
      lastmod: "2026-01-15",
    },
    compute: (v) => {
      const urls = parseLines(required(v, "urls", "URLs"));
      if (urls.length === 0) throw new Error("Add at least one URL.");
      if (urls.length > 5000) throw new Error("Keep the list under 5000 URLs per sitemap.");
      const lastmod = optional(v, "lastmod");
      if (lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) throw new Error("Last modified must use YYYY-MM-DD.");
      const unique = [...new Set(urls)];
      const entries = unique.map((url) => {
        const clean = requireUrl(url, "Each URL");
        return `  <url>\n    <loc>${escapeXml(clean)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n  </url>`;
      });
      return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`;
    },
  },
  "title-tag-length-checker": {
    slug: "title-tag-length-checker",
    title: "Title Tag Length Checker",
    fields: [{ id: "title", label: "Title tag", type: "textarea", placeholder: "Paste your page title" }],
    sample: { title: "Free Browser Tools for Everyday Work | tooldrop" },
    compute: (v) => {
      const title = (v.title ?? "").trim();
      if (!title) throw new Error("Enter a title tag to check.");
      const chars = Array.from(title).length;
      const pixels = Math.round(chars * 7.6);
      const status = chars <= 60 ? "Good — fits most search results" : chars <= 70 ? "Slightly long — may be truncated" : "Too long — will be truncated";
      return [
        `Title: ${title}`,
        `Characters: ${chars}`,
        `Words: ${title.split(/\s+/).filter(Boolean).length}`,
        `Approximate pixel width: ${pixels}px`,
        `Recommended: 50-60 characters (about 580px)`,
        `Status: ${status}`,
      ].join("\n");
    },
  },
  "meta-description-length-checker": {
    slug: "meta-description-length-checker",
    title: "Meta Description Length Checker",
    fields: [{ id: "description", label: "Meta description", type: "textarea", placeholder: "Paste your meta description" }],
    sample: { description: "Convert files and text in your browser with free private tools. No uploads, no sign-up and instant results on every device." },
    compute: (v) => {
      const description = (v.description ?? "").trim();
      if (!description) throw new Error("Enter a meta description to check.");
      const chars = Array.from(description).length;
      const pixels = Math.round(chars * 6.5);
      const status = chars < 120 ? "Short — add useful detail" : chars <= 160 ? "Good — fits most snippets" : "Too long — will be truncated";
      return [
        `Description: ${description}`,
        `Characters: ${chars}`,
        `Words: ${description.split(/\s+/).filter(Boolean).length}`,
        `Approximate pixel width: ${pixels}px`,
        `Recommended: 140-160 characters`,
        `Status: ${status}`,
      ].join("\n");
    },
  },
  "serp-snippet-preview": {
    slug: "serp-snippet-preview",
    title: "SERP Snippet Preview",
    fields: [
      { id: "title", label: "Page title", placeholder: "e.g. Free Browser Tools" },
      { id: "url", label: "Page URL", type: "url", placeholder: "https://example.com/page" },
      { id: "description", label: "Meta description", type: "textarea", placeholder: "Description shown in search results" },
    ],
    sample: {
      title: "Free Browser Tools for Everyday Work",
      url: "https://tooldrop.online/",
      description: "Convert files and text in your browser with free private tools. No uploads, no sign-up and instant results.",
    },
    compute: (v) => {
      const title = required(v, "title", "Page title");
      const url = requireUrl(required(v, "url", "Page URL"), "Page URL");
      const description = required(v, "description", "Meta description");
      const shownTitle = title.length > 60 ? `${title.slice(0, 57)}...` : title;
      const shownDescription = description.length > 160 ? `${description.slice(0, 157)}...` : description;
      return [
        "Search result preview",
        "---------------------",
        shownTitle,
        url,
        shownDescription,
        "",
        `Title length: ${title.length}/60 ${title.length <= 60 ? "(ok)" : "(truncated)"}`,
        `Description length: ${description.length}/160 ${description.length <= 160 ? "(ok)" : "(truncated)"}`,
      ].join("\n");
    },
  },
  "hreflang-tag-generator": {
    slug: "hreflang-tag-generator",
    title: "Hreflang Tag Generator",
    fields: [
      { id: "defaultCode", label: "Default hreflang code", placeholder: "x-default" },
      { id: "defaultUrl", label: "Default URL", type: "url", placeholder: "https://example.com/" },
      { id: "alternates", label: "Alternates (one per line: code | URL)", type: "textarea", placeholder: "en | https://example.com/\nen-IN | https://example.com/in/" },
    ],
    sample: {
      defaultCode: "x-default",
      defaultUrl: "https://example.com/",
      alternates: "en | https://example.com/\nen-IN | https://example.com/in/\nhi-IN | https://example.com/hi/",
    },
    compute: (v) => {
      const defaultCode = optional(v, "defaultCode") || "x-default";
      const defaultUrl = requireUrl(required(v, "defaultUrl", "Default URL"), "Default URL");
      const lines = parseLines(required(v, "alternates", "Alternate pages"));
      if (lines.length === 0) throw new Error("Add at least one alternate page in code | URL format.");
      const validateCode = (code: string) => {
        if (code !== "x-default" && !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(code)) {
          throw new Error(`Invalid hreflang code: ${code}`);
        }
      };
      validateCode(defaultCode);
      const rows: Array<{ code: string; url: string }> = [{ code: defaultCode, url: defaultUrl }];
      for (const [index, line] of lines.entries()) {
        const [codePart, urlPart] = line.split("|").map((part) => part.trim());
        if (!codePart || !urlPart) throw new Error(`Line ${index + 1} must use code | URL format.`);
        validateCode(codePart);
        rows.push({ code: codePart, url: requireUrl(urlPart, `Line ${index + 1} URL`) });
      }
      const seen = new Set<string>();
      const tags = rows.map((row) => {
        const key = row.code.toLowerCase();
        if (seen.has(key)) throw new Error(`Duplicate hreflang code: ${row.code}`);
        seen.add(key);
        return `<link rel="alternate" hreflang="${escapeAttr(row.code)}" href="${escapeAttr(row.url)}">`;
      });
      return tags.join("\n");
    },
  },
};

export const PHASE2_SEO_SLUGS = Object.keys(SEO_PHASE2);

export function getSeoDefinition(slug: string): SeoDefinition {
  const definition = SEO_PHASE2[slug];
  if (!definition) throw new Error(`Unknown SEO tool: ${slug}`);
  return definition;
}
