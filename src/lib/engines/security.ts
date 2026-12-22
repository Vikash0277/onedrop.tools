const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const NUMBERS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
const AMBIGUOUS = new Set(["0", "O", "o", "1", "l", "I"]);

function secureRandomInt(max: number): number {
  if (max <= 0 || !Number.isInteger(max)) {
    throw new Error("Random range must be a positive integer.");
  }
  if (typeof globalThis.crypto === "undefined" || typeof globalThis.crypto.getRandomValues !== "function") {
    throw new Error("This browser does not provide a secure random generator.");
  }
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    globalThis.crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

function pickRandom<T>(items: readonly T[]): T {
  return items[secureRandomInt(items.length)];
}

function shuffle<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = secureRandomInt(index + 1);
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}

export interface PasswordOptions {
  length: number;
  lowercase?: boolean;
  uppercase?: boolean;
  numbers?: boolean;
  symbols?: boolean;
  excludeAmbiguous?: boolean;
}

function filterAmbiguous(chars: string, exclude: boolean): string {
  if (!exclude) return chars;
  return Array.from(chars).filter((char) => !AMBIGUOUS.has(char)).join("");
}

export function generatePassword(options: PasswordOptions): string {
  const length = options.length;
  if (!Number.isInteger(length) || length < 4 || length > 128) {
    throw new Error("Choose a password length between 4 and 128 characters.");
  }
  const sets: string[] = [];
  if (options.lowercase !== false) {
    sets.push(filterAmbiguous(LOWER, Boolean(options.excludeAmbiguous)));
  }
  if (options.uppercase) {
    sets.push(filterAmbiguous(UPPER, Boolean(options.excludeAmbiguous)));
  }
  if (options.numbers) {
    sets.push(filterAmbiguous(NUMBERS, Boolean(options.excludeAmbiguous)));
  }
  if (options.symbols) {
    sets.push(SYMBOLS);
  }
  if (sets.length === 0) {
    throw new Error("Select at least one character type.");
  }
  const pool = sets.join("");
  if (length < sets.length) {
    throw new Error("Password length must be at least the number of selected character types.");
  }
  const chars: string[] = sets.map((set) => pickRandom(Array.from(set)));
  const poolChars = Array.from(pool);
  while (chars.length < length) {
    chars.push(pickRandom(poolChars));
  }
  return shuffle(chars).join("");
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Very weak" | "Weak" | "Fair" | "Strong" | "Very strong";
  entropyBits: number;
  checks: {
    length: boolean;
    lowercase: boolean;
    uppercase: boolean;
    number: boolean;
    symbol: boolean;
    noRepeats: boolean;
  };
  suggestions: string[];
}

export function measurePasswordStrength(password: string): PasswordStrength {
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password);
  const noRepeats = !/(.)\1{2,}/.test(password) && password.length > 0;
  const lengthOk = password.length >= 12;

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 32;
  if (/\s/.test(password)) poolSize += 1;
  const entropyBits = password.length > 0 ? Math.round(password.length * Math.log2(Math.max(poolSize, 1))) : 0;

  let score = 0;
  if (entropyBits >= 28) score = 1;
  if (entropyBits >= 48) score = 2;
  if (entropyBits >= 70) score = 3;
  if (entropyBits >= 95 && lengthOk && noRepeats) score = 4;
  const labels: PasswordStrength["label"][] = [
    "Very weak",
    "Weak",
    "Fair",
    "Strong",
    "Very strong",
  ];

  const suggestions: string[] = [];
  if (!lengthOk) suggestions.push("Use at least 12 characters.");
  if (!hasUpper) suggestions.push("Add uppercase letters.");
  if (!hasLower) suggestions.push("Add lowercase letters.");
  if (!hasNumber) suggestions.push("Add numbers.");
  if (!hasSymbol) suggestions.push("Add symbols.");
  if (!noRepeats) suggestions.push("Avoid repeating the same character three or more times.");
  if (score === 4) suggestions.push("This password has good length and character variety.");

  return {
    score: score as PasswordStrength["score"],
    label: labels[score],
    entropyBits,
    checks: {
      length: lengthOk,
      lowercase: hasLower,
      uppercase: hasUpper,
      number: hasNumber,
      symbol: hasSymbol,
      noRepeats,
    },
    suggestions,
  };
}

export interface RandomStringOptions {
  length: number;
  lowercase?: boolean;
  uppercase?: boolean;
  numbers?: boolean;
  symbols?: boolean;
}

export function generateRandomString(options: RandomStringOptions): string {
  if (!Number.isInteger(options.length) || options.length < 1 || options.length > 512) {
    throw new Error("Choose a length between 1 and 512 characters.");
  }
  let pool = "";
  if (options.lowercase) pool += LOWER;
  if (options.uppercase) pool += UPPER;
  if (options.numbers) pool += NUMBERS;
  if (options.symbols) pool += SYMBOLS;
  if (!pool) throw new Error("Select at least one character set.");
  const chars = Array.from(pool);
  return Array.from({ length: options.length }, () => pickRandom(chars)).join("");
}

export interface RandomNumberOptions {
  count: number;
  min: number;
  max: number;
  unique?: boolean;
  sorted?: boolean;
}

export function generateRandomNumbers(options: RandomNumberOptions): number[] {
  const { count, min, max } = options;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new Error("Enter whole-number bounds with the minimum no larger than the maximum.");
  }
  if (!Number.isInteger(count) || count < 1 || count > 1000) {
    throw new Error("Choose between 1 and 1000 numbers.");
  }
  const range = max - min + 1;
  if (options.unique && count > range) {
    throw new Error(`Only ${range} unique whole numbers exist in that range.`);
  }
  const values: number[] = [];
  if (options.unique) {
    const used = new Set<number>();
    while (values.length < count) {
      const value = min + secureRandomInt(range);
      if (!used.has(value)) {
        used.add(value);
        values.push(value);
      }
    }
  } else {
    while (values.length < count) {
      values.push(min + secureRandomInt(range));
    }
  }
  return options.sorted ? values.sort((a, b) => a - b) : values;
}

/* -------------------------------------------------------------------------- */
/* Hashing (MD5 pure JS, SHA via WebCrypto)                                   */
/* -------------------------------------------------------------------------- */

const MD5_SHIFTS = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 0x1_0000_0000) >>> 0
);

function leftRotate(value: number, shift: number): number {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

export function md5Bytes(bytes: Uint8Array): string {
  const originalLength = bytes.length;
  const paddedLength = (((originalLength + 8) >> 6) + 1) << 6;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[originalLength] = 0x80;
  const view = new DataView(padded.buffer);
  const bitLength = BigInt(originalLength) * BigInt(8);
  view.setUint32(paddedLength - 8, Number(bitLength & BigInt(0xffffffff)), true);
  view.setUint32(paddedLength - 4, Number((bitLength >> BigInt(32)) & BigInt(0xffffffff)), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < paddedLength; offset += 64) {
    const words = new Uint32Array(16);
    for (let i = 0; i < 16; i += 1) {
      words[i] = view.getUint32(offset + i * 4, true);
    }
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let i = 0; i < 64; i += 1) {
      let f = 0;
      let g = 0;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }
      const sum = (a + f + MD5_K[i] + words[g]) >>> 0;
      const rotated = leftRotate(sum, MD5_SHIFTS[i]);
      a = d;
      d = c;
      c = b;
      b = (b + rotated) >>> 0;
    }

    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  const digest = new Uint8Array(16);
  const digestView = new DataView(digest.buffer);
  digestView.setUint32(0, a0, true);
  digestView.setUint32(4, b0, true);
  digestView.setUint32(8, c0, true);
  digestView.setUint32(12, d0, true);
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export type HashAlgorithm = "MD5" | "SHA-1" | "SHA-256";

export async function hashBytes(
  bytes: Uint8Array,
  algorithm: HashAlgorithm
): Promise<string> {
  if (algorithm === "MD5") return md5Bytes(bytes);
  if (
    typeof globalThis.crypto === "undefined" ||
    !globalThis.crypto.subtle
  ) {
    throw new Error("This browser does not provide the Web Crypto API. Use a secure context (HTTPS or localhost).");
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest(algorithm, copy);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

export async function hashText(
  input: string,
  algorithm: HashAlgorithm
): Promise<string> {
  return hashBytes(new TextEncoder().encode(input), algorithm);
}
