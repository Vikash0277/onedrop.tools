/**
 * Top-level route segments and files that a tool slug must never claim.
 * Tool pages live at `/{slug}`, so any collision would shadow another route.
 */
export const RESERVED_SLUGS = [
  "api",
  "_next",
  "static",
  "assets",
  "tools",
  "favorites",
  "recent",
  "favicon.ico",
  "icon.svg",
  "robots.txt",
  "sitemap.xml",
  "opengraph-image",
  "manifest.webmanifest",
] as const;

export const RESERVED_SLUG_SET: ReadonlySet<string> = new Set(RESERVED_SLUGS);

export const TOOL_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SlugIssue =
  | { type: "duplicate"; slug: string }
  | { type: "reserved"; slug: string }
  | { type: "invalid-format"; slug: string };

export function validateToolSlugs(slugs: readonly string[]): SlugIssue[] {
  const issues: SlugIssue[] = [];
  const seen = new Set<string>();
  const reportedDuplicates = new Set<string>();

  for (const slug of slugs) {
    if (!TOOL_SLUG_PATTERN.test(slug)) {
      issues.push({ type: "invalid-format", slug });
    }

    if (RESERVED_SLUG_SET.has(slug)) {
      issues.push({ type: "reserved", slug });
    }

    if (seen.has(slug) && !reportedDuplicates.has(slug)) {
      issues.push({ type: "duplicate", slug });
      reportedDuplicates.add(slug);
    }
    seen.add(slug);
  }

  return issues;
}

export function formatSlugIssues(issues: readonly SlugIssue[]): string {
  return issues
    .map((issue) => {
      switch (issue.type) {
        case "duplicate":
          return `duplicate tool slug "${issue.slug}"`;
        case "reserved":
          return `tool slug "${issue.slug}" collides with a reserved route`;
        case "invalid-format":
          return `tool slug "${issue.slug}" must be lowercase hyphenated`;
      }
    })
    .join("\n");
}

export function assertValidToolSlugs(slugs: readonly string[]): void {
  const issues = validateToolSlugs(slugs);
  if (issues.length > 0) {
    throw new Error(
      `Invalid tool registry:\n${formatSlugIssues(issues)}`
    );
  }
}
