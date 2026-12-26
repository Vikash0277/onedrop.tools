/* ============================================================================
 * Security Phase 3 engine — pure logic and Web Crypto helpers.
 * Nothing in this file performs network requests; all processing is local.
 * ========================================================================== */

/* 1. Shared byte / base64 / hex helpers ------------------------------------ */

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const BASE64_LOOKUP: Record<string, number> = {};
for (let i = 0; i < BASE64_ALPHABET.length; i += 1) {
  BASE64_LOOKUP[BASE64_ALPHABET[i]] = i;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(value: string): Uint8Array {
  const cleaned = value.replace(/[\s:]/g, "");
  if (cleaned.length === 0) return new Uint8Array();
  if (cleaned.length % 2 !== 0) throw new Error("Hex input must have an even number of digits.");
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) throw new Error("Hex input contains non-hex characters.");
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_ALPHABET[(triplet >> 18) & 63];
    out += BASE64_ALPHABET[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? BASE64_ALPHABET[(triplet >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? BASE64_ALPHABET[triplet & 63] : "=";
  }
  return out;
}

export function base64ToBytes(value: string): Uint8Array {
  const cleaned = value.replace(/\s+/g, "");
  if (cleaned.length === 0) return new Uint8Array();
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    throw new Error("Invalid base64 input.");
  }
  const unpadded = cleaned.replace(/=+$/, "");
  if (cleaned.length % 4 === 1 || unpadded.length % 4 === 1) {
    throw new Error("Invalid base64 length.");
  }
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of unpadded) {
    const val = BASE64_LOOKUP[ch];
    if (val === undefined) throw new Error("Invalid base64 input.");
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlToBytes(value: string): Uint8Array {
  const cleaned = value.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9_-]*$/.test(cleaned)) {
    throw new Error("Invalid base64url input.");
  }
  const padded = cleaned.replace(/-/g, "+").replace(/_/g, "/");
  const withPadding = padded + "=".repeat((4 - (padded.length % 4)) % 4);
  return base64ToBytes(withPadding);
}

export function encodeBase64UrlText(value: string): string {
  return bytesToBase64Url(new TextEncoder().encode(value));
}

export function decodeBase64UrlText(value: string): string {
  return new TextDecoder().decode(base64UrlToBytes(value));
}

function getSubtle(): SubtleCrypto {
  if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.subtle) {
    throw new Error(
      "This browser does not provide the Web Crypto API. Use HTTPS or localhost."
    );
  }
  return globalThis.crypto.subtle;
}

function randomBytes(length: number): Uint8Array {
  if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.getRandomValues) {
    throw new Error("Secure random generation is unavailable in this browser.");
  }
  if (!Number.isInteger(length) || length < 1 || length > 4096) {
    throw new Error("Random byte length must be between 1 and 4096.");
  }
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

function bytesToAscii(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += String.fromCharCode(byte);
  return out;
}

/* 2. Hash generators: SHA-1, SHA-384, SHA-512 ------------------------------ */

export type ExtendedHashAlgorithm = "SHA-1" | "SHA-384" | "SHA-512";

export async function hashTextExtended(
  input: string,
  algorithm: ExtendedHashAlgorithm
): Promise<{ hex: string; base64: string }> {
  const digest = await getSubtle().digest(
    algorithm,
    new TextEncoder().encode(input)
  );
  const bytes = new Uint8Array(digest);
  return { hex: bytesToHex(bytes), base64: bytesToBase64(bytes) };
}

/* 3. CRC32 ----------------------------------------------------------------- */

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32Bytes(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function crc32Text(text: string): string {
  return crc32Bytes(new TextEncoder().encode(text)).toString(16).padStart(8, "0");
}

export function formatCrc32(bytes: Uint8Array): string {
  const value = crc32Bytes(bytes);
  return `CRC32: ${value.toString(16).padStart(8, "0")}\nDecimal: ${value}`;
}

/* 4. Hash identifier ------------------------------------------------------- */

export interface HashCandidate {
  name: string;
  confidence: "high" | "medium" | "low";
  note: string;
}

export interface HashIdentification {
  normalized: string;
  format: "bcrypt" | "crypt" | "hex" | "base64" | "unknown";
  candidates: HashCandidate[];
}

const HASH_LENGTH_CANDIDATES: Record<number, HashCandidate[]> = {
  16: [
    { name: "MySQL323", confidence: "low", note: "Legacy MySQL password hash." },
    { name: "CRC-64", confidence: "low", note: "64-bit checksum." },
  ],
  32: [
    { name: "MD5", confidence: "high", note: "128-bit hash — very common for checksums and legacy passwords." },
    { name: "NTLM", confidence: "medium", note: "Windows password hash; same length as MD5." },
    { name: "MD4", confidence: "medium", note: "Legacy 128-bit hash used by older Windows systems." },
    { name: "LM", confidence: "low", note: "Legacy Windows LAN Manager hash." },
  ],
  40: [
    { name: "SHA-1", confidence: "high", note: "160-bit hash used in Git, legacy certificates and signatures." },
    { name: "RIPEMD-160", confidence: "medium", note: "160-bit hash used in Bitcoin addresses." },
  ],
  56: [
    { name: "SHA-224", confidence: "high", note: "224-bit member of the SHA-2 family." },
    { name: "SHA3-224", confidence: "medium", note: "224-bit member of the SHA-3 family." },
  ],
  64: [
    { name: "SHA-256", confidence: "high", note: "256-bit hash used widely for integrity and signatures." },
    { name: "SHA3-256", confidence: "medium", note: "256-bit Keccak-based hash." },
    { name: "BLAKE2s-256", confidence: "medium", note: "Fast 256-bit hash." },
    { name: "RIPEMD-256", confidence: "low", note: "256-bit RIPEMD variant." },
  ],
  96: [
    { name: "SHA-384", confidence: "high", note: "384-bit member of the SHA-2 family." },
    { name: "SHA3-384", confidence: "medium", note: "384-bit member of the SHA-3 family." },
  ],
  128: [
    { name: "SHA-512", confidence: "high", note: "512-bit member of the SHA-2 family." },
    { name: "SHA3-512", confidence: "medium", note: "512-bit Keccak-based hash." },
    { name: "BLAKE2b-512", confidence: "medium", note: "Fast 512-bit hash." },
    { name: "Whirlpool", confidence: "low", note: "512-bit AES-based hash." },
  ],
};

export function identifyHash(input: string): HashIdentification {
  const normalized = input.trim();
  if (!normalized) {
    return { normalized, format: "unknown", candidates: [] };
  }

  if (/^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(normalized)) {
    return {
      normalized,
      format: "bcrypt",
      candidates: [
        { name: "Bcrypt", confidence: "high", note: "Adaptive password hash with a cost factor; the number after $2x$ is the work factor." },
      ],
    };
  }
  if (/^\$argon2(id|i|d)\$/.test(normalized)) {
    return {
      normalized,
      format: "crypt",
      candidates: [
        { name: "Argon2", confidence: "high", note: "Memory-hard modern password hashing format." },
      ],
    };
  }
  if (/^\$1\$[./A-Za-z0-9]{0,8}\$[./A-Za-z0-9]{22}$/.test(normalized)) {
    return {
      normalized,
      format: "crypt",
      candidates: [
        { name: "MD5-crypt", confidence: "high", note: "Unix crypt format based on MD5 ($1$)." },
      ],
    };
  }
  if (/^\$5\$/.test(normalized)) {
    return {
      normalized,
      format: "crypt",
      candidates: [
        { name: "SHA-256 crypt", confidence: "high", note: "Unix crypt format based on SHA-256 ($5$)." },
      ],
    };
  }
  if (/^\$6\$/.test(normalized)) {
    return {
      normalized,
      format: "crypt",
      candidates: [
        { name: "SHA-512 crypt", confidence: "high", note: "Unix crypt format based on SHA-512 ($6$)." },
      ],
    };
  }
  if (/^\$pbkdf2-(sha1|sha224|sha256|sha384|sha512)\$/i.test(normalized)) {
    return {
      normalized,
      format: "crypt",
      candidates: [
        { name: "PBKDF2 crypt", confidence: "high", note: "Modular crypt format that stores the PBKDF2 parameters." },
      ],
    };
  }
  if (/^\$scrypt\$/.test(normalized)) {
    return {
      normalized,
      format: "crypt",
      candidates: [
        { name: "scrypt", confidence: "high", note: "Memory-hard password hashing format prefixed with $scrypt$." },
      ],
    };
  }

  const compact = normalized.replace(/\s+/g, "");
  if (/^[0-9a-fA-F]+$/.test(compact) && compact.length % 2 === 0) {
    const candidates = HASH_LENGTH_CANDIDATES[compact.length] ?? [];
    return {
      normalized: compact.toLowerCase(),
      format: "hex",
      candidates,
    };
  }

  if (/^[A-Za-z0-9+/]+={0,2}$/.test(compact) && compact.length % 4 === 0) {
    try {
      const bytes = base64ToBytes(compact);
      const base64Candidates: Record<number, HashCandidate[]> = {
        16: [{ name: "MD5 (Base64)", confidence: "medium", note: "16 raw bytes encoded as Base64." }],
        20: [{ name: "SHA-1 (Base64)", confidence: "medium", note: "20 raw bytes encoded as Base64." }],
        28: [{ name: "SHA-224 (Base64)", confidence: "medium", note: "28 raw bytes encoded as Base64." }],
        32: [
          { name: "SHA-256 (Base64)", confidence: "high", note: "32 raw bytes encoded as Base64." },
          { name: "SHA3-256 (Base64)", confidence: "medium", note: "32 raw bytes encoded as Base64." },
        ],
        48: [{ name: "SHA-384 (Base64)", confidence: "medium", note: "48 raw bytes encoded as Base64." }],
        64: [
          { name: "SHA-512 (Base64)", confidence: "high", note: "64 raw bytes encoded as Base64." },
          { name: "SHA3-512 (Base64)", confidence: "medium", note: "64 raw bytes encoded as Base64." },
        ],
      };
      const candidates = base64Candidates[bytes.length] ?? [];
      if (candidates.length > 0) {
        return { normalized: compact, format: "base64", candidates };
      }
    } catch {
      /* fall through to unknown */
    }
  }

  return { normalized, format: "unknown", candidates: [] };
}

/* 5. Password entropy ------------------------------------------------------ */

export interface PasswordEntropyResult {
  length: number;
  poolSize: number;
  bits: number;
  rating: "Very weak" | "Weak" | "Fair" | "Strong" | "Very strong";
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasDigits: boolean;
  hasSymbols: boolean;
  offlineCrackTime: string;
  onlineCrackTime: string;
}

function formatCrackTime(bits: number, guessesPerSecond: number): string {
  if (bits <= 0) return "instantly";
  const log10Seconds =
    (bits - 1) * Math.log10(2) - Math.log10(guessesPerSecond);
  if (log10Seconds > 15) return "over a billion years";
  if (log10Seconds < -3) return "less than a millisecond";
  const seconds = 10 ** log10Seconds;
  if (seconds < 1) return "less than a second";
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 31557600) return `${Math.round(seconds / 86400)} days`;
  const years = seconds / 31557600;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1_000_000) return `${Math.round(years / 1000)} thousand years`;
  if (years < 1_000_000_000) return `${Math.round(years / 1_000_000)} million years`;
  return `${Math.round(years / 1_000_000_000)} billion years`;
}

export function calculatePasswordEntropy(password: string): PasswordEntropyResult {
  if (!password) {
    return {
      length: 0,
      poolSize: 0,
      bits: 0,
      rating: "Very weak",
      hasLowercase: false,
      hasUppercase: false,
      hasDigits: false,
      hasSymbols: false,
      offlineCrackTime: "instantly",
      onlineCrackTime: "instantly",
    };
  }
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasDigits = /[0-9]/.test(password);
  const hasSymbols = /[^A-Za-z0-9]/.test(password);
  const hasNonAscii = /[^\x00-\x7f]/.test(password);
  let poolSize = 0;
  if (hasLowercase) poolSize += 26;
  if (hasUppercase) poolSize += 26;
  if (hasDigits) poolSize += 10;
  if (hasSymbols) poolSize += 33;
  if (hasNonAscii) poolSize += 100;
  const bits = password.length * Math.log2(Math.max(poolSize, 2));
  let rating: PasswordEntropyResult["rating"];
  if (bits < 28) rating = "Very weak";
  else if (bits < 36) rating = "Weak";
  else if (bits < 60) rating = "Fair";
  else if (bits < 80) rating = "Strong";
  else rating = "Very strong";

  return {
    length: password.length,
    poolSize,
    bits,
    rating,
    hasLowercase,
    hasUppercase,
    hasDigits,
    hasSymbols,
    offlineCrackTime: formatCrackTime(bits, 1e10),
    onlineCrackTime: formatCrackTime(bits, 100),
  };
}

/* 6. PBKDF2 key derivation ------------------------------------------------- */

export type Pbkdf2Hash = "SHA-1" | "SHA-256" | "SHA-512";

export interface Pbkdf2Options {
  password: string;
  salt: string;
  iterations: number;
  hash: Pbkdf2Hash;
  keyLengthBytes: number;
  saltEncoding?: "utf8" | "hex";
}

export async function derivePbkdf2Key(
  options: Pbkdf2Options
): Promise<{ hex: string; base64: string; keyLengthBytes: number }> {
  const { password, salt, iterations, hash, keyLengthBytes } = options;
  if (!password) throw new Error("Enter a password or passphrase.");
  if (!salt) throw new Error("Enter a salt value.");
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 5_000_000) {
    throw new Error("Iterations must be a whole number between 1 and 5,000,000.");
  }
  if (!Number.isInteger(keyLengthBytes) || keyLengthBytes < 1 || keyLengthBytes > 128) {
    throw new Error("Key length must be between 1 and 128 bytes.");
  }
  if (hash !== "SHA-1" && hash !== "SHA-256" && hash !== "SHA-512") {
    throw new Error("Unsupported PBKDF2 hash. Choose SHA-1, SHA-256 or SHA-512.");
  }
  const encoder = new TextEncoder();
  const saltBytes =
    options.saltEncoding === "hex"
      ? hexToBytes(salt)
      : encoder.encode(salt);
  if (saltBytes.length === 0) throw new Error("Salt must not be empty.");
  const baseKey = await getSubtle().importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await getSubtle().deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes as BufferSource,
      iterations,
      hash,
    },
    baseKey,
    keyLengthBytes * 8
  );
  const bytes = new Uint8Array(bits);
  return {
    hex: bytesToHex(bytes),
    base64: bytesToBase64(bytes),
    keyLengthBytes,
  };
}

/* 7. JSON Web Tokens ------------------------------------------------------- */

export type JwtAlgorithm = "HS256" | "HS384" | "HS512";

const JWT_HASH: Record<JwtAlgorithm, "SHA-256" | "SHA-384" | "SHA-512"> = {
  HS256: "SHA-256",
  HS384: "SHA-384",
  HS512: "SHA-512",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: unknown;
  headerJson: string;
  payloadJson: string;
  signature: string;
  signingInput: string;
}

export function decodeJwt(token: string): DecodedJwt {
  const trimmed = token.trim();
  if (!trimmed) throw new Error("Paste a JWT to inspect or verify.");
  const parts = trimmed.split(".");
  if (parts.length !== 3) {
    throw new Error("A JWT must have three dot-separated parts: header.payload.signature.");
  }
  let header: unknown;
  let payload: unknown;
  try {
    const headerText = decodeBase64UrlText(parts[0]);
    header = JSON.parse(headerText);
  } catch {
    throw new Error("Could not decode the JWT header. Check the token text.");
  }
  if (!isRecord(header)) throw new Error("JWT header must be a JSON object.");
  try {
    const payloadText = decodeBase64UrlText(parts[1]);
    payload = JSON.parse(payloadText);
  } catch {
    throw new Error("Could not decode the JWT payload. Check the token text.");
  }
  return {
    header,
    payload,
    headerJson: JSON.stringify(header, null, 2),
    payloadJson: JSON.stringify(payload, null, 2),
    signature: parts[2],
    signingInput: `${parts[0]}.${parts[1]}`,
  };
}

export interface EncodeJwtInput {
  headerJson?: string;
  payloadJson: string;
  secret: string;
  algorithm: JwtAlgorithm;
}

export interface EncodedJwt {
  token: string;
  header: Record<string, unknown>;
  payload: unknown;
  signingInput: string;
  signature: string;
}

export async function encodeJwt(input: EncodeJwtInput): Promise<EncodedJwt> {
  const { payloadJson, secret, algorithm } = input;
  if (!secret) throw new Error("Enter a secret key to sign the JWT.");
  if (!(algorithm in JWT_HASH)) {
    throw new Error("Unsupported JWT algorithm. Choose HS256, HS384 or HS512.");
  }
  if (!payloadJson.trim()) throw new Error("Enter a JSON payload.");
  let header: unknown = { alg: algorithm, typ: "JWT" };
  if (input.headerJson?.trim()) {
    try {
      header = JSON.parse(input.headerJson);
    } catch {
      throw new Error("JWT header is not valid JSON.");
    }
  }
  if (!isRecord(header)) throw new Error("JWT header must be a JSON object.");
  const cleanHeader: Record<string, unknown> = {
    ...header,
    alg: algorithm,
    typ: typeof header.typ === "string" && header.typ ? header.typ : "JWT",
  };
  let payload: unknown;
  try {
    payload = JSON.parse(payloadJson);
  } catch {
    throw new Error("JWT payload is not valid JSON.");
  }
  const headerPart = encodeBase64UrlText(JSON.stringify(cleanHeader));
  const payloadPart = encodeBase64UrlText(JSON.stringify(payload));
  const signingInput = `${headerPart}.${payloadPart}`;
  const key = await getSubtle().importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: JWT_HASH[algorithm] },
    false,
    ["sign"]
  );
  const signatureBytes = new Uint8Array(
    await getSubtle().sign("HMAC", key, new TextEncoder().encode(signingInput))
  );
  const signature = bytesToBase64Url(signatureBytes);
  return {
    token: `${signingInput}.${signature}`,
    header: cleanHeader,
    payload,
    signingInput,
    signature,
  };
}

export interface VerifyJwtResult {
  valid: boolean;
  signatureValid: boolean;
  expired: boolean;
  notYetValid: boolean;
  algorithm: string;
  header: Record<string, unknown>;
  payload: unknown;
  expiresAt: string | null;
  issuedAt: string | null;
  notBefore: string | null;
  reasons: string[];
}

function numericDateClaim(payload: unknown, key: string): number | null {
  if (!isRecord(payload)) return null;
  const value = payload[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function verifyJwt(
  token: string,
  secret: string,
  expectedAlgorithm?: JwtAlgorithm,
  nowMs: number = Date.now()
): Promise<VerifyJwtResult> {
  if (!secret) throw new Error("Enter the secret key used to sign the JWT.");
  const decoded = decodeJwt(token);
  const alg = typeof decoded.header.alg === "string" ? decoded.header.alg : "";
  if (alg !== "HS256" && alg !== "HS384" && alg !== "HS512") {
    throw new Error(
      `Unsupported JWT algorithm "${alg || "(missing)"}". This verifier supports HS256, HS384 and HS512.`
    );
  }
  if (expectedAlgorithm && expectedAlgorithm !== alg) {
    throw new Error(
      `This token uses ${alg}, but ${expectedAlgorithm} is selected. Choose ${alg} to verify it.`
    );
  }
  const key = await getSubtle().importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: JWT_HASH[alg] },
    false,
    ["verify"]
  );
  let signatureValid = false;
  try {
    const signatureBytes = base64UrlToBytes(decoded.signature);
    signatureValid = await getSubtle().verify(
      "HMAC",
      key,
      signatureBytes as BufferSource,
      new TextEncoder().encode(decoded.signingInput)
    );
  } catch {
    signatureValid = false;
  }
  const nowSeconds = Math.floor(nowMs / 1000);
  const exp = numericDateClaim(decoded.payload, "exp");
  const nbf = numericDateClaim(decoded.payload, "nbf");
  const iat = numericDateClaim(decoded.payload, "iat");
  const expired = exp !== null && nowSeconds >= exp;
  const notYetValid = nbf !== null && nowSeconds < nbf;
  const reasons: string[] = [];
  if (!signatureValid) reasons.push("Signature does not match this secret.");
  if (expired) reasons.push("Token has expired (exp claim is in the past).");
  if (notYetValid) reasons.push("Token is not valid yet (nbf claim is in the future).");
  return {
    valid: signatureValid && !expired && !notYetValid,
    signatureValid,
    expired,
    notYetValid,
    algorithm: alg,
    header: decoded.header,
    payload: decoded.payload,
    expiresAt: exp !== null ? new Date(exp * 1000).toISOString() : null,
    issuedAt: iat !== null ? new Date(iat * 1000).toISOString() : null,
    notBefore: nbf !== null ? new Date(nbf * 1000).toISOString() : null,
    reasons,
  };
}

/* 8. Secret and API key generators ---------------------------------------- */

export type SecretFormat = "base64url" | "hex" | "base64";

export function generateJwtSecret(options?: {
  bytes?: number;
  format?: SecretFormat;
}): { value: string; bytes: number; bits: number } {
  const bytesLength = options?.bytes ?? 32;
  if (!Number.isInteger(bytesLength) || bytesLength < 16 || bytesLength > 128) {
    throw new Error("Secret length must be between 16 and 128 bytes.");
  }
  const bytes = randomBytes(bytesLength);
  const format = options?.format ?? "base64url";
  let value: string;
  if (format === "hex") value = bytesToHex(bytes);
  else if (format === "base64") value = bytesToBase64(bytes);
  else value = bytesToBase64Url(bytes);
  return { value, bytes: bytesLength, bits: bytesLength * 8 };
}

export function normalizeApiKeyPrefix(prefix: string): string {
  const trimmed = prefix.trim();
  if (!trimmed) return "";
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,15}$/.test(trimmed)) {
    throw new Error(
      "Prefix must start with a letter and contain up to 16 letters, numbers, hyphens or underscores."
    );
  }
  return trimmed;
}

export function generateApiKey(options?: {
  prefix?: string;
  bytes?: number;
  format?: "base64url" | "hex";
}): { value: string; prefix: string; randomPart: string; bits: number } {
  const prefix = normalizeApiKeyPrefix(options?.prefix ?? "");
  const bytesLength = options?.bytes ?? 24;
  if (!Number.isInteger(bytesLength) || bytesLength < 16 || bytesLength > 64) {
    throw new Error("API key length must be between 16 and 64 random bytes.");
  }
  const format = options?.format ?? "base64url";
  const randomPart =
    format === "hex" ? bytesToHex(randomBytes(bytesLength)) : bytesToBase64Url(randomBytes(bytesLength));
  return {
    value: prefix ? `${prefix}_${randomPart}` : randomPart,
    prefix,
    randomPart,
    bits: bytesLength * 8,
  };
}

/* 9. PEM / DER conversions ------------------------------------------------- */

const PEM_PATTERN = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/;

export interface PemBlock {
  label: string;
  bytes: Uint8Array;
}

export function parsePemBlock(input: string): PemBlock {
  const match = PEM_PATTERN.exec(input);
  if (!match) {
    throw new Error(
      "No PEM block found. Paste text containing -----BEGIN ...----- lines."
    );
  }
  const label = match[1].trim();
  const body = match[2].replace(/\s+/g, "");
  if (!body) throw new Error("The PEM block does not contain any base64 data.");
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(body);
  } catch {
    throw new Error("The PEM block contains invalid base64 data.");
  }
  if (bytes.length === 0) throw new Error("The PEM block decoded to zero bytes.");
  return { label, bytes };
}

export interface PemToDerResult {
  label: string;
  bytes: Uint8Array;
  base64: string;
  hex: string;
}

export function pemToDer(input: string): PemToDerResult {
  const block = parsePemBlock(input);
  return {
    label: block.label,
    bytes: block.bytes,
    base64: bytesToBase64(block.bytes),
    hex: bytesToHex(block.bytes),
  };
}

export function derToPem(
  input: string,
  options?: { label?: string; format?: "base64" | "hex" }
): string {
  const label = (options?.label ?? "CERTIFICATE").trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9 ]{0,39}$/.test(label)) {
    throw new Error("PEM label must use uppercase letters, digits and spaces.");
  }
  const format = options?.format ?? "base64";
  const bytes = format === "hex" ? hexToBytes(input) : base64ToBytes(input);
  if (bytes.length === 0) throw new Error("Enter DER data as base64 or hex.");
  return wrapPem(label, bytes);
}

export function wrapPem(label: string, bytes: Uint8Array): string {
  const b64 = bytesToBase64(bytes);
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 64) {
    lines.push(b64.slice(i, i + 64));
  }
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
}

/* 10. RSA keys and encryption --------------------------------------------- */

function bytesToPemBytes(pem: string, label: string): Uint8Array {
  const block = parsePemBlock(pem);
  if (block.label !== label) {
    throw new Error(`Expected a "${label}" PEM block, found "${block.label}".`);
  }
  return block.bytes;
}

export async function generateRsaKeyPair(
  modulusLength: 2048 | 3072 | 4096 = 2048
): Promise<{ publicKeyPem: string; privateKeyPem: string; modulusLength: number }> {
  if (modulusLength !== 2048 && modulusLength !== 3072 && modulusLength !== 4096) {
    throw new Error("RSA key size must be 2048, 3072 or 4096 bits.");
  }
  const subtle = getSubtle();
  const pair = await subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"]
  );
  const publicDer = new Uint8Array(await subtle.exportKey("spki", pair.publicKey));
  const privateDer = new Uint8Array(await subtle.exportKey("pkcs8", pair.privateKey));
  return {
    publicKeyPem: wrapPem("PUBLIC KEY", publicDer),
    privateKeyPem: wrapPem("PRIVATE KEY", privateDer),
    modulusLength,
  };
}

export async function rsaEncryptText(
  plainText: string,
  publicKeyPem: string
): Promise<string> {
  if (!plainText) throw new Error("Enter text to encrypt.");
  const der = bytesToPemBytes(publicKeyPem, "PUBLIC KEY");
  const subtle = getSubtle();
  let key: CryptoKey;
  try {
    key = await subtle.importKey(
      "spki",
      der as BufferSource,
      { name: "RSA-OAEP", hash: "SHA-256" },
      false,
      ["encrypt"]
    );
  } catch {
    throw new Error("Could not read the public key. Use an SPKI PEM key (BEGIN PUBLIC KEY).");
  }
  const data = new TextEncoder().encode(plainText);
  const algorithm = key.algorithm as RsaHashedKeyAlgorithm;
  const maxBytes = algorithm.modulusLength / 8 - 2 * 32 - 2;
  if (data.length > maxBytes) {
    throw new Error(
      `Text is too long for RSA-OAEP with this key (${data.length} bytes; maximum ${maxBytes} bytes). Encrypt short secrets or use AES for longer text.`
    );
  }
  try {
    const encrypted = await subtle.encrypt({ name: "RSA-OAEP" }, key, data as BufferSource);
    return bytesToBase64(new Uint8Array(encrypted));
  } catch {
    throw new Error("RSA encryption failed. Check that the public key is valid.");
  }
}

export async function rsaDecryptText(
  ciphertextBase64: string,
  privateKeyPem: string
): Promise<string> {
  if (!ciphertextBase64.trim()) throw new Error("Paste base64 ciphertext to decrypt.");
  const der = bytesToPemBytes(privateKeyPem, "PRIVATE KEY");
  const ciphertext = base64ToBytes(ciphertextBase64);
  if (ciphertext.length === 0) throw new Error("Ciphertext must not be empty.");
  const subtle = getSubtle();
  let key: CryptoKey;
  try {
    key = await subtle.importKey(
      "pkcs8",
      der as BufferSource,
      { name: "RSA-OAEP", hash: "SHA-256" },
      false,
      ["decrypt"]
    );
  } catch {
    throw new Error("Could not read the private key. Use a PKCS#8 PEM key (BEGIN PRIVATE KEY).");
  }
  try {
    const decrypted = await subtle.decrypt({ name: "RSA-OAEP" }, key, ciphertext as BufferSource);
    return new TextDecoder().decode(decrypted);
  } catch {
    throw new Error(
      "RSA decryption failed. Check that the private key matches the public key and the ciphertext is complete."
    );
  }
}

/* 11. IPv4 / IPv6 parsing and subnet calculator --------------------------- */

export function parseIpv4Address(value: string): number {
  const trimmed = value.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 4) {
    throw new Error("Enter a valid IPv4 address such as 192.168.1.10.");
  }
  let result = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      throw new Error(`"${part}" is not a valid IPv4 octet.`);
    }
    const octet = Number(part);
    if (octet > 255) {
      throw new Error("Each IPv4 octet must be between 0 and 255.");
    }
    result = ((result << 8) | octet) >>> 0;
  }
  return result >>> 0;
}

export function formatIpv4Address(value: number): string {
  const n = value >>> 0;
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

export interface SubnetResult {
  ip: string;
  prefix: number;
  mask: string;
  wildcard: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
}

export function calculateSubnet(input: string, defaultPrefix = 24): SubnetResult {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Enter an IPv4 address, for example 192.168.1.10/24.");
  const slashParts = trimmed.split("/");
  if (slashParts.length > 2) throw new Error("Enter an IPv4 address with a single /prefix.");
  const ipPart = slashParts[0].trim();
  let prefix: number;
  if (slashParts.length === 2) {
    const prefixText = slashParts[1].trim();
    if (!/^\d{1,2}$/.test(prefixText)) {
      throw new Error("CIDR prefix must be a whole number between 0 and 32.");
    }
    prefix = Number(prefixText);
  } else {
    prefix = defaultPrefix;
  }
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error("CIDR prefix must be a whole number between 0 and 32.");
  }
  const ipInt = parseIpv4Address(ipPart);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const totalAddresses = 2 ** (32 - prefix);
  const usableHosts =
    prefix === 32 ? 1 : prefix === 31 ? 2 : totalAddresses - 2;
  const firstHostInt = prefix >= 31 ? network : (network + 1) >>> 0;
  const lastHostInt = prefix >= 30 ? broadcast : (broadcast - 1) >>> 0;
  return {
    ip: formatIpv4Address(ipInt),
    prefix,
    mask: formatIpv4Address(mask),
    wildcard: formatIpv4Address(wildcard),
    network: formatIpv4Address(network),
    broadcast: formatIpv4Address(broadcast),
    firstHost: formatIpv4Address(firstHostInt),
    lastHost: formatIpv4Address(lastHostInt),
    totalAddresses,
    usableHosts,
  };
}

export function formatSubnetReport(result: SubnetResult): string {
  return [
    `IP address: ${result.ip}`,
    `Prefix: /${result.prefix}`,
    `Subnet mask: ${result.mask}`,
    `Wildcard mask: ${result.wildcard}`,
    `Network address: ${result.network}`,
    `Broadcast address: ${result.broadcast}`,
    `First usable host: ${result.firstHost}`,
    `Last usable host: ${result.lastHost}`,
    `Total addresses: ${result.totalAddresses}`,
    `Usable hosts: ${result.usableHosts}`,
  ].join("\n");
}

export function parseIpv6(address: string): number[] {
  const input = address.trim().toLowerCase();
  if (!input) throw new Error("Enter an IPv6 address.");
  if (input.includes("%")) throw new Error("Zone IDs such as %eth0 are not supported.");
  let working = input;
  if (working.includes(".")) {
    const lastColon = working.lastIndexOf(":");
    if (lastColon === -1) {
      throw new Error("An embedded IPv4 address must follow IPv6 groups, such as ::ffff:192.0.2.1.");
    }
    const ipv4Part = working.slice(lastColon + 1);
    const ipv4Int = parseIpv4Address(ipv4Part);
    const high = (ipv4Int >>> 16) & 0xffff;
    const low = ipv4Int & 0xffff;
    working = `${working.slice(0, lastColon + 1)}${high.toString(16)}:${low.toString(16)}`;
  }
  if (working.includes(":::")) {
    throw new Error("Invalid IPv6 address: use at most two colons for a :: shortcut.");
  }
  const doubleColonMatches = working.match(/::/g) ?? [];
  if (doubleColonMatches.length > 1) {
    throw new Error("Invalid IPv6 address: only one :: shortcut is allowed.");
  }
  let groups: string[];
  if (doubleColonMatches.length === 1) {
    const [left, right] = working.split("::");
    const head = left ? left.split(":") : [];
    const tail = right ? right.split(":") : [];
    if ([...head, ...tail].some((group) => group === "")) {
      throw new Error("Invalid IPv6 address: an empty group appears next to a single colon.");
    }
    if (head.length + tail.length > 7) {
      throw new Error("Invalid IPv6 address: :: must replace at least one group.");
    }
    const missing = 8 - head.length - tail.length;
    groups = [...head, ...Array.from({ length: missing }, () => "0"), ...tail];
  } else {
    groups = working.split(":");
    if (groups.length !== 8) {
      throw new Error("Invalid IPv6 address: expected eight groups of up to four hex digits.");
    }
    if (groups.some((group) => group === "")) {
      throw new Error("Invalid IPv6 address: empty groups are not allowed without ::.");
    }
  }
  return groups.map((group) => {
    if (!/^[0-9a-f]{1,4}$/.test(group)) {
      throw new Error(`Invalid IPv6 group "${group}". Use 1 to 4 hexadecimal digits per group.`);
    }
    return parseInt(group, 16);
  });
}

export function expandIpv6(address: string): string {
  return parseIpv6(address)
    .map((group) => group.toString(16).padStart(4, "0"))
    .join(":");
}

function compressIpv6Groups(groups: number[]): string {
  const hex = groups.map((group) => group.toString(16));
  let bestStart = -1;
  let bestLength = 0;
  for (let i = 0; i < groups.length; ) {
    if (groups[i] === 0) {
      let j = i;
      while (j < groups.length && groups[j] === 0) j += 1;
      const length = j - i;
      if (length > bestLength) {
        bestLength = length;
        bestStart = i;
      }
      i = j;
    } else {
      i += 1;
    }
  }
  if (bestLength < 2) return hex.join(":");
  const before = hex.slice(0, bestStart).join(":");
  const after = hex.slice(bestStart + bestLength).join(":");
  return `${before}::${after}`;
}

export function compressIpv6(address: string): string {
  return compressIpv6Groups(parseIpv6(address));
}

function formatIpv6FromBytes(bytes: Uint8Array): string {
  if (bytes.length !== 16) throw new Error("An IPv6 address must contain 16 bytes.");
  const groups: number[] = [];
  for (let i = 0; i < 16; i += 2) {
    groups.push((bytes[i] << 8) | bytes[i + 1]);
  }
  return compressIpv6Groups(groups);
}

export function generateMacAddress(options?: {
  separator?: ":" | "-";
  uppercase?: boolean;
}): string {
  const bytes = randomBytes(6);
  bytes[0] = (bytes[0] & 0xfc) | 0x02;
  const separator = options?.separator ?? ":";
  const parts = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
  const joined = parts.join(separator);
  return options?.uppercase ? joined.toUpperCase() : joined;
}

/* 12. X.509 certificate decoder ------------------------------------------- */

interface DerNode {
  tag: number;
  content: Uint8Array;
  children: DerNode[];
}

function readDerNode(
  bytes: Uint8Array,
  offset: number,
  limit: number
): { node: DerNode; next: number } {
  if (offset >= limit) throw new Error("Unexpected end of DER data.");
  const tag = bytes[offset];
  if ((tag & 0x1f) === 0x1f) {
    throw new Error("High-tag-number DER encoding is not supported.");
  }
  let cursor = offset + 1;
  if (cursor >= limit) throw new Error("Truncated DER length.");
  let length = bytes[cursor];
  cursor += 1;
  if ((length & 0x80) !== 0) {
    const count = length & 0x7f;
    if (count === 0) throw new Error("Indefinite DER lengths are not supported.");
    if (count > 4) throw new Error("DER length is too large.");
    if (cursor + count > limit) throw new Error("Truncated DER length bytes.");
    length = 0;
    for (let i = 0; i < count; i += 1) {
      length = length * 256 + bytes[cursor];
      cursor += 1;
    }
  }
  const contentStart = cursor;
  const contentEnd = contentStart + length;
  if (contentEnd > limit) throw new Error("DER value extends past the end of the data.");
  const children: DerNode[] = [];
  if ((tag & 0x20) !== 0) {
    let childOffset = contentStart;
    while (childOffset < contentEnd) {
      const parsed = readDerNode(bytes, childOffset, contentEnd);
      children.push(parsed.node);
      childOffset = parsed.next;
    }
    if (childOffset !== contentEnd) throw new Error("Constructed DER content is truncated.");
  }
  return {
    node: {
      tag,
      content: bytes.subarray(contentStart, contentEnd),
      children,
    },
    next: contentEnd,
  };
}

function parseDer(bytes: Uint8Array): DerNode {
  const parsed = readDerNode(bytes, 0, bytes.length);
  if (parsed.next !== bytes.length) {
    throw new Error("Unexpected trailing bytes after the DER structure.");
  }
  return parsed.node;
}

function decodeOid(bytes: Uint8Array): string {
  if (bytes.length === 0) throw new Error("OID has no content.");
  const first = bytes[0];
  const parts: number[] =
    first < 40 ? [0, first] : first < 80 ? [1, first - 40] : [2, first - 80];
  let value = 0;
  let inArc = false;
  for (let i = 1; i < bytes.length; i += 1) {
    const byte = bytes[i];
    value = value * 128 + (byte & 0x7f);
    inArc = true;
    if ((byte & 0x80) === 0) {
      parts.push(value);
      value = 0;
      inArc = false;
    }
  }
  if (inArc) throw new Error("OID ends with an incomplete arc.");
  return parts.join(".");
}

function decodeDerString(node: DerNode): string {
  const bytes = node.content;
  if (node.tag === 0x1e) {
    let out = "";
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  }
  if (node.tag === 0x1c) {
    let out = "";
    for (let i = 0; i + 3 < bytes.length; i += 4) {
      const code =
        ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
      out += String.fromCodePoint(code);
    }
    return out;
  }
  try {
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    return bytesToAscii(bytes);
  }
}

function decodeDerTime(node: DerNode): string {
  const text = bytesToAscii(node.content);
  if (node.tag === 0x17) {
    const match = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(text);
    if (!match) throw new Error(`Unsupported UTC time value "${text}".`);
    const year = Number(match[1]);
    const fullYear = year < 50 ? 2000 + year : 1900 + year;
    return new Date(
      Date.UTC(
        fullYear,
        Number(match[2]) - 1,
        Number(match[3]),
        Number(match[4]),
        Number(match[5]),
        Number(match[6] ?? "0")
      )
    ).toISOString();
  }
  if (node.tag === 0x18) {
    const match = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(text);
    if (!match) throw new Error(`Unsupported GeneralizedTime value "${text}".`);
    return new Date(
      Date.UTC(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3]),
        Number(match[4]),
        Number(match[5]),
        Number(match[6] ?? "0")
      )
    ).toISOString();
  }
  throw new Error("Certificate time must be a UTCTime or GeneralizedTime value.");
}

function decodeSmallInteger(node: DerNode): number {
  if (node.tag !== 0x02) throw new Error("Expected a DER INTEGER.");
  let value = 0;
  for (const byte of node.content) value = value * 256 + byte;
  return value;
}

const OID_LABELS: Record<string, string> = {
  "2.5.4.3": "CN",
  "2.5.4.4": "SN",
  "2.5.4.5": "serialNumber",
  "2.5.4.6": "C",
  "2.5.4.7": "L",
  "2.5.4.8": "ST",
  "2.5.4.9": "street",
  "2.5.4.10": "O",
  "2.5.4.11": "OU",
  "2.5.4.12": "title",
  "2.5.4.17": "postalCode",
  "1.2.840.113549.1.9.1": "emailAddress",
  "0.9.2342.19200300.100.1.25": "DC",
  "0.9.2342.19200300.100.1.1": "UID",
};

function parseCertificateName(node: DerNode): {
  formatted: string;
  attributes: Array<{ oid: string; label: string; value: string }>;
} {
  if (node.tag !== 0x30) throw new Error("Certificate name must be a DER SEQUENCE.");
  const attributes: Array<{ oid: string; label: string; value: string }> = [];
  for (const rdn of node.children) {
    if (rdn.tag !== 0x31) throw new Error("Certificate name RDN must be a SET.");
    for (const atv of rdn.children) {
      if (atv.tag !== 0x30 || atv.children.length < 2) {
        throw new Error("Certificate name attribute is malformed.");
      }
      const oid = decodeOid(atv.children[0].content);
      const value = decodeDerString(atv.children[1]);
      attributes.push({ oid, label: OID_LABELS[oid] ?? oid, value });
    }
  }
  return {
    attributes,
    formatted: attributes.map((item) => `${item.label}=${item.value}`).join(", "),
  };
}

const SIGNATURE_ALGORITHM_NAMES: Record<string, string> = {
  "1.2.840.113549.1.1.1": "RSA",
  "1.2.840.113549.1.1.5": "SHA-1 with RSA",
  "1.2.840.113549.1.1.10": "RSASSA-PSS",
  "1.2.840.113549.1.1.11": "SHA-256 with RSA",
  "1.2.840.113549.1.1.12": "SHA-384 with RSA",
  "1.2.840.113549.1.1.13": "SHA-512 with RSA",
  "1.2.840.113549.1.1.14": "SHA-224 with RSA",
  "1.2.840.10045.4.3.2": "ECDSA with SHA-256",
  "1.2.840.10045.4.3.3": "ECDSA with SHA-384",
  "1.2.840.10045.4.3.4": "ECDSA with SHA-512",
  "1.2.840.10045.4.1": "ECDSA with SHA-1",
  "1.3.101.112": "Ed25519",
  "1.3.101.113": "Ed448",
};

const PUBLIC_KEY_ALGORITHM_NAMES: Record<string, string> = {
  "1.2.840.113549.1.1.1": "RSA",
  "1.2.840.10045.2.1": "EC",
  "1.3.101.112": "Ed25519",
  "1.3.101.113": "Ed448",
  "1.3.101.110": "X25519",
  "1.3.101.111": "X448",
};

const CURVE_NAMES: Record<string, string> = {
  "1.2.840.10045.3.1.7": "P-256",
  "1.3.132.0.34": "P-384",
  "1.3.132.0.35": "P-521",
  "1.3.132.0.10": "secp256k1",
};

function parseCertificateAlgorithm(node: DerNode): { oid: string; name: string } {
  if (node.tag !== 0x30 || node.children.length < 1) {
    throw new Error("AlgorithmIdentifier is malformed.");
  }
  const oid = decodeOid(node.children[0].content);
  return { oid, name: SIGNATURE_ALGORITHM_NAMES[oid] ?? `Unknown (${oid})` };
}

function bitLengthOfUnsigned(bytes: Uint8Array): number {
  let i = 0;
  while (i < bytes.length - 1 && bytes[i] === 0) i += 1;
  if (bytes.length === 0) return 0;
  const first = i < bytes.length ? bytes[i] : 0;
  let bits = 0;
  let value = first;
  while (value > 0) {
    bits += 1;
    value >>= 1;
  }
  return (bytes.length - i - 1) * 8 + bits;
}

function parsePublicKeyInfo(node: DerNode): {
  algorithm: string;
  keySize: string;
  summary: string;
} {
  if (node.tag !== 0x30 || node.children.length < 2) {
    throw new Error("SubjectPublicKeyInfo is malformed.");
  }
  const algNode = node.children[0];
  if (algNode.tag !== 0x30 || algNode.children.length < 1) {
    throw new Error("Public key algorithm identifier is malformed.");
  }
  const oid = decodeOid(algNode.children[0].content);
  const algName = PUBLIC_KEY_ALGORITHM_NAMES[oid] ?? `Unknown (${oid})`;
  const bitString = node.children[1];
  if (bitString.tag !== 0x03 || bitString.content.length < 2) {
    throw new Error("Public key bit string is malformed.");
  }
  const unused = bitString.content[0];
  if (unused !== 0) throw new Error("Public key bit string has unexpected unused bits.");
  const keyBytes = bitString.content.subarray(1);
  if (oid === "1.2.840.113549.1.1.1") {
    try {
      const rsaKey = parseDer(keyBytes);
      if (rsaKey.tag !== 0x30 || rsaKey.children.length < 2) {
        throw new Error("RSA key is not a SEQUENCE.");
      }
      const modulus = rsaKey.children[0].content;
      const bits = bitLengthOfUnsigned(modulus);
      return {
        algorithm: "RSA",
        keySize: `${bits}-bit`,
        summary: `RSA ${bits}-bit`,
      };
    } catch {
      return { algorithm: "RSA", keySize: "", summary: "RSA" };
    }
  }
  if (oid === "1.2.840.10045.2.1") {
    const curveOid =
      algNode.children.length > 1 ? decodeOid(algNode.children[1].content) : "";
    const curve = CURVE_NAMES[curveOid] ?? curveOid;
    return {
      algorithm: "EC",
      keySize: curve,
      summary: curve ? `EC ${curve}` : "EC",
    };
  }
  return { algorithm: algName, keySize: "", summary: algName };
}

function formatIpFromBytes(bytes: Uint8Array): string {
  if (bytes.length === 4) {
    return Array.from(bytes).join(".");
  }
  if (bytes.length === 16) {
    return formatIpv6FromBytes(bytes);
  }
  return bytesToHex(bytes);
}

function parseSubjectAltNames(valueBytes: Uint8Array): string[] {
  const root = parseDer(valueBytes);
  if (root.tag !== 0x30) throw new Error("SAN extension is not a SEQUENCE.");
  const names: string[] = [];
  for (const node of root.children) {
    const tagNumber = node.tag & 0x1f;
    if (tagNumber === 2) names.push(decodeDerString(node));
    else if (tagNumber === 1) names.push(decodeDerString(node));
    else if (tagNumber === 6) names.push(decodeDerString(node));
    else if (tagNumber === 7) names.push(formatIpFromBytes(node.content));
    else if (tagNumber === 8) names.push(decodeOid(node.content));
  }
  return names;
}

export interface CertificateAttribute {
  oid: string;
  label: string;
  value: string;
}

export interface CertificateInfo {
  version: number;
  serialNumber: string;
  signatureAlgorithm: string;
  signatureAlgorithmOid: string;
  issuer: string;
  issuerAttributes: CertificateAttribute[];
  subject: string;
  subjectAttributes: CertificateAttribute[];
  notBefore: string;
  notAfter: string;
  notBeforeMs: number;
  notAfterMs: number;
  publicKeyAlgorithm: string;
  publicKeySize: string;
  publicKeySummary: string;
  subjectAltNames: string[];
  isCA: boolean | null;
  selfSigned: boolean;
  signatureBytes: number;
}

function extractCertificateDer(input: string): Uint8Array {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Paste a PEM or base64 certificate to decode.");
  if (trimmed.includes("-----BEGIN")) {
    const block = parsePemBlock(trimmed);
    if (block.label !== "CERTIFICATE") {
      throw new Error(`Expected a CERTIFICATE PEM block, found "${block.label}".`);
    }
    return block.bytes;
  }
  const compact = trimmed.replace(/\s+/g, "");
  if (/^[0-9a-fA-F]+$/.test(compact) && compact.length % 2 === 0 && compact.length > 64) {
    return hexToBytes(compact);
  }
  try {
    return base64ToBytes(compact);
  } catch {
    throw new Error("Certificate must be PEM or base64-encoded DER data.");
  }
}

export function decodeCertificate(input: string): CertificateInfo {
  const der = extractCertificateDer(input);
  const root = parseDer(der);
  if (root.tag !== 0x30 || root.children.length < 3) {
    throw new Error("Certificate must be a DER SEQUENCE with three fields.");
  }
  const tbs = root.children[0];
  if (tbs.tag !== 0x30 || tbs.children.length < 6) {
    throw new Error("TBSCertificate structure is malformed.");
  }
  const signatureAlgorithm = parseCertificateAlgorithm(root.children[1]);
  if (root.children[2].tag !== 0x03 || root.children[2].content.length < 2) {
    throw new Error("Certificate signature bit string is malformed.");
  }
  const signatureBytes = root.children[2].content.length - 1;
  let index = 0;
  let version = 1;
  if (tbs.children[index].tag === 0xa0) {
    const versionWrapper = tbs.children[index];
    if (versionWrapper.children.length < 1) {
      throw new Error("Certificate version field is malformed.");
    }
    version = decodeSmallInteger(versionWrapper.children[0]) + 1;
    index += 1;
  }
  const serialNode = tbs.children[index];
  index += 1;
  if (!serialNode || serialNode.tag !== 0x02) {
    throw new Error("Certificate serial number is missing or malformed.");
  }
  const serialBytes = serialNode.content;
  let serialStart = 0;
  while (serialStart < serialBytes.length - 1 && serialBytes[serialStart] === 0) {
    serialStart += 1;
  }
  const serialNumber = bytesToHex(serialBytes.subarray(serialStart)).toUpperCase();
  const tbsSignatureAlgorithm = parseCertificateAlgorithm(tbs.children[index]);
  index += 1;
  const issuer = parseCertificateName(tbs.children[index]);
  index += 1;
  const validity = tbs.children[index];
  index += 1;
  if (!validity || validity.tag !== 0x30 || validity.children.length < 2) {
    throw new Error("Certificate validity period is malformed.");
  }
  const notBefore = decodeDerTime(validity.children[0]);
  const notAfter = decodeDerTime(validity.children[1]);
  const subject = parseCertificateName(tbs.children[index]);
  index += 1;
  const spki = tbs.children[index];
  index += 1;
  if (!spki) throw new Error("Certificate public key is missing.");
  const publicKey = parsePublicKeyInfo(spki);

  let subjectAltNames: string[] = [];
  let isCA: boolean | null = null;
  for (; index < tbs.children.length; index += 1) {
    const node = tbs.children[index];
    if (node.tag !== 0xa3) continue;
    if (node.children.length < 1 || node.children[0].tag !== 0x30) continue;
    for (const ext of node.children[0].children) {
      if (ext.tag !== 0x30 || ext.children.length < 2) continue;
      const extOid = decodeOid(ext.children[0].content);
      let valueNode = ext.children[1];
      if (valueNode.tag === 0x01) {
        valueNode = ext.children[2];
      }
      if (!valueNode || valueNode.tag !== 0x04) continue;
      if (extOid === "2.5.29.17") {
        subjectAltNames = parseSubjectAltNames(valueNode.content);
      } else if (extOid === "2.5.29.19") {
        try {
          const basic = parseDer(valueNode.content);
          if (basic.tag === 0x30) {
            isCA = basic.children[0]?.tag === 0x01
              ? basic.children[0].content[0] !== 0x00
              : false;
          }
        } catch {
          /* ignore malformed optional extension */
        }
      }
    }
  }

  return {
    version,
    serialNumber,
    signatureAlgorithm: signatureAlgorithm.name,
    signatureAlgorithmOid: signatureAlgorithm.oid,
    issuer: issuer.formatted,
    issuerAttributes: issuer.attributes,
    subject: subject.formatted,
    subjectAttributes: subject.attributes,
    notBefore,
    notAfter,
    notBeforeMs: Date.parse(notBefore),
    notAfterMs: Date.parse(notAfter),
    publicKeyAlgorithm: publicKey.algorithm,
    publicKeySize: publicKey.keySize,
    publicKeySummary: publicKey.summary,
    subjectAltNames,
    isCA,
    selfSigned: issuer.formatted === subject.formatted && tbsSignatureAlgorithm.oid === signatureAlgorithm.oid,
    signatureBytes,
  };
}

export async function certificateSha256Fingerprint(input: string): Promise<string> {
  const der = extractCertificateDer(input);
  const digest = new Uint8Array(await getSubtle().digest("SHA-256", der as BufferSource));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(":");
}

export function certificateValidity(
  info: CertificateInfo,
  nowMs: number = Date.now()
): { status: "valid" | "expired" | "not-yet-valid"; label: string } {
  const day = 86_400_000;
  if (nowMs < info.notBeforeMs) {
    const days = Math.ceil((info.notBeforeMs - nowMs) / day);
    return {
      status: "not-yet-valid",
      label: `Not valid yet — starts in ${days} day${days === 1 ? "" : "s"}`,
    };
  }
  if (nowMs >= info.notAfterMs) {
    const days = Math.ceil((nowMs - info.notAfterMs) / day);
    return {
      status: "expired",
      label: `Expired ${days} day${days === 1 ? "" : "s"} ago`,
    };
  }
  const days = Math.ceil((info.notAfterMs - nowMs) / day);
  return {
    status: "valid",
    label: `Valid — expires in ${days} day${days === 1 ? "" : "s"}`,
  };
}

/* 13. Base32 and TOTP secret ---------------------------------------------- */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array, padding = true): string {
  let out = "";
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += BASE32_ALPHABET[(buffer >> bits) & 31];
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(buffer << (5 - bits)) & 31];
  }
  if (padding) {
    while (out.length % 8 !== 0) out += "=";
  }
  return out;
}

export function validateBase32(secret: string): Uint8Array {
  const cleaned = secret.trim().toUpperCase().replace(/[\s=-]+/g, "");
  if (!cleaned) throw new Error("Enter a Base32 secret.");
  let buffer = 0;
  let bits = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    const index = BASE32_ALPHABET.indexOf(ch);
    if (index === -1) {
      throw new Error(`Invalid Base32 character "${ch}".`);
    }
    buffer = (buffer << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

export function buildOtpauthUri(options: {
  secret: string;
  account?: string;
  issuer?: string;
  algorithm?: "SHA1" | "SHA256" | "SHA512";
  digits?: 6 | 8;
  period?: number;
}): string {
  const secret = options.secret.trim().replace(/\s+/g, "").toUpperCase().replace(/=+$/, "");
  validateBase32(secret);
  const issuer = (options.issuer ?? "").trim();
  const account = (options.account ?? "").trim() || "account";
  const algorithm = options.algorithm ?? "SHA1";
  if (algorithm !== "SHA1" && algorithm !== "SHA256" && algorithm !== "SHA512") {
    throw new Error("TOTP algorithm must be SHA1, SHA256 or SHA512.");
  }
  const digits = options.digits ?? 6;
  if (digits !== 6 && digits !== 8) throw new Error("TOTP digits must be 6 or 8.");
  const period = options.period ?? 30;
  if (!Number.isInteger(period) || period < 15 || period > 120) {
    throw new Error("TOTP period must be a whole number between 15 and 120 seconds.");
  }
  const label = issuer ? `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}` : encodeURIComponent(account);
  const params = new URLSearchParams({
    secret,
    algorithm,
    digits: String(digits),
    period: String(period),
  });
  if (issuer) params.set("issuer", issuer);
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function generateTotpSecret(options?: {
  bytes?: number;
  issuer?: string;
  account?: string;
}): { secret: string; otpauthUri: string } {
  const byteLength = options?.bytes ?? 20;
  if (!Number.isInteger(byteLength) || byteLength < 16 || byteLength > 64) {
    throw new Error("TOTP secret length must be between 16 and 64 bytes.");
  }
  const secret = base32Encode(randomBytes(byteLength), false);
  const otpauthUri = buildOtpauthUri({
    secret,
    issuer: options?.issuer,
    account: options?.account,
  });
  return { secret, otpauthUri };
}

/* 14. Port number reference ------------------------------------------------ */

export interface PortEntry {
  port: number;
  protocol: "TCP" | "UDP" | "TCP/UDP";
  service: string;
  description: string;
}

export const COMMON_PORTS: PortEntry[] = [
  { port: 20, protocol: "TCP", service: "FTP Data", description: "File Transfer Protocol data transfer channel." },
  { port: 21, protocol: "TCP", service: "FTP Control", description: "File Transfer Protocol command and control channel." },
  { port: 22, protocol: "TCP", service: "SSH", description: "Secure Shell remote login, file transfer (SFTP/SCP) and Git over SSH." },
  { port: 23, protocol: "TCP", service: "Telnet", description: "Unencrypted remote command line; avoid on untrusted networks." },
  { port: 25, protocol: "TCP", service: "SMTP", description: "Simple Mail Transfer Protocol for sending and relaying email between servers." },
  { port: 53, protocol: "TCP/UDP", service: "DNS", description: "Domain Name System queries and zone transfers; UDP is used for most lookups." },
  { port: 67, protocol: "UDP", service: "DHCP Server", description: "Dynamic Host Configuration Protocol server listening for client requests." },
  { port: 68, protocol: "UDP", service: "DHCP Client", description: "DHCP client port used to receive addresses and options from a server." },
  { port: 69, protocol: "UDP", service: "TFTP", description: "Trivial File Transfer Protocol for simple file transfers such as network boot." },
  { port: 80, protocol: "TCP", service: "HTTP", description: "Unencrypted web traffic; HTTP/3 uses QUIC over UDP 443." },
  { port: 88, protocol: "TCP/UDP", service: "Kerberos", description: "Network authentication protocol used by Active Directory and enterprise SSO." },
  { port: 110, protocol: "TCP", service: "POP3", description: "Post Office Protocol v3 for downloading email from a server." },
  { port: 119, protocol: "TCP", service: "NNTP", description: "Network News Transport Protocol used by Usenet servers." },
  { port: 123, protocol: "UDP", service: "NTP", description: "Network Time Protocol for synchronizing computer clocks." },
  { port: 135, protocol: "TCP", service: "MS RPC", description: "Microsoft RPC Endpoint Mapper used by Windows services." },
  { port: 137, protocol: "UDP", service: "NetBIOS Name Service", description: "NetBIOS name registration and lookup on Windows networks." },
  { port: 138, protocol: "UDP", service: "NetBIOS Datagram", description: "NetBIOS connectionless datagram service." },
  { port: 139, protocol: "TCP", service: "NetBIOS Session", description: "NetBIOS session service used by legacy Windows file sharing." },
  { port: 143, protocol: "TCP", service: "IMAP", description: "Internet Message Access Protocol for reading and syncing email." },
  { port: 161, protocol: "UDP", service: "SNMP", description: "Simple Network Management Protocol queries and monitoring." },
  { port: 162, protocol: "UDP", service: "SNMP Trap", description: "SNMP notifications and traps sent to a management station." },
  { port: 179, protocol: "TCP", service: "BGP", description: "Border Gateway Protocol for exchanging routes between networks." },
  { port: 194, protocol: "TCP", service: "IRC", description: "Internet Relay Chat server-to-server and client connections." },
  { port: 389, protocol: "TCP/UDP", service: "LDAP", description: "Lightweight Directory Access Protocol for directory services." },
  { port: 443, protocol: "TCP/UDP", service: "HTTPS", description: "Encrypted web traffic with TLS; UDP 443 carries HTTP/3 QUIC." },
  { port: 445, protocol: "TCP", service: "SMB", description: "Server Message Block for Windows file and printer sharing." },
  { port: 465, protocol: "TCP", service: "SMTPS", description: "SMTP over implicit TLS for authenticated mail submission." },
  { port: 500, protocol: "UDP", service: "IKE", description: "Internet Key Exchange used to negotiate IPsec VPN security associations." },
  { port: 514, protocol: "UDP", service: "Syslog", description: "System log messages sent to a central log collector." },
  { port: 587, protocol: "TCP", service: "SMTP Submission", description: "Email submission port using STARTTLS and authentication." },
  { port: 631, protocol: "TCP/UDP", service: "IPP", description: "Internet Printing Protocol for network printers." },
  { port: 636, protocol: "TCP", service: "LDAPS", description: "LDAP over TLS for encrypted directory queries." },
  { port: 873, protocol: "TCP", service: "rsync", description: "File synchronization service used by rsync daemon mode." },
  { port: 989, protocol: "TCP", service: "FTPS Data", description: "FTP data channel wrapped in TLS." },
  { port: 990, protocol: "TCP", service: "FTPS Control", description: "FTP control channel wrapped in TLS." },
  { port: 993, protocol: "TCP", service: "IMAPS", description: "IMAP over TLS for encrypted email access." },
  { port: 995, protocol: "TCP", service: "POP3S", description: "POP3 over TLS for encrypted email download." },
  { port: 1080, protocol: "TCP", service: "SOCKS", description: "SOCKS proxy server port commonly used for tunneling." },
  { port: 1194, protocol: "UDP", service: "OpenVPN", description: "Common default port for OpenVPN tunnels." },
  { port: 1433, protocol: "TCP", service: "Microsoft SQL Server", description: "Default SQL Server database listener." },
  { port: 1521, protocol: "TCP", service: "Oracle Database", description: "Oracle Net listener for database connections." },
  { port: 1723, protocol: "TCP", service: "PPTP", description: "Point-to-Point Tunneling Protocol VPN; legacy and considered weak." },
  { port: 2049, protocol: "TCP/UDP", service: "NFS", description: "Network File System for sharing files between Unix-like hosts." },
  { port: 2375, protocol: "TCP", service: "Docker API", description: "Unencrypted Docker daemon API; should not be exposed publicly." },
  { port: 2376, protocol: "TCP", service: "Docker TLS", description: "Docker daemon API secured with TLS." },
  { port: 2181, protocol: "TCP", service: "ZooKeeper", description: "Apache ZooKeeper client coordination port." },
  { port: 3000, protocol: "TCP", service: "Dev Server", description: "Common local development server port for Node.js and React apps." },
  { port: 3306, protocol: "TCP", service: "MySQL", description: "Default MySQL and MariaDB database server port." },
  { port: 3389, protocol: "TCP", service: "RDP", description: "Microsoft Remote Desktop Protocol for remote Windows sessions." },
  { port: 4369, protocol: "TCP", service: "Erlang EPMD", description: "Erlang Port Mapper Daemon used by distributed Erlang and RabbitMQ." },
  { port: 5000, protocol: "TCP", service: "Dev / UPnP", description: "Common development server port and local HTTP service port." },
  { port: 5060, protocol: "TCP/UDP", service: "SIP", description: "Session Initiation Protocol for VoIP call signaling." },
  { port: 5061, protocol: "TCP", service: "SIP TLS", description: "SIP signaling encrypted with TLS." },
  { port: 5432, protocol: "TCP", service: "PostgreSQL", description: "Default PostgreSQL database server port." },
  { port: 5601, protocol: "TCP", service: "Kibana", description: "Kibana web interface for searching and visualizing data." },
  { port: 5672, protocol: "TCP", service: "AMQP", description: "Advanced Message Queuing Protocol used by RabbitMQ." },
  { port: 5900, protocol: "TCP", service: "VNC", description: "Virtual Network Computing remote desktop display." },
  { port: 6379, protocol: "TCP", service: "Redis", description: "Default Redis in-memory data store port." },
  { port: 6443, protocol: "TCP", service: "Kubernetes API", description: "Default Kubernetes API server port." },
  { port: 6881, protocol: "TCP", service: "BitTorrent", description: "Common BitTorrent peer-to-peer traffic port range starts here." },
  { port: 8080, protocol: "TCP", service: "HTTP Alternate", description: "Common alternative HTTP port for web servers and proxies." },
  { port: 8443, protocol: "TCP", service: "HTTPS Alternate", description: "Common alternative HTTPS port for web applications." },
  { port: 8888, protocol: "TCP", service: "Jupyter / HTTP", description: "Default Jupyter Notebook server and common local HTTP port." },
  { port: 9090, protocol: "TCP", service: "Prometheus", description: "Default Prometheus monitoring server web interface." },
  { port: 9200, protocol: "TCP", service: "Elasticsearch HTTP", description: "Elasticsearch REST API and web interface." },
  { port: 9300, protocol: "TCP", service: "Elasticsearch Transport", description: "Elasticsearch node-to-node transport traffic." },
  { port: 11211, protocol: "TCP/UDP", service: "Memcached", description: "Memcached distributed memory cache service." },
  { port: 15672, protocol: "TCP", service: "RabbitMQ Management", description: "RabbitMQ management web UI and HTTP API." },
  { port: 27017, protocol: "TCP", service: "MongoDB", description: "Default MongoDB database server port." },
];

export function searchPorts(query: string): PortEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return COMMON_PORTS;
  return COMMON_PORTS.filter(
    (entry) =>
      String(entry.port).includes(q) ||
      entry.service.toLowerCase().includes(q) ||
      entry.protocol.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q)
  );
}

/* 15. Classical ciphers ---------------------------------------------------- */

export function caesarCipher(text: string, shift: number, decrypt = false): string {
  if (!Number.isFinite(shift)) throw new Error("Shift must be a number.");
  const normalized = ((Math.trunc(shift) % 26) + 26) % 26;
  const effective = decrypt ? (26 - normalized) % 26 : normalized;
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(((code - 65 + effective) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(((code - 97 + effective) % 26) + 97);
    } else {
      out += ch;
    }
  }
  return out;
}

export function caesarBruteForce(text: string): Array<{ shift: number; text: string }> {
  return Array.from({ length: 25 }, (_, index) => {
    const shift = index + 1;
    return { shift, text: caesarCipher(text, shift, true) };
  });
}

export function vigenereCipher(text: string, key: string, decrypt = false): string {
  const cleanKey = key.trim();
  if (!/^[A-Za-z]+$/.test(cleanKey)) {
    throw new Error("Vigenere key must contain letters A-Z only.");
  }
  const shifts = Array.from(cleanKey.toUpperCase(), (ch) => ch.charCodeAt(0) - 65);
  let keyIndex = 0;
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    if (!isUpper && !isLower) {
      out += ch;
      continue;
    }
    const base = isUpper ? 65 : 97;
    let shift = shifts[keyIndex % shifts.length];
    if (decrypt) shift = (26 - shift) % 26;
    out += String.fromCharCode(((code - base + shift) % 26) + base);
    keyIndex += 1;
  }
  return out;
}
