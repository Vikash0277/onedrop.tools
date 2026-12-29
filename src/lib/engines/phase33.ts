/* Phase 33 engine — construction calculators and security helpers. Browser/Node safe. */

import { BIGHA_BY_STATE } from "./indiaLand";
import { bytesToBase64, base64ToBytes, bytesToHex, hexToBytes, crc32Bytes } from "./securityPhase3";
import { md5Bytes } from "./security";

const round = (value: number, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

function positive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be greater than zero.`);
  return value;
}

function nonNegative(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0) throw new Error(`${label} cannot be negative.`);
  return value;
}

/* ── Land and construction ─────────────────────────────────────────────── */

export function bighaToSqFt(value: number, stateKey = "uttar-pradesh") {
  const bigha = positive(value, "Bigha value");
  const entry = BIGHA_BY_STATE[stateKey];
  if (!entry) throw new Error("Choose a supported Indian state.");
  const sqFt = bigha * entry.sqFt;
  return {
    sqFt,
    sqM: sqFt * 0.09290304,
    acres: sqFt / 43560,
    factor: entry.sqFt,
    stateKey,
    note: entry.note,
  };
}

export interface BrickInput {
  wallLengthFt: number;
  wallHeightFt: number;
  thicknessIn: number;
  openingsSqFt: number;
  wastePercent: number;
}
export function calculateBricks(input: BrickInput) {
  const length = positive(input.wallLengthFt, "Wall length");
  const height = positive(input.wallHeightFt, "Wall height");
  const thickness = positive(input.thicknessIn, "Wall thickness");
  const openings = nonNegative(input.openingsSqFt, "Openings area");
  const waste = Math.max(0, input.wastePercent || 0);
  const netArea = length * height - openings;
  if (netArea <= 0) throw new Error("Openings cannot be larger than the wall area.");
  const volumeM3 = netArea * (thickness / 12) * 0.0283168466;
  // Nominal brick 200 x 100 x 100 mm including mortar = 0.002 m3 per brick.
  const baseBricks = Math.ceil(volumeM3 / 0.002);
  const totalBricks = Math.ceil(baseBricks * (1 + waste / 100));
  const mortarM3 = Math.max(0, volumeM3 - baseBricks * 0.001728);
  return { netAreaSqFt: netArea, volumeM3, baseBricks, totalBricks, mortarM3, wastePercent: waste };
}

export function calculateCement(input: { wetVolumeM3: number; grade: string }) {
  const volume = positive(input.wetVolumeM3, "Wet volume");
  const mixes: Record<string, { cement: number; sand: number; aggregate: number; label: string }> = {
    M25: { cement: 1, sand: 1, aggregate: 2, label: "M25 (1 : 1 : 2)" },
    M20: { cement: 1, sand: 1.5, aggregate: 3, label: "M20 (1 : 1.5 : 3)" },
    M15: { cement: 1, sand: 2, aggregate: 4, label: "M15 (1 : 2 : 4)" },
    M10: { cement: 1, sand: 3, aggregate: 6, label: "M10 (1 : 3 : 6)" },
    M75: { cement: 1, sand: 4, aggregate: 8, label: "M7.5 (1 : 4 : 8)" },
  };
  const mix = mixes[input.grade] ?? mixes.M20;
  const sum = mix.cement + mix.sand + mix.aggregate;
  const dry = volume * 1.54;
  const cementM3 = (dry * mix.cement) / sum;
  const cementKg = cementM3 * 1440;
  const bags = Math.ceil(cementKg / 50);
  const sandCft = ((dry * mix.sand) / sum) * 35.3147;
  const aggregateCft = ((dry * mix.aggregate) / sum) * 35.3147;
  const waterLitres = cementKg * 0.5;
  return {
    grade: input.grade,
    mixLabel: mix.label,
    dryVolumeM3: dry,
    cementM3,
    cementKg,
    bags,
    sandCft,
    aggregateCft,
    waterLitres,
  };
}

export function calculateConcrete(input: {
  lengthFt: number;
  widthFt: number;
  thicknessIn: number;
  grade: string;
  pricePerBag: number;
}) {
  const length = positive(input.lengthFt, "Length");
  const width = positive(input.widthFt, "Width");
  const thickness = positive(input.thicknessIn, "Thickness");
  const volumeM3 = length * width * (thickness / 12) * 0.0283168466;
  const mix = calculateCement({ wetVolumeM3: volumeM3, grade: input.grade });
  const bagsCost = mix.bags * nonNegative(input.pricePerBag || 0, "Cement price");
  return { ...mix, volumeM3, areaSqFt: length * width, bagsCost };
}

export function calculateFlooring(input: {
  lengthFt: number;
  widthFt: number;
  tileLengthCm: number;
  tileWidthCm: number;
  wastePercent: number;
  pricePerTile: number;
}) {
  const length = positive(input.lengthFt, "Room length");
  const width = positive(input.widthFt, "Room width");
  const tileL = positive(input.tileLengthCm, "Tile length");
  const tileW = positive(input.tileWidthCm, "Tile width");
  const waste = Math.max(0, input.wastePercent || 0);
  const areaSqFt = length * width;
  const tileSqFt = (tileL * tileW) / 929.0304;
  const tiles = Math.ceil((areaSqFt / tileSqFt) * (1 + waste / 100));
  const cost = tiles * nonNegative(input.pricePerTile || 0, "Tile price");
  return { areaSqFt, areaSqM: areaSqFt * 0.09290304, tileSqFt, tiles, wastePercent: waste, cost };
}

export function calculatePaint(input: {
  wallAreaSqFt: number;
  coats: number;
  coverageSqFtPerLitre: number;
  pricePerLitre: number;
}) {
  const area = positive(input.wallAreaSqFt, "Wall area");
  const coats = positive(input.coats, "Coats");
  const coverage = positive(input.coverageSqFtPerLitre, "Coverage");
  const litres = (area * coats) / coverage;
  return {
    litres,
    buckets1L: Math.ceil(litres),
    buckets4L: Math.ceil(litres / 4),
    cost: litres * nonNegative(input.pricePerLitre || 0, "Paint price"),
    coats,
  };
}

export function calculateRebar(input: { diameterMm: number; lengthM: number; bars: number; pricePerKg: number }) {
  const diameter = positive(input.diameterMm, "Bar diameter");
  const length = positive(input.lengthM, "Bar length");
  const bars = positive(input.bars, "Number of bars");
  // Standard steel weight: d^2 / 162 kg per metre.
  const kgPerM = (diameter * diameter) / 162;
  const perBar = kgPerM * length;
  const totalKg = perBar * bars;
  return {
    kgPerM: round(kgPerM, 3),
    perBarKg: round(perBar, 3),
    totalKg: round(totalKg, 2),
    totalTonnes: round(totalKg / 1000, 4),
    cost: totalKg * nonNegative(input.pricePerKg || 0, "Steel price"),
  };
}

export function calculateRoofing(input: {
  lengthFt: number;
  widthFt: number;
  pitchDegrees: number;
  overhangFt: number;
  wastePercent: number;
  sheetCoverageSqFt: number;
}) {
  const length = positive(input.lengthFt, "Roof length");
  const width = positive(input.widthFt, "Roof width");
  const overhang = nonNegative(input.overhangFt || 0, "Overhang");
  const pitch = Math.min(75, Math.max(0, input.pitchDegrees || 0));
  const waste = Math.max(0, input.wastePercent || 0);
  const coverage = positive(input.sheetCoverageSqFt, "Sheet coverage");
  const planArea = (length + overhang * 2) * (width + overhang * 2);
  const slopeFactor = 1 / Math.cos((pitch * Math.PI) / 180);
  const roofArea = planArea * slopeFactor;
  const sheets = Math.ceil((roofArea * (1 + waste / 100)) / coverage);
  return { planAreaSqFt: planArea, slopeFactor: round(slopeFactor, 4), roofAreaSqFt: roofArea, sheets, wastePercent: waste };
}

export function calculateStaircase(input: {
  totalRiseFt: number;
  preferredRiserIn: number;
  treadIn: number;
  widthFt: number;
}) {
  const riseFt = positive(input.totalRiseFt, "Total rise");
  const preferred = positive(input.preferredRiserIn, "Preferred riser");
  const treadIn = positive(input.treadIn, "Tread depth");
  const widthFt = positive(input.widthFt, "Stair width");
  const totalRiseIn = riseFt * 12;
  const risers = Math.max(2, Math.round(totalRiseIn / preferred));
  const actualRiserIn = totalRiseIn / risers;
  const treads = risers - 1;
  const totalRunFt = (treads * treadIn) / 12;
  const stringerFt = Math.hypot(riseFt, totalRunFt);
  return {
    risers,
    actualRiserIn: round(actualRiserIn, 2),
    treads,
    totalRunFt: round(totalRunFt, 2),
    stringerFt: round(stringerFt, 2),
    stairWidthFt: widthFt,
    // Typical 2x12 stringer recommendation for visual sanity.
    stringerCount: Math.max(2, Math.ceil(widthFt / 2) + 1),
  };
}

export function calculateTile(input: {
  areaSqFt: number;
  tileLengthIn: number;
  tileWidthIn: number;
  wastePercent: number;
  piecesPerBox: number;
  pricePerBox: number;
}) {
  const area = positive(input.areaSqFt, "Area");
  const tileL = positive(input.tileLengthIn, "Tile length");
  const tileW = positive(input.tileWidthIn, "Tile width");
  const waste = Math.max(0, input.wastePercent || 0);
  const tileSqFt = (tileL * tileW) / 144;
  const tiles = Math.ceil((area / tileSqFt) * (1 + waste / 100));
  const piecesPerBox = Math.max(1, Math.floor(input.piecesPerBox || 1));
  const boxes = Math.ceil(tiles / piecesPerBox);
  return { areaSqFt: area, tileSqFt: round(tileSqFt, 3), tiles, boxes, cost: boxes * nonNegative(input.pricePerBox || 0, "Box price") };
}

export function calculateWallpaper(input: {
  wallAreaSqFt: number;
  rollCoverageSqFt: number;
  wastePercent: number;
  pricePerRoll: number;
}) {
  const area = positive(input.wallAreaSqFt, "Wall area");
  const coverage = positive(input.rollCoverageSqFt, "Roll coverage");
  const waste = Math.max(0, input.wastePercent || 0);
  const rolls = Math.ceil((area * (1 + waste / 100)) / coverage);
  return { wallAreaSqFt: area, rolls, cost: rolls * nonNegative(input.pricePerRoll || 0, "Roll price"), wastePercent: waste };
}

export function calculateCarpetArea(input: { builtUpAreaSqFt: number; carpetPercent: number }) {
  const builtUp = positive(input.builtUpAreaSqFt, "Built-up area");
  const pct = Math.min(100, Math.max(1, input.carpetPercent || 70));
  const carpet = builtUp * (pct / 100);
  return { builtUpAreaSqFt: builtUp, carpetAreaSqFt: carpet, carpetAreaSqM: carpet * 0.09290304, efficiencyPercent: pct };
}

/* ── Security helpers ──────────────────────────────────────────────────── */

export interface ChecksumResult {
  md5: string;
  sha1: string;
  sha256: string;
  sha384: string;
  sha512: string;
  crc32: string;
  size: number;
}

async function digestHex(algorithm: AlgorithmIdentifier, bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest(algorithm, bufferOf(bytes));
  return bytesToHex(new Uint8Array(digest));
}

export async function computeChecksums(bytes: Uint8Array): Promise<ChecksumResult> {
  const [sha1, sha256, sha384, sha512] = await Promise.all([
    digestHex("SHA-1", bytes),
    digestHex("SHA-256", bytes),
    digestHex("SHA-384", bytes),
    digestHex("SHA-512", bytes),
  ]);
  return {
    md5: md5Bytes(bytes),
    sha1,
    sha256,
    sha384,
    sha512,
    crc32: crc32Bytes(bytes).toString(16).padStart(8, "0"),
    size: bytes.length,
  };
}

export function verifyChecksum(expected: string, actual: string): { matches: boolean; normalizedExpected: string; normalizedActual: string } {
  const clean = (value: string) => value.trim().toLowerCase().replace(/^0x/, "");
  const a = clean(expected);
  const b = clean(actual);
  return { matches: a.length > 0 && a === b, normalizedExpected: a, normalizedActual: b };
}

function bufferOf(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}

async function deriveAesKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: bufferOf(salt), iterations, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

const FILE_MAGIC = new TextEncoder().encode("TDF1");

export async function encryptBytesWithPassword(data: Uint8Array, password: string, iterations = 210000): Promise<Uint8Array> {
  if (password.length < 6) throw new Error("Use a password with at least 6 characters.");
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveAesKey(password, salt, iterations);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: bufferOf(iv) }, key, bufferOf(data)));
  const header = new Uint8Array(4 + 4 + 16 + 12);
  header.set(FILE_MAGIC, 0);
  new DataView(header.buffer).setUint32(4, iterations);
  header.set(salt, 8);
  header.set(iv, 24);
  const out = new Uint8Array(header.length + cipher.length);
  out.set(header, 0);
  out.set(cipher, header.length);
  return out;
}

export async function decryptBytesWithPassword(data: Uint8Array, password: string): Promise<Uint8Array> {
  if (data.length < 4 + 4 + 16 + 12 + 16) throw new Error("This file is not a valid ToolDrop encrypted file.");
  const magic = new TextDecoder().decode(data.slice(0, 4));
  if (magic !== "TDF1") throw new Error("This file was not encrypted by this tool or is corrupted.");
  const iterations = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(4);
  const salt = data.slice(8, 24);
  const iv = data.slice(24, 36);
  const cipher = data.slice(36);
  const key = await deriveAesKey(password, salt, iterations);
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bufferOf(iv) }, key, bufferOf(cipher));
    return new Uint8Array(plain);
  } catch {
    throw new Error("Could not decrypt: the password is wrong or the file was modified.");
  }
}

export function bytesToBase64String(bytes: Uint8Array): string {
  return bytesToBase64(bytes);
}
export function base64StringToBytes(value: string): Uint8Array {
  return base64ToBytes(value);
}

/* SSH RSA public key encoding (OpenSSH format) */
function sshMpint(bytes: Uint8Array): Uint8Array {
  let start = 0;
  while (start < bytes.length - 1 && bytes[start] === 0) start += 1;
  const trimmed = bytes.slice(start);
  const needsPad = trimmed[0] & 0x80;
  const out = new Uint8Array(4 + (needsPad ? 1 : 0) + trimmed.length);
  new DataView(out.buffer).setUint32(0, (needsPad ? 1 : 0) + trimmed.length);
  out.set(trimmed, 4 + (needsPad ? 1 : 0));
  return out;
}
function sshString(text: string): Uint8Array {
  const bytes = new TextEncoder().encode(text);
  const out = new Uint8Array(4 + bytes.length);
  new DataView(out.buffer).setUint32(0, bytes.length);
  out.set(bytes, 4);
  return out;
}
function concatBytes(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
function pemWrap(label: string, bytes: Uint8Array): string {
  const b64 = bytesToBase64(bytes);
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
}

export async function generateSshKeyPair(comment: string) {
  const keyPair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"]
  );
  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", keyPair.publicKey));
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", keyPair.privateKey));
  // Parse SPKI DER to extract the BIT STRING RSA public key (n, e).
  // SPKI: SEQUENCE { AlgorithmIdentifier, BIT STRING { RSAPublicKey } }
  const jwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
  const n = base64ToBytes((jwk.n ?? "").replace(/-/g, "+").replace(/_/g, "/"));
  const e = base64ToBytes((jwk.e ?? "").replace(/-/g, "+").replace(/_/g, "/"));
  const blob = concatBytes([sshString("ssh-rsa"), sshMpint(e), sshMpint(n)]);
  const publicLine = `ssh-rsa ${bytesToBase64(blob)}${comment.trim() ? ` ${comment.trim()}` : ""}`;
  return {
    publicKey: publicLine,
    privateKey: pemWrap("PRIVATE KEY", pkcs8),
    spkiPem: pemWrap("PUBLIC KEY", spki),
  };
}

export function bytesToHexString(bytes: Uint8Array): string {
  return bytesToHex(bytes);
}
export function hexStringToBytes(value: string): Uint8Array {
  return hexToBytes(value);
}

export function textStegoEncode(cover: string, secret: string): string {
  if (!secret) throw new Error("Enter a secret message to hide.");
  const bytes = new TextEncoder().encode(secret);
  const bits: number[] = [];
  const lengthBits = bytes.length.toString(2).padStart(16, "0");
  for (const bit of lengthBits) bits.push(bit === "1" ? 1 : 0);
  for (const byte of bytes) for (let i = 7; i >= 0; i -= 1) bits.push((byte >> i) & 1);
  const zero = "\u200B";
  const one = "\u200C";
  return `${cover}${bits.map((bit) => (bit ? one : zero)).join("")}`;
}

export function textStegoDecode(text: string): string {
  const bits: number[] = [];
  for (const ch of text) {
    if (ch === "\u200B") bits.push(0);
    else if (ch === "\u200C") bits.push(1);
  }
  if (bits.length < 16) throw new Error("No hidden message was found in this text.");
  let length = 0;
  for (let i = 0; i < 16; i += 1) length = (length << 1) | bits[i];
  if (length <= 0 || length > 100000 || bits.length < 16 + length * 8) {
    throw new Error("The hidden message markers are incomplete or corrupted.");
  }
  const bytes = new Uint8Array(length);
  for (let b = 0; b < length; b += 1) {
    let value = 0;
    for (let i = 0; i < 8; i += 1) value = (value << 1) | bits[16 + b * 8 + i];
    bytes[b] = value;
  }
  return new TextDecoder().decode(bytes);
}
