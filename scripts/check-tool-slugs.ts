import { TOOLS } from "@/config/tools";
import {
  assertValidToolSlugs,
  validateToolSlugs,
} from "@/config/slugRules";

const slugs = TOOLS.map((tool) => tool.slug);
const issues = validateToolSlugs(slugs);

if (issues.length > 0) {
  try {
    assertValidToolSlugs(slugs);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
  }
  process.exit(1);
}

console.log(`Slug check passed for ${slugs.length} tools.`);
