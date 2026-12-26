export function lineCountReport(input: string): string {
  const normalized = input.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const nonEmpty = lines.filter((line) => line.trim().length > 0).length;
  const blank = lines.length - nonEmpty;
  const words = input.trim() ? input.trim().split(/\s+/).length : 0;
  return [
    "Line count",
    `Total lines: ${lines.length}`,
    `Non-empty lines: ${nonEmpty}`,
    `Blank lines: ${blank}`,
    `Words: ${words}`,
    `Characters: ${input.length}`,
    `Longest line: ${Math.max(0, ...lines.map((line) => line.length))} characters`,
  ].join("\n");
}

type WordStyle = "upper" | "lower" | "title" | "sentence" | "camel" | "snake" | "kebab";

function words(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9\u00C0-\u024F]+/)
    .filter(Boolean);
}

export function convertWordCase(input: string, style: WordStyle): string {
  const parts = words(input);
  switch (style) {
    case "upper":
      return input.toUpperCase();
    case "lower":
      return input.toLowerCase();
    case "title":
      return input.replace(/\b([A-Za-z\u00C0-\u024F])([A-Za-z\u00C0-\u024F]*)/g, (_, first: string, rest: string) => first.toUpperCase() + rest.toLowerCase());
    case "sentence": {
      return input
        .toLowerCase()
        .replace(/(^\s*[a-z\u00C0-\u024F])|([.!?]\s+[a-z\u00C0-\u024F])/g, (match) => match.toUpperCase());
    }
    case "camel": {
      if (parts.length === 0) return input;
      return (
        parts[0].toLowerCase() +
        parts
          .slice(1)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join("")
      );
    }
    case "snake":
      return parts.map((part) => part.toLowerCase()).join("_");
    case "kebab":
      return parts.map((part) => part.toLowerCase()).join("-");
  }
}

export function addLineNumbers(input: string, start = 1): string {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  const width = String(start + lines.length - 1).length;
  return lines.map((line, index) => `${String(start + index).padStart(width, " ")}. ${line}`).join("\n");
}

const SCRIPT_UPPER = "𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵";
const SCRIPT_LOWER = "𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏";
const SCRIPT_UPPER_CHARS = Array.from(SCRIPT_UPPER);
const SCRIPT_LOWER_CHARS = Array.from(SCRIPT_LOWER);
const FRAKTUR_UPPER = "𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ";
const FRAKTUR_LOWER = "𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷";
const FRAKTUR_UPPER_CHARS = Array.from(FRAKTUR_UPPER);
const FRAKTUR_LOWER_CHARS = Array.from(FRAKTUR_LOWER);
const SMALL_CAPS: Record<string, string> = {
  a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ", j: "ᴊ",
  k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ", s: "ꜱ", t: "ᴛ",
  u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ",
};

function mapLetters(input: string, map: (char: string, code: number, upper: boolean) => string, applyToDigits = false): string {
  let out = "";
  for (const char of input) {
    const code = char.codePointAt(0) ?? 0;
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    const isDigit = code >= 48 && code <= 57;
    if (isUpper || isLower || (applyToDigits && isDigit)) {
      out += map(char, code, isUpper);
    } else {
      out += char;
    }
  }
  return out;
}

function mathAlphabet(code: number, upper: boolean, baseUpper: number, baseLower: number, baseDigit: number, exceptions: Record<string, string> = {}): string {
  if (code >= 48 && code <= 57) return String.fromCodePoint(baseDigit + (code - 48));
  const letter = String.fromCharCode(code);
  if (exceptions[letter]) return exceptions[letter];
  return String.fromCodePoint((upper ? baseUpper : baseLower) + (letter.toLowerCase().charCodeAt(0) - 97));
}

export function boldText(input: string): string {
  return mapLetters(input, (char, code, upper) => mathAlphabet(code, upper, 0x1d400, 0x1d41a, 0x1d7ce), true);
}

export function italicText(input: string): string {
  return mapLetters(input, (char, code, upper) =>
    mathAlphabet(code, upper, 0x1d434, 0x1d44e, 0x1d7ce, { h: "ℎ" })
  );
}

export function cursiveText(input: string): string {
  return mapLetters(input, (char, code, upper) => {
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ce + (code - 48));
    const index = char.toLowerCase().charCodeAt(0) - 97;
    return (upper ? SCRIPT_UPPER_CHARS : SCRIPT_LOWER_CHARS)[index] ?? char;
  }, true);
}

export function gothicText(input: string): string {
  return mapLetters(input, (char, code, upper) => {
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ce + (code - 48));
    const index = char.toLowerCase().charCodeAt(0) - 97;
    return (upper ? FRAKTUR_UPPER_CHARS : FRAKTUR_LOWER_CHARS)[index] ?? char;
  }, true);
}

export function bubbleText(input: string): string {
  return mapLetters(input, (char, code, upper) => {
    if (code >= 48 && code <= 57) {
      const digit = code - 48;
      return digit === 0 ? "⓪" : String.fromCodePoint(0x2460 + digit - 1);
    }
    return String.fromCodePoint((upper ? 0x24b6 : 0x24d0) + (char.toLowerCase().charCodeAt(0) - 97));
  }, true);
}

export function strikethroughText(input: string): string {
  return Array.from(input).map((char) => (char === "\n" ? char : `${char}\u0336`)).join("");
}

export function underlineText(input: string): string {
  return Array.from(input).map((char) => (char === "\n" ? char : `${char}\u0332`)).join("");
}

export function smallText(input: string): string {
  return mapLetters(input, (char) => SMALL_CAPS[char.toLowerCase()] ?? char);
}

export function wideText(input: string): string {
  return Array.from(input)
    .map((char) => {
      const code = char.codePointAt(0) ?? 0;
      if (code === 32) return "\u3000";
      if (code >= 33 && code <= 126) return String.fromCodePoint(code + 0xfee0);
      return char;
    })
    .join("");
}

export function textToHexBytes(input: string): string {
  return Array.from(new TextEncoder().encode(input))
    .map((byte) => byte.toString(16).padStart(2, "0").toUpperCase())
    .join(" ");
}

export function hexBytesToText(input: string): string {
  const cleaned = input.replace(/0x/gi, "").replace(/[\s,;:-]+/g, "");
  if (!cleaned) throw new Error("Enter hexadecimal bytes to decode.");
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) throw new Error("Hex input can only contain 0-9 and A-F.");
  if (cleaned.length % 2 !== 0) throw new Error("Hex input needs an even number of digits.");
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let index = 0; index < cleaned.length; index += 2) {
    bytes[index / 2] = Number.parseInt(cleaned.slice(index, index + 2), 16);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

export function textToOctal(input: string): string {
  return Array.from(new TextEncoder().encode(input))
    .map((byte) => byte.toString(8).padStart(3, "0"))
    .join(" ");
}

export function textToAscii(input: string): string {
  return Array.from(input)
    .map((char) => (char.codePointAt(0) ?? 0).toString())
    .join(" ");
}

export function asciiToText(input: string): string {
  const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0) throw new Error("Enter character codes to decode.");
  const parts: string[] = [];
  for (const token of tokens) {
    const cleaned = token.replace(/^0x/i, "");
    const radix = /^0x/i.test(token) ? 16 : 10;
    if (!/^\d+$/.test(cleaned) && radix === 10) throw new Error(`"${token}" is not a decimal character code.`);
    const code = Number.parseInt(cleaned, radix);
    if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) throw new Error(`"${token}" is outside the Unicode range.`);
    parts.push(String.fromCodePoint(code));
  }
  return parts.join("");
}

export function atbashCipher(input: string): string {
  return input.replace(/[a-zA-Z]/g, (char) => {
    const base = char <= "Z" ? 65 : 97;
    return String.fromCharCode(base + (25 - (char.charCodeAt(0) - base)));
  });
}

export function pigLatin(input: string): string {
  return input.replace(/[A-Za-z]+/g, (word) => {
    const lower = word.toLowerCase();
    if (/^[aeiou]/.test(lower)) {
      return `${word}${word === word.toUpperCase() ? "WAY" : "way"}`;
    }
    const match = /^([^aeiouy]+)(.*)$/.exec(lower);
    if (!match) return word;
    const [, cluster, rest] = match;
    const converted = `${rest}${cluster}ay`;
    if (word === word.toUpperCase()) return converted.toUpperCase();
    if (word[0] === word[0].toUpperCase()) return converted.charAt(0).toUpperCase() + converted.slice(1);
    return converted;
  });
}
