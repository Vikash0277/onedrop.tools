/* Phase 35 engine — finance, network, SEO/text and document helpers. */

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

const round = (value: number, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/* ── Finance ───────────────────────────────────────────────────────────── */

export function calculateEmi(input: { principal: number; annualRatePercent: number; years: number }) {
  const principal = input.principal;
  const rate = input.annualRatePercent;
  const years = input.years;
  if (!Number.isFinite(principal) || principal <= 0) throw new Error("Loan amount must be greater than zero.");
  if (!Number.isFinite(years) || years <= 0) throw new Error("Loan tenure must be greater than zero.");
  if (!Number.isFinite(rate) || rate < 0) throw new Error("Interest rate cannot be negative.");
  const months = Math.round(years * 12);
  const monthlyRate = rate / 12 / 100;
  const emi = monthlyRate === 0 ? principal / months : (principal * monthlyRate * (1 + monthlyRate) ** months) / ((1 + monthlyRate) ** months - 1);
  const totalPayment = emi * months;
  return {
    emi: round(emi, 2),
    totalPayment: round(totalPayment, 2),
    totalInterest: round(totalPayment - principal, 2),
    months,
    principal: round(principal, 2),
  };
}

export function calculatePpf(input: { yearlyDeposit: number; annualRatePercent: number; years: number }) {
  const deposit = input.yearlyDeposit;
  const rate = input.annualRatePercent;
  const years = input.years;
  if (!Number.isFinite(deposit) || deposit <= 0) throw new Error("Yearly deposit must be greater than zero.");
  if (deposit > 150000) throw new Error("PPF deposits are capped at ₹1.5 lakh per financial year.");
  if (!Number.isFinite(years) || years < 1 || years > 50) throw new Error("Choose a duration between 1 and 50 years.");
  if (!Number.isFinite(rate) || rate < 0) throw new Error("Interest rate cannot be negative.");
  let balance = 0;
  let invested = 0;
  const schedule: Array<{ year: number; deposit: number; interest: number; balance: number }> = [];
  for (let year = 1; year <= Math.floor(years); year += 1) {
    const opening = balance + deposit;
    const interest = opening * (rate / 100);
    balance = opening + interest;
    invested += deposit;
    schedule.push({ year, deposit, interest: round(interest, 2), balance: round(balance, 2) });
  }
  return { maturity: round(balance, 2), invested: round(invested, 2), interest: round(balance - invested, 2), years: Math.floor(years), schedule };
}

export function calculateSip(input: { monthlyInvestment: number; annualReturnPercent: number; years: number }) {
  const monthly = input.monthlyInvestment;
  const annual = input.annualReturnPercent;
  const years = input.years;
  if (!Number.isFinite(monthly) || monthly <= 0) throw new Error("Monthly investment must be greater than zero.");
  if (!Number.isFinite(years) || years <= 0) throw new Error("Investment period must be greater than zero.");
  if (!Number.isFinite(annual) || annual < 0) throw new Error("Expected return cannot be negative.");
  const months = Math.round(years * 12);
  const monthlyRate = annual / 12 / 100;
  const maturity = monthlyRate === 0 ? monthly * months : monthly * ((((1 + monthlyRate) ** months - 1) / monthlyRate) * (1 + monthlyRate));
  const invested = monthly * months;
  return {
    maturity: round(maturity, 2),
    invested: round(invested, 2),
    gains: round(maturity - invested, 2),
    months,
    years,
  };
}

export function calculateHourlyToSalary(input: { hourlyRate: number; hoursPerWeek: number; weeksPerYear: number }) {
  const hourly = input.hourlyRate;
  const hours = input.hoursPerWeek;
  const weeks = input.weeksPerYear;
  if (!Number.isFinite(hourly) || hourly < 0) throw new Error("Hourly rate cannot be negative.");
  if (!Number.isFinite(hours) || hours <= 0 || hours > 168) throw new Error("Hours per week must be between 1 and 168.");
  if (!Number.isFinite(weeks) || weeks <= 0 || weeks > 52) throw new Error("Working weeks per year must be between 1 and 52.");
  const annual = hourly * hours * weeks;
  return {
    hourly: round(hourly, 2),
    daily8h: round(hourly * 8, 2),
    weekly: round(hourly * hours, 2),
    monthly: round(annual / 12, 2),
    annual: round(annual, 2),
    hoursPerYear: Math.round(hours * weeks),
  };
}

export function calculateSalaryHike(input: { currentSalary: number; hikePercent?: number; newSalary?: number }) {
  const current = input.currentSalary;
  if (!Number.isFinite(current) || current <= 0) throw new Error("Current salary must be greater than zero.");
  let newSalary: number;
  let percent: number;
  if (input.newSalary && input.newSalary > 0) {
    newSalary = input.newSalary;
    percent = ((newSalary - current) / current) * 100;
  } else {
    if (!Number.isFinite(input.hikePercent ?? NaN)) throw new Error("Enter a hike percentage or a new salary.");
    percent = input.hikePercent as number;
    newSalary = current * (1 + percent / 100);
  }
  return {
    currentSalary: round(current, 2),
    newSalary: round(newSalary, 2),
    increase: round(newSalary - current, 2),
    hikePercent: round(percent, 2),
    monthlyNew: round(newSalary / 12, 2),
    monthlyIncrease: round((newSalary - current) / 12, 2),
  };
}

/* ── Network ───────────────────────────────────────────────────────────── */

export function parseIpv4ToInt(address: string): number {
  const parts = address.trim().split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) throw new Error("Enter a valid IPv4 address such as 192.168.1.10.");
  let value = 0;
  for (const part of parts) {
    const octet = Number(part);
    if (octet < 0 || octet > 255) throw new Error("Each IPv4 octet must be between 0 and 255.");
    value = (value << 8) | octet;
  }
  return value >>> 0;
}

export function formatIntToIpv4(value: number): string {
  const n = value >>> 0;
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

export function binaryToIpv4(binary: string): string {
  const clean = binary.replace(/[\s.]/g, "");
  if (!/^[01]{32}$/.test(clean)) throw new Error("Enter exactly 32 binary digits (0 and 1). Spaces and dots are ignored.");
  const octets = clean.match(/.{8}/g) ?? [];
  return octets.map((chunk) => parseInt(chunk, 2)).join(".");
}

export function ipv4ToBinary(address: string): { dotted: string; contiguous: string } {
  const n = parseIpv4ToInt(address);
  const octets = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const dotted = octets.map((octet) => octet.toString(2).padStart(8, "0")).join(".");
  return { dotted, contiguous: dotted.replace(/\./g, "") };
}

function ipv4ToClasses(n: number): string {
  const first = (n >>> 24) & 255;
  if (first < 128) return "Class A";
  if (first < 192) return "Class B";
  if (first < 224) return "Class C";
  if (first < 240) return "Class D (multicast)";
  return "Class E (experimental)";
}

export interface SubnetInfo {
  input: string;
  ip: string;
  prefix: number;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  subnetMask: string;
  wildcardMask: string;
  totalAddresses: number;
  usableHosts: number;
  cidr: string;
  ipClass: string;
  ipBinary: string;
  isPrivate: boolean;
}

export function calculateSubnetInfo(input: string, prefixOverride?: number): SubnetInfo {
  const clean = input.trim();
  let ipPart = clean;
  let prefix = prefixOverride;
  if (clean.includes("/")) {
    const [address, p] = clean.split("/");
    ipPart = address;
    if (prefix === undefined) {
      if (!/^\d{1,2}$/.test(p) || Number(p) > 32) throw new Error("CIDR prefix must be between 0 and 32.");
      prefix = Number(p);
    }
  }
  if (prefix === undefined || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error("Enter an IPv4 address with /prefix, such as 192.168.1.0/24.");
  }
  const ipInt = parseIpv4ToInt(ipPart);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const usable = prefix >= 31 ? (prefix === 32 ? 1 : 2) : total - 2;
  const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
  const lastHost = prefix >= 31 ? (prefix === 32 ? network : broadcast) : (broadcast - 1) >>> 0;
  const wildcard = (~mask >>> 0) >>> 0;
  const isPrivate =
    ((ipInt >>> 24) === 10) ||
    ((ipInt >>> 20) === 0xac1) /* 172.16-31 */ ||
    ((ipInt & 0xffff0000) >>> 0) === 0xc0a80000;
  return {
    input: clean,
    ip: formatIntToIpv4(ipInt),
    prefix,
    network: formatIntToIpv4(network),
    broadcast: formatIntToIpv4(broadcast),
    firstHost: formatIntToIpv4(firstHost),
    lastHost: formatIntToIpv4(lastHost),
    subnetMask: formatIntToIpv4(mask),
    wildcardMask: formatIntToIpv4(wildcard),
    totalAddresses: total,
    usableHosts: usable,
    cidr: `${formatIntToIpv4(network)}/${prefix}`,
    ipClass: ipv4ToClasses(ipInt),
    ipBinary: ipv4ToBinary(formatIntToIpv4(ipInt)).dotted,
    isPrivate,
  };
}

export function ipRangeToCidr(input: { start: string; end: string }): string[] {
  let start = parseIpv4ToInt(input.start);
  const end = parseIpv4ToInt(input.end);
  if (start > end) throw new Error("The start address must not be greater than the end address.");
  const result: string[] = [];
  while (start <= end) {
    let maxSize = 32;
    if (start !== 0) {
      // Largest block aligned on start: 2^(trailing zeros).
      let trailing = 0;
      let temp = start;
      while ((temp & 1) === 0 && trailing < 32) {
        trailing += 1;
        temp >>>= 1;
      }
      maxSize = Math.min(trailing, 32);
    }
    while (maxSize > 0) {
      const size = 2 ** maxSize;
      if (start + size - 1 <= end && start + size - 1 >= start) break;
      maxSize -= 1;
    }
    const size = 2 ** maxSize;
    const prefix = 32 - maxSize;
    result.push(`${formatIntToIpv4(start)}/${prefix}`);
    start = (start + size) >>> 0;
    if (start === 0 && end === 0xffffffff) break;
    if (result.length > 10000) throw new Error("Range is too large to summarize into CIDR blocks.");
  }
  return result;
}

export function ipv4ToIpv6(address: string) {
  const n = parseIpv4ToInt(address);
  const hex = n.toString(16).padStart(8, "0");
  const high = hex.slice(0, 4);
  const low = hex.slice(4);
  const norm = formatIntToIpv4(n);
  return {
    ipv4: norm,
    mapped: `::ffff:${norm}`,
    compatible: `::${norm}`,
    expandedMapped: `0000:0000:0000:0000:0000:ffff:${high}:${low}`,
    compactHex: `0:0:0:0:0:ffff:${high.replace(/^0+(?=.)/, "")}:${low.replace(/^0+(?=.)/, "")}`,
    dottedQuadHex: `::ffff:${high}:${low}`,
  };
}

export function parseEmailHeaders(raw: string) {
  if (!raw.trim()) throw new Error("Paste the full email headers first.");
  const unfolded = raw.replace(/\r\n/g, "\n").replace(/\n[ \t]+/g, " ");
  const headers: Array<{ name: string; value: string }> = [];
  let current: { name: string; value: string } | null = null;
  for (const line of unfolded.split("\n")) {
    if (!line.trim()) {
      if (headers.length > 0) break;
      continue;
    }
    const idx = line.indexOf(":");
    if (idx > 0 && !line.startsWith(" ")) {
      if (current) headers.push(current);
      current = { name: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
    } else if (current) {
      current.value += ` ${line.trim()}`;
    }
  }
  if (current) headers.push(current);
  if (headers.length === 0) throw new Error("No email header lines such as From, To or Subject were found.");
  const get = (name: string) => headers.filter((h) => h.name.toLowerCase() === name.toLowerCase()).map((h) => h.value);
  const first = (name: string) => get(name)[0] ?? "";
  const received = get("Received");
  const auth = [...get("Authentication-Results"), ...get("ARC-Authentication-Results")].join(" ");
  const authResult = (mechanism: string) => {
    const match = auth.match(new RegExp(`${mechanism}\\s*=\\s*([a-zA-Z]+)`, "i"));
    return match ? match[1].toLowerCase() : "not found";
  };
  const messageId = first("Message-ID");
  const dateValue = first("Date");
  const date = dateValue ? new Date(dateValue) : null;
  const checks = [
    { label: "From header", ok: Boolean(first("From")), value: first("From") || "Missing" },
    { label: "To header", ok: Boolean(first("To") || first("Delivered-To")), value: first("To") || first("Delivered-To") || "Missing" },
    { label: "Subject", ok: Boolean(first("Subject")), value: first("Subject") || "Missing" },
    { label: "Date", ok: Boolean(date && !Number.isNaN(date.getTime())), value: dateValue || "Missing" },
    { label: "Message-ID", ok: Boolean(messageId), value: messageId || "Missing" },
    { label: "Return-Path", ok: Boolean(first("Return-Path")), value: first("Return-Path") || "Missing" },
  ];
  const warnings: string[] = [];
  if (/^spf=fail/i.test(authResult("spf")) || authResult("spf") === "fail") warnings.push("SPF authentication failed.");
  if (authResult("dkim") === "fail") warnings.push("DKIM authentication failed.");
  if (authResult("dmarc") === "fail") warnings.push("DMARC authentication failed.");
  if (received.length === 0) warnings.push("No Received headers found; the hop chain cannot be inspected.");
  const fromDomain = (first("From").match(/@([A-Za-z0-9.-]+)/)?.[1] ?? "").toLowerCase();
  const returnPathDomain = (first("Return-Path").match(/@([A-Za-z0-9.-]+)/)?.[1] ?? "").toLowerCase();
  if (fromDomain && returnPathDomain && fromDomain !== returnPathDomain) {
    warnings.push(`From domain (${fromDomain}) differs from Return-Path domain (${returnPathDomain}).`);
  }
  const report = [
    `From: ${first("From") || "(missing)"}`,
    `To: ${first("To") || "(missing)"}`,
    `Subject: ${first("Subject") || "(missing)"}`,
    `Date: ${date && !Number.isNaN(date.getTime()) ? date.toISOString() : dateValue || "(missing)"}`,
    `Message-ID: ${messageId || "(missing)"}`,
    `Received hops: ${received.length}`,
    `SPF: ${authResult("spf")}`,
    `DKIM: ${authResult("dkim")}`,
    `DMARC: ${authResult("dmarc")}`,
    `From domain: ${fromDomain || "(unknown)"}`,
    `Return-Path domain: ${returnPathDomain || "(unknown)"}`,
    "",
    ...checks.map((check) => `${check.ok ? "OK" : "MISSING"} · ${check.label}: ${check.value}`),
    ...(warnings.length ? ["", "Warnings:", ...warnings.map((warning) => `- ${warning}`)] : []),
  ].join("\n");
  return {
    parsed: {
      from: first("From"),
      to: first("To"),
      replyTo: first("Reply-To"),
      subject: first("Subject"),
      date: date && !Number.isNaN(date.getTime()) ? date.toISOString() : dateValue,
      messageId,
      returnPath: first("Return-Path"),
      received,
      spf: authResult("spf"),
      dkim: authResult("dkim"),
      dmarc: authResult("dmarc"),
      fromDomain,
      returnPathDomain,
    },
    checks,
    warnings,
    headers,
    report,
  };
}

/* ── SEO and text ──────────────────────────────────────────────────────── */

export function generateCanonicalTag(input: { url: string; trailingSlash?: "keep" | "add" | "remove"; forceHttps?: boolean; forceLowercaseHost?: boolean }) {
  const value = input.url.trim();
  if (!value) throw new Error("Enter the canonical page URL.");
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Use an http or https URL.");
    if (input.forceHttps) parsed.protocol = "https:";
    if (input.forceLowercaseHost) parsed.hostname = parsed.hostname.toLowerCase();
    if (input.trailingSlash === "remove" && parsed.pathname !== "/") parsed.pathname = parsed.pathname.replace(/\/+$/, "");
    if (input.trailingSlash === "add" && !parsed.pathname.endsWith("/")) parsed.pathname = `${parsed.pathname}/`;
    const href = parsed.toString();
    return {
      href,
      html: `<link rel="canonical" href="${href.replace(/"/g, "&quot;")}" />`,
      nextMetadata: `alternates: {\n  canonical: "${href}",\n}`,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("http or https")) throw error;
    throw new Error("Enter a valid absolute URL, including https://.");
  }
}

const POLICY_DATE = "29 December 2026";

export function generateCookiePolicy(input: { websiteName: string; websiteUrl: string; contactEmail: string; storesCookies: "essential" | "analytics" | "marketing"; }) {
  const name = input.websiteName.trim() || "This website";
  const url = input.websiteUrl.trim() || "[website URL]";
  const email = input.contactEmail.trim() || "[contact email]";
  const types: Record<string, string> = {
    essential: "strictly necessary cookies that keep the site secure and remember your basic preferences",
    analytics: "essential cookies plus privacy-friendly analytics that count page views without identifying you",
    marketing: "essential cookies, analytics and advertising or campaign measurement cookies where enabled",
  };
  return `COOKIE POLICY FOR ${name.toUpperCase()}

Last updated: ${POLICY_DATE}

1. Introduction
${name} ("we", "us") operates ${url}. This policy explains how we use cookies and similar browser storage technologies.

2. What are cookies?
Cookies are small text files placed in your browser. Local storage is a similar browser feature that keeps preferences on your device.

3. Technologies we use
This website currently uses ${types[input.storesCookies] ?? types.essential}. Tool inputs and files processed by browser tools are not uploaded to our servers and are not stored in cookies.

4. Managing cookies
You can block or delete cookies through your browser settings. Blocking essential cookies may affect some features. Clearing site data removes locally saved preferences.

5. Third parties
If analytics or marketing services are enabled, they may set their own cookies subject to their policies. Review those providers before enabling them.

6. Updates
We may update this policy as the website changes. The date at the top shows the latest revision.

7. Contact
Questions about this policy can be sent to ${email}.`;
}

export function generateDisclaimer(input: { websiteName: string; websiteUrl: string; kind: "general" | "health" | "finance" | "legal"; contactEmail: string; }) {
  const name = input.websiteName.trim() || "This website";
  const url = input.websiteUrl.trim() || "[website URL]";
  const email = input.contactEmail.trim() || "[contact email]";
  const kindText: Record<string, string> = {
    general: "The information on this website is provided for general educational and reference purposes only. We make no warranties about completeness, accuracy or suitability for a particular purpose.",
    health: "The calculators and content on this website are for general educational and informational purposes only and are not medical advice. They do not replace diagnosis, treatment or advice from a qualified healthcare professional. Seek professional help for medical concerns.",
    finance: "The calculators and content on this website are for general educational and informational purposes only and are not financial, tax or investment advice. Rates, rules and calculations may change. Consult a qualified professional before making financial decisions.",
    legal: "The templates and content on this website are for general informational purposes only and are not legal advice. Laws vary by jurisdiction and change over time. Have important documents reviewed by a qualified lawyer.",
  };
  return `DISCLAIMER FOR ${name.toUpperCase()}

Last updated: ${POLICY_DATE}

1. General disclaimer
${kindText[input.kind] ?? kindText.general}

2. No professional relationship
Using ${url} does not create a doctor-patient, financial adviser, lawyer-client or other professional relationship.

3. Accuracy and availability
We aim to keep tools and explanations useful and up to date, but we do not guarantee that the website will be error-free, uninterrupted or current.

4. Limitation of liability
To the fullest extent permitted by law, ${name} is not liable for any loss or damage arising from reliance on the information or tools on this website.

5. External links
The website may link to other resources. We are not responsible for their content or privacy practices.

6. Contact
Questions about this disclaimer can be sent to ${email}.`;
}

const POWER_WORDS = [
  "free", "new", "proven", "ultimate", "secret", "instant", "easy", "best", "fast", "boost", "save", "guide", "how", "now", "you", "why", "stop", "start", "simple", "complete", "essential", "exclusive", "limited", "announcing", "finally", "breakthrough",
];
const EMOTIONAL_WORDS = ["amazing", "incredible", "shocking", "unbelievable", "powerful", "beautiful", "dangerous", "surprising", "love", "hate", "fear", "hope", "win", "lose", "dream"];

export function analyzeHeadline(headline: string) {
  const clean = headline.trim();
  if (!clean) throw new Error("Type a headline to analyze.");
  const words = clean.split(/\s+/).filter(Boolean);
  const lowerWords = words.map((word) => word.toLowerCase().replace(/[^a-z0-9'-]/g, ""));
  const powerWords = [...new Set(lowerWords.filter((word) => POWER_WORDS.includes(word)))];
  const emotionalWords = [...new Set(lowerWords.filter((word) => EMOTIONAL_WORDS.includes(word)))];
  const hasNumber = /\d/.test(clean);
  const charCount = clean.length;
  const wordCount = words.length;
  const avgWordLength = wordCount ? charCount / wordCount : 0;
  const capitalized = words.filter((word) => /^[A-Z]/.test(word)).length;
  const titleCase = wordCount > 0 && capitalized / wordCount >= 0.6;
  const hasColonOrDash = /[:\-–—|]/.test(clean);
  let score = 50;
  if (wordCount >= 6 && wordCount <= 12) score += 15;
  else if (wordCount >= 4 && wordCount <= 16) score += 8;
  if (charCount >= 30 && charCount <= 60) score += 15;
  else if (charCount <= 80) score += 6;
  if (powerWords.length > 0) score += 8;
  if (hasNumber) score += 8;
  if (emotionalWords.length > 0) score += 6;
  if (hasColonOrDash) score += 6;
  if (titleCase) score += 4;
  const suggestions: string[] = [];
  if (wordCount < 6) suggestions.push("Try adding a few more words so the headline is clearer and more specific.");
  if (wordCount > 12) suggestions.push("Shorten the headline to about 6–12 words for better scanability.");
  if (charCount > 60) suggestions.push("Keep it under about 60 characters so search results do not truncate it.");
  if (powerWords.length === 0) suggestions.push("Consider one specific power word such as free, proven, easy or guide — without hype.");
  if (!hasNumber) suggestions.push("A concrete number or year can make the promise more scannable.");
  if (!hasColonOrDash && wordCount > 8) suggestions.push("A colon or dash can separate a hook from the detail.");
  const finalScore = Math.max(0, Math.min(100, score));
  return {
    score: finalScore,
    grade: finalScore >= 80 ? "Strong" : finalScore >= 60 ? "Good" : finalScore >= 40 ? "Promising" : "Needs work",
    wordCount,
    charCount,
    avgWordLength: round(avgWordLength, 1),
    powerWords,
    emotionalWords,
    hasNumber,
    titleCase,
    hasColonOrDash,
    suggestions,
  };
}

const HINDI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
const ENGLISH_DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function convertHindiNumerals(text: string, direction: "hi-to-en" | "en-to-hi"): string {
  if (direction === "hi-to-en") {
    return text.replace(/[०-९]/g, (digit) => ENGLISH_DIGITS[HINDI_DIGITS.indexOf(digit)] ?? digit);
  }
  return text.replace(/[0-9]/g, (digit) => HINDI_DIGITS[Number(digit)] ?? digit);
}

const DEVANAGARI_INDEPENDENT: Record<string, string> = {
  "अ": "A", "आ": "AA", "इ": "I", "ई": "EE", "उ": "U", "ऊ": "OO", "ऋ": "RI", "ए": "E", "ऐ": "AI", "ओ": "O", "औ": "AU",
};
const DEVANAGARI_CONSONANTS: Record<string, string> = {
  "क": "K", "ख": "KH", "ग": "G", "घ": "GH", "ङ": "NG",
  "च": "CH", "छ": "CHH", "ज": "J", "झ": "JH", "ञ": "NY",
  "ट": "T", "ठ": "TH", "ड": "D", "ढ": "DH", "ण": "N",
  "त": "T", "थ": "TH", "द": "D", "ध": "DH", "न": "N",
  "प": "P", "फ": "PH", "ब": "B", "भ": "BH", "म": "M",
  "य": "Y", "र": "R", "ल": "L", "व": "V", "श": "SH", "ष": "SH", "स": "S", "ह": "H", "ळ": "L",
};
const DEVANAGARI_MATRAS: Record<string, string> = {
  "ा": "A", "ि": "I", "ी": "I", "ु": "U", "ू": "U", "ृ": "RI", "े": "E", "ै": "AI", "ो": "O", "ौ": "AU",
  "ं": "N", "ँ": "N", "ः": "H",
};

export function devanagariToUppercaseLatin(text: string): string {
  let out = "";
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === " " || ch === "\n" || ch === "\t") {
      out += ch;
      continue;
    }
    if (DEVANAGARI_INDEPENDENT[ch] !== undefined) {
      out += DEVANAGARI_INDEPENDENT[ch];
      continue;
    }
    if (DEVANAGARI_CONSONANTS[ch] !== undefined) {
      const next = chars[i + 1];
      out += DEVANAGARI_CONSONANTS[ch];
      if (next === "्") {
        i += 1;
        continue;
      }
      if (next && DEVANAGARI_MATRAS[next] !== undefined) {
        out += DEVANAGARI_MATRAS[next];
        i += 1;
        // allow anusvara after a matra
        if (chars[i + 1] === "ं" || chars[i + 1] === "ँ" || chars[i + 1] === "ः") {
          out += DEVANAGARI_MATRAS[chars[i + 1]];
          i += 1;
        }
      } else if (next && DEVANAGARI_CONSONANTS[next] !== undefined) {
        // inherent vowel in the middle of a word
        out += "A";
      } else {
        out += "A";
      }
      continue;
    }
    if (DEVANAGARI_MATRAS[ch] !== undefined) {
      out += DEVANAGARI_MATRAS[ch];
      continue;
    }
    if (ch === "।") { out += "."; continue; }
    if (ch === "॥") { out += ".."; continue; }
    if (/[0-9]/.test(ch)) { out += HINDI_DIGITS[Number(ch)]; continue; }
    if (/[A-Za-z]/.test(ch)) { out += ch.toUpperCase(); continue; }
    out += ch;
  }
  return out.replace(/\s+/g, " ").trim().toUpperCase();
}

export function textToUppercaseHindi(text: string): string {
  if (!text.trim()) throw new Error("Enter some text first.");
  if (/[\u0900-\u097F]/.test(text)) return devanagariToUppercaseLatin(text);
  return text.toUpperCase();
}

/* ── Documents: DOCX helpers ───────────────────────────────────────────── */

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function unescapeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, "&");
}

export function docxBytesToText(bytes: Uint8Array): string {
  if (bytes.length === 0) throw new Error("The DOCX file is empty.");
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new Error("Could not read this file as a valid DOCX document.");
  }
  const key = Object.keys(files).find((name) => /^word\/document\.xml$/i.test(name));
  if (!key) throw new Error("No word/document.xml was found inside this DOCX file.");
  const xml = strFromU8(files[key]);
  const tokens = /<w:tab\s*\/>|<w:br\s*\/>|<\/w:p>|<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let output = "";
  for (const match of xml.matchAll(tokens)) {
    if (match[0].startsWith("<w:tab")) output += "\t";
    else if (match[0].startsWith("<w:br")) output += "\n";
    else if (match[0].startsWith("</w:p")) output += "\n";
    else if (match[1] !== undefined) output += unescapeXml(match[1]);
  }
  const clean = output.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) throw new Error("No readable text was found in this DOCX file.");
  return clean;
}

type DocBlock = { text: string; style: "normal" | "title" | "heading1" | "heading2" | "list" | "code" };

function runXml(text: string, bold = false): string {
  const parts: string[] = [];
  const regex = /\*\*([^*]+)\*\*/g;
  let last = 0;
  for (const match of text.matchAll(regex)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(`<w:r><w:t xml:space="preserve">${escapeXml(text.slice(last, index))}</w:t></w:r>`);
    parts.push(`<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${escapeXml(match[1])}</w:t></w:r>`);
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(`<w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${escapeXml(text.slice(last))}</w:t></w:r>`);
  return parts.join("") || `<w:r><w:t xml:space="preserve"></w:t></w:r>`;
}

function blocksToDocumentXml(blocks: DocBlock[]): string {
  const paragraphs = blocks
    .map((block) => {
      const style = block.style === "title" ? "Title" : block.style === "heading1" ? "Heading1" : block.style === "heading2" ? "Heading2" : block.style === "list" ? "ListParagraph" : block.style === "code" ? "CodeBlock" : "";
      const pPr = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : "";
      const listPrefix = block.style === "list" ? "• " : "";
      const text = block.style === "code" ? runXml(block.text) : runXml(`${listPrefix}${block.text}`);
      return `<w:p>${pPr}${text}</w:p>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`;
}

export function buildDocxBytes(blocks: DocBlock[]): Uint8Array {
  if (blocks.length === 0) throw new Error("There is no content to export as DOCX.");
  const documentXml = blocksToDocumentXml(blocks);
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="24"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="44"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="36"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="CodeBlock"><w:name w:val="Code Block"/><w:basedOn w:val="Normal"/><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/><w:sz w:val="20"/></w:rPr></w:style></w:styles>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  return zipSync({
    "[Content_Types].xml": strToU8(contentTypes),
    "_rels/.rels": strToU8(rels),
    "word/document.xml": strToU8(documentXml),
    "word/styles.xml": strToU8(styles),
    "word/_rels/document.xml.rels": strToU8(docRels),
  });
}

export function txtToDocxBytes(text: string): Uint8Array {
  if (!text.trim()) throw new Error("Enter or load some text first.");
  const blocks: DocBlock[] = text.replace(/\r\n/g, "\n").split(/\n{2,}/).map((paragraph) => ({ text: paragraph.replace(/\n/g, " "), style: "normal" }));
  return buildDocxBytes(blocks);
}

export function markdownToBlocks(markdown: string): DocBlock[] {
  if (!markdown.trim()) throw new Error("Enter some Markdown first.");
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: DocBlock[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let paragraph: string[] = [];
  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ text: paragraph.join(" "), style: "normal" });
      paragraph = [];
    }
  };
  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (/^```/.test(line.trim())) {
      if (inCode) {
        blocks.push({ text: codeLines.join("\n"), style: "code" });
        codeLines = [];
        inCode = false;
      } else {
        flushParagraph();
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }
    if (!line.trim()) {
      flushParagraph();
      continue;
    }
    if (/^#\s+/.test(line)) {
      flushParagraph();
      blocks.push({ text: line.replace(/^#\s+/, "").replace(/\s#+\s*$/, ""), style: "title" });
      continue;
    }
    if (/^##\s+/.test(line)) {
      flushParagraph();
      blocks.push({ text: line.replace(/^##\s+/, ""), style: "heading1" });
      continue;
    }
    if (/^###+\s+/.test(line)) {
      flushParagraph();
      blocks.push({ text: line.replace(/^#+\s+/, ""), style: "heading2" });
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      flushParagraph();
      const text = line.replace(/^\s*[-*+]\s+/, "").replace(/^\s*\d+[.)]\s+/, "");
      blocks.push({ text, style: "list" });
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushParagraph();
      blocks.push({ text: line.replace(/^>\s?/, ""), style: "normal" });
      continue;
    }
    if (/^([-*_]\s*){3,}$/.test(line.trim())) {
      flushParagraph();
      blocks.push({ text: "————————————————", style: "normal" });
      continue;
    }
    paragraph.push(line.trim());
  }
  if (inCode && codeLines.length) blocks.push({ text: codeLines.join("\n"), style: "code" });
  flushParagraph();
  if (blocks.length === 0) throw new Error("No Markdown content was found.");
  return blocks;
}

export function markdownToDocxBytes(markdown: string): Uint8Array {
  return buildDocxBytes(markdownToBlocks(markdown));
}

export function markdownToPlainText(markdown: string): string {
  const blocks = markdownToBlocks(markdown);
  return blocks
    .map((block) => {
      if (block.style === "title") return `${block.text.toUpperCase()}\n${"=".repeat(Math.min(60, block.text.length))}`;
      if (block.style === "heading1") return `\n${block.text}\n${"-".repeat(Math.min(60, block.text.length))}`;
      if (block.style === "heading2") return `\n${block.text}`;
      if (block.style === "list") return `- ${block.text}`;
      if (block.style === "code") return block.text;
      return block.text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");
    })
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
