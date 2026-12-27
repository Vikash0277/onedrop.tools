const GLITCH_MARKS = ["\u0336", "\u0335", "\u0338", "\u0300", "\u0301"];
const ZALGO_ABOVE = ["\u0300", "\u0301", "\u0302", "\u0303", "\u0308", "\u030a", "\u030b", "\u0311"];
const ZALGO_BELOW = ["\u0316", "\u0317", "\u0323", "\u0324", "\u0325", "\u0327", "\u0328", "\u0330"];

export function glitchText(input: string): string {
  let index = 0;
  let out = "";
  for (const char of input) {
    if (/\s/.test(char)) {
      out += char;
      continue;
    }
    out += char + GLITCH_MARKS[index % GLITCH_MARKS.length];
    if (index % 2 === 0) out += GLITCH_MARKS[(index + 2) % GLITCH_MARKS.length];
    index += 1;
  }
  return out;
}

export function zalgoText(input: string, intensity = 2): string {
  const level = Math.max(1, Math.min(5, Math.floor(intensity)));
  let index = 0;
  let out = "";
  for (const char of input) {
    if (/\s/.test(char)) {
      out += char;
      continue;
    }
    out += char;
    for (let step = 0; step < level; step += 1) {
      out += ZALGO_ABOVE[(index + step) % ZALGO_ABOVE.length];
      out += ZALGO_BELOW[(index + step * 2) % ZALGO_BELOW.length];
    }
    index += 1;
  }
  return out;
}

export function vaporwaveText(input: string): string {
  const converted = Array.from(input)
    .map((char) => {
      const code = char.codePointAt(0) ?? 0;
      if (code === 32) return "\u3000";
      if (code >= 33 && code <= 126) return String.fromCodePoint(code + 0xfee0);
      return char;
    })
    .join("");
  return Array.from(converted)
    .map((char) => (char === "\n" ? char : `${char}\u2005`))
    .join("")
    .replace(/\u2005$/, "");
}

export function removePunctuation(input: string): string {
  return input.replace(/\p{P}/gu, "");
}

export function removeNumbers(input: string): string {
  return input.replace(/\p{N}/gu, "");
}

export function extractEmails(input: string): string {
  const matches = input.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
  const unique = [...new Set(matches.map((match) => match.trim()))];
  if (unique.length === 0) throw new Error("No email addresses found in the text.");
  return unique.join("\n");
}

export function extractUrls(input: string): string {
  const matches = input.match(/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi) ?? [];
  const cleaned = matches
    .map((match) => match.replace(/[.,;:!?)\]}>]+$/g, ""))
    .filter(Boolean);
  const unique = [...new Set(cleaned)];
  if (unique.length === 0) throw new Error("No URLs found in the text.");
  return unique.join("\n");
}

export function extractNumbers(input: string): string {
  const matches = input.match(/[-+]?(?:\d+(?:[.,]\d+)?|\.\d+)/g) ?? [];
  if (matches.length === 0) throw new Error("No numbers found in the text.");
  return matches.join("\n");
}

export function extractHashtags(input: string): string {
  const matches = input.match(/(?<![\p{L}\p{N}_])#[\p{L}\p{N}_]+/gu) ?? [];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const match of matches) {
    const key = match.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(match);
  }
  if (unique.length === 0) throw new Error("No hashtags found in the text.");
  return unique.join("\n");
}

export function wordFrequencyReport(input: string): string {
  const words = input.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) ?? [];
  if (words.length === 0) throw new Error("Add some words to count their frequency.");
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const rows = sorted.map(([word, count]) => `${word}: ${count}`);
  return [`Word frequency`, `Total words: ${words.length}`, `Unique words: ${sorted.length}`, "", ...rows].join("\n");
}

export type ListStyle = "comma" | "sentence" | "bullets" | "numbered";

export function splitListItems(input: string): string[] {
  const source = input.includes("\n") ? input.split(/\r?\n/) : input.split(/[;,]/);
  return source.map((item) => item.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim()).filter(Boolean);
}

export function listToText(input: string, style: ListStyle): string {
  const items = splitListItems(input);
  if (items.length === 0) throw new Error("Add list items first.");
  switch (style) {
    case "comma":
      return items.join(", ");
    case "sentence":
      if (items.length === 1) return items[0];
      if (items.length === 2) return `${items[0]} and ${items[1]}`;
      return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
    case "bullets":
      return items.map((item) => `- ${item}`).join("\n");
    case "numbered":
      return items.map((item, index) => `${index + 1}. ${item}`).join("\n");
  }
}

const SENTENCE_SUBJECTS = [
  "The quiet river",
  "A curious robot",
  "The morning train",
  "A tiny library",
  "The old lighthouse",
  "A clever fox",
  "The city garden",
  "A paper lantern",
];
const SENTENCE_VERBS = ["carries", "discovers", "watches", "remembers", "follows", "collects", "opens", "rewrites"];
const SENTENCE_OBJECTS = [
  "a secret message",
  "the last light",
  "three silver keys",
  "a map of clouds",
  "the missing puzzle piece",
  "a pocket full of stars",
  "the path home",
  "a song from the market",
];
const SENTENCE_ENDINGS = [
  "before sunrise",
  "without making a sound",
  "near the harbour",
  "for the next traveller",
  "under a pale moon",
  "while the kettle boils",
];
const SENTENCE_ADVERBS = ["slowly", "quietly", "carefully", "brightly", "softly", "eagerly", "calmly", "cheerfully"];

function nextRandom(state: number): number {
  return (state * 1664525 + 1013904223) >>> 0;
}

export function generateRandomSentence(seed?: number, maxWords?: number): string {
  let state = (seed ?? Math.floor(Math.random() * 0xffffffff)) >>> 0;
  const pick = <T,>(items: T[]): T => {
    state = nextRandom(state);
    return items[state % items.length];
  };
  const words: string[] = [
    pick(SENTENCE_SUBJECTS),
    pick(SENTENCE_ADVERBS),
    pick(SENTENCE_VERBS),
    pick(SENTENCE_OBJECTS),
    pick(SENTENCE_ENDINGS),
  ];
  const sentence = `${words.join(" ")}.`;
  if (!maxWords || maxWords <= 0) return sentence;
  const parts = sentence.split(" ");
  if (parts.length <= maxWords) return sentence;
  return `${parts.slice(0, maxWords).join(" ").replace(/[.,;:]$/, "")}.`;
}

export type SplitMode = "characters" | "words" | "sentences" | "delimiter";

export function splitText(input: string, mode: SplitMode, size = 100, delimiter = ","): string {
  if (!input.trim()) throw new Error("Add text to split.");
  if (mode === "characters") {
    const step = Math.max(1, Math.floor(size));
    const chars = Array.from(input);
    const chunks: string[] = [];
    for (let index = 0; index < chars.length; index += step) chunks.push(chars.slice(index, index + step).join(""));
    return chunks.join("\n\n");
  }
  if (mode === "words") {
    const step = Math.max(1, Math.floor(size));
    const words = input.trim().split(/\s+/);
    const chunks: string[] = [];
    for (let index = 0; index < words.length; index += step) chunks.push(words.slice(index, index + step).join(" "));
    return chunks.join("\n\n");
  }
  if (mode === "sentences") {
    const sentences = input.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [input];
    return sentences.map((sentence) => sentence.trim()).filter(Boolean).join("\n");
  }
  if (!delimiter) throw new Error("Enter a delimiter to split on.");
  return input.split(delimiter).map((part) => part.trim()).join("\n");
}

export function joinLines(input: string, separator: string, skipEmpty = true): string {
  let lines = input.split(/\r?\n/).map((line) => line.trim());
  if (skipEmpty) lines = lines.filter(Boolean);
  return lines.join(separator);
}

export function truncateText(input: string, maxLength: number, ellipsis = "…"): string {
  const limit = Math.max(0, Math.floor(maxLength));
  const chars = Array.from(input);
  if (chars.length <= limit) return input;
  const suffixChars = Array.from(ellipsis);
  if (suffixChars.length >= limit) return suffixChars.slice(0, limit).join("");
  return chars.slice(0, limit - suffixChars.length).join("") + ellipsis;
}

export type PadSide = "left" | "right" | "both";

export function padText(input: string, targetLength: number, side: PadSide, padChar = " "): string {
  const chars = Array.from(input);
  const target = Math.max(0, Math.floor(targetLength));
  if (chars.length >= target) return input;
  const fill = Array.from(padChar)[0] ?? " ";
  const missing = target - chars.length;
  if (side === "left") return fill.repeat(missing) + input;
  if (side === "right") return input + fill.repeat(missing);
  const left = Math.floor(missing / 2);
  const right = missing - left;
  return fill.repeat(left) + input + fill.repeat(right);
}

const EMOJI_WORDS: Record<string, string> = {
  i: "🙋", me: "🙋", you: "👉", love: "❤️", heart: "❤️", happy: "😊", sad: "😢", laugh: "😂", cry: "😭",
  smile: "😄", cool: "😎", hello: "👋", hi: "👋", thanks: "🙏", yes: "✅", no: "❌", ok: "👌",
  fire: "🔥", star: "⭐", coffee: "☕", tea: "🍵", pizza: "🍕", food: "🍔", burger: "🍔", music: "🎵",
  book: "📚", books: "📚", work: "💼", code: "💻", laptop: "💻", money: "💰", time: "⏰", home: "🏠",
  house: "🏠", car: "🚗", plane: "✈️", travel: "✈️", beach: "🏖️", party: "🎉", gift: "🎁", birthday: "🎂",
  sun: "☀️", moon: "🌙", rain: "🌧️", snow: "❄️", hot: "🥵", cold: "🥶", sleep: "😴", run: "🏃",
  win: "🏆", king: "👑", queen: "👑", cat: "🐱", dog: "🐶", flower: "🌸", tree: "🌳", idea: "💡",
  dream: "💭", friend: "🤝", friends: "🤝", family: "👨‍👩‍👧‍👦", phone: "📱", call: "📞", email: "📧",
  camera: "📷", photo: "📸", movie: "🎬", game: "🎮", football: "⚽", cricket: "🏏", gym: "🏋️",
};

export function textToEmoji(input: string): string {
  return input.replace(/[A-Za-z]+(?:'[A-Za-z]+)?/g, (word) => {
    const emoji = EMOJI_WORDS[word.toLowerCase()];
    return emoji ?? word;
  });
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™",
  hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", euro: "€",
  pound: "£", yen: "¥", cent: "¢", deg: "°", plusmn: "±", times: "×", divide: "÷", frac12: "½",
  larr: "←", rarr: "→", uarr: "↑", darr: "↓", check: "✓", cross: "✗",
};

export function unicodeToText(input: string): string {
  if (!input) throw new Error("Paste escaped Unicode text to decode.");
  let decoded = input.replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (match, hex: string) => {
    const code = Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
  decoded = decoded.replace(/\\u([0-9a-fA-F]{4})/g, (match, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (match, hex: string) => {
    const code = Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
  decoded = decoded.replace(/&#(\d+);/g, (match, dec: string) => {
    const code = Number.parseInt(dec, 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
  decoded = decoded.replace(/&([a-zA-Z][a-zA-Z0-9]+);/g, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
  return decoded;
}

interface UnicodeEntry {
  char: string;
  name: string;
}

export const UNICODE_ENTRIES: UnicodeEntry[] = [
  { char: "©", name: "Copyright Sign" }, { char: "®", name: "Registered Sign" }, { char: "™", name: "Trade Mark Sign" },
  { char: "°", name: "Degree Sign" }, { char: "±", name: "Plus-Minus Sign" }, { char: "×", name: "Multiplication Sign" },
  { char: "÷", name: "Division Sign" }, { char: "µ", name: "Micro Sign" }, { char: "€", name: "Euro Sign" },
  { char: "£", name: "Pound Sign" }, { char: "¥", name: "Yen Sign" }, { char: "₹", name: "Indian Rupee Sign" },
  { char: "¢", name: "Cent Sign" }, { char: "—", name: "Em Dash" }, { char: "–", name: "En Dash" },
  { char: "…", name: "Horizontal Ellipsis" }, { char: "•", name: "Bullet" }, { char: "·", name: "Middle Dot" },
  { char: "“", name: "Left Double Quotation Mark" }, { char: "”", name: "Right Double Quotation Mark" },
  { char: "‘", name: "Left Single Quotation Mark" }, { char: "’", name: "Right Single Quotation Mark" },
  { char: "§", name: "Section Sign" }, { char: "¶", name: "Pilcrow Sign" }, { char: "†", name: "Dagger" },
  { char: "‡", name: "Double Dagger" }, { char: "←", name: "Leftwards Arrow" }, { char: "→", name: "Rightwards Arrow" },
  { char: "↑", name: "Upwards Arrow" }, { char: "↓", name: "Downwards Arrow" }, { char: "↔", name: "Left Right Arrow" },
  { char: "⇒", name: "Rightwards Double Arrow" }, { char: "⇔", name: "Left Right Double Arrow" },
  { char: "∞", name: "Infinity" }, { char: "≠", name: "Not Equal To" }, { char: "≈", name: "Almost Equal To" },
  { char: "≤", name: "Less-Than Or Equal To" }, { char: "≥", name: "Greater-Than Or Equal To" },
  { char: "∑", name: "N-Ary Summation" }, { char: "√", name: "Square Root" }, { char: "∫", name: "Integral" },
  { char: "∅", name: "Empty Set" }, { char: "∈", name: "Element Of" }, { char: "π", name: "Greek Small Letter Pi" },
  { char: "Ω", name: "Greek Capital Letter Omega" }, { char: "α", name: "Greek Small Letter Alpha" },
  { char: "β", name: "Greek Small Letter Beta" }, { char: "γ", name: "Greek Small Letter Gamma" },
  { char: "δ", name: "Greek Small Letter Delta" }, { char: "λ", name: "Greek Small Letter Lambda" },
  { char: "σ", name: "Greek Small Letter Sigma" }, { char: "θ", name: "Greek Small Letter Theta" },
  { char: "✓", name: "Check Mark" }, { char: "✔", name: "Heavy Check Mark" }, { char: "✗", name: "Ballot X" },
  { char: "★", name: "Black Star" }, { char: "☆", name: "White Star" }, { char: "♥", name: "Black Heart Suit" },
  { char: "♪", name: "Eighth Note" }, { char: "♫", name: "Beamed Eighth Notes" }, { char: "☀", name: "Black Sun With Rays" },
  { char: "☁", name: "Cloud" }, { char: "☂", name: "Umbrella" }, { char: "☎", name: "Black Telephone" },
  { char: "✉", name: "Envelope" }, { char: "✂", name: "Black Scissors" }, { char: "✈", name: "Airplane" },
  { char: "⚡", name: "High Voltage Sign" }, { char: "⚠", name: "Warning Sign" }, { char: "♻", name: "Black Universal Recycling Symbol" },
  { char: "😀", name: "Grinning Face" }, { char: "😂", name: "Face With Tears Of Joy" }, { char: "😊", name: "Smiling Face With Smiling Eyes" },
  { char: "😍", name: "Smiling Face With Heart-Eyes" }, { char: "😎", name: "Smiling Face With Sunglasses" },
  { char: "😢", name: "Crying Face" }, { char: "😭", name: "Loudly Crying Face" }, { char: "😡", name: "Pouting Face" },
  { char: "👍", name: "Thumbs Up Sign" }, { char: "👎", name: "Thumbs Down Sign" }, { char: "👏", name: "Clapping Hands Sign" },
  { char: "🙏", name: "Person With Folded Hands" }, { char: "🔥", name: "Fire" }, { char: "✨", name: "Sparkles" },
  { char: "🎉", name: "Party Popper" }, { char: "❤️", name: "Heavy Black Heart" }, { char: "💡", name: "Electric Light Bulb" },
  { char: "🚀", name: "Rocket" }, { char: "⭐", name: "White Medium Star" }, { char: "✅", name: "White Heavy Check Mark" },
  { char: "❌", name: "Cross Mark" }, { char: "❓", name: "Black Question Mark Ornament" }, { char: "❗", name: "Heavy Exclamation Mark Symbol" },
];

function utf8Bytes(char: string): string {
  return Array.from(new TextEncoder().encode(char))
    .map((byte) => byte.toString(16).padStart(2, "0").toUpperCase())
    .join(" ");
}

function formatUnicodeEntry(char: string, name?: string): string {
  const code = char.codePointAt(0) ?? 0;
  const hex = code.toString(16).toUpperCase().padStart(4, "0");
  const lines = [
    `Character: ${char}`,
    `Code point: U+${hex}`,
    `Decimal: ${code}`,
    `UTF-8 bytes: ${utf8Bytes(char)}`,
    `HTML entity: &#${code}; / &#x${hex};`,
    `CSS escape: \\${hex}`,
  ];
  if (name) lines.push(`Name: ${name}`);
  return lines.join("\n");
}

export function unicodeLookup(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) throw new Error("Enter a character, code point such as U+1F600, or a character name.");
  const codeMatch = /^(?:u\+|0x)?([0-9a-f]{1,6})$/i.exec(trimmed);
  if (codeMatch && (/^u\+/i.test(trimmed) || /^0x/i.test(trimmed) || (trimmed.length <= 6 && /^[0-9a-f]+$/i.test(trimmed) && !/[g-z]/i.test(trimmed)))) {
    const code = Number.parseInt(codeMatch[1], 16);
    if (code > 0x10ffff) throw new Error("Code points must be between U+0000 and U+10FFFF.");
    const char = String.fromCodePoint(code);
    const entry = UNICODE_ENTRIES.find((item) => item.char === char);
    return formatUnicodeEntry(char, entry?.name);
  }
  const chars = Array.from(trimmed);
  if (chars.length === 1) {
    const entry = UNICODE_ENTRIES.find((item) => item.char === chars[0]);
    return formatUnicodeEntry(chars[0], entry?.name);
  }
  const needle = trimmed.toLowerCase();
  const matches = UNICODE_ENTRIES.filter((item) => item.name.toLowerCase().includes(needle) || item.char === trimmed);
  if (matches.length === 0) throw new Error("No matching character found in the curated lookup list.");
  return matches
    .slice(0, 12)
    .map((item) => `${item.char}  U+${(item.char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}  ${item.name}`)
    .join("\n");
}

const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

export function tweetWeightedLength(input: string): number {
  let total = 0;
  const withoutUrls = input.replace(URL_PATTERN, () => {
    total += 23;
    return "";
  });
  for (const char of withoutUrls) {
    const code = char.codePointAt(0) ?? 0;
    total += code <= 0x10ff || code === 0x2028 || code === 0x2029 ? 1 : 2;
  }
  return total;
}

export function tweetCountReport(input: string): string {
  const urls = input.match(URL_PATTERN) ?? [];
  const weighted = tweetWeightedLength(input);
  const remaining = 280 - weighted;
  return [
    "Tweet character count",
    `Weighted length: ${weighted} / 280`,
    remaining >= 0 ? `Remaining: ${remaining}` : `Over limit by: ${Math.abs(remaining)}`,
    `Code points: ${Array.from(input).length}`,
    `UTF-16 units: ${input.length}`,
    `URLs detected: ${urls.length}${urls.length ? " (counted as 23 each)" : ""}`,
    `Status: ${remaining >= 0 ? "Fits in one post" : "Too long for one post"}`,
  ].join("\n");
}

export function bioCountReport(input: string): string {
  const chars = Array.from(input).length;
  const noSpaces = Array.from(input.replace(/\s/g, "")).length;
  const words = input.trim() ? input.trim().split(/\s+/).length : 0;
  const lines = input ? input.split(/\r?\n/).length : 0;
  const limit = (name: string, max: number) => `${name} limit ${max}: ${chars <= max ? `${max - chars} left` : `${chars - max} over`}`;
  return [
    "Bio character count",
    `Characters: ${chars}`,
    `Without spaces: ${noSpaces}`,
    `Words: ${words}`,
    `Lines: ${lines}`,
    limit("X / Twitter", 160),
    limit("Instagram", 150),
    limit("TikTok", 80),
    limit("Threads", 500),
  ].join("\n");
}

const GSM_BASIC = new Set(
  Array.from("@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà")
);
const GSM_EXTENSION = new Set(Array.from("^{}\\[~]|€"));

export function smsCountReport(input: string): string {
  const chars = Array.from(input);
  let gsmLength = 0;
  let isGsm = true;
  for (const char of chars) {
    if (GSM_BASIC.has(char)) gsmLength += 1;
    else if (GSM_EXTENSION.has(char)) gsmLength += 2;
    else {
      isGsm = false;
      break;
    }
  }
  if (isGsm) {
    const segments = gsmLength <= 160 ? 1 : Math.ceil(gsmLength / 153);
    const capacity = segments === 1 ? 160 : 160 + (segments - 1) * 153;
    return [
      "SMS character count",
      `Characters: ${chars.length}`,
      `Encoding: GSM-7`,
      `Septets used: ${gsmLength}`,
      `Segments: ${segments}`,
      `Remaining in last segment: ${capacity - gsmLength}`,
    ].join("\n");
  }
  const length = chars.length;
  const segments = length <= 70 ? 1 : Math.ceil(length / 67);
  const capacity = segments === 1 ? 70 : 70 + (segments - 1) * 67;
  return [
    "SMS character count",
    `Characters: ${length}`,
    `Encoding: Unicode (UCS-2)`,
    `Segments: ${segments}`,
    `Remaining in last segment: ${capacity - length}`,
  ].join("\n");
}
