import { mixHex, normalizeHex } from "./color";

/* ── SVG and design helpers ─────────────────────────────────────────────── */

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

export interface PosterOptions {
  width: number;
  height: number;
  background: string;
  foreground: string;
  accent: string;
  title: string;
  subtitle?: string;
  footer?: string;
}

export function buildPosterSvg(options: PosterOptions): string {
  const width = clamp(Math.round(options.width), 64, 2400);
  const height = clamp(Math.round(options.height), 64, 2400);
  const bg = normalizeHex(options.background) ?? "#0f172a";
  const fg = normalizeHex(options.foreground) ?? "#f8fafc";
  const accent = normalizeHex(options.accent) ?? "#22c55e";
  const title = options.title.trim() || "Your title";
  const subtitle = options.subtitle?.trim() ?? "";
  const footer = options.footer?.trim() ?? "";
  const shortSide = Math.min(width, height);
  const pad = Math.round(shortSide * 0.08);
  const titleSize = Math.round(Math.min(width / 8, height / 9));
  const maxChars = Math.max(8, Math.floor((width - pad * 2) / (titleSize * 0.56)));
  const lines = wrapLines(title, maxChars);
  const subSize = Math.round(titleSize * 0.3);
  const lineHeight = Math.round(titleSize * 1.12);
  const blockHeight = lines.length * lineHeight + (subtitle ? subSize * 2.4 : 0);
  const startY = Math.round((height - blockHeight) / 2 + titleSize);
  const titleMarkup = lines
    .map(
      (line, index) =>
        `<text x="${width / 2}" y="${startY + index * lineHeight}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-weight="800" font-size="${titleSize}" fill="${fg}">${escapeXml(line)}</text>`
    )
    .join("\n  ");
  const subtitleMarkup = subtitle
    ? wrapLines(subtitle, Math.max(16, Math.floor((width - pad * 2) / (subSize * 0.55))))
        .slice(0, 2)
        .map(
          (line, index) =>
            `<text x="${width / 2}" y="${startY + lines.length * lineHeight + index * subSize * 1.35}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="${subSize}" fill="${fg}" fill-opacity="0.82">${escapeXml(line)}</text>`
        )
        .join("\n  ")
    : "";
  const footerMarkup = footer
    ? `<text x="${width / 2}" y="${height - pad * 0.6}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="${Math.max(12, Math.round(subSize * 0.75))}" fill="${fg}" fill-opacity="0.7">${escapeXml(footer)}</text>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="poster-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${mixHex(bg, 0, 0.28)}"/>
    </linearGradient>
    <radialGradient id="poster-glow" cx="82%" cy="14%" r="52%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#poster-bg)"/>
  <rect width="${width}" height="${height}" fill="url(#poster-glow)"/>
  <circle cx="${Math.round(width * 0.12)}" cy="${Math.round(height * 0.86)}" r="${Math.round(shortSide * 0.2)}" fill="${accent}" fill-opacity="0.18"/>
  <rect x="${pad}" y="${pad}" width="${Math.round(width * 0.16)}" height="${Math.max(5, Math.round(shortSide * 0.018))}" rx="6" fill="${accent}"/>
  ${titleMarkup}
  ${subtitleMarkup}
  ${footerMarkup}
</svg>`;
}

export interface LogoOptions {
  text: string;
  tagline?: string;
  background: string;
  foreground: string;
  accent: string;
  shape: "none" | "circle" | "square" | "diamond";
}

export function buildLogoSvg(options: LogoOptions): string {
  const width = 720;
  const height = 240;
  const bg = normalizeHex(options.background) ?? "#ffffff";
  const fg = normalizeHex(options.foreground) ?? "#0f172a";
  const accent = normalizeHex(options.accent) ?? "#2563eb";
  const text = options.text.trim() || "Brand";
  const tagline = options.tagline?.trim() ?? "";
  const iconSpace = options.shape === "none" ? 0 : 112;
  const fontSize = Math.round(clamp(76 - text.length * 1.6, 34, 76));
  const centerX = width / 2 + iconSpace / 2;
  let shapeMarkup = "";
  if (options.shape === "circle") {
    shapeMarkup = `<circle cx="94" cy="104" r="48" fill="${accent}"/><circle cx="94" cy="104" r="23" fill="${bg}"/>`;
  } else if (options.shape === "square") {
    shapeMarkup = `<rect x="46" y="56" width="96" height="96" rx="22" fill="${accent}"/><rect x="73" y="83" width="42" height="42" rx="10" fill="${bg}"/>`;
  } else if (options.shape === "diamond") {
    shapeMarkup = `<path d="M94 50 L148 104 L94 158 L40 104 Z" fill="${accent}"/><path d="M94 80 L118 104 L94 128 L70 104 Z" fill="${bg}"/>`;
  }
  const taglineMarkup = tagline
    ? `<text x="${centerX}" y="166" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" letter-spacing="2" fill="${fg}" fill-opacity="0.72">${escapeXml(tagline.toUpperCase().slice(0, 42))}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="28" fill="${bg}"/>
  ${shapeMarkup}
  <text x="${centerX}" y="126" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-weight="800" font-size="${fontSize}" fill="${fg}">${escapeXml(text.slice(0, 28))}</text>
  ${taglineMarkup}
</svg>`;
}

export function buildFaviconSvg(options: {
  text: string;
  background: string;
  foreground: string;
  shape: "circle" | "rounded" | "square";
}): string {
  const bg = normalizeHex(options.background) ?? "#2563eb";
  const fg = normalizeHex(options.foreground) ?? "#ffffff";
  const text = (options.text.trim() || "T").slice(0, 2).toUpperCase();
  const rx = options.shape === "circle" ? 32 : options.shape === "rounded" ? 14 : 0;
  const fontSize = text.length > 1 ? 30 : 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${rx}" fill="${bg}"/>
  <text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-weight="800" font-size="${fontSize}" fill="${fg}">${escapeXml(text)}</text>
</svg>`;
}

export function buildNameBadgeSvg(options: {
  name: string;
  role: string;
  organization: string;
  background: string;
  foreground: string;
  accent: string;
}): string {
  const bg = normalizeHex(options.background) ?? "#ffffff";
  const fg = normalizeHex(options.foreground) ?? "#0f172a";
  const accent = normalizeHex(options.accent) ?? "#2563eb";
  const name = options.name.trim() || "Your Name";
  const role = options.role.trim();
  const org = options.organization.trim();
  const nameSize = Math.round(clamp(56 - name.length * 1.3, 26, 56));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="300" viewBox="0 0 640 300">
  <rect width="640" height="300" rx="24" fill="${bg}"/>
  <rect width="640" height="26" rx="13" fill="${accent}"/>
  <circle cx="70" cy="130" r="36" fill="${accent}" fill-opacity="0.18"/>
  <circle cx="70" cy="118" r="15" fill="${accent}"/>
  <path d="M40 164 C40 135 100 135 100 164" fill="${accent}"/>
  <text x="126" y="140" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-weight="800" font-size="${nameSize}" fill="${fg}">${escapeXml(name.slice(0, 28))}</text>
  ${role ? `<text x="128" y="184" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" fill="${fg}" fill-opacity="0.8">${escapeXml(role.slice(0, 44))}</text>` : ""}
  ${org ? `<text x="128" y="222" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="20" letter-spacing="1" fill="${accent}">${escapeXml(org.toUpperCase().slice(0, 48))}</text>` : ""}
</svg>`;
}

export function buildNoiseTextureSvg(options: {
  size: number;
  seed: number;
  density: number;
  opacity: number;
  background: string;
  foreground: string;
}): string {
  const size = clamp(Math.round(options.size), 64, 1024);
  const density = clamp(Math.round(options.density), 50, 4000);
  const opacity = clamp(options.opacity, 0.02, 0.8);
  const bg = normalizeHex(options.background) ?? "#111827";
  const fg = normalizeHex(options.foreground) ?? "#ffffff";
  let state = (Math.floor(Math.abs(options.seed)) || 1) >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const dots: string[] = [];
  for (let i = 0; i < density; i += 1) {
    const x = (next() * size).toFixed(1);
    const y = (next() * size).toFixed(1);
    const r = (0.4 + next() * 1.4).toFixed(2);
    const alpha = (0.2 + next() * opacity).toFixed(2);
    dots.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fg}" fill-opacity="${alpha}"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${bg}"/>
  ${dots.join("\n  ")}
</svg>`;
}

export function buildWaveSvg(options: {
  width: number;
  height: number;
  color: string;
  background: string;
  amplitude: number;
  frequency: number;
  layers: number;
  flip?: boolean;
}): string {
  const width = clamp(Math.round(options.width), 160, 2400);
  const height = clamp(Math.round(options.height), 40, 1200);
  const color = normalizeHex(options.color) ?? "#2563eb";
  const background = normalizeHex(options.background) ?? "#ffffff";
  const amplitude = clamp(options.amplitude, 2, height / 2);
  const frequency = clamp(options.frequency, 1, 8);
  const layers = clamp(Math.round(options.layers), 1, 4);
  const paths: string[] = [];
  for (let layer = 0; layer < layers; layer += 1) {
    const yBase = height * (0.35 + (layer / Math.max(1, layers)) * 0.35);
    const amp = amplitude * (1 - layer * 0.14);
    const points: string[] = [`M 0 ${height}`];
    const steps = 64;
    for (let step = 0; step <= steps; step += 1) {
      const x = (width * step) / steps;
      const y = yBase - Math.sin((step / steps) * Math.PI * 2 * frequency + layer * 1.4) * amp;
      points.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    points.push(`L ${width} ${height} Z`);
    paths.push(`<path d="${points.join(" ")}" fill="${color}" fill-opacity="${(0.95 - layer * 0.18).toFixed(2)}"/>`);
  }
  const transform = options.flip ? ` transform="translate(0 ${height}) scale(1 -1)"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${background}"/>
  <g${transform}>
  ${paths.join("\n  ")}
  </g>
</svg>`;
}

export interface FontPairing {
  id: string;
  heading: string;
  body: string;
  headingStack: string;
  bodyStack: string;
  mood: string;
  tags: string[];
  example: string;
}

export const FONT_PAIRINGS: FontPairing[] = [
  { id: "clean-serif", heading: "Georgia", body: "system sans", headingStack: "Georgia, 'Times New Roman', serif", bodyStack: "system-ui, -apple-system, sans-serif", mood: "Editorial and calm", tags: ["blog", "editorial", "serif"], example: "Stories worth slowing down for." },
  { id: "modern-geo", heading: "Futura-style sans", body: "Humanist sans", headingStack: "system-ui, -apple-system, sans-serif", bodyStack: "'Trebuchet MS', 'Segoe UI', sans-serif", mood: "Clean and modern", tags: ["saas", "startup", "product"], example: "Build faster. Ship calmer." },
  { id: "friend-mono", heading: "Rounded sans", body: "Monospace", headingStack: "'Trebuchet MS', 'Avenir Next', sans-serif", bodyStack: "ui-monospace, 'Courier New', monospace", mood: "Playful and technical", tags: ["developer", "portfolio", "code"], example: "Small tools, big momentum." },
  { id: "classic-book", heading: "Palatino", body: "Georgia", headingStack: "Palatino, 'Book Antiqua', Georgia, serif", bodyStack: "Georgia, serif", mood: "Literary and warm", tags: ["book", "journal", "editorial"], example: "Notes from the reading room." },
  { id: "condensed-impact", heading: "Impact sans", body: "Neutral sans", headingStack: "'Arial Narrow', Impact, sans-serif", bodyStack: "system-ui, -apple-system, sans-serif", mood: "Bold and direct", tags: ["poster", "event", "sport"], example: "Make room for the main event." },
  { id: "soft-rounded", heading: "Rounded system", body: "Friendly sans", headingStack: "'Trebuchet MS', 'Segoe UI', sans-serif", bodyStack: "system-ui, -apple-system, sans-serif", mood: "Friendly and approachable", tags: ["kids", "wellness", "community"], example: "Good habits start here." },
  { id: "editorial-mono", heading: "Georgia italic", body: "Monospace", headingStack: "Georgia, serif", bodyStack: "ui-monospace, 'Courier New', monospace", mood: "Retro editorial", tags: ["magazine", "newsletter", "tech"], example: "Field notes for curious teams." },
  { id: "technical-mono", heading: "Monospace", body: "System sans", headingStack: "ui-monospace, 'Courier New', monospace", bodyStack: "system-ui, -apple-system, sans-serif", mood: "Technical and precise", tags: ["docs", "api", "developer"], example: "Clear docs. Confident builds." },
  { id: "luxury-serif", heading: "Didone-style serif", body: "System sans", headingStack: "'Didot', 'Bodoni MT', Georgia, serif", bodyStack: "system-ui, -apple-system, sans-serif", mood: "Polished and premium", tags: ["fashion", "beauty", "luxury"], example: "Quiet details, lasting impression." },
  { id: "civic-sans", heading: "Neutral sans", body: "Georgia", headingStack: "system-ui, -apple-system, sans-serif", bodyStack: "Georgia, serif", mood: "Trustworthy and civic", tags: ["government", "education", "finance"], example: "Clear information for every resident." },
  { id: "handmade-note", heading: "Caveat-style", body: "Humanist sans", headingStack: "'Segoe Script', 'Comic Sans MS', cursive", bodyStack: "'Trebuchet MS', sans-serif", mood: "Handmade and personal", tags: ["journal", "craft", "personal"], example: "Made slowly, shared proudly." },
  { id: "minimal-grotesk", heading: "Grotesk sans", body: "Light sans", headingStack: "Helvetica, Arial, sans-serif", bodyStack: "system-ui, -apple-system, sans-serif", mood: "Swiss and minimal", tags: ["agency", "architecture", "portfolio"], example: "Less noise. More signal." },
];

export function suggestFontPairings(query: string, count = 3): FontPairing[] {
  const clean = query.trim().toLowerCase();
  const amount = clamp(Math.round(count), 1, 6);
  if (!clean) return FONT_PAIRINGS.slice(0, amount);
  const tokens = clean.split(/[\s,]+/).filter(Boolean);
  const scored = FONT_PAIRINGS.map((pair, index) => {
    const haystack = `${pair.heading} ${pair.body} ${pair.mood} ${pair.tags.join(" ")}`.toLowerCase();
    const score = tokens.reduce((sum, token) => sum + (haystack.includes(token) ? 2 : 0), 0);
    return { pair, score, index };
  }).sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, amount).map((item) => item.pair);
}

export function generateTailwindShades(hexInput: string): Array<{ step: number; hex: string }> {
  const base = normalizeHex(hexInput);
  if (!base) throw new Error("Enter a valid 3 or 6 digit hex colour.");
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  return steps.map((step) => {
    let target: 1 | 0;
    let ratio: number;
    if (step === 500) return { step, hex: base.toUpperCase() };
    if (step < 500) {
      target = 1;
      ratio = (500 - step) / 460;
    } else {
      target = 0;
      ratio = (step - 500) / 460;
    }
    return { step, hex: mixHex(base, target, clamp(ratio, 0, 1)).toUpperCase() };
  });
}

/* ── Date and time helpers ──────────────────────────────────────────────── */

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export function parseIsoDate(value: string): DateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) throw new Error("Enter a valid date in YYYY-MM-DD format.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new Error("Enter a valid calendar date.");
  }
  return { year, month, day };
}

export function formatIsoParts(parts: DateParts): string {
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function isLeapYear(year: number): boolean {
  if (!Number.isInteger(year) || year < 1 || year > 9999) throw new Error("Enter a year between 1 and 9999.");
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("Enter a month from 1 to 12.");
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dateToDayInfo(value: string): {
  iso: string;
  weekday: string;
  longDate: string;
  dayOfYear: number;
  weekNumber: number;
  quarter: number;
  isLeapYear: boolean;
  daysInMonth: number;
} {
  const { year, month, day } = parseIsoDate(value);
  const date = new Date(Date.UTC(year, month - 1, day));
  const start = Date.UTC(year, 0, 1);
  const dayOfYear = Math.floor((date.getTime() - start) / 86400000) + 1;
  const weekNumber = Math.ceil((dayOfYear + new Date(Date.UTC(year, 0, 1)).getUTCDay()) / 7);
  return {
    iso: formatIsoParts({ year, month, day }),
    weekday: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(date),
    longDate: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date),
    dayOfYear,
    weekNumber,
    quarter: Math.ceil(month / 3),
    isLeapYear: isLeapYear(year),
    daysInMonth: daysInMonth(year, month),
  };
}

export function militaryToTwelveHour(value: string): string {
  const clean = value.trim();
  const match = /^(\d{1,2}):?(\d{2})$/.exec(clean);
  if (!match) throw new Error("Enter a 24-hour time such as 14:30 or 1430.");
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) throw new Error("Enter a valid 24-hour time between 00:00 and 23:59.");
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function twelveHourToMilitary(value: string): string {
  const match = /^(\d{1,2}):?(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)$/i.exec(value.trim());
  if (!match) throw new Error("Enter a 12-hour time such as 2:30 PM or 9 am.");
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  if (hour < 1 || hour > 12 || minute > 59) throw new Error("Enter a valid 12-hour time.");
  const suffix = match[3].toLowerCase().replace(/\./g, "");
  if (hour === 12) hour = 0;
  if (suffix === "pm") hour += 12;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function calculateHoursBetween(start: string, end: string, breakMinutes = 0): {
  totalMinutes: number;
  workedMinutes: number;
  decimalHours: number;
  formatted: string;
  overnight: boolean;
} {
  const parse = (value: string) => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
    if (!match) throw new Error("Enter times in HH:MM format.");
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59) throw new Error("Enter a valid time between 00:00 and 23:59.");
    return hour * 60 + minute;
  };
  const startMinutes = parse(start);
  let endMinutes = parse(end);
  if (!Number.isFinite(breakMinutes) || breakMinutes < 0) throw new Error("Break minutes cannot be negative.");
  let overnight = false;
  if (endMinutes < startMinutes) {
    endMinutes += 24 * 60;
    overnight = true;
  }
  const totalMinutes = endMinutes - startMinutes;
  const workedMinutes = Math.max(0, totalMinutes - Math.round(breakMinutes));
  const hours = Math.floor(workedMinutes / 60);
  const minutes = workedMinutes % 60;
  return {
    totalMinutes,
    workedMinutes,
    decimalHours: workedMinutes / 60,
    formatted: `${hours}h ${minutes}m`,
    overnight,
  };
}

function addYearsClamped(parts: DateParts, years: number): DateParts {
  const year = parts.year + years;
  const day = Math.min(parts.day, daysInMonth(year, parts.month));
  return { year, month: parts.month, day };
}

export function anniversaryInfo(startValue: string, referenceValue?: string): {
  start: string;
  reference: string;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  nextAnniversary: string;
  daysUntilNext: number;
  nextMilestone: number;
} {
  const start = parseIsoDate(startValue);
  const reference = parseIsoDate(referenceValue ?? new Date().toISOString().slice(0, 10));
  const startDate = new Date(Date.UTC(start.year, start.month - 1, start.day));
  const refDate = new Date(Date.UTC(reference.year, reference.month - 1, reference.day));
  if (refDate.getTime() < startDate.getTime()) throw new Error("Reference date must be on or after the start date.");

  let years = reference.year - start.year;
  if (Date.UTC(reference.year, start.month - 1, Math.min(start.day, daysInMonth(reference.year, start.month))) > refDate.getTime()) {
    years -= 1;
  }
  let anchor = addYearsClamped(start, years);
  let anchorDate = Date.UTC(anchor.year, anchor.month - 1, anchor.day);
  let months = 0;
  while (anchor.month < 12) {
    const nextYear = anchor.month === 12 ? anchor.year + 1 : anchor.year;
    const nextMonth = anchor.month === 12 ? 1 : anchor.month + 1;
    const nextDay = Math.min(start.day, daysInMonth(nextYear, nextMonth));
    const nextDate = Date.UTC(nextYear, nextMonth - 1, nextDay);
    if (nextDate > refDate.getTime()) break;
    months += 1;
    anchor = { year: nextYear, month: nextMonth, day: nextDay };
    anchorDate = nextDate;
  }
  while (anchor.month === 12) {
    const nextDay = Math.min(start.day, daysInMonth(anchor.year + 1, 1));
    const nextDate = Date.UTC(anchor.year + 1, 0, nextDay);
    if (nextDate > refDate.getTime()) break;
    months += 1;
    anchor = { year: anchor.year + 1, month: 1, day: nextDay };
    anchorDate = nextDate;
  }
  const days = Math.round((refDate.getTime() - anchorDate) / 86400000);
  const totalDays = Math.round((refDate.getTime() - startDate.getTime()) / 86400000);
  let next = addYearsClamped(start, years + 1);
  let nextDate = Date.UTC(next.year, next.month - 1, next.day);
  if (nextDate < refDate.getTime()) {
    next = addYearsClamped(start, years + 2);
    nextDate = Date.UTC(next.year, next.month - 1, next.day);
  }
  const daysUntilNext = Math.round((nextDate - refDate.getTime()) / 86400000);
  return {
    start: formatIsoParts(start),
    reference: formatIsoParts(reference),
    years,
    months,
    days,
    totalDays,
    nextAnniversary: formatIsoParts(next),
    daysUntilNext,
    nextMilestone: years + 1,
  };
}

export function birthdayCountdown(birthValue: string, now = new Date()): {
  birthDate: string;
  nextBirthday: string;
  daysRemaining: number;
  turningAge: number;
  weekday: string;
  isToday: boolean;
} {
  const birth = parseIsoDate(birthValue);
  const todayIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = parseIsoDate(todayIso);
  if (Date.UTC(birth.year, birth.month - 1, birth.day) > Date.UTC(today.year, today.month - 1, today.day)) {
    throw new Error("Birth date must be today or in the past.");
  }
  let year = today.year;
  let nextDay = Math.min(birth.day, daysInMonth(year, birth.month));
  let next = new Date(Date.UTC(year, birth.month - 1, nextDay));
  const todayDate = new Date(Date.UTC(today.year, today.month - 1, today.day));
  if (next.getTime() < todayDate.getTime()) {
    year += 1;
    nextDay = Math.min(birth.day, daysInMonth(year, birth.month));
    next = new Date(Date.UTC(year, birth.month - 1, nextDay));
  }
  const daysRemaining = Math.round((next.getTime() - todayDate.getTime()) / 86400000);
  return {
    birthDate: formatIsoParts(birth),
    nextBirthday: formatIsoParts({ year, month: birth.month, day: nextDay }),
    daysRemaining,
    turningAge: year - birth.year,
    weekday: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(next),
    isToday: daysRemaining === 0,
  };
}

const HIJRI_MONTHS = [
  "Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Awwal", "Jumada al-Thani",
  "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah",
];

export function gregorianToHijri(value: string): { year: number; month: number; day: number; monthName: string; formatted: string } {
  const { year, month, day } = parseIsoDate(value);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
  });
  const parts = formatter.formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  const hijri = { year: read("year"), month: read("month"), day: read("day") };
  if (!hijri.year || !hijri.month || !hijri.day) throw new Error("Could not convert this date to Hijri.");
  const monthName = HIJRI_MONTHS[hijri.month - 1] ?? `Month ${hijri.month}`;
  return { ...hijri, monthName, formatted: `${hijri.day} ${monthName} ${hijri.year} AH` };
}

function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

function jdnToGregorian(jdn: number): DateParts {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

export function hijriToGregorian(year: number, month: number, day: number): {
  iso: string;
  formatted: string;
  hijriFormatted: string;
} {
  if (!Number.isInteger(year) || year < 1 || year > 1600) throw new Error("Enter a Hijri year between 1 and 1600.");
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("Enter a Hijri month from 1 to 12.");
  if (!Number.isInteger(day) || day < 1 || day > 30) throw new Error("Enter a Hijri day from 1 to 30.");
  const jdn = Math.floor((11 * year + 3) / 30) + 354 * year + 30 * month - Math.floor((month - 1) / 2) + day + 1948440 - 385;
  const parts = jdnToGregorian(jdn);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return {
    iso: formatIsoParts(parts),
    formatted: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date),
    hijriFormatted: `${day} ${HIJRI_MONTHS[month - 1]} ${year} AH`,
  };
}

function julianCalendarToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
}

function jdnToJulianCalendar(jdn: number): DateParts {
  const c = jdn + 32082;
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

export function gregorianToJulianCalendar(value: string): { iso: string; formatted: string; julianDayNumber: number } {
  const parts = parseIsoDate(value);
  const jdn = gregorianToJdn(parts.year, parts.month, parts.day);
  const julian = jdnToJulianCalendar(jdn);
  return {
    iso: formatIsoParts(julian),
    formatted: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(Date.UTC(julian.year, julian.month - 1, julian.day))
    ),
    julianDayNumber: jdn,
  };
}

export function julianCalendarToGregorian(value: string): { iso: string; formatted: string; julianDayNumber: number } {
  const parts = parseIsoDate(value);
  const jdn = julianCalendarToJdn(parts.year, parts.month, parts.day);
  const gregorian = jdnToGregorian(jdn);
  return {
    iso: formatIsoParts(gregorian),
    formatted: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(Date.UTC(gregorian.year, gregorian.month - 1, gregorian.day))
    ),
    julianDayNumber: jdn,
  };
}
