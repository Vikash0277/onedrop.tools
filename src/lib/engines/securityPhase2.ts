import bcrypt from "bcryptjs";

const PASSPHRASE_WORDS = [
  "acorn", "amber", "anchor", "apple", "apron", "arrow", "aspen", "atlas",
  "badge", "baker", "bamboo", "banjo", "basin", "beacon", "beaver", "berry",
  "bison", "blade", "bloom", "board", "boulder", "branch", "breeze", "bridge",
  "brook", "brush", "cabin", "cactus", "camel", "candle", "canyon", "carpet",
  "cedar", "chalk", "cherry", "chess", "chime", "cider", "clover", "cobalt",
  "comet", "compass", "copper", "coral", "cotton", "crane", "creek", "crest",
  "crown", "crystal", "cypress", "daisy", "dawn", "delta", "desert", "dolphin",
  "dragon", "drift", "eagle", "echo", "elm", "ember", "emerald", "falcon",
  "feather", "fern", "field", "finch", "fjord", "flame", "flint", "forest",
  "fossil", "fountain", "frost", "garden", "garnet", "geyser", "glacier", "glen",
  "granite", "grove", "harbor", "harvest", "hawk", "hazel", "heather", "helmet",
  "heron", "hickory", "hill", "horizon", "island", "ivory", "jade", "jasper",
  "juniper", "kayak", "kelp", "kestrel", "kettle", "kingdom", "lagoon", "lantern",
  "larch", "laurel", "lemon", "lichen", "lilac", "linden", "lotus", "lumber",
  "maple", "marble", "meadow", "melon", "mesa", "meteor", "mint", "mirror",
  "monarch", "moss", "mountain", "mulberry", "nectar", "needle", "nettle", "noble",
  "north", "nutmeg", "oak", "oasis", "ocean", "olive", "onyx", "opal",
  "orange", "orchard", "orchid", "osprey", "otter", "owl", "paddle", "palm",
  "panther", "paper", "pebble", "pelican", "pepper", "petal", "phoenix", "pillar",
  "pine", "planet", "plover", "plum", "pocket", "poplar", "prairie", "prism",
  "pumpkin", "quartz", "quail", "quest", "quill", "rabbit", "radar", "rain",
  "raven", "redwood", "reef", "ridge", "ripple", "river", "robin", "rocket",
  "rowan", "ruby", "saffron", "sage", "sailor", "salmon", "sand", "sapphire",
  "scarlet", "sequoia", "shadow", "shell", "shingle", "sierra", "silver", "slate",
  "snow", "solar", "sorrel", "sparrow", "spruce", "star", "stone", "stream",
  "summit", "sun", "swallow", "sycamore", "tamarind", "temple", "thistle", "thrush",
  "thunder", "thyme", "tiger", "timber", "topaz", "torch", "trail", "trillium",
  "tulip", "tundra", "turtle", "umber", "valley", "velvet", "verbena", "violet",
  "walnut", "waterfall", "wave", "wheat", "willow", "wind", "winter", "wren",
  "yarrow", "zenith", "zephyr", "zinnia",
];

function cryptoRandomIndex(max: number): number {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  return arr[0] % max;
}

export interface PassphraseOptions {
  words: number;
  separator: string;
  capitalize: boolean;
  includeNumber: boolean;
}

export function generatePassphrase(
  options: PassphraseOptions,
  randomIndex: (max: number) => number = cryptoRandomIndex
): string {
  const count = Math.max(3, Math.min(12, Math.floor(options.words)));
  const picked: string[] = [];
  for (let i = 0; i < count; i += 1) {
    let word = PASSPHRASE_WORDS[randomIndex(PASSPHRASE_WORDS.length)];
    if (options.capitalize) {
      word = word[0].toUpperCase() + word.slice(1);
    }
    picked.push(word);
  }
  if (options.includeNumber) {
    const num = randomIndex(90) + 10;
    const slot = randomIndex(picked.length);
    picked[slot] = `${picked[slot]}${num}`;
  }
  return picked.join(options.separator);
}

export function generateRandomPins(
  options: { length: number; count: number; avoidRepeats?: boolean },
  randomIndex: (max: number) => number = cryptoRandomIndex
): string[] {
  const length = Math.max(3, Math.min(16, Math.floor(options.length)));
  const count = Math.max(1, Math.min(50, Math.floor(options.count)));
  const pins: string[] = [];

  for (let i = 0; i < count; i += 1) {
    let pin = "";
    for (let d = 0; d < length; d += 1) {
      let digit = String(randomIndex(10));
      if (options.avoidRepeats && d > 0) {
        let guard = 0;
        while (digit === pin[d - 1] && guard < 12) {
          digit = String(randomIndex(10));
          guard += 1;
        }
      }
      pin += digit;
    }
    pins.push(pin);
  }
  return pins;
}

export type HmacAlgorithm = "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512";

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateHmac(
  message: string,
  secret: string,
  algorithm: HmacAlgorithm = "SHA-256"
): Promise<{ hex: string; base64: string }> {
  if (!secret) throw new Error("Enter a secret key to compute the HMAC.");
  const encoder = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: algorithm },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message)
  );
  const bytes = new Uint8Array(sig);
  return {
    hex: bytesToHex(bytes),
    base64: bytesToBase64(bytes),
  };
}

export async function hashBcrypt(input: string, rounds = 10): Promise<string> {
  if (!input) throw new Error("Enter text or a password to hash.");
  const safeRounds = Math.max(4, Math.min(14, Math.floor(rounds)));
  return bcrypt.hash(input, safeRounds);
}

export async function verifyBcrypt(input: string, hash: string): Promise<boolean> {
  if (!input || !hash.trim()) {
    throw new Error("Enter both plaintext and a bcrypt hash to verify.");
  }
  return bcrypt.compare(input, hash.trim());
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: 100_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function aesEncryptText(
  plaintext: string,
  passphrase: string
): Promise<string> {
  if (!plaintext) throw new Error("Enter text to encrypt.");
  if (!passphrase) throw new Error("Enter a passphrase.");
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encrypted = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plaintext)
  );
  return [
    "aes256gcm",
    bytesToBase64(salt),
    bytesToBase64(iv),
    bytesToBase64(new Uint8Array(encrypted)),
  ].join(":");
}

export async function aesDecryptText(
  payload: string,
  passphrase: string
): Promise<string> {
  if (!payload.trim()) throw new Error("Paste an encrypted payload.");
  if (!passphrase) throw new Error("Enter the passphrase.");
  const parts = payload.trim().split(":");
  if (parts.length !== 4 || parts[0] !== "aes256gcm") {
    throw new Error("Invalid encrypted payload format.");
  }
  try {
    const salt = base64ToBytes(parts[1]);
    const iv = base64ToBytes(parts[2]);
    const ciphertext = base64ToBytes(parts[3]);
    const key = await deriveAesKey(passphrase, salt);
    const decrypted = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    throw new Error("Decryption failed. Check your passphrase or encrypted text.");
  }
}

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Decode(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, "");
  if (!cleaned) throw new Error("Enter a Base32 secret key.");
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character "${ch}".`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

export async function generateTotp(
  secretBase32: string,
  timestampMs: number = Date.now(),
  periodSeconds = 30,
  digits = 6
): Promise<{ code: string; remainingSeconds: number; periodSeconds: number }> {
  const secretBytes = base32Decode(secretBase32);
  const safePeriod = Math.max(10, Math.min(120, Math.floor(periodSeconds)));
  const safeDigits = Math.max(6, Math.min(8, Math.floor(digits)));
  const epochSeconds = Math.floor(timestampMs / 1000);
  const counter = Math.floor(epochSeconds / safePeriod);
  const remainingSeconds = safePeriod - (epochSeconds % safePeriod);

  const counterBytes = new Uint8Array(8);
  let temp = counter;
  for (let i = 7; i >= 0; i -= 1) {
    counterBytes[i] = temp & 0xff;
    temp = Math.floor(temp / 256);
  }

  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    secretBytes as BufferSource,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const hmac = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, counterBytes)
  );
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const mod = 10 ** safeDigits;
  const code = String(binary % mod).padStart(safeDigits, "0");

  return { code, remainingSeconds, periodSeconds: safePeriod };
}
