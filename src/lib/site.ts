const configuredSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://tooldrop.online";

export const SITE_URL = new URL(configuredSiteUrl);
SITE_URL.protocol = "https:";
export const SITE_DESCRIPTION =
  "Free, private online tools for developers and everyday work. Format JSON, create QR codes, convert images, compress PDFs, and more in your browser.";
