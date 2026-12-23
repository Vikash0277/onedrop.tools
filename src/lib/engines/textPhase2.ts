import { countTextStats } from "@/lib/engines/text";

export function sentenceCountReport(input: string): string {
  const stats = countTextStats(input);
  const avgWords =
    stats.sentences > 0 ? (stats.words / stats.sentences).toFixed(1) : "0.0";
  return [
    `Sentences: ${stats.sentences}`,
    `Words: ${stats.words}`,
    `Avg words per sentence: ${avgWords}`,
    `Characters: ${stats.characters}`,
    `Lines: ${stats.lines}`,
  ].join("\n");
}

export function paragraphCountReport(input: string): string {
  const stats = countTextStats(input);
  const avgSentences =
    stats.paragraphs > 0
      ? (stats.sentences / stats.paragraphs).toFixed(1)
      : "0.0";
  const avgWords =
    stats.paragraphs > 0
      ? (stats.words / stats.paragraphs).toFixed(1)
      : "0.0";
  return [
    `Paragraphs: ${stats.paragraphs}`,
    `Sentences: ${stats.sentences}`,
    `Words: ${stats.words}`,
    `Avg sentences per paragraph: ${avgSentences}`,
    `Avg words per paragraph: ${avgWords}`,
  ].join("\n");
}

export type ReverseMode = "chars" | "words" | "lines";

export function reverseText(input: string, mode: ReverseMode = "chars"): string {
  if (!input) return "";
  if (mode === "lines") {
    return input.replace(/\r\n/g, "\n").split("\n").reverse().join("\n");
  }
  if (mode === "words") {
    return input
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trim().split(/\s+/).filter(Boolean).reverse().join(" "))
      .join("\n");
  }
  return Array.from(input).reverse().join("");
}

export function repeatText(
  input: string,
  count: number,
  separator: "newline" | "space" | "comma" | "none" = "newline"
): string {
  if (!input) return "";
  const safeCount = Math.max(1, Math.min(1000, Math.floor(count)));
  const sep =
    separator === "newline"
      ? "\n"
      : separator === "space"
        ? " "
        : separator === "comma"
          ? ", "
          : "";
  return Array.from({ length: safeCount }, () => input).join(sep);
}

const UPSIDE_DOWN_MAP: Record<string, string> = {
  a: "ɐ",
  b: "q",
  c: "ɔ",
  d: "p",
  e: "ǝ",
  f: "ɟ",
  g: "ƃ",
  h: "ɥ",
  i: "ᴉ",
  j: "ɾ",
  k: "ʞ",
  l: "l",
  m: "ɯ",
  n: "u",
  o: "o",
  p: "d",
  q: "b",
  r: "ɹ",
  s: "s",
  t: "ʇ",
  u: "n",
  v: "ʌ",
  w: "ʍ",
  x: "x",
  y: "ʎ",
  z: "z",
  A: "∀",
  B: "q",
  C: "Ɔ",
  D: "p",
  E: "Ǝ",
  F: "Ⅎ",
  G: "פ",
  H: "H",
  I: "I",
  J: "ſ",
  K: "ʞ",
  L: "˥",
  M: "W",
  N: "N",
  O: "O",
  P: "Ԁ",
  Q: "Q",
  R: "ɹ",
  S: "S",
  T: "┴",
  U: "∩",
  V: "Λ",
  W: "M",
  X: "X",
  Y: "⅄",
  Z: "Z",
  "0": "0",
  "1": "Ɩ",
  "2": "ᄅ",
  "3": "Ɛ",
  "4": "ㄣ",
  "5": "ϛ",
  "6": "9",
  "7": "ㄥ",
  "8": "8",
  "9": "6",
  ".": "˙",
  ",": "'",
  "'": ",",
  '"': ",,",
  "?": "¿",
  "!": "¡",
  "(": ")",
  ")": "(",
  "[": "]",
  "]": "[",
  "{": "}",
  "}": "{",
  "<": ">",
  ">": "<",
  "&": "⅋",
  _: "‾",
};

export function toUpsideDownText(input: string): string {
  if (!input) return "";
  return Array.from(input)
    .reverse()
    .map((ch) => UPSIDE_DOWN_MAP[ch] ?? ch)
    .join("");
}

export interface FancyStyle {
  id: string;
  label: string;
  text: string;
}

function mapAlphaNumeric(
  input: string,
  upperStart: number,
  lowerStart: number,
  digitStart?: number
): string {
  return Array.from(input)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCodePoint(upperStart + (code - 65));
      }
      if (code >= 97 && code <= 122) {
        return String.fromCodePoint(lowerStart + (code - 97));
      }
      if (digitStart !== undefined && code >= 48 && code <= 57) {
        return String.fromCodePoint(digitStart + (code - 48));
      }
      return ch;
    })
    .join("");
}

const SMALL_CAPS_MAP: Record<string, string> = {
  a: "ᴀ",
  b: "ʙ",
  c: "ᴄ",
  d: "ᴅ",
  e: "ᴇ",
  f: "ꜰ",
  g: "ɢ",
  h: "ʜ",
  i: "ɪ",
  j: "ᴊ",
  k: "ᴋ",
  l: "ʟ",
  m: "ᴍ",
  n: "ɴ",
  o: "ᴏ",
  p: "ᴘ",
  q: "ǫ",
  r: "ʀ",
  s: "s",
  t: "ᴛ",
  u: "ᴜ",
  v: "ᴠ",
  w: "ᴡ",
  x: "x",
  y: "ʏ",
  z: "ᴢ",
};

export function toFancyTextStyles(input: string): FancyStyle[] {
  if (!input) return [];
  const smallCaps = Array.from(input)
    .map((ch) => SMALL_CAPS_MAP[ch.toLowerCase()] ?? ch)
    .join("");

  return [
    { id: "bold", label: "Bold", text: mapAlphaNumeric(input, 0x1d5d4, 0x1d5ee, 0x1d7ec) },
    { id: "italic", label: "Italic", text: mapAlphaNumeric(input, 0x1d608, 0x1d622) },
    { id: "bold-italic", label: "Bold Italic", text: mapAlphaNumeric(input, 0x1d63c, 0x1d656) },
    { id: "monospace", label: "Monospace", text: mapAlphaNumeric(input, 0x1d670, 0x1d68a, 0x1d7f6) },
    { id: "script", label: "Script", text: mapAlphaNumeric(input, 0x1d4d0, 0x1d4ea) },
    { id: "small-caps", label: "Small Caps", text: smallCaps },
  ];
}

const MORSE_MAP: Record<string, string> = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
  "0": "-----",
  "1": ".----",
  "2": "..---",
  "3": "...--",
  "4": "....-",
  "5": ".....",
  "6": "-....",
  "7": "--...",
  "8": "---..",
  "9": "----.",
  ".": ".-.-.-",
  ",": "--..--",
  "?": "..--..",
  "!": "-.-.--",
  "/": "-..-.",
  "-": "-....-",
  "@": ".--.-.",
};

const REVERSE_MORSE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([char, code]) => [code, char])
);

export function textToMorse(input: string): string {
  if (!input.trim()) return "";
  return input
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .map((word) =>
      Array.from(word)
        .map((ch) => MORSE_MAP[ch])
        .filter(Boolean)
        .join(" ")
    )
    .filter(Boolean)
    .join(" / ");
}

export function morseToText(input: string): string {
  if (!input.trim()) return "";
  return input
    .trim()
    .split(/\s*\/\s*|\s{3,}/)
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((code) => REVERSE_MORSE_MAP[code] ?? "?")
        .join("")
    )
    .join(" ");
}

export function rot13(input: string): string {
  return input.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

const EXTRA_ACCENTS: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  Æ: "AE",
  œ: "oe",
  Œ: "OE",
  ø: "o",
  Ø: "O",
  đ: "d",
  Đ: "D",
  ł: "l",
  Ł: "L",
};

export function removeAccents(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ßæÆœŒøØđĐłŁ]/g, (ch) => EXTRA_ACCENTS[ch] ?? ch);
}

export function removeEmojis(input: string): string {
  return input
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3]/gu, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export interface ReadabilityResult {
  words: number;
  sentences: number;
  syllables: number;
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  level: string;
}

function countSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!cleaned) return 0;
  if (cleaned.length <= 3) return 1;
  const trimmed = cleaned.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

export function analyzeReadability(input: string): ReadabilityResult {
  const words = input.trim().match(/[a-zA-Z0-9'’-]+/g) ?? [];
  const wordCount = words.length;
  const sentenceMatches = input
    .trim()
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const sentenceCount = Math.max(wordCount > 0 ? 1 : 0, sentenceMatches.length);
  const syllables = words.reduce((sum, word) => sum + countSyllables(word), 0);

  if (wordCount === 0 || sentenceCount === 0) {
    return {
      words: 0,
      sentences: 0,
      syllables: 0,
      fleschReadingEase: 0,
      fleschKincaidGrade: 0,
      level: "No text yet",
    };
  }

  const easeRaw =
    206.835 -
    1.015 * (wordCount / sentenceCount) -
    84.6 * (syllables / wordCount);
  const gradeRaw =
    0.39 * (wordCount / sentenceCount) +
    11.8 * (syllables / wordCount) -
    15.59;
  const fleschReadingEase = Number(Math.max(0, Math.min(100, easeRaw)).toFixed(1));
  const fleschKincaidGrade = Number(Math.max(0, gradeRaw).toFixed(1));

  let level = "College graduate";
  if (fleschReadingEase >= 90) level = "Very easy (5th grade)";
  else if (fleschReadingEase >= 80) level = "Easy (6th grade)";
  else if (fleschReadingEase >= 70) level = "Fairly easy (7th grade)";
  else if (fleschReadingEase >= 60) level = "Standard (8th–9th grade)";
  else if (fleschReadingEase >= 50) level = "Fairly difficult (High school)";
  else if (fleschReadingEase >= 30) level = "Difficult (College)";

  return {
    words: wordCount,
    sentences: sentenceCount,
    syllables,
    fleschReadingEase,
    fleschKincaidGrade,
    level,
  };
}

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "your", "have", "are",
  "was", "were", "will", "not", "but", "you", "all", "can", "into", "about",
  "than", "then", "them", "they", "been", "has", "had", "more", "when", "what",
  "which", "their", "there", "these", "those", "its", "our", "out", "one", "two",
]);

export interface KeywordEntry {
  phrase: string;
  count: number;
  densityPercent: number;
}

export function analyzeKeywordDensity(
  input: string,
  ngramSize: 1 | 2 | 3 = 1,
  excludeStopWords = true
): KeywordEntry[] {
  const tokens = (input.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (word) => !(excludeStopWords && ngramSize === 1 && STOP_WORDS.has(word))
  );
  if (tokens.length < ngramSize) return [];

  const counts = new Map<string, number>();
  const totalNgrams = tokens.length - ngramSize + 1;
  for (let i = 0; i <= tokens.length - ngramSize; i += 1) {
    const slice = tokens.slice(i, i + ngramSize);
    if (excludeStopWords && ngramSize > 1 && slice.every((w) => STOP_WORDS.has(w))) {
      continue;
    }
    const phrase = slice.join(" ");
    counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 25)
    .map(([phrase, count]) => ({
      phrase,
      count,
      densityPercent: Number(((count / totalNgrams) * 100).toFixed(2)),
    }));
}

export type ListFormat = "ul" | "ol" | "csv" | "json" | "html-ul";

export function textToList(
  input: string,
  format: ListFormat = "ul",
  splitBy: "line" | "comma" | "auto" = "auto"
): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const items =
    splitBy === "comma"
      ? trimmed.split(",")
      : splitBy === "line"
        ? trimmed.replace(/\r\n/g, "\n").split("\n")
        : trimmed.includes("\n")
          ? trimmed.replace(/\r\n/g, "\n").split("\n")
          : trimmed.split(",");

  const clean = items.map((item) => item.trim()).filter(Boolean);
  if (!clean.length) return "";

  switch (format) {
    case "ul":
      return clean.map((item) => `- ${item}`).join("\n");
    case "ol":
      return clean.map((item, idx) => `${idx + 1}. ${item}`).join("\n");
    case "csv":
      return clean
        .map((item) => (/[",\n]/.test(item) ? `"${item.replace(/"/g, '""')}"` : item))
        .join(", ");
    case "json":
      return JSON.stringify(clean, null, 2);
    case "html-ul":
      return `<ul>\n${clean.map((item) => `  <li>${item}</li>`).join("\n")}\n</ul>`;
  }
}

export function randomizeList(
  input: string,
  options: { deduplicate?: boolean; rng?: () => number } = {}
): string {
  const rng = options.rng ?? Math.random;
  let items = input
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (options.deduplicate) {
    items = Array.from(new Set(items));
  }
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items.join("\n");
}

const RANDOM_WORDS = [
  "anchor", "atlas", "aurora", "beacon", "breeze", "bridge", "canyon", "cedar",
  "cipher", "cloud", "cobalt", "compass", "coral", "crisp", "current", "dawn",
  "delta", "drift", "echo", "ember", "falcon", "fern", "fjord", "flare",
  "forest", "frost", "galaxy", "garden", "glacier", "granite", "harbor", "haven",
  "horizon", "indigo", "island", "ivory", "jasper", "journey", "jungle", "kestrel",
  "lagoon", "lantern", "laurel", "ledger", "lemon", "linen", "lotus", "lunar",
  "maple", "marble", "meadow", "meteor", "mineral", "mirror", "mist", "mosaic",
  "nebula", "nectar", "nordic", "oak", "oasis", "ocean", "olive", "onyx",
  "orbit", "orchid", "osprey", "otter", "palace", "paper", "pebble", "pelican",
  "pepper", "phoenix", "pine", "pixel", "planet", "plume", "pocket", "prairie",
  "prism", "quartz", "quest", "quill", "radar", "raven", "reef", "ridge",
  "ripple", "river", "rocket", "saffron", "sailor", "sand", "sapphire", "scarlet",
  "shadow", "shell", "signal", "silver", "sketch", "slate", "solar", "sparrow",
  "spiral", "spruce", "starlight", "stone", "stream", "summit", "sunset", "swift",
  "tangerine", "tempo", "terrace", "thistle", "thunder", "timber", "topaz", "trail",
  "tundra", "tunnel", "umber", "valley", "velvet", "venture", "verge", "vertex",
  "vessel", "violet", "voyage", "walnut", "wave", "whisper", "willow", "window",
  "winter", "zenith", "zephyr", "zinc",
];

export function generateRandomWords(
  count: number,
  options: {
    separator?: "newline" | "space" | "comma";
    letterCase?: "lower" | "title" | "upper";
    rng?: () => number;
  } = {}
): string {
  const safeCount = Math.max(1, Math.min(200, Math.floor(count)));
  const rng = options.rng ?? Math.random;
  const words: string[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    const raw = RANDOM_WORDS[Math.floor(rng() * RANDOM_WORDS.length)];
    if (options.letterCase === "upper") words.push(raw.toUpperCase());
    else if (options.letterCase === "title") words.push(raw[0].toUpperCase() + raw.slice(1));
    else words.push(raw);
  }
  const sep =
    options.separator === "space"
      ? " "
      : options.separator === "comma"
        ? ", "
        : "\n";
  return words.join(sep);
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return "";
  let out = html
    .replace(/\r\n/g, "\n")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");

  out = out.replace(/<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_m, code) => {
    return `\n\`\`\`\n${decodeBasicEntities(code).trim()}\n\`\`\`\n`;
  });
  out = out.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, level, text) => {
    return `\n${"#".repeat(Number(level))} ${text.replace(/<[^>]+>/g, "").trim()}\n\n`;
  });
  out = out.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, text) => {
    const lines = text.replace(/<[^>]+>/g, "").trim().split("\n");
    return `\n${lines.map((line: string) => `> ${line.trim()}`).join("\n")}\n\n`;
  });
  out = out.replace(/<hr[^>]*\/?>/gi, "\n---\n");
  out = out.replace(/<br[^>]*\/?>/gi, "  \n");
  out = out.replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)");
  out = out.replace(/<img[^>]*alt=["']([^"']*)["'][^>]*src=["']([^"']+)["'][^>]*\/?>/gi, "![$1]($2)");
  out = out.replace(/<img[^>]*src=["']([^"']+)["'][^>]*\/?>/gi, "![]($1)");
  out = out.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**");
  out = out.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*");
  out = out.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");

  out = out.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner) => {
    let idx = 0;
    return `\n${inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm: string, item: string) => {
      idx += 1;
      return `${idx}. ${item.replace(/<[^>]+>/g, "").trim()}\n`;
    })}\n`;
  });
  out = out.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner) => {
    return `\n${inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_lm: string, item: string) => {
      return `- ${item.replace(/<[^>]+>/g, "").trim()}\n`;
    })}\n`;
  });

  out = out.replace(/<\/p>/gi, "\n\n").replace(/<p[^>]*>/gi, "");
  out = out.replace(/<[^>]+>/g, "");
  out = decodeBasicEntities(out);
  return out.replace(/\n{3,}/g, "\n\n").trim();
}
