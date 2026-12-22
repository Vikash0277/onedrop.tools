import { parseJson } from "../json";

function parseJsonValue(input: string, label = "JSON"): unknown {
  if (!input.trim()) {
    throw new Error(`Add some ${label} content first.`);
  }
  const parsed = parseJson(input);
  if (!parsed.ok) {
    throw new Error(`Invalid ${label}: ${parsed.issue.message}`);
  }
  return parsed.value;
}

/* -------------------------------------------------------------------------- */
/* Base64                                                                     */
/* -------------------------------------------------------------------------- */

export function encodeBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

export function decodeBase64(input: string): string {
  const compact = input.trim().replace(/\s+/g, "");
  if (!compact) {
    throw new Error("Add a Base64 string to decode.");
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(compact) || compact.length % 4 === 1) {
    throw new Error("This is not valid Base64. Check for characters outside A–Z, a–z, 0–9, + and /.");
  }

  const padded = compact.padEnd(Math.ceil(compact.length / 4) * 4, "=");
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error("This is not valid Base64.");
  }

  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("The decoded bytes are not valid UTF-8 text.");
  }
}

/* -------------------------------------------------------------------------- */
/* URL encoding                                                               */
/* -------------------------------------------------------------------------- */

export function encodeUrlText(input: string): string {
  return encodeURIComponent(input);
}

export function decodeUrlText(input: string): string {
  if (!input.trim()) {
    throw new Error("Add URL-encoded text to decode.");
  }
  try {
    return decodeURIComponent(input);
  } catch {
    throw new Error("This text contains invalid percent-encoding.");
  }
}

/* -------------------------------------------------------------------------- */
/* JWT                                                                        */
/* -------------------------------------------------------------------------- */

function decodeBase64UrlPart(part: string, label: string): string {
  if (!/^[A-Za-z0-9_-]*$/.test(part)) {
    throw new Error(`The JWT ${label} is not valid Base64URL.`);
  }
  const padded = part
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(part.length / 4) * 4, "=");

  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error(`The JWT ${label} could not be decoded.`);
  }

  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8").decode(bytes);
}

export interface DecodedJwt {
  header: unknown;
  payload: unknown;
  signature: string;
  issuedAt?: string;
  expiresAt?: string;
  expired?: boolean;
}

export function decodeJwt(token: string): DecodedJwt {
  const clean = token.trim();
  const parts = clean.split(".");
  if (parts.length !== 3) {
    throw new Error("A JWT must have three dot-separated parts: header.payload.signature.");
  }

  const parsePart = (raw: string, label: string): unknown => {
    if (!raw) throw new Error(`The JWT ${label} is empty.`);
    const text = decodeBase64UrlPart(raw, label);
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`The JWT ${label} is not valid JSON.`);
    }
  };

  const header = parsePart(parts[0], "header");
  const payload = parsePart(parts[1], "payload");
  const payloadRecord =
    payload !== null && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  const now = Math.floor(Date.now() / 1000);
  const result: DecodedJwt = {
    header,
    payload,
    signature: parts[2],
  };

  if (typeof payloadRecord.iat === "number") {
    result.issuedAt = new Date(payloadRecord.iat * 1000).toISOString();
  }
  if (typeof payloadRecord.exp === "number") {
    result.expiresAt = new Date(payloadRecord.exp * 1000).toISOString();
    result.expired = payloadRecord.exp < now;
  }

  return result;
}

export function decodeJwtReport(token: string): string {
  return JSON.stringify(decodeJwt(token), null, 2);
}

/* -------------------------------------------------------------------------- */
/* CSV                                                                        */
/* -------------------------------------------------------------------------- */

export function parseCsvRows(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (inQuotes) {
      if (char === '"') {
        if (next === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"' && cell === "") {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (inQuotes) {
    throw new Error("CSV contains an unterminated quoted field.");
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  // Drop a trailing empty line produced by a final newline.
  while (
    rows.length > 0 &&
    rows[rows.length - 1].every((value) => value.trim() === "")
  ) {
    rows.pop();
  }

  return rows;
}

function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text =
    typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function jsonToCsv(input: string): string {
  const value = parseJsonValue(input);
  if (!Array.isArray(value)) {
    throw new Error("JSON to CSV expects a top-level array of objects.");
  }
  if (value.length === 0) {
    throw new Error("The JSON array is empty, so there are no rows to convert.");
  }
  if (
    !value.every(
      (item) =>
        item !== null && typeof item === "object" && !Array.isArray(item)
    )
  ) {
    throw new Error("Every item in the JSON array must be an object.");
  }

  const records = value as Record<string, unknown>[];
  const headers = Array.from(
    new Set(records.flatMap((record) => Object.keys(record)))
  );
  if (headers.length === 0) {
    throw new Error("The JSON objects have no keys to use as CSV columns.");
  }

  const lines = [
    headers.map(escapeCsvValue).join(","),
    ...records.map((record) =>
      headers.map((header) => escapeCsvValue(record[header])).join(",")
    ),
  ];

  return lines.join("\n");
}

export function csvToJson(input: string, indent = 2): string {
  if (!input.trim()) {
    throw new Error("Add CSV content first.");
  }
  const rows = parseCsvRows(input);
  if (rows.length === 0) throw new Error("No CSV rows were found.");

  const headers = rows[0].map((header) => header.trim());
  if (headers.some((header) => header === "")) {
    throw new Error("Every CSV column needs a header on the first row.");
  }
  const unique = new Set(headers);
  if (unique.size !== headers.length) {
    throw new Error("CSV column headers must be unique.");
  }

  const objects = rows.slice(1).map((row) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = row[index] ?? "";
    });
    return record;
  });

  return JSON.stringify(objects, null, indent);
}

/* -------------------------------------------------------------------------- */
/* JSON / YAML / TypeScript                                                   */
/* -------------------------------------------------------------------------- */

export async function jsonToYaml(input: string): Promise<string> {
  const value = parseJsonValue(input);
  const YAML = await import("yaml");
  return YAML.stringify(value, { indent: 2 });
}

export async function yamlToJson(input: string): Promise<string> {
  if (!input.trim()) {
    throw new Error("Add YAML content first.");
  }
  const YAML = await import("yaml");
  try {
    const value = YAML.parse(input);
    return JSON.stringify(value, null, 2);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown YAML error";
    throw new Error(`Invalid YAML: ${message}`);
  }
}

function isIdentifier(value: string): boolean {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value);
}

function propertyKey(key: string): string {
  return isIdentifier(key) ? key : JSON.stringify(key);
}

function pascalCase(value: string, fallback: string): string {
  const words = value
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return fallback;
  const name = words
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("");
  return /^[0-9]/.test(name) ? `${fallback}${name}` : name;
}

export function jsonToTypeScript(input: string, rootName = "Root"): string {
  const value = parseJsonValue(input);
  const interfaces: string[] = [];
  const names = new Set<string>();

  const uniqueName = (wanted: string, fallback: string): string => {
    let base = pascalCase(wanted, fallback);
    if (!/^[A-Za-z_$]/.test(base)) base = `${fallback}${base}`;
    let candidate = base;
    let counter = 2;
    while (names.has(candidate)) {
      candidate = `${base}${counter}`;
      counter += 1;
    }
    names.add(candidate);
    return candidate;
  };

  const describe = (sample: unknown, hint: string): string => {
    if (sample === null) return "null";
    if (Array.isArray(sample)) {
      if (sample.length === 0) return "unknown[]";
      const elementTypes = Array.from(
        new Set(sample.map((item) => describe(item, `${hint}Item`)))
      );
      if (elementTypes.length === 1) {
        const only = elementTypes[0];
        return only.includes(" | ") ? `(${only})[]` : `${only}[]`;
      }
      return `(${elementTypes.join(" | ")})[]`;
    }
    switch (typeof sample) {
      case "string":
        return "string";
      case "number":
        return "number";
      case "boolean":
        return "boolean";
      case "object": {
        const name = uniqueName(hint, "Item");
        const record = sample as Record<string, unknown>;
        const lines = Object.entries(record).map(
          ([key, itemValue]) => `  ${propertyKey(key)}: ${describe(itemValue, `${name}${pascalCase(key, "Value")}`)};`
        );
        interfaces.push(
          `export interface ${name} {\n${lines.join("\n")}\n}`
        );
        return name;
      }
      default:
        return "unknown";
    }
  };

  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const root = uniqueName(rootName, "Root");
    const record = value as Record<string, unknown>;
    const lines = Object.entries(record).map(
      ([key, itemValue]) =>
        `  ${propertyKey(key)}: ${describe(itemValue, `${root}${pascalCase(key, "Value")}`)};`
    );
    // Replace the placeholder root interface with a clean declaration.
    const placeholderIndex = interfaces.findIndex((block) =>
      block.startsWith(`export interface ${root} {`)
    );
    const rootBlock = `export interface ${root} {\n${lines.join("\n")}\n}`;
    if (placeholderIndex >= 0) interfaces[placeholderIndex] = rootBlock;
    else interfaces.unshift(rootBlock);
    return `${interfaces.join("\n\n")}\n`;
  }

  const rootType = describe(value, `${rootName}Item`);
  return `export type ${pascalCase(rootName, "Root")} = ${rootType};\n${interfaces.length ? `\n${interfaces.join("\n\n")}\n` : ""}`;
}

/* -------------------------------------------------------------------------- */
/* Markdown table                                                             */
/* -------------------------------------------------------------------------- */

export function markdownTableFromData(input: string): string {
  if (!input.trim()) {
    throw new Error("Add rows separated by tabs or commas first.");
  }
  const normalized = input.replace(/\r\n/g, "\n").trim();

  const rawRows = normalized.includes("\t")
    ? normalized
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => line.split("\t").map((cell) => cell.trim()))
    : parseCsvRows(normalized);

  if (rawRows.length === 0) {
    throw new Error("No table rows were found.");
  }

  const width = Math.max(...rawRows.map((row) => row.length));
  if (width === 0) throw new Error("No table columns were found.");

  const rows = rawRows.map((row) => [
    ...row,
    ...Array.from({ length: width - row.length }, () => ""),
  ]);
  const escapeCell = (cell: string) =>
    cell.replace(/\|/g, "\\|").replace(/\n/g, "<br>").trim();

  const toLine = (row: string[]) =>
    `| ${row.map(escapeCell).join(" | ")} |`;

  return [
    toLine(rows[0]),
    `| ${Array.from({ length: width }, () => "---").join(" | ")} |`,
    ...rows.slice(1).map(toLine),
  ].join("\n");
}

/* -------------------------------------------------------------------------- */
/* Number bases, PX/REM and timestamps                                        */
/* -------------------------------------------------------------------------- */

function digitValue(char: string): number {
  const code = char.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 65 && code <= 90) return code - 55;
  if (code >= 97 && code <= 122) return code - 87;
  return -1;
}

export function convertNumberBase(
  rawValue: string,
  fromBase: number,
  toBase: number
): string {
  if (
    !Number.isInteger(fromBase) ||
    !Number.isInteger(toBase) ||
    fromBase < 2 ||
    fromBase > 36 ||
    toBase < 2 ||
    toBase > 36
  ) {
    throw new Error("Bases must be whole numbers between 2 and 36.");
  }
  const value = rawValue.trim();
  if (!value) throw new Error("Enter a number to convert.");

  let negative = false;
  let body = value;
  if (body.startsWith("-")) {
    negative = true;
    body = body.slice(1);
  } else if (body.startsWith("+")) {
    body = body.slice(1);
  }
  if (!body) throw new Error("Enter digits after the sign.");
  if (body.startsWith("0x") || body.startsWith("0X") || body.startsWith("0b") || body.startsWith("0B")) {
    throw new Error("Enter digits only — prefixes such as 0x and 0b are not used here.");
  }

  let result = BigInt(0);
  for (const char of body) {
    const digit = digitValue(char);
    if (digit < 0 || digit >= fromBase) {
      throw new Error(`"${char}" is not a valid digit in base ${fromBase}.`);
    }
    result = result * BigInt(fromBase) + BigInt(digit);
  }

  if (result === BigInt(0)) return "0";
  const converted = result.toString(toBase).toUpperCase();
  return negative ? `-${converted}` : converted;
}

export function formatDecimal(value: number, places = 4): string {
  if (!Number.isFinite(value)) return "";
  return Number(value.toFixed(places)).toString();
}

export function pxToRem(px: number, rootFontSize = 16): string {
  if (!Number.isFinite(px)) throw new Error("Enter a valid pixel value.");
  if (!Number.isFinite(rootFontSize) || rootFontSize <= 0) {
    throw new Error("Root font size must be greater than zero.");
  }
  return `${formatDecimal(px / rootFontSize)}rem`;
}

export function remToPx(rem: number, rootFontSize = 16): string {
  if (!Number.isFinite(rem)) throw new Error("Enter a valid REM value.");
  if (!Number.isFinite(rootFontSize) || rootFontSize <= 0) {
    throw new Error("Root font size must be greater than zero.");
  }
  return `${formatDecimal(rem * rootFontSize)}px`;
}

export interface TimestampDetails {
  iso: string;
  utc: string;
  local: string;
  unixSeconds: number;
  unixMilliseconds: number;
}

function fromDate(date: Date): TimestampDetails {
  const ms = date.getTime();
  if (!Number.isFinite(ms)) throw new Error("That date is outside the valid range.");
  return {
    iso: date.toISOString(),
    utc: date.toUTCString(),
    local: date.toLocaleString(),
    unixSeconds: Math.floor(ms / 1000),
    unixMilliseconds: ms,
  };
}

export function unixTimestampToDetails(
  input: string,
  mode: "auto" | "seconds" | "milliseconds" = "auto"
): TimestampDetails {
  const clean = input.trim();
  if (!/^-?\d+(\.\d+)?$/.test(clean)) {
    throw new Error("Enter a numeric Unix timestamp.");
  }
  const number = Number(clean);
  if (!Number.isFinite(number)) throw new Error("That timestamp is not a finite number.");

  let ms: number;
  if (mode === "seconds") ms = number * 1000;
  else if (mode === "milliseconds") ms = number;
  else ms = Math.abs(number) < 1e11 ? number * 1000 : number;

  return fromDate(new Date(ms));
}

export function dateStringToDetails(input: string): TimestampDetails {
  const clean = input.trim();
  if (!clean) throw new Error("Pick a date or enter a date string.");
  const ms = Date.parse(clean);
  if (!Number.isFinite(ms)) {
    throw new Error("Could not parse that date. Try an ISO value such as 2026-12-21T10:30:00Z.");
  }
  return fromDate(new Date(ms));
}

/* -------------------------------------------------------------------------- */
/* JSON validation report                                                     */
/* -------------------------------------------------------------------------- */

export function validateJsonText(input: string): string {
  if (!input.trim()) {
    throw new Error("Add JSON content to validate.");
  }
  const parsed = parseJson(input);
  if (!parsed.ok) {
    throw new Error(`Invalid JSON: ${parsed.issue.message}`);
  }
  const value = parsed.value;
  let summary: string;
  if (Array.isArray(value)) {
    summary = `Top-level type: array\nItems: ${value.length}`;
  } else if (value !== null && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>);
    summary = `Top-level type: object\nTop-level keys: ${keys.length}`;
  } else {
    summary = `Top-level type: ${value === null ? "null" : typeof value}`;
  }
  return `Valid JSON\n${summary}\nCharacters: ${input.length}`;
}
