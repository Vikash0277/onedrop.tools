import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { TOOLS } from "@/config/tools";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get("x-forwarded-host");
  const host =
    forwardedHost?.split(",")[0]?.trim() || requestHeaders.get("host");

  if (!host) {
    throw new Error("Unable to determine the request host for the sitemap.");
  }

  const parsedHost = new URL(`http://${host}`);
  if (
    parsedHost.username ||
    parsedHost.password ||
    parsedHost.pathname !== "/" ||
    parsedHost.search ||
    parsedHost.hash
  ) {
    throw new Error("The request host is invalid for the sitemap.");
  }

  const forwardedProtocol = requestHeaders.get("x-forwarded-proto");
  const protocol =
    forwardedProtocol?.split(",")[0]?.trim() ||
    (parsedHost.hostname === "localhost" ||
    parsedHost.hostname === "127.0.0.1" ||
    parsedHost.hostname === "::1"
      ? "http"
      : "https");

  if (protocol !== "http" && protocol !== "https") {
    throw new Error("The request protocol is invalid for the sitemap.");
  }

  const requestUrl = new URL(`${protocol}://${parsedHost.host}`);
  const baseUrl =
    requestUrl.hostname === new URL(SITE_URL).hostname
      ? SITE_URL.origin
      : requestUrl.origin;
  const toolEntries: MetadataRoute.Sitemap = TOOLS.map((tool) => ({
    url: `${baseUrl}/${tool.slug}`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...toolEntries,
  ];
}
