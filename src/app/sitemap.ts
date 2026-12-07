import type { MetadataRoute } from "next";
import { TOOLS } from "@/config/tools";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://onedrop.tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const toolEntries: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: `${BASE_URL}/${tool.slug}`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [
    {
      url: BASE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...toolEntries,
  ];
}
