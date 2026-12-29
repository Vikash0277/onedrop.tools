import { parse as parseYaml } from "yaml";
import { matrixToObjects, parseDelimited, parseXml, serializeDelimited, type XmlNode } from "./dataPhase1";

/* ── SHA-256 / HMAC (pure TS so browsers and Node tests agree) ───────────── */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Bytes(input: Uint8Array): Uint8Array {
  const bitLen = input.length * 8;
  const paddedLen = Math.ceil((input.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(input);
  padded[input.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) outView.setUint32(i * 4, h[i], false);
  return out;
}

function hmacSha256(key: Uint8Array, data: Uint8Array): Uint8Array {
  const block = new Uint8Array(64);
  if (key.length > 64) block.set(sha256Bytes(key));
  else block.set(key);
  const inner = new Uint8Array(64 + data.length);
  const outer = new Uint8Array(64 + 32);
  for (let i = 0; i < 64; i += 1) {
    inner[i] = block[i] ^ 0x36;
    outer[i] = block[i] ^ 0x5c;
  }
  inner.set(data, 64);
  outer.set(sha256Bytes(inner), 64);
  return sha256Bytes(outer);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function utf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export function signJwt(payloadJson: string, secret: string, headerOverride?: string): string {
  if (!secret) throw new Error("Add a signing secret.");
  let payload: unknown;
  try {
    payload = JSON.parse(payloadJson);
  } catch {
    throw new Error("Enter valid JSON for the JWT payload.");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("JWT payload must be a JSON object.");
  let header: Record<string, unknown> = { alg: "HS256", typ: "JWT" };
  if (headerOverride?.trim()) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(headerOverride);
    } catch {
      throw new Error("Enter valid JSON for the JWT header.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("JWT header must be a JSON object.");
    if ((parsed as Record<string, unknown>).alg !== undefined && (parsed as Record<string, unknown>).alg !== "HS256") {
      throw new Error("This generator signs HS256 tokens only.");
    }
    header = parsed as Record<string, unknown>;
  }
  const encodedHeader = bytesToBase64Url(utf8(JSON.stringify(header)));
  const encodedPayload = bytesToBase64Url(utf8(JSON.stringify(payload)));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = hmacSha256(utf8(secret), utf8(signingInput));
  return `${signingInput}.${bytesToBase64Url(signature)}`;
}

/* ── KSUID / Nano ID ─────────────────────────────────────────────────────── */

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function base62Fixed(bytes: Uint8Array, width: number): string {
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  let out = "";
  let n = value;
  while (n > 0n) {
    const digit = Number(n % 62n);
    out = BASE62[digit] + out;
    n /= 62n;
  }
  return out.padStart(width, "0");
}

export function generateKsuid(timestampSeconds = Math.floor(Date.now() / 1000), randomBytes?: Uint8Array): string {
  const offset = timestampSeconds - 1400000000;
  if (offset < 0 || offset > 0xffffffff) throw new Error("Timestamp is outside the KSUID range.");
  const bytes = new Uint8Array(20);
  bytes[0] = (offset >>> 24) & 255;
  bytes[1] = (offset >>> 16) & 255;
  bytes[2] = (offset >>> 8) & 255;
  bytes[3] = offset & 255;
  if (randomBytes && randomBytes.length >= 16) bytes.set(randomBytes.slice(0, 16), 4);
  else {
    const rand = new Uint8Array(16);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(rand);
    else for (let i = 0; i < 16; i += 1) rand[i] = Math.floor(Math.random() * 256);
    bytes.set(rand, 4);
  }
  return base62Fixed(bytes, 27);
}

const NANO_ALPHABET = "_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function generateNanoId(size = 21, alphabet = NANO_ALPHABET): string {
  if (!Number.isInteger(size) || size < 1 || size > 255) throw new Error("Nano ID length must be between 1 and 255.");
  if (alphabet.length < 2 || alphabet.length > 256) throw new Error("Alphabet must contain between 2 and 256 characters.");
  if (new Set(alphabet).size !== alphabet.length) throw new Error("Alphabet characters must be unique.");
  const bytes = new Uint8Array(size);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  else for (let i = 0; i < size; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  const mask = (2 << (31 - Math.clz32((alphabet.length - 1) | 1))) - 1;
  let id = "";
  let i = 0;
  while (id.length < size) {
    const b = i < bytes.length ? bytes[i++] : Math.floor(Math.random() * 256);
    const index = b & mask;
    if (index < alphabet.length) id += alphabet[index];
  }
  return id;
}

/* ── JSON conversions ────────────────────────────────────────────────────── */

function parseJsonRows(input: string): { headers: string[]; rows: string[][] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    throw new Error("Enter valid JSON.");
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  const objects = list.filter((r): r is Record<string, unknown> => r !== null && typeof r === "object" && !Array.isArray(r));
  if (objects.length === 0) throw new Error("Provide a JSON object or an array of objects.");
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))));
  const rows = objects.map((o) => headers.map((h) => {
    const v = o[h];
    if (v === null || v === undefined) return "";
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  }));
  return { headers, rows };
}

export function jsonToTsv(input: string): string {
  const { headers, rows } = parseJsonRows(input);
  return serializeDelimited([headers, ...rows], "\t");
}

export function jsonToSql(input: string, table = "items"): string {
  const safeTable = table.trim().replace(/[^A-Za-z0-9_]/g, "_");
  if (!safeTable) throw new Error("Enter a valid table name.");
  const { headers, rows } = parseJsonRows(input);
  const columns = headers.map((h) => h.replace(/[^A-Za-z0-9_]/g, "_"));
  const colList = columns.map((c) => `"${c}"`).join(", ");
  const typeFor = (col: string) => {
    const values = rows.map((r) => r[headers.indexOf(col)]).filter((v) => v !== "");
    if (values.length > 0 && values.every((v) => /^-?\d+(\.\d+)?$/.test(v))) return values.every((v) => /^-?\d+$/.test(v)) ? "INTEGER" : "REAL";
    if (values.length > 0 && values.every((v) => v === "true" || v === "false")) return "BOOLEAN";
    return "TEXT";
  };
  const lines = [`CREATE TABLE IF NOT EXISTS "${safeTable}" (${headers.map((h, i) => `"${columns[i]}" ${typeFor(h)}`).join(", ")});`];
  const quote = (v: string) => (v === "" ? "NULL" : /^-?\d+(\.\d+)?$/.test(v) ? v : v === "true" || v === "false" ? v.toUpperCase() : `'${v.replace(/'/g, "''")}'`);
  for (const row of rows) {
    lines.push(`INSERT INTO "${safeTable}" (${colList}) VALUES (${row.map(quote).join(", ")});`);
  }
  return lines.join("\n");
}

export function jsonToExcelRows(input: string): string[][] {
  const { headers, rows } = parseJsonRows(input);
  return [headers, ...rows];
}

export function yamlToCsv(input: string): string {
  let parsed: unknown;
  try {
    parsed = parseYaml(input);
  } catch {
    throw new Error("Enter valid YAML.");
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  const objects = list.filter((r): r is Record<string, unknown> => r !== null && typeof r === "object" && !Array.isArray(r));
  if (objects.length === 0) throw new Error("YAML to CSV expects a mapping or a list of mappings.");
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))));
  const rows = objects.map((o) => headers.map((h) => {
    const v = o[h];
    if (v === null || v === undefined) return "";
    return typeof v === "object" ? JSON.stringify(v) : String(v);
  }));
  return serializeDelimited([headers, ...rows]);
}

/* ── SQL parsing (INSERT statements) ─────────────────────────────────────── */

function splitTopLevel(input: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        if (input[i + 1] === quote) { current += ch + ch; i += 1; continue; }
        quote = null;
      }
      current += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
    } else if (ch === "(") { depth += 1; current += ch; }
    else if (ch === ")") { depth -= 1; current += ch; }
    else if (ch === "," && depth === 0) { parts.push(current.trim()); current = ""; }
    else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function unquoteSql(value: string): string {
  const v = value.trim();
  if ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"'))) {
    return v.slice(1, -1).replace(/''/g, "'");
  }
  return v;
}

export function sqlToRows(sql: string): string[][] {
  const text = sql.trim();
  if (!text) throw new Error("Add SQL inserts to convert.");
  const rows: string[][] = [];
  let columns: string[] = [];
  const insertRe = /INSERT\s+INTO\s+[`"\w.]+\s*(?:\(([^)]*)\))?\s*VALUES\s*/gi;
  let match: RegExpExecArray | null;
  let found = false;
  while ((match = insertRe.exec(text)) !== null) {
    found = true;
    if (match[1]) columns = match[1].split(",").map((c) => c.trim().replace(/[`"]/g, ""));
    let i = insertRe.lastIndex;
    while (i < text.length) {
      while (i < text.length && /\s|,/.test(text[i])) i += 1;
      if (text[i] !== "(") break;
      let depth = 0;
      let quote = false;
      const start = i + 1;
      let end = -1;
      for (; i < text.length; i += 1) {
        const ch = text[i];
        if (quote) {
          if (ch === "'") {
            if (text[i + 1] === "'") i += 1;
            else quote = false;
          }
        } else if (ch === "'") quote = true;
        else if (ch === "(") depth += 1;
        else if (ch === ")") {
          depth -= 1;
          if (depth === 0) { end = i; i += 1; break; }
        }
      }
      if (end < 0) break;
      const raw = text.slice(start, end);
      rows.push(splitTopLevel(raw).map(unquoteSql));
      insertRe.lastIndex = i;
    }
  }
  if (!found || rows.length === 0) throw new Error("No INSERT ... VALUES statements were found.");
  const width = Math.max(...rows.map((r) => r.length));
  const header = columns.length > 0 ? columns : Array.from({ length: width }, (_, i) => `column_${i + 1}`);
  while (header.length < width) header.push(`column_${header.length + 1}`);
  return [header, ...rows.map((r) => [...r, ...Array(Math.max(0, width - r.length)).fill("")])];
}

export function sqlToCsv(sql: string): string {
  return serializeDelimited(sqlToRows(sql));
}

export function sqlToJson(sql: string): string {
  const rows = sqlToRows(sql);
  const headers = rows[0];
  const objects = rows.slice(1).map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ""])));
  return JSON.stringify(objects, null, 2);
}

/* ── SVG / CSS / JSX ─────────────────────────────────────────────────────── */

export function svgToCssBackground(svg: string): string {
  const trimmed = svg.trim();
  if (!/^<svg[\s>]/i.test(trimmed)) throw new Error("Paste an SVG starting with <svg>.");
  const compact = trimmed.replace(/\s+/g, " ").replace(/>\s+</g, "><").replace(/"/g, "'");
  const encoded = compact
    .replace(/%/g, "%25")
    .replace(/#/g, "%23")
    .replace(/</g, "%3C")
    .replace(/>/g, "%3E")
    .replace(/\{/g, "%7B")
    .replace(/\}/g, "%7D");
  return `.svg-background {\n  background-image: url("data:image/svg+xml,${encoded}");\n  background-repeat: no-repeat;\n  background-position: center;\n  background-size: contain;\n}`;
}

export function svgToJsx(svg: string): string {
  const trimmed = svg.trim();
  if (!/^<svg[\s>]/i.test(trimmed)) throw new Error("Paste an SVG starting with <svg>.");
  const attrMap: Record<string, string> = {
    "class": "className", "stroke-width": "strokeWidth", "stroke-linecap": "strokeLinecap", "stroke-linejoin": "strokeLinejoin",
    "stroke-dasharray": "strokeDasharray", "fill-rule": "fillRule", "clip-rule": "clipRule", "fill-opacity": "fillOpacity",
    "stroke-opacity": "strokeOpacity", "stop-color": "stopColor", "stop-opacity": "stopOpacity", "font-size": "fontSize",
    "font-family": "fontFamily", "font-weight": "fontWeight", "text-anchor": "textAnchor", "dominant-baseline": "dominantBaseline",
    "xlink:href": "xlinkHref", "xmlns:xlink": "xmlnsXlink", "viewbox": "viewBox", "preserveaspectratio": "preserveAspectRatio",
    "gradientunits": "gradientUnits", "gradienttransform": "gradientTransform", "clippathunits": "clipPathUnits",
    "maskunits": "maskUnits", "patternunits": "patternUnits", "patterncontentunits": "patternContentUnits",
    "markerwidth": "markerWidth", "markerheight": "markerHeight", "refx": "refX", "refy": "refY",
    "stroke-miterlimit": "strokeMiterlimit", "letter-spacing": "letterSpacing", "text-decoration": "textDecoration",
  };
  let jsx = trimmed.replace(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)=("([^"]*)"|'([^']*)')/g, (_m, name: string, _quoted: string, dq: string, sq: string) => {
    const value = dq ?? sq ?? "";
    const mapped = attrMap[name] ?? attrMap[name.toLowerCase()] ?? (name.startsWith("data-") || name.startsWith("aria-") ? name : name.replace(/-([a-z])/g, (_x, c: string) => c.toUpperCase()));
    return ` ${mapped}="${value.replace(/"/g, "&quot;")}"`;
  });
  if (/\sclass=/.test(jsx)) jsx = jsx.replace(/\sclass=/g, " className=");
  if (/\sstyle="([^"]*)"/.test(jsx)) {
    jsx = jsx.replace(/\sstyle="([^"]*)"/g, (_m, css: string) => {
      const entries = css.split(";").filter((s) => s.trim()).map((decl) => {
        const idx = decl.indexOf(":");
        if (idx < 0) return "";
        const rawKey = decl.slice(0, idx).trim();
        const key = rawKey.startsWith("--") ? `"${rawKey}"` : rawKey.replace(/-([a-z])/g, (_x, c: string) => c.toUpperCase());
        const val = decl.slice(idx + 1).trim().replace(/"/g, "&quot;");
        return `${key.startsWith('"') ? key : `"${key}"`}: "${val}"`;
      }).filter(Boolean);
      return ` style={{ ${entries.join(", ")} }}`;
    });
  }
  return jsx;
}

/* ── SVG helpers ─────────────────────────────────────────────────────────── */

export function svgToCssBackgroundPreview(svg: string): string {
  return svgToCssBackground(svg);
}

/* ── Text compare ────────────────────────────────────────────────────────── */

export function textCompare(left: string, right: string): string {
  const a = left.split(/\r?\n/);
  const b = right.split(/\r?\n/);
  if ((left.trim() === "" && right.trim() === "") || (a.length === 1 && b.length === 1 && left === right)) {
    if (left === "" && right === "") throw new Error("Add text on both sides to compare.");
  }
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: string[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push(`  ${a[i]}`);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push(`- ${a[i]}`);
      i += 1;
      removed += 1;
    } else {
      out.push(`+ ${b[j]}`);
      j += 1;
      added += 1;
    }
  }
  while (i < a.length) { out.push(`- ${a[i++]}`); removed += 1; }
  while (j < b.length) { out.push(`+ ${b[j++]}`); added += 1; }
  return `--- left\n+++ right\n@@ -${a.length} +${b.length} lines, +${added} -${removed} @@\n${out.join("\n")}`;
}

/* ── XPath subset ────────────────────────────────────────────────────────── */

function collectDescendants(node: XmlNode, out: XmlNode[]): void {
  for (const child of node.children) {
    out.push(child);
    collectDescendants(child, out);
  }
}

function matchXPath(xml: string, expression: string): XmlNode[] {
  const query = expression.trim();
  if (!query) throw new Error("Enter an XPath expression such as //book or //item[@id='1'].");
  const { root } = parseXml(xml);
  const all: XmlNode[] = [root];
  collectDescendants(root, all);
  const parts = query.split("/").filter(Boolean);
  const descendant = query.startsWith("//");
  const last = parts[parts.length - 1] ?? "";
  const predMatch = last.match(/^([A-Za-z0-9_:*.-]+)(?:\[@([A-Za-z0-9_:.-]+)=['"]([^'"]*)['"]\])?$/);
  if (!predMatch) throw new Error("This tester supports tag paths and [@attr='value'] predicates.");
  const [, tag, attr, expected] = predMatch;
  const candidates = descendant ? all : (() => {
    let current: XmlNode[] = [root];
    const pathParts = parts.length > 0 && parts[0].replace(/^.*:/, "") === root.name ? parts.slice(1) : parts;
    for (const rawPart of pathParts) {
      const part = rawPart.replace(/\[@[^\]]*\]/g, "");
      const tagName = part.replace(/^.*:/, "");
      const next: XmlNode[] = [];
      for (const node of current) for (const child of node.children) if (tagName === "*" || child.name === tagName) next.push(child);
      current = next;
    }
    return current;
  })();
  const matched = candidates.filter((node) => node.name === tag || tag === "*" || node.name.endsWith(`:${tag}`));
  return attr ? matched.filter((node) => node.attributes[attr] === expected) : matched;
}

export function xpathTester(xml: string, expression: string): string {
  if (!xml.trim()) throw new Error("Paste XML to query.");
  const nodes = matchXPath(xml, expression);
  if (nodes.length === 0) return "No nodes matched this XPath expression.";
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escAttr = (v: string) => esc(v).replace(/"/g, "&quot;");
  const renderNode = (node: XmlNode): string => {
    const attrs = Object.entries(node.attributes).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join("");
    if (node.children.length === 0) return `<${node.name}${attrs}>${esc(node.text.trim())}</${node.name}>`;
    const inner = `${esc(node.text.trim())}${node.children.map(renderNode).join("")}`;
    return `<${node.name}${attrs}>${inner}</${node.name}>`;
  };
  return `Matched ${nodes.length} node${nodes.length === 1 ? "" : "s"}:\n\n${nodes.map(renderNode).join("\n")}`;
}

/* ── Mock data ───────────────────────────────────────────────────────────── */

const MOCK_FIRST = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Saanvi", "Vivaan", "Zoya", "Ishaan", "Ananya"];
const MOCK_LAST = ["Sharma", "Patel", "Reddy", "Nair", "Khan", "Das", "Gupta", "Iyer"];
const MOCK_CITY = ["Mumbai", "Pune", "Bengaluru", "Delhi", "Chennai", "Hyderabad", "Jaipur", "Kolkata"];
const MOCK_COMPANY = ["Northwind Labs", "Bluebird Systems", "Orchid Works", "Summit Tools", "Paper Kite", "Bright Ledger"];

export interface MockDataOptions {
  rows: number;
  format: "json" | "csv" | "sql";
  seed?: number;
}

export function generateMockData(options: MockDataOptions): string {
  const rows = Math.round(options.rows);
  if (!Number.isFinite(rows) || rows < 1 || rows > 500) throw new Error("Rows must be between 1 and 500.");
  let state = (options.seed ?? 123456789) >>> 0;
  const rng = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const pick = <T,>(list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  const data = Array.from({ length: rows }, (_, index) => {
    const first = pick(MOCK_FIRST);
    const last = pick(MOCK_LAST);
    return {
      id: index + 1,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${index + 1}@example.test`,
      phone: `+91 9${String(Math.floor(rng() * 1e9)).padStart(9, "0")}`,
      city: pick(MOCK_CITY),
      company: pick(MOCK_COMPANY),
      active: rng() > 0.35,
      joined: `2024-${String(1 + Math.floor(rng() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rng() * 28)).padStart(2, "0")}`,
    };
  });
  if (options.format === "json") return JSON.stringify(data, null, 2);
  const headers = Object.keys(data[0]);
  if (options.format === "csv") {
    return serializeDelimited([headers, ...data.map((row) => headers.map((h) => String(row[h as keyof typeof row])))]);
  }
  const cols = headers.map((h) => `"${h}"`).join(", ");
  const lines = ["CREATE TABLE mock_users (id INTEGER, name TEXT, email TEXT, phone TEXT, city TEXT, company TEXT, active BOOLEAN, joined TEXT);"];
  for (const row of data) {
    const values = headers.map((h) => {
      const v = row[h as keyof typeof row];
      return typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
    });
    lines.push(`INSERT INTO mock_users (${cols}) VALUES (${values.join(", ")});`);
  }
  return lines.join("\n");
}

/* ── Nginx config ────────────────────────────────────────────────────────── */

export interface NginxConfigOptions {
  domain: string;
  root: string;
  proxyTarget: string;
  port: string;
  ssl: boolean;
  spa: boolean;
}

export function generateNginxConfig(options: NginxConfigOptions): string {
  const domain = options.domain.trim().toLowerCase();
  if (!/^[a-z0-9.-]+$/.test(domain)) throw new Error("Enter a valid domain such as example.com.");
  const root = options.root.trim() || "/var/www/html";
  if (!root.startsWith("/")) throw new Error("Document root must be an absolute path.");
  const proxy = options.proxyTarget.trim();
  if (proxy && !/^https?:\/\/[A-Za-z0-9.:_-]+$/.test(proxy)) throw new Error("Proxy target must start with http:// or https://.");
  const port = options.port.trim() || (options.ssl ? "443" : "80");
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) throw new Error("Port must be between 1 and 65535.");
  const listen = options.ssl ? `${port} ssl http2` : port;
  const lines = [
    "server {",
    `    listen ${listen};`,
    options.ssl && port === "443" ? "    listen [::]:443 ssl http2;" : "",
    `    server_name ${domain} www.${domain};`,
    options.ssl ? "" : "",
    "    # Security headers",
    "    add_header X-Content-Type-Options nosniff always;",
    "    add_header X-Frame-Options SAMEORIGIN always;",
    "    add_header Referrer-Policy strict-origin-when-cross-origin always;",
    "",
  ].filter((line, i, arr) => !(line === "" && arr[i - 1] === ""));
  if (options.ssl) {
    lines.push(
      `    ssl_certificate     /etc/letsencrypt/live/${domain}/fullchain.pem;`,
      `    ssl_certificate_key /etc/letsencrypt/live/${domain}/privkey.pem;`,
      "    ssl_protocols TLSv1.2 TLSv1.3;",
      ""
    );
  }
  if (proxy) {
    lines.push(
      "    location / {",
      `        proxy_pass ${proxy};`,
      "        proxy_http_version 1.1;",
      "        proxy_set_header Host $host;",
      "        proxy_set_header X-Real-IP $remote_addr;",
      "        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;",
      "        proxy_set_header X-Forwarded-Proto $scheme;",
      "    }",
      ""
    );
  } else {
    lines.push(
      `    root ${root};`,
      "    index index.html;",
      "",
      "    location / {",
      options.spa ? "        try_files $uri $uri/ /index.html;" : "        try_files $uri $uri/ =404;",
      "    }",
      ""
    );
  }
  lines.push(
    "    location ~* \\.(?:css|js|png|jpg|jpeg|gif|svg|webp|woff2)$ {",
    "        expires 30d;",
    "        add_header Cache-Control \"public, immutable\";",
    "    }",
    "}"
  );
  return lines.join("\n");
}

/* ── Reference data ──────────────────────────────────────────────────────── */

export const MIME_TYPES: { type: string; ext: string; description: string }[] = [
  { type: "application/json", ext: ".json", description: "JSON data" },
  { type: "application/pdf", ext: ".pdf", description: "PDF document" },
  { type: "application/zip", ext: ".zip", description: "ZIP archive" },
  { type: "application/xml", ext: ".xml", description: "XML data" },
  { type: "application/javascript", ext: ".js", description: "JavaScript source" },
  { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ext: ".xlsx", description: "Excel workbook" },
  { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: ".docx", description: "Word document" },
  { type: "application/octet-stream", ext: ".bin", description: "Generic binary data" },
  { type: "application/wasm", ext: ".wasm", description: "WebAssembly module" },
  { type: "audio/mpeg", ext: ".mp3", description: "MP3 audio" },
  { type: "audio/ogg", ext: ".ogg", description: "Ogg audio" },
  { type: "audio/wav", ext: ".wav", description: "WAV audio" },
  { type: "font/woff2", ext: ".woff2", description: "WOFF2 web font" },
  { type: "image/avif", ext: ".avif", description: "AVIF image" },
  { type: "image/gif", ext: ".gif", description: "GIF image" },
  { type: "image/jpeg", ext: ".jpg", description: "JPEG image" },
  { type: "image/png", ext: ".png", description: "PNG image" },
  { type: "image/svg+xml", ext: ".svg", description: "SVG vector image" },
  { type: "image/webp", ext: ".webp", description: "WebP image" },
  { type: "multipart/form-data", ext: "form", description: "Multipart form upload" },
  { type: "text/css", ext: ".css", description: "CSS stylesheet" },
  { type: "text/csv", ext: ".csv", description: "Comma-separated values" },
  { type: "text/html", ext: ".html", description: "HTML document" },
  { type: "text/markdown", ext: ".md", description: "Markdown text" },
  { type: "text/plain", ext: ".txt", description: "Plain text" },
  { type: "text/tab-separated-values", ext: ".tsv", description: "Tab-separated values" },
  { type: "video/mp4", ext: ".mp4", description: "MP4 video" },
  { type: "video/webm", ext: ".webm", description: "WebM video" },
];

export function filterMimeTypes(query: string): typeof MIME_TYPES {
  const q = query.trim().toLowerCase().replace(/^\./, "");
  if (!q) return MIME_TYPES;
  return MIME_TYPES.filter((m) => `${m.type} ${m.ext} ${m.description}`.toLowerCase().includes(q));
}

export const REGEX_CHEAT_SHEET: { token: string; meaning: string; example: string }[] = [
  { token: ".", meaning: "Any character except a newline", example: "a.c" },
  { token: "^", meaning: "Start of string or line", example: "^Hello" },
  { token: "$", meaning: "End of string or line", example: "world$" },
  { token: "*", meaning: "Zero or more of the previous token", example: "ab*c" },
  { token: "+", meaning: "One or more of the previous token", example: "ab+c" },
  { token: "?", meaning: "Zero or one of the previous token", example: "colou?r" },
  { token: "{n,m}", meaning: "Between n and m repetitions", example: "\\d{2,4}" },
  { token: "[abc]", meaning: "Any one character in the set", example: "[aeiou]" },
  { token: "[^abc]", meaning: "Any character not in the set", example: "[^0-9]" },
  { token: "\\d", meaning: "A digit (0-9)", example: "\\d+" },
  { token: "\\w", meaning: "A word character (letter, digit, underscore)", example: "\\w+" },
  { token: "\\s", meaning: "Whitespace", example: "\\s+" },
  { token: "\\b", meaning: "Word boundary", example: "\\bcat\\b" },
  { token: "(abc)", meaning: "Capturing group", example: "(ab)+" },
  { token: "(?:abc)", meaning: "Non-capturing group", example: "(?:ab)+" },
  { token: "(?=abc)", meaning: "Positive lookahead", example: "\\w+(?=;)" },
  { token: "(?!abc)", meaning: "Negative lookahead", example: "\\w+(?!;)" },
  { token: "a|b", meaning: "Alternation (a or b)", example: "cat|dog" },
  { token: "\\1", meaning: "Backreference to group 1", example: "(\\w)\\1" },
  { token: "i flag", meaning: "Case-insensitive matching", example: "/abc/i" },
  { token: "g flag", meaning: "Find all matches", example: "/abc/g" },
  { token: "m flag", meaning: "Multiline anchors", example: "/^a/m" },
  { token: "s flag", meaning: "Dot matches newlines", example: "/a.b/s" },
];

/* ── Brokerage calculator (India, equity) ────────────────────────────────── */

export interface BrokerageInput {
  buyPrice: number;
  sellPrice: number;
  quantity: number;
  segment: "delivery" | "intraday";
  exchange: "NSE" | "BSE";
}

export interface BrokerageResult {
  turnoverBuy: number;
  turnoverSell: number;
  brokerage: number;
  stt: number;
  exchangeCharge: number;
  sebiCharge: number;
  stampDuty: number;
  gst: number;
  totalCharges: number;
  grossProfit: number;
  netProfit: number;
}

export function calculateBrokerage(input: BrokerageInput): BrokerageResult {
  const { buyPrice, sellPrice, quantity, segment, exchange } = input;
  if (![buyPrice, sellPrice, quantity].every((n) => Number.isFinite(n) && n >= 0) || quantity <= 0) {
    throw new Error("Enter positive buy price, sell price and quantity.");
  }
  const turnoverBuy = buyPrice * quantity;
  const turnoverSell = sellPrice * quantity;
  const totalTurnover = turnoverBuy + turnoverSell;
  const brokerage = Math.min(20, turnoverBuy * 0.0003) + Math.min(20, turnoverSell * 0.0003);
  const stt = segment === "delivery" ? (turnoverBuy + turnoverSell) * 0.001 : turnoverSell * 0.00025;
  const exchangeCharge = totalTurnover * (exchange === "NSE" ? 0.0000297 : 0.0000375);
  const sebiCharge = totalTurnover * 0.000001;
  const stampDuty = segment === "delivery" ? turnoverBuy * 0.00015 : turnoverBuy * 0.00003;
  const gst = (brokerage + exchangeCharge + sebiCharge) * 0.18;
  const totalCharges = brokerage + stt + exchangeCharge + sebiCharge + stampDuty + gst;
  const grossProfit = turnoverSell - turnoverBuy;
  return {
    turnoverBuy,
    turnoverSell,
    brokerage,
    stt,
    exchangeCharge,
    sebiCharge,
    stampDuty,
    gst,
    totalCharges,
    grossProfit,
    netProfit: grossProfit - totalCharges,
  };
}

export function formatBrokerage(input: BrokerageInput): string {
  const r = calculateBrokerage(input);
  const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return [
    `Segment:         ${input.segment === "delivery" ? "Equity delivery" : "Equity intraday"} (${input.exchange})`,
    `Buy turnover:    ${inr(r.turnoverBuy)}`,
    `Sell turnover:   ${inr(r.turnoverSell)}`,
    `Brokerage:       ${inr(r.brokerage)}`,
    `STT:             ${inr(r.stt)}`,
    `Exchange charge: ${inr(r.exchangeCharge)}`,
    `SEBI charge:     ${inr(r.sebiCharge)}`,
    `Stamp duty:      ${inr(r.stampDuty)}`,
    `GST (18%):       ${inr(r.gst)}`,
    `Total charges:   ${inr(r.totalCharges)}`,
    `Gross P&L:       ${inr(r.grossProfit)}`,
    `Net P&L:         ${inr(r.netProfit)}`,
    "",
    "Rates are indicative and may change. Check your broker and exchange schedules before trading.",
  ].join("\n");
}

/* ── JSON to TypeScript/other helpers used by other tools ────────────────── */

export function parseCsvObjects(text: string): Record<string, string>[] {
  const rows = parseDelimited(text);
  if (rows.length < 2) throw new Error("CSV needs a header and at least one row.");
  const table = matrixToObjects(rows);
  return table.rows.map((row) => Object.fromEntries(table.headers.map((header, index) => [header, row[index] ?? ""])));
}
