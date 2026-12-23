/* ------------------------------------------------------------------ */
/* 1. Image helpers (ASCII, Social Presets, ICO, GIF quantization)    */
/* ------------------------------------------------------------------ */

const ASCII_RAMP = "@%#*+=-:. ";

export function pixelsToAsciiArt(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  invert = false
): string {
  const lines: string[] = [];
  for (let y = 0; y < height; y += 1) {
    let row = "";
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const a = rgba[idx + 3] / 255;
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) * a + 255 * (1 - a);
      const norm = invert ? 1 - luma / 255 : luma / 255;
      const charIdx = Math.min(
        ASCII_RAMP.length - 1,
        Math.max(0, Math.floor(norm * (ASCII_RAMP.length - 1)))
      );
      row += ASCII_RAMP[charIdx];
    }
    lines.push(row);
  }
  return lines.join("\n");
}

export const SOCIAL_IMAGE_PRESETS = [
  { id: "ig-square", label: "Instagram Post (1080 × 1080)", width: 1080, height: 1080 },
  { id: "ig-story", label: "Instagram Story / Reel (1080 × 1920)", width: 1080, height: 1920 },
  { id: "yt-thumb", label: "YouTube Thumbnail (1280 × 720)", width: 1280, height: 720 },
  { id: "x-post", label: "X / Twitter Post (1600 × 900)", width: 1600, height: 900 },
  { id: "li-banner", label: "LinkedIn Banner (1584 × 396)", width: 1584, height: 396 },
  { id: "og-image", label: "Open Graph / Link Preview (1200 × 630)", width: 1200, height: 630 },
] as const;

export function buildIcoFromPngEntries(
  entries: Array<{ size: number; pngBytes: Uint8Array }>
): Uint8Array {
  if (entries.length === 0) throw new Error("Provide at least one PNG icon size.");
  const headerSize = 6;
  const dirEntrySize = 16;
  const dirSize = headerSize + entries.length * dirEntrySize;
  const totalBytes = dirSize + entries.reduce((sum, e) => sum + e.pngBytes.length, 0);

  const buffer = new Uint8Array(totalBytes);
  const view = new DataView(buffer.buffer);
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, entries.length, true);

  let offset = dirSize;
  entries.forEach((entry, idx) => {
    const base = headerSize + idx * dirEntrySize;
    const dimByte = entry.size >= 256 ? 0 : entry.size;
    buffer[base] = dimByte;
    buffer[base + 1] = dimByte;
    buffer[base + 2] = 0; // Color count
    buffer[base + 3] = 0; // Reserved
    view.setUint16(base + 4, 1, true); // Color planes
    view.setUint16(base + 6, 32, true); // Bits per pixel
    view.setUint32(base + 8, entry.pngBytes.length, true);
    view.setUint32(base + 12, offset, true);
    buffer.set(entry.pngBytes, offset);
    offset += entry.pngBytes.length;
  });

  return buffer;
}

export function buildRgb332Palette(): number[] {
  const palette: number[] = [];
  for (let i = 0; i < 256; i += 1) {
    const r = Math.round(((i >> 5) & 0x07) * (255 / 7));
    const g = Math.round(((i >> 2) & 0x07) * (255 / 7));
    const b = Math.round((i & 0x03) * (255 / 3));
    palette.push((r << 16) | (g << 8) | b);
  }
  return palette;
}

export function quantizeRgbaRgb332(rgba: Uint8ClampedArray, pixelCount: number): Uint8Array {
  const indexed = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i += 1) {
    const p = i * 4;
    const a = rgba[p + 3];
    const r = a < 128 ? 255 : rgba[p];
    const g = a < 128 ? 255 : rgba[p + 1];
    const b = a < 128 ? 255 : rgba[p + 2];
    const r3 = r >> 5;
    const g3 = g >> 5;
    const b2 = b >> 6;
    indexed[i] = (r3 << 5) | (g3 << 2) | b2;
  }
  return indexed;
}

/* ------------------------------------------------------------------ */
/* 2. QR Payloads (vCard, Email, SMS)                                 */
/* ------------------------------------------------------------------ */

export function buildVcardPayload(options: {
  firstName: string;
  lastName?: string;
  org?: string;
  title?: string;
  phone?: string;
  email?: string;
  website?: string;
}): string {
  const first = options.firstName.trim();
  const last = (options.lastName ?? "").trim();
  if (!first && !last) throw new Error("Enter at least a first or last name.");

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${last};${first};;;`,
    `FN:${[first, last].filter(Boolean).join(" ")}`,
  ];
  if (options.org?.trim()) lines.push(`ORG:${options.org.trim()}`);
  if (options.title?.trim()) lines.push(`TITLE:${options.title.trim()}`);
  if (options.phone?.trim()) lines.push(`TEL;TYPE=CELL:${options.phone.trim()}`);
  if (options.email?.trim()) lines.push(`EMAIL:${options.email.trim()}`);
  if (options.website?.trim()) lines.push(`URL:${options.website.trim()}`);
  lines.push("END:VCARD");
  return lines.join("\n");
}

export function buildEmailQrUri(options: {
  to: string;
  subject?: string;
  body?: string;
}): string {
  const to = options.to.trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new Error("Enter a valid recipient email address.");
  }
  const params = new URLSearchParams();
  if (options.subject?.trim()) params.set("subject", options.subject.trim());
  if (options.body?.trim()) params.set("body", options.body.trim());
  const qs = params.toString().replace(/\+/g, "%20");
  return qs ? `mailto:${to}?${qs}` : `mailto:${to}`;
}

export function buildSmsQrUri(phone: string, message?: string): string {
  const cleaned = phone.replace(/[\s()-]/g, "").trim();
  if (!cleaned || !/^\+?\d{5,16}$/.test(cleaned)) {
    throw new Error("Enter a valid phone number.");
  }
  const body = message?.trim();
  return body ? `SMSTO:${cleaned}:${body}` : `SMSTO:${cleaned}`;
}

/* ------------------------------------------------------------------ */
/* 3. India Business (PAN, Salary Slip, Purchase Order)               */
/* ------------------------------------------------------------------ */

const PAN_ENTITY_TYPES: Record<string, string> = {
  P: "Individual",
  C: "Company",
  H: "Hindu Undivided Family (HUF)",
  F: "Partnership Firm",
  A: "Association of Persons (AOP)",
  T: "Trust",
  B: "Body of Individuals (BOI)",
  L: "Local Authority",
  J: "Artificial Juridical Person",
  G: "Government",
};

export function validatePanNumber(panInput: string): {
  isValid: boolean;
  formatted: string;
  entityType: string | null;
  error?: string;
} {
  const formatted = panInput.trim().toUpperCase();
  if (!formatted) {
    return { isValid: false, formatted: "", entityType: null, error: "Enter a 10-character PAN." };
  }
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formatted)) {
    return {
      isValid: false,
      formatted,
      entityType: null,
      error: "PAN must match 5 letters + 4 digits + 1 letter (e.g. ABCDE1234F).",
    };
  }
  const typeCode = formatted[3];
  const entityType = PAN_ENTITY_TYPES[typeCode] ?? null;
  if (!entityType) {
    return {
      isValid: false,
      formatted,
      entityType: null,
      error: `4th character "${typeCode}" is not a recognized PAN entity code.`,
    };
  }
  return { isValid: true, formatted, entityType };
}

export function calculateSalarySlipTotals(options: {
  basic: number;
  hra: number;
  specialAllowance: number;
  pfDeduction: number;
  professionalTax: number;
  tds: number;
}): { grossEarnings: number; totalDeductions: number; netPay: number } {
  const grossEarnings = Math.max(0, options.basic) + Math.max(0, options.hra) + Math.max(0, options.specialAllowance);
  const totalDeductions = Math.max(0, options.pfDeduction) + Math.max(0, options.professionalTax) + Math.max(0, options.tds);
  return {
    grossEarnings,
    totalDeductions,
    netPay: Math.max(0, grossEarnings - totalDeductions),
  };
}

/* ------------------------------------------------------------------ */
/* 4. Date & Time (Business days, World Clock, Calendar, Week #)      */
/* ------------------------------------------------------------------ */

export function calculateBusinessDays(startIso: string, endIso: string): {
  totalDays: number;
  businessDays: number;
  weekendDays: number;
} {
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    throw new Error("Select valid start and end dates.");
  }
  const [from, to] = s <= e ? [s, e] : [e, s];
  let businessDays = 0;
  let weekendDays = 0;
  const cursor = new Date(from);
  while (cursor <= to) {
    const day = cursor.getUTCDay();
    if (day === 0 || day === 6) weekendDays += 1;
    else businessDays += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return {
    totalDays: businessDays + weekendDays,
    businessDays,
    weekendDays,
  };
}

export function getIsoWeekNumber(dateIso: string): {
  isoWeek: number;
  isoYear: number;
  dayOfYear: number;
  weekday: string;
} {
  const date = new Date(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date.");
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const weekday = date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

  const temp = new Date(date.getTime());
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const isoYear = temp.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const isoWeek = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  return { isoWeek, isoYear, dayOfYear, weekday };
}

export function buildCalendarWeeks(year: number, monthIndex0: number): Array<Array<number | null>> {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const weeks: Array<Array<number | null>> = [];
  let row: Array<number | null> = Array.from({ length: firstDay }, () => null);

  for (let d = 1; d <= daysInMonth; d += 1) {
    row.push(d);
    if (row.length === 7) {
      weeks.push(row);
      row = [];
    }
  }
  if (row.length > 0) {
    while (row.length < 7) row.push(null);
    weeks.push(row);
  }
  return weeks;
}

export const WORLD_CLOCK_ZONES = [
  { city: "New Delhi / Mumbai", zone: "Asia/Kolkata" },
  { city: "London", zone: "Europe/London" },
  { city: "New York", zone: "America/New_York" },
  { city: "San Francisco", zone: "America/Los_Angeles" },
  { city: "Dubai", zone: "Asia/Dubai" },
  { city: "Singapore", zone: "Asia/Singapore" },
  { city: "Tokyo", zone: "Asia/Tokyo" },
  { city: "Sydney", zone: "Australia/Sydney" },
] as const;

/* ------------------------------------------------------------------ */
/* 5. SEO Generators (Schema Markup, FAQ Schema, Sitemap XML)         */
/* ------------------------------------------------------------------ */

export function buildArticleSchemaJsonLd(options: {
  type: "Article" | "Product" | "Organization" | "LocalBusiness";
  name: string;
  description: string;
  url: string;
  extra?: string;
}): string {
  const payload: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": options.type,
    name: options.name.trim() || "Example Name",
    description: options.description.trim() || "Concise description",
    url: options.url.trim() || "https://example.com",
  };
  if (options.type === "Article") {
    payload.headline = payload.name;
    if (options.extra?.trim()) payload.author = { "@type": "Person", name: options.extra.trim() };
  } else if (options.type === "Product" && options.extra?.trim()) {
    payload.brand = { "@type": "Brand", name: options.extra.trim() };
  } else if (options.extra?.trim()) {
    payload.telephone = options.extra.trim();
  }
  return `<script type="application/ld+json">\n${JSON.stringify(payload, null, 2)}\n</script>`;
}

export function buildFaqSchemaJsonLd(
  items: Array<{ question: string; answer: string }>
): string {
  const clean = items
    .map((item) => ({ question: item.question.trim(), answer: item.answer.trim() }))
    .filter((item) => item.question && item.answer);
  if (clean.length === 0) throw new Error("Add at least one question and answer.");

  const payload = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: clean.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
  return `<script type="application/ld+json">\n${JSON.stringify(payload, null, 2)}\n</script>`;
}

function escapeXmlChars(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemapXml(
  urlsInput: string,
  changefreq: "daily" | "weekly" | "monthly" = "weekly",
  priority = "0.8"
): string {
  const urls = urlsInput
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (urls.length === 0) throw new Error("Enter at least one URL (one per line).");

  const entries = urls.map(
    (url) =>
      `  <url>\n    <loc>${escapeXmlChars(url)}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`;
}

/* ------------------------------------------------------------------ */
/* 6. Fun & Random (Teams, Secret Santa, Yes/No)                      */
/* ------------------------------------------------------------------ */

export function generateRandomTeams(
  names: string[],
  teamCount: number,
  rng: () => number = Math.random
): string[][] {
  if (names.length < 2) throw new Error("Enter at least 2 participants.");
  const count = Math.max(2, Math.min(names.length, Math.floor(teamCount)));
  const shuffled = [...names];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const teams: string[][] = Array.from({ length: count }, () => []);
  shuffled.forEach((name, idx) => {
    teams[idx % count].push(name);
  });
  return teams;
}

export function generateSecretSantaPairs(
  names: string[],
  rng: () => number = Math.random
): Array<{ giver: string; receiver: string }> {
  const unique = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
  if (unique.length < 2) throw new Error("Enter at least 2 unique participant names.");
  const receivers = [...unique];
  for (let i = receivers.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = receivers[i];
    receivers[i] = receivers[j];
    receivers[j] = tmp;
  }
  // Ensure derangement (nobody gets themselves)
  for (let i = 0; i < unique.length; i += 1) {
    if (unique[i] === receivers[i]) {
      const swapIdx = (i + 1) % unique.length;
      const tmp = receivers[i];
      receivers[i] = receivers[swapIdx];
      receivers[swapIdx] = tmp;
    }
  }
  return unique.map((giver, idx) => ({ giver, receiver: receivers[idx] }));
}

export function pickYesOrNo(rng: () => number = Math.random): "YES" | "NO" {
  return rng() < 0.5 ? "YES" : "NO";
}
