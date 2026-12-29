import { parseIsoDate, formatIsoParts, daysInMonth } from "./phase30";

const DAY_MS = 86400000;

function toIsoDate(date: Date): string {
  return formatIsoParts({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() });
}

function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function addDaysValue(value: string, days: number): string {
  const parts = parseIsoDate(value);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return toIsoDate(date);
}

/* ── Date and time calculators ──────────────────────────────────────────── */

export function subtractDaysFromDate(value: string, days: number): { start: string; days: number; result: string; formatted: string; weekday: string } {
  if (!Number.isFinite(days) || !Number.isInteger(days) || days < 0) throw new Error("Enter a whole number of days to subtract.");
  if (days > 1000000) throw new Error("Keep the number of days at 1,000,000 or less.");
  const result = addDaysValue(value, -days);
  const parts = parseIsoDate(result);
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return {
    start: value,
    days,
    result,
    formatted: formatLongDate(date),
    weekday: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(date),
  };
}

export function retirementDate(options: {
  birthDate: string;
  retirementAge: number;
  asOf?: string;
}): { retirementDate: string; formatted: string; yearsRemaining: number; daysRemaining: number; currentAge: number } {
  const birth = parseIsoDate(options.birthDate);
  if (!Number.isFinite(options.retirementAge) || options.retirementAge < 30 || options.retirementAge > 90) {
    throw new Error("Enter a retirement age between 30 and 90.");
  }
  const asOfParts = parseIsoDate(options.asOf ?? new Date().toISOString().slice(0, 10));
  const retireYear = birth.year + Math.round(options.retirementAge);
  const day = Math.min(birth.day, daysInMonth(retireYear, birth.month));
  const retirement = formatIsoParts({ year: retireYear, month: birth.month, day });
  const retireDate = new Date(Date.UTC(retireYear, birth.month - 1, day));
  const asOfDate = new Date(Date.UTC(asOfParts.year, asOfParts.month - 1, asOfParts.day));
  if (asOfDate.getTime() > retireDate.getTime()) {
    throw new Error("The retirement date is already in the past for this reference date.");
  }
  const daysRemaining = Math.round((retireDate.getTime() - asOfDate.getTime()) / DAY_MS);
  let currentAge = asOfParts.year - birth.year;
  if (
    asOfParts.month < birth.month ||
    (asOfParts.month === birth.month && asOfParts.day < birth.day)
  ) {
    currentAge -= 1;
  }
  return {
    retirementDate: retirement,
    formatted: formatLongDate(retireDate),
    yearsRemaining: Math.floor(daysRemaining / 365.2425),
    daysRemaining,
    currentAge: Math.max(0, currentAge),
  };
}

export function timeDurationBetween(start: string, end: string): {
  minutes: number;
  seconds: number;
  hours: number;
  formatted: string;
  overnight: boolean;
} {
  const parse = (value: string) => {
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim());
    if (!match) throw new Error("Enter times in HH:MM or HH:MM:SS format.");
    const h = Number(match[1]);
    const m = Number(match[2]);
    const s = Number(match[3] ?? "0");
    if (h > 23 || m > 59 || s > 59) throw new Error("Enter a valid time of day.");
    return h * 3600 + m * 60 + s;
  };
  const startSeconds = parse(start);
  let endSeconds = parse(end);
  let overnight = false;
  if (endSeconds < startSeconds) {
    endSeconds += 86400;
    overnight = true;
  }
  const seconds = endSeconds - startSeconds;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return {
    minutes: seconds / 60,
    seconds,
    hours: seconds / 3600,
    formatted: `${hours}h ${minutes}m ${secs}s`,
    overnight,
  };
}

export function timeCardTotals(options: {
  days: number[];
  hourlyRate: number;
  overtimeThreshold?: number;
  overtimeMultiplier?: number;
}): { totalHours: number; regularHours: number; overtimeHours: number; regularPay: number; overtimePay: number; totalPay: number } {
  if (options.days.length !== 7) throw new Error("Provide hours for all seven days.");
  const totalHours = options.days.reduce((sum, value) => {
    if (!Number.isFinite(value) || value < 0 || value > 24) throw new Error("Daily hours must be between 0 and 24.");
    return sum + value;
  }, 0);
  if (!Number.isFinite(options.hourlyRate) || options.hourlyRate < 0) throw new Error("Enter a valid hourly rate.");
  const threshold = options.overtimeThreshold ?? 40;
  const multiplier = options.overtimeMultiplier ?? 1.5;
  if (threshold < 0 || multiplier < 1) throw new Error("Overtime threshold and multiplier must be valid.");
  const regularHours = Math.min(totalHours, threshold);
  const overtimeHours = Math.max(0, totalHours - threshold);
  const regularPay = regularHours * options.hourlyRate;
  const overtimePay = overtimeHours * options.hourlyRate * multiplier;
  return {
    totalHours,
    regularHours,
    overtimeHours,
    regularPay,
    overtimePay,
    totalPay: regularPay + overtimePay,
  };
}

/* ── Moon, sun and zodiac ───────────────────────────────────────────────── */

export function moonPhase(dateValue: string, timeValue = "12:00"): {
  ageDays: number;
  illumination: number;
  phase: string;
  nextFullMoonDays: number;
} {
  const date = parseIsoDate(dateValue);
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeValue.trim());
  if (!match) throw new Error("Enter a time in HH:MM format.");
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) throw new Error("Enter a valid time.");
  const utc = Date.UTC(date.year, date.month - 1, date.day, hour, minute);
  const jd = utc / 86400000 + 2440587.5;
  const synodic = 29.530588853;
  const referenceNewMoon = 2451550.26;
  const age = ((jd - referenceNewMoon) % synodic + synodic) % synodic;
  const fraction = age / synodic;
  const illumination = ((1 - Math.cos(2 * Math.PI * fraction)) / 2) * 100;
  let phase: string;
  if (fraction < 0.03 || fraction >= 0.97) phase = "New Moon";
  else if (fraction < 0.22) phase = "Waxing Crescent";
  else if (fraction < 0.28) phase = "First Quarter";
  else if (fraction < 0.47) phase = "Waxing Gibbous";
  else if (fraction < 0.53) phase = "Full Moon";
  else if (fraction < 0.72) phase = "Waning Gibbous";
  else if (fraction < 0.78) phase = "Last Quarter";
  else phase = "Waning Crescent";
  return {
    ageDays: Number(age.toFixed(2)),
    illumination: Number(illumination.toFixed(1)),
    phase,
    nextFullMoonDays: Number(((0.5 - fraction + 1) % 1 * synodic).toFixed(1)),
  };
}

export function sunriseSunset(options: {
  date: string;
  latitude: number;
  longitude: number;
  timezoneOffsetHours?: number;
}): {
  sunrise: string;
  sunset: string;
  dayLengthMinutes: number;
  solarNoon: string;
  polar: "none" | "midnight-sun" | "polar-night";
} {
  const { year, month, day } = parseIsoDate(options.date);
  const lat = options.latitude;
  const lng = options.longitude;
  const offset = options.timezoneOffsetHours ?? 0;
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error("Latitude must be between -90 and 90.");
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) throw new Error("Longitude must be between -180 and 180.");
  if (!Number.isFinite(offset) || offset < -14 || offset > 14) throw new Error("Timezone offset must be between -14 and 14 hours.");
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const n = Math.floor((current - start) / DAY_MS) + 1;
  const gamma = (2 * Math.PI) / 365 * (n - 1);
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const latRad = (lat * Math.PI) / 180;
  const cosHa = Math.cos((90.833 * Math.PI) / 180) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl);
  const formatMinutes = (minutes: number) => {
    const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  };
  if (cosHa > 1 || cosHa < -1) {
    return {
      sunrise: "—",
      sunset: "—",
      dayLengthMinutes: cosHa > 1 ? 0 : 1440,
      solarNoon: formatMinutes(720 - 4 * lng - eqTime + offset * 60),
      polar: cosHa > 1 ? "polar-night" : "midnight-sun",
    };
  }
  const haDeg = (Math.acos(cosHa) * 180) / Math.PI;
  const riseUtc = 720 - 4 * (lng + haDeg) - eqTime + offset * 60;
  const setUtc = 720 - 4 * (lng - haDeg) - eqTime + offset * 60;
  return {
    sunrise: formatMinutes(riseUtc),
    sunset: formatMinutes(setUtc),
    dayLengthMinutes: Math.round(((setUtc - riseUtc) % 1440 + 1440) % 1440),
    solarNoon: formatMinutes(720 - 4 * lng - eqTime + offset * 60),
    polar: "none",
  };
}

export function zodiacSign(month: number, day: number): { sign: string; symbol: string; element: string; dateRange: string } {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new Error("Enter a month from 1 to 12.");
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(2024, month)) throw new Error("Enter a valid day for that month.");
  const signs = [
    { from: [3, 21], sign: "Aries", symbol: "Ram", element: "Fire", dateRange: "March 21 – April 19" },
    { from: [4, 20], sign: "Taurus", symbol: "Bull", element: "Earth", dateRange: "April 20 – May 20" },
    { from: [5, 21], sign: "Gemini", symbol: "Twins", element: "Air", dateRange: "May 21 – June 20" },
    { from: [6, 21], sign: "Cancer", symbol: "Crab", element: "Water", dateRange: "June 21 – July 22" },
    { from: [7, 23], sign: "Leo", symbol: "Lion", element: "Fire", dateRange: "July 23 – August 22" },
    { from: [8, 23], sign: "Virgo", symbol: "Maiden", element: "Earth", dateRange: "August 23 – September 22" },
    { from: [9, 23], sign: "Libra", symbol: "Scales", element: "Air", dateRange: "September 23 – October 22" },
    { from: [10, 23], sign: "Scorpio", symbol: "Scorpion", element: "Water", dateRange: "October 23 – November 21" },
    { from: [11, 22], sign: "Sagittarius", symbol: "Archer", element: "Fire", dateRange: "November 22 – December 21" },
    { from: [12, 22], sign: "Capricorn", symbol: "Goat", element: "Earth", dateRange: "December 22 – January 19" },
    { from: [1, 20], sign: "Aquarius", symbol: "Water Bearer", element: "Air", dateRange: "January 20 – February 18" },
    { from: [2, 19], sign: "Pisces", symbol: "Fish", element: "Water", dateRange: "February 19 – March 20" },
  ];
  const value = month * 100 + day;
  const ordered = [
    { from: [1, 1], sign: "Capricorn", symbol: "Goat", element: "Earth", dateRange: "December 22 – January 19" },
    ...signs.slice(10),
    ...signs.slice(0, 10),
  ];
  let result = ordered[0];
  for (const item of ordered) {
    if (value >= item.from[0] * 100 + item.from[1]) result = item;
  }
  return { sign: result.sign, symbol: result.symbol, element: result.element, dateRange: result.dateRange };
}

/* ── QR payload builders ────────────────────────────────────────────────── */

export function buildBitcoinQr(address: string, amount?: string, label?: string, message?: string): string {
  const clean = address.trim();
  if (!/^(?:bc1[a-z0-9]{20,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,39})$/.test(clean)) {
    throw new Error("Enter a valid Bitcoin address starting with bc1, 1 or 3.");
  }
  const params: string[] = [];
  if (amount?.trim()) {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) throw new Error("Enter a positive BTC amount or leave it blank.");
    params.push(`amount=${value.toFixed(8).replace(/0+$/, "").replace(/\.$/, "")}`);
  }
  if (label?.trim()) params.push(`label=${encodeURIComponent(label.trim())}`);
  if (message?.trim()) params.push(`message=${encodeURIComponent(message.trim())}`);
  return `bitcoin:${clean}${params.length ? `?${params.join("&")}` : ""}`;
}

export function buildMailtoLink(to: string, subject?: string, body?: string): string {
  const email = to.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  const params: string[] = [];
  if (subject?.trim()) params.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (body?.trim()) params.push(`body=${encodeURIComponent(body.trim())}`);
  return `mailto:${email}${params.length ? `?${params.join("&")}` : ""}`;
}

export function buildTelegramLink(username: string, message?: string): string {
  const clean = username.trim().replace(/^@/, "").replace(/^https?:\/\/t\.me\//, "");
  if (!/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(clean)) throw new Error("Enter a Telegram username (4–32 letters, numbers or underscores).");
  return `https://t.me/${clean}${message?.trim() ? `?text=${encodeURIComponent(message.trim())}` : ""}`;
}

export function buildLocationQr(latitude: number, longitude: number, label?: string): string {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new Error("Latitude must be between -90 and 90.");
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error("Longitude must be between -180 and 180.");
  const coords = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  if (label?.trim()) return `geo:${coords}?q=${coords}(${encodeURIComponent(label.trim())})`;
  return `geo:${coords}?q=${coords}`;
}

export function buildPhoneQr(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d+]/g, "");
  if (!/^\+?\d{6,15}$/.test(digits)) throw new Error("Enter a phone number with 6 to 15 digits, optionally starting with +.");
  return `tel:${digits}`;
}

function formatIcsDate(value: string): string {
  const clean = value.trim().replace(/[-:]/g, "").replace(/\.\d+/, "");
  if (!/^\d{8}(?:T\d{4}(?:\d{2})?Z?)?$/.test(clean)) throw new Error("Enter event dates in ISO format such as 2026-06-20T10:00.");
  if (clean.length === 8) return clean;
  if (clean.length === 13) return `${clean}00`;
  if (clean.length === 15) return `${clean}00`;
  return clean;
}

export function buildEventQr(options: {
  title: string;
  start: string;
  end?: string;
  location?: string;
  description?: string;
}): string {
  const title = options.title.trim();
  if (!title) throw new Error("Enter an event title.");
  const start = formatIcsDate(options.start);
  const end = options.end?.trim() ? formatIcsDate(options.end) : start;
  const escape = (value: string) => value.replace(/[\\;,]/g, (match) => `\\${match}`).replace(/\r?\n/g, "\\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", `SUMMARY:${escape(title)}`, `DTSTART:${start}`, `DTEND:${end}`];
  if (options.location?.trim()) lines.push(`LOCATION:${escape(options.location.trim())}`);
  if (options.description?.trim()) lines.push(`DESCRIPTION:${escape(options.description.trim())}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\n");
}

const SOCIAL_BASES: Record<string, string> = {
  instagram: "https://instagram.com/",
  x: "https://x.com/",
  linkedin: "https://www.linkedin.com/in/",
  facebook: "https://facebook.com/",
  youtube: "https://youtube.com/@",
  github: "https://github.com/",
  tiktok: "https://www.tiktok.com/@",
};

export function buildSocialProfileUrl(platform: string, handle: string): string {
  const base = SOCIAL_BASES[platform.toLowerCase()];
  if (!base) throw new Error("Choose a supported social platform.");
  const clean = handle.trim().replace(/^@/, "").replace(/^https?:\/\/[^/]+\//, "");
  if (!/^[A-Za-z0-9._-]{2,64}$/.test(clean)) throw new Error("Enter a valid profile handle.");
  return `${base}${clean}`;
}

export function buildPdfLinkQr(url: string, title?: string): string {
  const clean = url.trim();
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    throw new Error("Enter a full URL starting with https://.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Only http and https PDF links are supported.");
  return title?.trim() ? `${clean}#page=1&title=${encodeURIComponent(title.trim().slice(0, 60))}` : clean;
}

/* ── Barcode check digits and normalisation ─────────────────────────────── */

export function ean13CheckDigit(firstTwelve: string): number {
  if (!/^\d{12}$/.test(firstTwelve)) throw new Error("EAN-13 needs 12 digits before the check digit.");
  const sum = [...firstTwelve].reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10;
}

export function normalizeEan13(input: string): { digits: string; checkDigit: number; formatted: string } {
  const clean = input.replace(/[\s-]/g, "");
  if (!/^\d{12,13}$/.test(clean)) throw new Error("EAN-13 needs 12 or 13 digits.");
  if (clean.length === 13) {
    const expected = ean13CheckDigit(clean.slice(0, 12));
    if (Number(clean[12]) !== expected) throw new Error(`Invalid EAN-13 check digit. Expected ${expected}.`);
    return { digits: clean, checkDigit: expected, formatted: `${clean[0]} ${clean.slice(1, 7)} ${clean.slice(7)}` };
  }
  const checkDigit = ean13CheckDigit(clean);
  const digits = `${clean}${checkDigit}`;
  return { digits, checkDigit, formatted: `${digits[0]} ${digits.slice(1, 7)} ${digits.slice(7)}` };
}

export function isbn13FromInput(input: string): { isbn13: string; formatted: string; checkDigit: number } {
  const clean = input.replace(/^(?:ISBN(?:-1[03])?:?\s*)/i, "").replace(/[\s-]/g, "");
  if (/^\d{9}[\dXx]$/.test(clean)) {
    const core = clean.slice(0, 9);
    const sum = [...core].reduce((total, digit, index) => total + Number(digit) * (10 - index), 0);
    const check = (11 - (sum % 11)) % 11;
    const checkChar = check === 10 ? "X" : String(check);
    if (clean[9].toUpperCase() !== checkChar) throw new Error("Invalid ISBN-10 check digit.");
    const twelve = `978${core}`;
    const eanCheck = ean13CheckDigit(twelve);
    const isbn13 = `${twelve}${eanCheck}`;
    return { isbn13, checkDigit: eanCheck, formatted: `978-${core.slice(0, 1)}-${core.slice(1, 4)}-${core.slice(4, 9)}-${eanCheck}` };
  }
  if (/^\d{12,13}$/.test(clean) && !clean.startsWith("978") && !clean.startsWith("979")) {
    throw new Error("ISBN-13 barcodes must start with 978 or 979.");
  }
  const result = normalizeEan13(clean);
  return { isbn13: result.digits, checkDigit: result.checkDigit, formatted: result.formatted };
}

export function upcaCheckDigit(firstEleven: string): number {
  if (!/^\d{11}$/.test(firstEleven)) throw new Error("UPC-A needs 11 digits before the check digit.");
  const sum = [...firstEleven].reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10;
}

export function normalizeUpca(input: string): { digits: string; checkDigit: number; formatted: string } {
  const clean = input.replace(/[\s-]/g, "");
  if (!/^\d{11,12}$/.test(clean)) throw new Error("UPC-A needs 11 or 12 digits.");
  if (clean.length === 12) {
    const expected = upcaCheckDigit(clean.slice(0, 11));
    if (Number(clean[11]) !== expected) throw new Error(`Invalid UPC-A check digit. Expected ${expected}.`);
    return { digits: clean, checkDigit: expected, formatted: `${clean[0]} ${clean.slice(1, 6)} ${clean.slice(6, 11)} ${clean[11]}` };
  }
  const checkDigit = upcaCheckDigit(clean);
  const digits = `${clean}${checkDigit}`;
  return { digits, checkDigit, formatted: `${digits[0]} ${digits.slice(1, 6)} ${digits.slice(6, 11)} ${digits[11]}` };
}
