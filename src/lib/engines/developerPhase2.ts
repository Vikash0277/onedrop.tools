function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXmlText(value: string): string {
  return value
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

function sanitizeXmlTag(tag: string): string {
  const cleaned = tag.replace(/[^a-zA-Z0-9_.-]/g, "_");
  return /^[a-zA-Z_]/.test(cleaned) ? cleaned : `item_${cleaned}`;
}

function nodeToXml(key: string, value: unknown, indent: number): string {
  const pad = "  ".repeat(indent);
  const tag = sanitizeXmlTag(key);

  if (value === null || value === undefined) {
    return `${pad}<${tag} />`;
  }
  if (Array.isArray(value)) {
    return value.map((item) => nodeToXml(tag, item, indent)).join("\n");
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return `${pad}<${tag} />`;
    const inner = entries
      .map(([childKey, childValue]) => nodeToXml(childKey, childValue, indent + 1))
      .join("\n");
    return `${pad}<${tag}>\n${inner}\n${pad}</${tag}>`;
  }
  return `${pad}<${tag}>${escapeXmlText(String(value))}</${tag}>`;
}

export function jsonToXml(input: string, rootName = "root"): string {
  if (!input.trim()) throw new Error("Paste JSON input to convert.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : "Invalid JSON syntax.");
  }

  const root = sanitizeXmlTag(rootName || "root");
  if (Array.isArray(parsed)) {
    const items = parsed.map((item) => nodeToXml("item", item, 1)).join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n${items}\n</${root}>`;
  }
  if (parsed !== null && typeof parsed === "object") {
    const entries = Object.entries(parsed as Record<string, unknown>);
    if (entries.length === 1 && !Array.isArray(entries[0][1])) {
      return `<?xml version="1.0" encoding="UTF-8"?>\n${nodeToXml(entries[0][0], entries[0][1], 0)}`;
    }
    return `<?xml version="1.0" encoding="UTF-8"?>\n${nodeToXml(root, parsed, 0)}`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n${nodeToXml(root, parsed, 0)}`;
}

interface XmlElementNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlElementNode[];
  text: string;
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(raw)) !== null) {
    attrs[match[1]] = unescapeXmlText(match[2] ?? match[3] ?? "");
  }
  return attrs;
}

function xmlNodeToJs(node: XmlElementNode): unknown {
  const hasAttrs = Object.keys(node.attrs).length > 0;
  if (node.children.length === 0) {
    if (!hasAttrs) {
      const t = node.text.trim();
      if (t === "true") return true;
      if (t === "false") return false;
      if (t !== "" && !Number.isNaN(Number(t))) return Number(t);
      return t;
    }
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node.attrs)) {
      obj[`@${k}`] = v;
    }
    if (node.text.trim()) obj["#text"] = node.text.trim();
    return obj;
  }

  const obj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node.attrs)) {
    obj[`@${k}`] = v;
  }
  for (const child of node.children) {
    const val = xmlNodeToJs(child);
    if (child.tag in obj) {
      const existing = obj[child.tag];
      if (Array.isArray(existing)) existing.push(val);
      else obj[child.tag] = [existing, val];
    } else {
      obj[child.tag] = val;
    }
  }
  return obj;
}

export function xmlToJson(input: string): string {
  const cleaned = input
    .trim()
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
  if (!cleaned) throw new Error("Paste XML input to convert.");

  const stack: XmlElementNode[] = [];
  let root: XmlElementNode | null = null;
  const tokenRegex = /<(\/?)([a-zA-Z_][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match[5] !== undefined) {
      const text = unescapeXmlText(match[5]);
      if (stack.length > 0 && text.trim()) {
        stack[stack.length - 1].text += text.trim();
      }
      continue;
    }
    const isClosing = match[1] === "/";
    const tag = match[2];
    const attrRaw = match[3] ?? "";
    const selfClosing = match[4] === "/";

    if (isClosing) {
      const popped = stack.pop();
      if (!popped || popped.tag !== tag) {
        throw new Error(`Mismatched closing tag </${tag}>.`);
      }
    } else {
      const node: XmlElementNode = {
        tag,
        attrs: parseAttributes(attrRaw),
        children: [],
        text: "",
      };
      if (stack.length > 0) {
        stack[stack.length - 1].children.push(node);
      } else {
        if (root) throw new Error("XML must have a single root element.");
        root = node;
      }
      if (!selfClosing) {
        stack.push(node);
      }
    }
  }

  if (stack.length > 0) {
    throw new Error(`Unclosed XML tag <${stack[stack.length - 1].tag}>.`);
  }
  if (!root) throw new Error("No valid XML root element found.");

  return JSON.stringify({ [root.tag]: xmlNodeToJs(root) }, null, 2);
}

export interface JsonDiffEntry {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
}

function walkJsonDiff(
  a: unknown,
  b: unknown,
  path: string,
  out: JsonDiffEntry[]
) {
  if (Object.is(a, b)) return;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    out.push({ path: path || "$", kind: "changed", before: a, after: b });
    return;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i += 1) {
      const itemPath = `${path || "$"}[${i}]`;
      if (i >= a.length) {
        out.push({ path: itemPath, kind: "added", after: b[i] });
      } else if (i >= b.length) {
        out.push({ path: itemPath, kind: "removed", before: a[i] });
      } else {
        walkJsonDiff(a[i], b[i], itemPath, out);
      }
    }
    return;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(objA), ...Object.keys(objB)])).sort();
  for (const key of keys) {
    const nextPath = path ? `${path}.${key}` : `$.${key}`;
    if (!(key in objA)) {
      out.push({ path: nextPath, kind: "added", after: objB[key] });
    } else if (!(key in objB)) {
      out.push({ path: nextPath, kind: "removed", before: objA[key] });
    } else {
      walkJsonDiff(objA[key], objB[key], nextPath, out);
    }
  }
}

export function diffJsonStrings(leftJson: string, rightJson: string): JsonDiffEntry[] {
  if (!leftJson.trim() || !rightJson.trim()) {
    throw new Error("Paste JSON into both panels to compare.");
  }
  let left: unknown;
  let right: unknown;
  try {
    left = JSON.parse(leftJson);
  } catch (err) {
    throw new Error(`Left JSON error: ${err instanceof Error ? err.message : "Invalid JSON"}`);
  }
  try {
    right = JSON.parse(rightJson);
  } catch (err) {
    throw new Error(`Right JSON error: ${err instanceof Error ? err.message : "Invalid JSON"}`);
  }

  const entries: JsonDiffEntry[] = [];
  walkJsonDiff(left, right, "$", entries);
  return entries;
}

export function evaluateJsonPath(jsonInput: string, pathExpr: string): unknown[] {
  if (!jsonInput.trim()) throw new Error("Paste JSON data to query.");
  const expr = pathExpr.trim();
  if (!expr || !expr.startsWith("$")) {
    throw new Error("JSONPath must start with $ (for example $.store.book[*].author).");
  }

  let root: unknown;
  try {
    root = JSON.parse(jsonInput);
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : "Invalid JSON syntax.");
  }

  if (expr === "$") return [root];

  const tokens: Array<{ type: "prop" | "index" | "wildcard" | "recursive"; key?: string; index?: number }> = [];
  let cursor = 1;
  while (cursor < expr.length) {
    if (expr.startsWith("..", cursor)) {
      cursor += 2;
      const m = /^[a-zA-Z0-9_$-]+/.exec(expr.slice(cursor));
      if (!m) throw new Error(`Invalid recursive descent near index ${cursor}.`);
      tokens.push({ type: "recursive", key: m[0] });
      cursor += m[0].length;
    } else if (expr[cursor] === ".") {
      cursor += 1;
      if (expr[cursor] === "*") {
        tokens.push({ type: "wildcard" });
        cursor += 1;
      } else {
        const m = /^[a-zA-Z0-9_$-]+/.exec(expr.slice(cursor));
        if (!m) throw new Error(`Invalid property token near index ${cursor}.`);
        tokens.push({ type: "prop", key: m[0] });
        cursor += m[0].length;
      }
    } else if (expr[cursor] === "[") {
      const close = expr.indexOf("]", cursor);
      if (close === -1) throw new Error("Unclosed bracket [ in JSONPath.");
      const inside = expr.slice(cursor + 1, close).trim();
      if (inside === "*") {
        tokens.push({ type: "wildcard" });
      } else if (/^-?\d+$/.test(inside)) {
        tokens.push({ type: "index", index: Number(inside) });
      } else if (
        (inside.startsWith("'") && inside.endsWith("'")) ||
        (inside.startsWith('"') && inside.endsWith('"'))
      ) {
        tokens.push({ type: "prop", key: inside.slice(1, -1) });
      } else {
        throw new Error(`Unsupported bracket expression [${inside}].`);
      }
      cursor = close + 1;
    } else {
      throw new Error(`Unexpected character "${expr[cursor]}" in JSONPath.`);
    }
  }

  let current: unknown[] = [root];
  for (const token of tokens) {
    const next: unknown[] = [];
    for (const node of current) {
      if (token.type === "prop" && token.key !== undefined) {
        if (node !== null && typeof node === "object" && !Array.isArray(node)) {
          const rec = node as Record<string, unknown>;
          if (token.key in rec) next.push(rec[token.key]);
        }
      } else if (token.type === "index" && token.index !== undefined) {
        if (Array.isArray(node)) {
          const idx = token.index < 0 ? node.length + token.index : token.index;
          if (idx >= 0 && idx < node.length) next.push(node[idx]);
        }
      } else if (token.type === "wildcard") {
        if (Array.isArray(node)) next.push(...node);
        else if (node !== null && typeof node === "object") {
          next.push(...Object.values(node as Record<string, unknown>));
        }
      } else if (token.type === "recursive" && token.key !== undefined) {
        const key = token.key;
        const collect = (val: unknown) => {
          if (val === null || typeof val !== "object") return;
          if (Array.isArray(val)) {
            for (const item of val) collect(item);
          } else {
            const rec = val as Record<string, unknown>;
            if (key in rec) next.push(rec[key]);
            for (const child of Object.values(rec)) collect(child);
          }
        };
        collect(node);
      }
    }
    current = next;
  }

  return current;
}

export function minifyHtml(input: string): string {
  if (!input.trim()) return "";
  return input
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const NAMED_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const REVERSE_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&copy;": "©",
  "&reg;": "®",
  "&trade;": "™",
};

export function encodeHtmlEntities(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => NAMED_ENTITIES[ch] ?? ch);
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&[a-zA-Z0-9]+;/g, (entity) => REVERSE_ENTITIES[entity] ?? entity);
}

const CROCKFORD_BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function generateUlid(
  timestampMs: number = Date.now(),
  randomBytes?: Uint8Array
): string {
  let time = Math.max(0, Math.floor(timestampMs));
  let timeChars = "";
  for (let i = 0; i < 10; i += 1) {
    timeChars = CROCKFORD_BASE32[time % 32] + timeChars;
    time = Math.floor(time / 32);
  }

  const rand = randomBytes ?? globalThis.crypto.getRandomValues(new Uint8Array(16));
  let randChars = "";
  for (let i = 0; i < 16; i += 1) {
    randChars += CROCKFORD_BASE32[rand[i] % 32];
  }
  return timeChars + randChars;
}

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function explainCronField(field: string, unit: string, names?: string[]): string {
  if (field === "*") return `every ${unit}`;
  if (field.startsWith("*/")) {
    const step = Number(field.slice(2));
    if (!Number.isFinite(step) || step <= 0) throw new Error(`Invalid step "${field}"`);
    return `every ${step} ${unit}${step === 1 ? "" : "s"}`;
  }
  if (field.includes(",")) {
    const parts = field.split(",").map((part) => {
      const idx = Number(part);
      return names && Number.isInteger(idx) && names[idx] ? names[idx] : part;
    });
    return `at ${unit} ${parts.join(", ")}`;
  }
  if (field.includes("-")) {
    const [start, end] = field.split("-");
    const s = names && names[Number(start)] ? names[Number(start)] : start;
    const e = names && names[Number(end)] ? names[Number(end)] : end;
    return `${unit}s ${s} through ${e}`;
  }
  const idx = Number(field);
  if (names && Number.isInteger(idx) && names[idx]) {
    return `on ${names[idx]}`;
  }
  return `at ${unit} ${field}`;
}

export function explainCronExpression(expression: string): {
  summary: string;
  fields: Array<{ label: string; value: string; meaning: string }>;
} {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new Error("Enter a standard 5-field cron expression (minute hour day month weekday).");
  }
  const [minute, hour, dom, month, dow] = parts;
  const fields = [
    { label: "Minute", value: minute, meaning: explainCronField(minute, "minute") },
    { label: "Hour", value: hour, meaning: explainCronField(hour, "hour") },
    { label: "Day of month", value: dom, meaning: explainCronField(dom, "day") },
    { label: "Month", value: month, meaning: explainCronField(month, "month", MONTH_NAMES) },
    { label: "Day of week", value: dow, meaning: explainCronField(dow, "weekday", WEEKDAY_NAMES) },
  ];

  const timeDesc =
    minute === "0" && hour === "0"
      ? "At midnight"
      : minute.startsWith("*/") && hour === "*"
        ? `Every ${minute.slice(2)} minutes`
        : hour === "*"
          ? `At minute ${minute} past every hour`
          : `At ${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`;

  const summary = `${timeDesc}, ${fields[2].meaning}, ${fields[3].meaning}, ${fields[4].meaning}.`;
  return { summary, fields };
}

export interface ParsedUserAgent {
  browser: string;
  os: string;
  deviceType: "Desktop" | "Mobile" | "Tablet" | "Bot";
  engine: string;
}

export function parseUserAgent(ua: string): ParsedUserAgent {
  const s = ua.trim();
  if (!s) throw new Error("Paste a User-Agent string to inspect.");

  const isBot = /bot|crawler|spider|slurp|bingpreview|lighthouse/i.test(s);
  const deviceType: ParsedUserAgent["deviceType"] = isBot
    ? "Bot"
    : /ipad|tablet|playbook|silk/i.test(s)
      ? "Tablet"
      : /mobi|iphone|android.*mobile|windows phone/i.test(s)
        ? "Mobile"
        : "Desktop";

  let browser = "Unknown";
  const edge = /Edg(?:e|A|iOS)?\/([\d.]+)/.exec(s);
  const opera = /OPR\/([\d.]+)/.exec(s);
  const chrome = /Chrome\/([\d.]+)/.exec(s);
  const firefox = /Firefox\/([\d.]+)/.exec(s);
  const safari = /Version\/([\d.]+).*Safari\//.exec(s);
  if (edge) browser = `Microsoft Edge ${edge[1]}`;
  else if (opera) browser = `Opera ${opera[1]}`;
  else if (chrome) browser = `Chrome ${chrome[1]}`;
  else if (firefox) browser = `Firefox ${firefox[1]}`;
  else if (safari) browser = `Safari ${safari[1]}`;

  let os = "Unknown";
  if (/Windows NT 10\.0/i.test(s)) os = "Windows 10/11";
  else if (/Windows NT/i.test(s)) os = "Windows";
  else if (/Android ([\d.]+)/i.test(s)) os = `Android ${/Android ([\d.]+)/i.exec(s)?.[1] ?? ""}`.trim();
  else if (/iPhone OS ([\d_]+)/i.test(s)) os = `iOS ${(/iPhone OS ([\d_]+)/i.exec(s)?.[1] ?? "").replace(/_/g, ".")}`;
  else if (/Mac OS X ([\d_]+)/i.test(s)) os = `macOS ${(/Mac OS X ([\d_]+)/i.exec(s)?.[1] ?? "").replace(/_/g, ".")}`;
  else if (/Linux/i.test(s)) os = "Linux";

  let engine = "Unknown";
  if (/Gecko\/\d+/i.test(s) && /Firefox/i.test(s)) engine = "Gecko";
  else if (/AppleWebKit\/([\d.]+)/i.test(s)) {
    engine = /Chrome|Edg|OPR/i.test(s) ? "Blink" : "WebKit";
  }

  return { browser, os, deviceType, engine };
}

export interface HttpStatusEntry {
  code: number;
  title: string;
  category: "1xx" | "2xx" | "3xx" | "4xx" | "5xx";
  description: string;
}

export const HTTP_STATUS_CODES: HttpStatusEntry[] = [
  { code: 100, title: "Continue", category: "1xx", description: "Initial part of the request has been received; client may proceed." },
  { code: 101, title: "Switching Protocols", category: "1xx", description: "Server agrees to switch protocols, such as upgrading to WebSockets." },
  { code: 200, title: "OK", category: "2xx", description: "Request succeeded and the response contains the requested payload." },
  { code: 201, title: "Created", category: "2xx", description: "Request succeeded and a new resource was created." },
  { code: 204, title: "No Content", category: "2xx", description: "Request succeeded with no response body to return." },
  { code: 206, title: "Partial Content", category: "2xx", description: "Server is delivering only part of the resource due to a Range header." },
  { code: 301, title: "Moved Permanently", category: "3xx", description: "Resource has permanently moved to a new canonical URL." },
  { code: 302, title: "Found", category: "3xx", description: "Resource is temporarily located at a different URL." },
  { code: 304, title: "Not Modified", category: "3xx", description: "Cached version is still valid; no need to re-transmit the body." },
  { code: 307, title: "Temporary Redirect", category: "3xx", description: "Temporary redirect preserving the original HTTP method." },
  { code: 308, title: "Permanent Redirect", category: "3xx", description: "Permanent redirect preserving the original HTTP method." },
  { code: 400, title: "Bad Request", category: "4xx", description: "Server could not understand the request due to invalid syntax or parameters." },
  { code: 401, title: "Unauthorized", category: "4xx", description: "Authentication is required or provided credentials are invalid." },
  { code: 403, title: "Forbidden", category: "4xx", description: "Client is authenticated or known, but lacks permission for the resource." },
  { code: 404, title: "Not Found", category: "4xx", description: "Requested resource could not be found on the server." },
  { code: 405, title: "Method Not Allowed", category: "4xx", description: "HTTP method is not supported for the target endpoint." },
  { code: 409, title: "Conflict", category: "4xx", description: "Request conflicts with the current state of the target resource." },
  { code: 413, title: "Payload Too Large", category: "4xx", description: "Request body exceeds the server's size limit." },
  { code: 422, title: "Unprocessable Entity", category: "4xx", description: "Request is syntactically valid but failed semantic validation." },
  { code: 429, title: "Too Many Requests", category: "4xx", description: "Client has sent too many requests in a given time window (rate limit)." },
  { code: 500, title: "Internal Server Error", category: "5xx", description: "Server encountered an unexpected condition that prevented fulfilling the request." },
  { code: 502, title: "Bad Gateway", category: "5xx", description: "Upstream server returned an invalid response to the gateway or proxy." },
  { code: 503, title: "Service Unavailable", category: "5xx", description: "Server is temporarily overloaded or down for maintenance." },
  { code: 504, title: "Gateway Timeout", category: "5xx", description: "Upstream server did not respond within the proxy timeout window." },
];

export interface ChmodMatrix {
  owner: { read: boolean; write: boolean; execute: boolean };
  group: { read: boolean; write: boolean; execute: boolean };
  others: { read: boolean; write: boolean; execute: boolean };
}

function tripleToDigit(p: { read: boolean; write: boolean; execute: boolean }): number {
  return (p.read ? 4 : 0) + (p.write ? 2 : 0) + (p.execute ? 1 : 0);
}

function tripleToSymbolic(p: { read: boolean; write: boolean; execute: boolean }): string {
  return `${p.read ? "r" : "-"}${p.write ? "w" : "-"}${p.execute ? "x" : "-"}`;
}

export function chmodToStrings(matrix: ChmodMatrix): {
  octal: string;
  symbolic: string;
  command: string;
} {
  const octal = `${tripleToDigit(matrix.owner)}${tripleToDigit(matrix.group)}${tripleToDigit(matrix.others)}`;
  const symbolic = `${tripleToSymbolic(matrix.owner)}${tripleToSymbolic(matrix.group)}${tripleToSymbolic(matrix.others)}`;
  return { octal, symbolic, command: `chmod ${octal} file` };
}

export function octalToChmod(octal: string): ChmodMatrix {
  const cleaned = octal.trim();
  if (!/^[0-7]{3}$/.test(cleaned)) {
    throw new Error("Enter a 3-digit octal permission like 755 or 644.");
  }
  const parseDigit = (ch: string) => {
    const n = Number(ch);
    return {
      read: (n & 4) !== 0,
      write: (n & 2) !== 0,
      execute: (n & 1) !== 0,
    };
  };
  return {
    owner: parseDigit(cleaned[0]),
    group: parseDigit(cleaned[1]),
    others: parseDigit(cleaned[2]),
  };
}

export const GITIGNORE_TEMPLATES: Record<string, string[]> = {
  node: ["node_modules/", "npm-debug.log*", "yarn-error.log*", "pnpm-debug.log*", ".env", ".env.local", "dist/", "build/"],
  nextjs: [".next/", "out/", ".vercel/", ".open-next/", ".wrangler/", "next-env.d.ts"],
  python: ["__pycache__/", "*.py[cod]", ".venv/", "venv/", ".pytest_cache/", ".mypy_cache/", "*.egg-info/"],
  go: ["bin/", "*.exe", "*.test", "*.out", "coverage.txt"],
  rust: ["target/", "Cargo.lock"],
  macos: [".DS_Store", ".AppleDouble", ".LSOverride"],
  windows: ["Thumbs.db", "Desktop.ini", "*.lnk"],
  vscode: [".vscode/*", "!.vscode/extensions.json", "!.vscode/settings.json"],
  jetbrains: [".idea/", "*.iml"],
};

export function buildGitignore(selectedKeys: string[]): string {
  const sections: string[] = [];
  for (const key of selectedKeys) {
    const rules = GITIGNORE_TEMPLATES[key];
    if (!rules) continue;
    sections.push(`# ${key}\n${rules.join("\n")}`);
  }
  return sections.join("\n\n");
}

function tokenizeShell(command: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;
  let escape = false;

  const cleaned = command.replace(/\\\r?\n/g, " ");
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

export function curlToFetch(curlCommand: string): string {
  const tokens = tokenizeShell(curlCommand.trim());
  if (tokens.length === 0) throw new Error("Paste a cURL command to convert.");
  if (tokens[0] === "curl") tokens.shift();

  let url = "";
  let method = "";
  const headers: Record<string, string> = {};
  const dataParts: string[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === "-X" || tok === "--request") {
      method = (tokens[++i] ?? "GET").toUpperCase();
    } else if (tok === "-H" || tok === "--header") {
      const headerLine = tokens[++i] ?? "";
      const colon = headerLine.indexOf(":");
      if (colon > 0) {
        headers[headerLine.slice(0, colon).trim()] = headerLine.slice(colon + 1).trim();
      }
    } else if (tok === "-d" || tok === "--data" || tok === "--data-raw" || tok === "--data-binary") {
      dataParts.push(tokens[++i] ?? "");
    } else if (tok === "-u" || tok === "--user") {
      const creds = tokens[++i] ?? "";
      headers["Authorization"] = `Basic ${btoa(creds)}`;
    } else if (tok === "--url") {
      url = tokens[++i] ?? "";
    } else if (!tok.startsWith("-") && !url) {
      url = tok;
    }
  }

  if (!url) throw new Error("Could not find a target URL in the cURL command.");
  const finalMethod = method || (dataParts.length > 0 ? "POST" : "GET");
  const init: Record<string, unknown> = {};
  if (finalMethod !== "GET") init.method = finalMethod;
  if (Object.keys(headers).length > 0) init.headers = headers;
  if (dataParts.length > 0) {
    const rawBody = dataParts.join("&");
    try {
      init.body = JSON.parse(rawBody);
    } catch {
      init.body = rawBody;
    }
  }

  if (Object.keys(init).length === 0) {
    return `const response = await fetch(${JSON.stringify(url)});\nconst data = await response.json();`;
  }

  const lines: string[] = [];
  if (init.method) lines.push(`  method: ${JSON.stringify(init.method)},`);
  if (init.headers) {
    lines.push(`  headers: ${JSON.stringify(init.headers, null, 2).replace(/\n/g, "\n  ")},`);
  }
  if ("body" in init) {
    const bodyCode =
      typeof init.body === "string"
        ? JSON.stringify(init.body)
        : `JSON.stringify(${JSON.stringify(init.body, null, 2).replace(/\n/g, "\n  ")})`;
    lines.push(`  body: ${bodyCode},`);
  }

  return `const response = await fetch(${JSON.stringify(url)}, {\n${lines.join("\n")}\n});\nconst data = await response.json();`;
}

export function parseQueryString(input: string): Array<{ key: string; value: string }> {
  const trimmed = input.trim();
  if (!trimmed) return [];
  let query = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    const url = new URL(trimmed);
    query = url.search;
  }
  const clean = query.startsWith("?") ? query.slice(1) : query;
  if (!clean) return [];
  const params = new URLSearchParams(clean);
  const out: Array<{ key: string; value: string }> = [];
  params.forEach((value, key) => {
    out.push({ key, value });
  });
  return out;
}

export interface ParsedUrlDetails {
  href: string;
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  pathname: string;
  search: string;
  hash: string;
  params: Array<{ key: string; value: string }>;
}

export function parseUrlDetails(input: string): ParsedUrlDetails {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Paste a URL to inspect.");
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Enter a valid full URL including protocol (for example https://example.com).");
  }
  const params: Array<{ key: string; value: string }> = [];
  url.searchParams.forEach((value, key) => {
    params.push({ key, value });
  });
  return {
    href: url.href,
    protocol: url.protocol.replace(/:$/, ""),
    username: url.username,
    password: url.password,
    hostname: url.hostname,
    port: url.port,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    params,
  };
}

export function escapeJsonString(input: string): string {
  const serialized = JSON.stringify(input);
  return serialized.slice(1, -1);
}

export function unescapeJsonString(input: string): string {
  const trimmed = input.trim();
  const wrapped =
    trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2
      ? trimmed
      : `"${input.replace(/(?<!\\)"/g, '\\"')}"`;
  try {
    const parsed = JSON.parse(wrapped);
    return typeof parsed === "string" ? parsed : String(parsed);
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : "Could not unescape JSON string."
    );
  }
}

export function optimizeSvg(svgInput: string): {
  output: string;
  beforeBytes: number;
  afterBytes: number;
} {
  const trimmed = svgInput.trim();
  if (!trimmed || !/<svg[\s>]/i.test(trimmed)) {
    throw new Error("Paste valid SVG markup containing an <svg> element.");
  }
  const beforeBytes = new TextEncoder().encode(svgInput).length;
  const output = trimmed
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, "")
    .replace(/\s+(?:id|data-name)=["'][^"']*["']/gi, "")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .replace(/(\d+\.\d{3})\d+/g, "$1")
    .trim();
  const afterBytes = new TextEncoder().encode(output).length;
  return { output, beforeBytes, afterBytes };
}
