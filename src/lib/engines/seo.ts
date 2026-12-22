export interface MetaTagOptions {
  title: string;
  description: string;
  keywords?: string;
  author?: string;
  robots?: string;
  canonical?: string;
  viewport?: string;
}

export interface OpenGraphOptions {
  title: string;
  description?: string;
  url: string;
  image?: string;
  siteName?: string;
  type?: string;
  twitterCard?: "summary" | "summary_large_image";
}

export interface RobotsRule {
  userAgent: string;
  allow: string[];
  disallow: string[];
  crawlDelay?: string;
}

export interface RobotsOptions {
  rules: RobotsRule[];
  sitemaps?: string[];
  disallowAll?: boolean;
}

export interface UtmOptions {
  source: string;
  medium: string;
  campaign: string;
  term?: string;
  content?: string;
}

export function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildMetaTags(options: MetaTagOptions): string {
  const title = options.title.trim();
  const description = options.description.trim();
  if (!title && !description) {
    throw new Error("Enter a page title or meta description.");
  }

  const lines: string[] = [];
  if (title) lines.push(`<title>${escapeHtmlAttribute(title)}</title>`);
  if (description) {
    lines.push(`<meta name="description" content="${escapeHtmlAttribute(description)}" />`);
  }
  const keywords = options.keywords?.trim();
  if (keywords) {
    lines.push(`<meta name="keywords" content="${escapeHtmlAttribute(keywords)}" />`);
  }
  const author = options.author?.trim();
  if (author) {
    lines.push(`<meta name="author" content="${escapeHtmlAttribute(author)}" />`);
  }
  const robots = options.robots?.trim();
  if (robots) {
    lines.push(`<meta name="robots" content="${escapeHtmlAttribute(robots)}" />`);
  }
  const canonical = options.canonical?.trim();
  if (canonical) {
    lines.push(`<link rel="canonical" href="${escapeHtmlAttribute(canonical)}" />`);
  }
  if (options.viewport) {
    lines.push(
      `<meta name="viewport" content="${escapeHtmlAttribute(options.viewport)}" />`
    );
  }
  return lines.join("\n");
}

export function buildOpenGraphTags(options: OpenGraphOptions): string {
  const title = options.title.trim();
  const url = options.url.trim();
  if (!title) throw new Error("Enter the page title.");
  if (!url) throw new Error("Enter the canonical page URL.");

  const type = options.type?.trim() || "website";
  const lines = [
    `<meta property="og:type" content="${escapeHtmlAttribute(type)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttribute(title)}" />`,
  ];

  const description = options.description?.trim();
  if (description) {
    lines.push(
      `<meta property="og:description" content="${escapeHtmlAttribute(description)}" />`
    );
  }
  lines.push(`<meta property="og:url" content="${escapeHtmlAttribute(url)}" />`);
  const image = options.image?.trim();
  if (image) {
    lines.push(`<meta property="og:image" content="${escapeHtmlAttribute(image)}" />`);
  }
  const siteName = options.siteName?.trim();
  if (siteName) {
    lines.push(
      `<meta property="og:site_name" content="${escapeHtmlAttribute(siteName)}" />`
    );
  }

  const card = options.twitterCard ?? "summary_large_image";
  lines.push(`<meta name="twitter:card" content="${card}" />`);
  lines.push(`<meta name="twitter:title" content="${escapeHtmlAttribute(title)}" />`);
  if (description) {
    lines.push(
      `<meta name="twitter:description" content="${escapeHtmlAttribute(description)}" />`
    );
  }
  if (image) {
    lines.push(`<meta name="twitter:image" content="${escapeHtmlAttribute(image)}" />`);
  }
  return lines.join("\n");
}

function cleanPathList(values: string[]): string[] {
  return values.map((value) => value.trim()).filter(Boolean);
}

export function buildRobotsTxt(options: RobotsOptions): string {
  const lines: string[] = [];
  if (options.disallowAll) {
    lines.push("User-agent: *", "Disallow: /");
  } else {
    if (options.rules.length === 0) {
      throw new Error("Add at least one crawl rule.");
    }
    options.rules.forEach((rule, index) => {
      const userAgent = rule.userAgent.trim() || "*";
      if (index > 0) lines.push("");
      lines.push(`User-agent: ${userAgent}`);
      for (const allow of cleanPathList(rule.allow)) {
        lines.push(`Allow: ${allow}`);
      }
      for (const disallow of cleanPathList(rule.disallow)) {
        lines.push(`Disallow: ${disallow}`);
      }
      const delay = rule.crawlDelay?.trim();
      if (delay) {
        const parsed = Number(delay);
        if (!Number.isFinite(parsed) || parsed < 0) {
          throw new Error("Crawl-delay must be a non-negative number.");
        }
        lines.push(`Crawl-delay: ${parsed}`);
      }
    });
  }

  const sitemaps = cleanPathList(options.sitemaps ?? []);
  if (sitemaps.length > 0) {
    if (lines.length > 0) lines.push("");
    for (const sitemap of sitemaps) {
      lines.push(`Sitemap: ${sitemap}`);
    }
  }
  return lines.join("\n");
}

export function normalizeHttpUrl(value: string): URL {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("Enter a website URL.");
  const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    throw new Error("Enter a valid URL, for example https://example.com/page.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported.");
  }
  return url;
}

export function buildUtmUrl(baseUrl: string, options: UtmOptions): string {
  const url = normalizeHttpUrl(baseUrl);
  const source = options.source.trim().toLowerCase();
  const medium = options.medium.trim().toLowerCase();
  const campaign = options.campaign.trim().toLowerCase();
  if (!source) throw new Error("Enter a campaign source, such as google or newsletter.");
  if (!medium) throw new Error("Enter a campaign medium, such as cpc, email or social.");
  if (!campaign) throw new Error("Enter a campaign name.");

  url.searchParams.set("utm_source", source);
  url.searchParams.set("utm_medium", medium);
  url.searchParams.set("utm_campaign", campaign);
  const term = options.term?.trim().toLowerCase();
  if (term) url.searchParams.set("utm_term", term);
  const content = options.content?.trim().toLowerCase();
  if (content) url.searchParams.set("utm_content", content);
  return url.toString();
}
