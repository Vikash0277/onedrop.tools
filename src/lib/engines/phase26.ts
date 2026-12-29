import { stringify as stringifyYaml } from "yaml";
import { matrixToObjects, parseDelimited, serializeDelimited } from "./dataPhase1";

/* ── CSV / table helpers ─────────────────────────────────────────────────── */

export function csvToYaml(text: string): string {
  const rows = parseDelimited(text);
  if (rows.length < 2) throw new Error("Add a CSV header row and at least one data row.");
  const table = matrixToObjects(rows);
  const objects = table.rows.map((row) =>
    Object.fromEntries(table.headers.map((header, index) => [header, row[index] ?? ""]))
  );
  return stringifyYaml(objects).trimEnd();
}

export function csvSplit(text: string, rowsPerPart: number): string {
  const rows = parseDelimited(text);
  if (rows.length === 0) throw new Error("Add CSV text to split.");
  if (!Number.isFinite(rowsPerPart) || rowsPerPart < 1) throw new Error("Rows per part must be at least 1.");
  const size = Math.floor(rowsPerPart);
  const header = rows[0];
  const body = rows.slice(1);
  if (body.length === 0) return serializeDelimited(rows);
  const parts: string[] = [];
  for (let i = 0; i < body.length; i += size) {
    const chunk = body.slice(i, i + size);
    parts.push(`--- Part ${parts.length + 1} (${chunk.length} rows) ---\n${serializeDelimited([header, ...chunk])}`);
  }
  return parts.join("\n\n");
}

/* ── curl to Python ──────────────────────────────────────────────────────── */

function shellTokens(command: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: "'" | '"' | null = null;
  const text = command.replace(/\\\r?\n/g, " ");
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      else if (ch === "\\" && quote === '"' && i + 1 < text.length) {
        i += 1;
        current += text[i];
      } else current += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "\\" && i + 1 < text.length) {
      i += 1;
      current += text[i];
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
    } else current += ch;
  }
  if (quote) throw new Error("Unclosed quote in the curl command.");
  if (current) tokens.push(current);
  return tokens;
}

export function curlToPython(command: string): string {
  const trimmed = command.trim();
  if (!/^curl\s/i.test(trimmed)) throw new Error("Start with a curl command copied from your terminal.");
  const tokens = shellTokens(trimmed).slice(1);
  let url = "";
  let method = "";
  const headers: string[] = [];
  const data: string[] = [];
  let user = "";
  let compressed = false;
  let insecure = false;
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const next = () => {
      i += 1;
      return tokens[i] ?? "";
    };
    if (token === "-X" || token === "--request") method = next().toUpperCase();
    else if (token === "-H" || token === "--header") headers.push(next());
    else if (token === "-d" || token === "--data" || token === "--data-raw" || token === "--data-binary") data.push(next());
    else if (token === "-u" || token === "--user") user = next();
    else if (token === "--compressed") compressed = true;
    else if (token === "-k" || token === "--insecure") insecure = true;
    else if (token === "-A" || token === "--user-agent") headers.push(`User-Agent: ${next()}`);
    else if (token === "-b" || token === "--cookie") headers.push(`Cookie: ${next()}`);
    else if (token.startsWith("-")) {
      if (["-o", "--output", "-F", "--form", "-T", "--upload-file", "--connect-timeout", "-m", "--max-time"].includes(token)) next();
    } else if (!url) url = token;
  }
  if (!url) throw new Error("Could not find a URL in the curl command.");
  if (!method) method = data.length > 0 ? "POST" : "GET";
  const lines = ["import requests", ""];
  if (headers.length > 0) {
    lines.push("headers = {");
    for (const header of headers) {
      const idx = header.indexOf(":");
      if (idx === -1) continue;
      lines.push(`    ${JSON.stringify(header.slice(0, idx).trim())}: ${JSON.stringify(header.slice(idx + 1).trim())},`);
    }
    lines.push("}");
    lines.push("");
  }
  const args = [`${JSON.stringify(url)}`];
  if (headers.length > 0) args.push("headers=headers");
  if (data.length > 0) {
    const body = data.join("&");
    try {
      const parsed = JSON.parse(body);
      lines.push(`json_body = ${JSON.stringify(parsed)}`);
    } catch {
      lines.push(`data = ${JSON.stringify(body)}`);
    }
    args.push(data.every((d) => d.trim().startsWith("{")) ? "json=json_body" : "data=data");
  }
  if (user) {
    const [name, ...rest] = user.split(":");
    args.push(`auth=(${JSON.stringify(name)}, ${JSON.stringify(rest.join(":"))})`);
  }
  lines.push(`response = requests.${method.toLowerCase()}(${args.join(", ")})`);
  if (compressed) lines.push("response.encoding = response.encoding or 'utf-8'");
  if (insecure) lines.push("# Note: the original curl command disabled TLS verification.");
  lines.push("print(response.status_code)");
  lines.push("print(response.text)");
  return lines.join("\n");
}

/* ── Date formatting ─────────────────────────────────────────────────────── */

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

export function generateDateFormats(input: string): string {
  const value = input.trim();
  if (!value) throw new Error("Enter a date or timestamp.");
  let date = new Date(value);
  if (value === "0" || /^\d{10}$/.test(value)) date = new Date(Number(value) * 1000);
  else if (/^\d{13}$/.test(value)) date = new Date(Number(value));
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date such as 2025-01-31 or an epoch timestamp.");
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  const hh = date.getUTCHours();
  const mm = date.getUTCMinutes();
  const ss = date.getUTCSeconds();
  const day = date.getUTCDay();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return [
    `ISO 8601:        ${date.toISOString()}`,
    `Date (Y-m-d):    ${y}-${pad(m)}-${pad(d)}`,
    `US (m/d/Y):      ${m}/${d}/${y}`,
    `EU (d/m/Y):      ${d}/${m}/${y}`,
    `Long date:       ${days[day]}, ${months[m - 1]} ${d}, ${y}`,
    `Time (UTC):      ${pad(hh)}:${pad(mm)}:${pad(ss)}`,
    `Compact:         ${y}${pad(m)}${pad(d)}T${pad(hh)}${pad(mm)}${pad(ss)}Z`,
    `Epoch seconds:   ${Math.floor(date.getTime() / 1000)}`,
    `Epoch millis:    ${date.getTime()}`,
    `RFC 2822:        ${date.toUTCString()}`,
  ].join("\n");
}

export function epochToDates(input: string): string {
  const value = input.trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(value)) throw new Error("Enter a numeric Unix timestamp in seconds or milliseconds.");
  const num = Number(value);
  const ms = Math.abs(num) >= 1e12 || value.includes(".") ? num : num * 1000;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) throw new Error("That timestamp is outside the supported date range.");
  return `${generateDateFormats(String(ms))}\nRelative:        ${new Date(ms).toLocaleString("en-IN")}`;
}

/* ── Number bases ────────────────────────────────────────────────────────── */

export function decimalToHex(input: string): string {
  const value = input.trim().replace(/[,_\s]/g, "");
  if (!/^-?\d+$/.test(value)) throw new Error("Enter a whole decimal number.");
  const n = BigInt(value);
  return `${n < 0n ? "-" : ""}0x${(n < 0n ? -n : n).toString(16).toUpperCase()}`;
}

export function hexToDecimal(input: string): string {
  const value = input.trim().replace(/[,_\s]/g, "").replace(/^0x/i, "");
  if (!/^[0-9a-fA-F]+$/.test(value)) throw new Error("Enter a hexadecimal number using 0-9 and A-F.");
  return BigInt(`0x${value}`).toString(10);
}

export function octalToDecimal(input: string): string {
  const value = input.trim().replace(/[,_\s]/g, "").replace(/^0o/i, "");
  if (!/^[0-7]+$/.test(value)) throw new Error("Enter an octal number using digits 0 to 7.");
  return BigInt(`0o${value}`).toString(10);
}

/* ── HTML to structured output ───────────────────────────────────────────── */

export function htmlToJson(input: string): string {
  const html = input.trim();
  if (!html) throw new Error("Add HTML containing a table, list or headings.");
  const tableMatch = html.match(/<table[\s\S]*?<\/table>/i);
  if (tableMatch) {
    const table = tableMatch[0];
    const rows: string[][] = [];
    for (const tr of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells: string[] = [];
      for (const cell of tr[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)) {
        cells.push(cell[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length < 2) throw new Error("The HTML table needs a header row and at least one data row.");
    const headers = rows[0];
    const objects = rows.slice(1).map((row) =>
      Object.fromEntries(headers.map((h, i) => [h || `column_${i + 1}`, row[i] ?? ""]))
    );
    return JSON.stringify(objects, null, 2);
  }
  const listItems = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  );
  if (listItems.length > 0) return JSON.stringify({ items: listItems }, null, 2);
  const headings = [...html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
  }));
  if (headings.length > 0) return JSON.stringify({ headings }, null, 2);
  throw new Error("No HTML table, list or headings were found to convert.");
}

/* ── JSON code generation ────────────────────────────────────────────────── */

type SampleType =
  | { kind: "string" }
  | { kind: "number" }
  | { kind: "boolean" }
  | { kind: "unknown" }
  | { kind: "array"; item: SampleType }
  | { kind: "object"; fields: { name: string; type: SampleType }[] };

function inferType(value: unknown): SampleType {
  if (value === null || value === undefined) return { kind: "unknown" };
  if (Array.isArray(value)) return { kind: "array", item: inferType(value[0]) };
  if (typeof value === "string") return { kind: "string" };
  if (typeof value === "number") return { kind: "number" };
  if (typeof value === "boolean") return { kind: "boolean" };
  if (typeof value === "object") {
    return {
      kind: "object",
      fields: Object.entries(value as Record<string, unknown>).map(([name, v]) => ({ name, type: inferType(v) })),
    };
  }
  return { kind: "unknown" };
}

function parseRoot(input: string): unknown {
  try {
    const parsed: unknown = JSON.parse(input);
    if (parsed === null || typeof parsed !== "object") throw new Error("JSON root must be an object or array.");
    return parsed;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("JSON root")) throw err;
    throw new Error("Enter valid JSON before generating code.");
  }
}

function rootObject(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    const first = value[0];
    return first && typeof first === "object" && !Array.isArray(first) ? (first as Record<string, unknown>) : null;
  }
  if (value && typeof value === "object") return value as Record<string, unknown>;
  return null;
}

function pascal(name: string): string {
  return name
    .replace(/[^A-Za-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("") || "Item";
}

function goName(name: string): string {
  return pascal(name);
}

function goType(type: SampleType): string {
  switch (type.kind) {
    case "string": return "string";
    case "number": return "float64";
    case "boolean": return "bool";
    case "array": return `[]${goType(type.item)}`;
    case "object": return "struct";
    default: return "interface{}";
  }
}

export function jsonToGo(input: string): string {
  const parsed = parseRoot(input);
  const obj = rootObject(parsed);
  if (!obj) throw new Error("JSON to Go expects an object or an array of objects.");
  const blocks: string[] = [];
  const render = (name: string, sample: Record<string, unknown>): void => {
    const lines = [`type ${name} struct {`];
    for (const [key, value] of Object.entries(sample)) {
      const type = inferType(value);
      let typeName = goType(type);
      if (type.kind === "object") {
        const child = pascal(key);
        render(child, value as Record<string, unknown>);
        typeName = child;
      } else if (type.kind === "array" && type.item.kind === "object") {
        const child = `${pascal(key)}Item`;
        const item = Array.isArray(value) && value[0] && typeof value[0] === "object" ? (value[0] as Record<string, unknown>) : {};
        render(child, item);
        typeName = `[]${child}`;
      }
      lines.push(`\t${goName(key)} ${typeName} \`json:"${key}"\``);
    }
    lines.push("}");
    blocks.push(lines.join("\n"));
  };
  render("Root", obj);
  return blocks.join("\n\n") + "\n";
}

function javaType(type: SampleType, childName: string): string {
  switch (type.kind) {
    case "string": return "String";
    case "number": return "Double";
    case "boolean": return "Boolean";
    case "array": return `List<${javaType(type.item, childName)}>`;
    case "object": return childName;
    default: return "Object";
  }
}

export function jsonToJavaClass(input: string): string {
  const parsed = parseRoot(input);
  const obj = rootObject(parsed);
  if (!obj) throw new Error("JSON to Java expects an object or an array of objects.");
  let imports = "";
  const importsSet = new Set<string>();
  const classes: string[] = [];
  const render = (name: string, sample: Record<string, unknown>) => {
    const fields: string[] = [];
    const getters: string[] = [];
    for (const [key, value] of Object.entries(sample)) {
      const type = inferType(value);
      const field = key.replace(/[^A-Za-z0-9_]/g, "_");
      const childName = pascal(key);
      if (type.kind === "array") importsSet.add("java.util.List");
      let javaT = javaType(type, childName);
      if (type.kind === "object") {
        render(childName, value as Record<string, unknown>);
      } else if (type.kind === "array" && type.item.kind === "object") {
        const item = Array.isArray(value) && value[0] ? (value[0] as Record<string, unknown>) : {};
        render(childName, item);
        javaT = `List<${childName}>`;
      }
      fields.push(`    private ${javaT} ${field};`);
      getters.push(`    public ${javaT} get${pascal(field)}() { return this.${field}; }\n    public void set${pascal(field)}(${javaT} ${field}) { this.${field} = ${field}; }`);
    }
    classes.unshift(`public class ${name} {\n${fields.join("\n")}\n\n${getters.join("\n\n")}\n}`);
  };
  render("Root", obj);
  if (importsSet.size > 0) imports = `import ${[...importsSet].sort().join(";\nimport ")};\n\n`;
  return `${imports}${classes.join("\n\n")}\n`;
}

export function jsonToKotlinClass(input: string): string {
  const parsed = parseRoot(input);
  const obj = rootObject(parsed);
  if (!obj) throw new Error("JSON to Kotlin expects an object or an array of objects.");
  const dataClasses: string[] = [];
  const render = (name: string, sample: Record<string, unknown>): string => {
    const lines: string[] = [];
    for (const [key, value] of Object.entries(sample)) {
      const type = inferType(value);
      const prop = key.replace(/[^A-Za-z0-9_]/g, "_");
      let ktType: string;
      switch (type.kind) {
        case "string": ktType = "String"; break;
        case "number": ktType = "Double"; break;
        case "boolean": ktType = "Boolean"; break;
        case "object": ktType = render(pascal(key), value as Record<string, unknown>); break;
        case "array": {
          if (type.item.kind === "object") {
            const item = Array.isArray(value) && value[0] ? (value[0] as Record<string, unknown>) : {};
            ktType = `List<${render(pascal(key), item)}>`;
          } else {
            const inner = type.item.kind === "string" ? "String" : type.item.kind === "number" ? "Double" : type.item.kind === "boolean" ? "Boolean" : "Any";
            ktType = `List<${inner}>`;
          }
          break;
        }
        default: ktType = "Any?";
      }
      const defaultVal = type.kind === "string" ? ' = ""' : type.kind === "number" ? " = 0.0" : type.kind === "boolean" ? " = false" : type.kind === "array" ? " = emptyList()" : "";
      lines.push(`    val ${prop}: ${ktType}${defaultVal}`);
    }
    dataClasses.unshift(`data class ${name}(\n${lines.join(",\n")}\n)`);
    return name;
  };
  render("Root", obj);
  return dataClasses.join("\n\n") + "\n";
}

export function jsonToPythonClass(input: string): string {
  const parsed = parseRoot(input);
  const obj = rootObject(parsed);
  if (!obj) throw new Error("JSON to Python expects an object or an array of objects.");
  const blocks: string[] = [];
  const render = (name: string, sample: Record<string, unknown>): string => {
    const lines: string[] = [];
    for (const [key, value] of Object.entries(sample)) {
      const type = inferType(value);
      const prop = key.replace(/[^A-Za-z0-9_]/g, "_").replace(/^(\d)/, "_$1");
      let pyType: string;
      switch (type.kind) {
        case "string": pyType = "str"; break;
        case "number": pyType = "float"; break;
        case "boolean": pyType = "bool"; break;
        case "object": pyType = render(pascal(key), value as Record<string, unknown>); break;
        case "array":
          if (type.item.kind === "object") {
            const item = Array.isArray(value) && value[0] ? (value[0] as Record<string, unknown>) : {};
            pyType = `list[${render(pascal(key), item)}]`;
          } else {
            pyType = type.item.kind === "string" ? "list[str]" : type.item.kind === "number" ? "list[float]" : "list[Any]";
          }
          break;
        default: pyType = "Any";
      }
      lines.push(`    ${prop}: ${pyType}`);
    }
    blocks.unshift(`class ${name}:\n${lines.length ? lines.join("\n") : "    pass"}`);
    return name;
  };
  render("Root", obj);
  const needsAny = blocks.some((b) => b.includes("Any"));
  return `${needsAny ? "from typing import Any\n\n" : ""}from dataclasses import dataclass\n\n${blocks.map((b) => `@dataclass\n${b}`).join("\n\n")}\n`;
}

export function jsonToHtml(input: string): string {
  const parsed = parseRoot(input);
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const rows = Array.isArray(parsed) ? parsed : [parsed];
  const objects = rows.filter((r): r is Record<string, unknown> => r !== null && typeof r === "object" && !Array.isArray(r));
  if (objects.length === 0) throw new Error("JSON to HTML works best with objects or an array of objects.");
  const headers = Array.from(new Set(objects.flatMap((o) => Object.keys(o))));
  const cell = (v: unknown) => (v === null || v === undefined ? "" : typeof v === "object" ? esc(JSON.stringify(v)) : esc(String(v)));
  const head = headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const body = objects
    .map((o) => `<tr>${headers.map((h) => `<td>${cell(o[h])}</td>`).join("")}</tr>`)
    .join("\n");
  return `<table>\n  <thead>\n    <tr>${head}</tr>\n  </thead>\n  <tbody>\n    ${body}\n  </tbody>\n</table>`;
}

/* ── Fake data (clearly synthetic, local only) ───────────────────────────── */

const FIRST_NAMES = ["Aarav", "Ananya", "Arjun", "Diya", "Ishaan", "Kavya", "Kabir", "Meera", "Rohan", "Saanvi", "Vivaan", "Zoya", "Aditi", "Dev", "Neha", "Rahul"];
const LAST_NAMES = ["Sharma", "Verma", "Patel", "Reddy", "Nair", "Iyer", "Khan", "Singh", "Gupta", "Das", "Joshi", "Mehta", "Chopra", "Rao"];
const CITIES = [
  { city: "Mumbai", state: "Maharashtra", pin: "400001" },
  { city: "Pune", state: "Maharashtra", pin: "411001" },
  { city: "Bengaluru", state: "Karnataka", pin: "560001" },
  { city: "Delhi", state: "Delhi", pin: "110001" },
  { city: "Chennai", state: "Tamil Nadu", pin: "600001" },
  { city: "Hyderabad", state: "Telangana", pin: "500001" },
  { city: "Kolkata", state: "West Bengal", pin: "700001" },
  { city: "Ahmedabad", state: "Gujarat", pin: "380001" },
  { city: "Jaipur", state: "Rajasthan", pin: "302001" },
  { city: "Lucknow", state: "Uttar Pradesh", pin: "226001" },
];
const STREETS = ["MG Road", "Nehru Nagar", "Gandhi Marg", "Lake View Street", "Park Lane", "Station Road", "Green Avenue", "Sector 12", "Old Market Road", "Riverside Colony"];

export function fakeName(rng: () => number = Math.random): string {
  const pick = <T,>(list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

export function fakeAddressIndia(rng: () => number = Math.random): string {
  const pick = <T,>(list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  const place = pick(CITIES);
  const house = 1 + Math.floor(rng() * 240);
  return `${house}, ${pick(STREETS)}, ${place.city}, ${place.state} ${place.pin}\nPhone: +91 9${String(Math.floor(rng() * 1e9)).padStart(9, "0")}\nLandmark: near ${pick(["City Park", "Metro Station", "Central Library", "Bus Depot", "Community Hall"])}`;
}

/* ── HTTP references ─────────────────────────────────────────────────────── */

export const HTTP_HEADERS: { name: string; group: string; description: string; example: string }[] = [
  { name: "Accept", group: "Request", description: "Media types the client can handle.", example: "application/json" },
  { name: "Accept-Encoding", group: "Request", description: "Compression formats the client supports.", example: "gzip, br" },
  { name: "Accept-Language", group: "Request", description: "Preferred human languages.", example: "en-IN, en;q=0.9" },
  { name: "Authorization", group: "Request", description: "Credentials for authenticating the request.", example: "Bearer token" },
  { name: "Cache-Control", group: "Both", description: "Caching directives for request or response.", example: "no-cache" },
  { name: "Content-Length", group: "Both", description: "Size of the message body in bytes.", example: "1024" },
  { name: "Content-Type", group: "Both", description: "Media type of the body.", example: "application/json" },
  { name: "Cookie", group: "Request", description: "Stored HTTP cookies sent to the server.", example: "session=abc123" },
  { name: "ETag", group: "Response", description: "Opaque version identifier for a resource.", example: "\"v3\"" },
  { name: "Host", group: "Request", description: "Target host and port.", example: "example.com" },
  { name: "If-None-Match", group: "Request", description: "Conditional request using an ETag.", example: "\"v3\"" },
  { name: "Location", group: "Response", description: "Redirect target URL.", example: "/new-path" },
  { name: "Origin", group: "Request", description: "Origin initiating a cross-origin request.", example: "https://app.example" },
  { name: "Referer", group: "Request", description: "Address of the linking page.", example: "https://example.com/page" },
  { name: "Retry-After", group: "Response", description: "Delay before retrying, in seconds or date.", example: "120" },
  { name: "Set-Cookie", group: "Response", description: "Cookie stored by the client.", example: "session=abc; HttpOnly" },
  { name: "User-Agent", group: "Request", description: "Client software identifier.", example: "Mozilla/5.0" },
  { name: "Vary", group: "Response", description: "Request headers that affected the response.", example: "Accept-Encoding" },
  { name: "X-Content-Type-Options", group: "Response", description: "Disables MIME type sniffing.", example: "nosniff" },
  { name: "X-Frame-Options", group: "Response", description: "Controls framing of the page.", example: "DENY" },
];

export function filterHttpHeaders(query: string): typeof HTTP_HEADERS {
  const q = query.trim().toLowerCase();
  if (!q) return HTTP_HEADERS;
  return HTTP_HEADERS.filter((h) => `${h.name} ${h.group} ${h.description} ${h.example}`.toLowerCase().includes(q));
}

export const HTML_COLOR_NAMES: { name: string; hex: string }[] = [
  { name: "aliceblue", hex: "F0F8FF" }, { name: "aqua", hex: "00FFFF" }, { name: "black", hex: "000000" },
  { name: "blue", hex: "0000FF" }, { name: "coral", hex: "FF7F50" }, { name: "crimson", hex: "DC143C" },
  { name: "gold", hex: "FFD700" }, { name: "gray", hex: "808080" }, { name: "green", hex: "008000" },
  { name: "indigo", hex: "4B0082" }, { name: "ivory", hex: "FFFFF0" }, { name: "khaki", hex: "F0E68C" },
  { name: "lime", hex: "00FF00" }, { name: "maroon", hex: "800000" }, { name: "navy", hex: "000080" },
  { name: "olive", hex: "808000" }, { name: "orange", hex: "FFA500" }, { name: "orchid", hex: "DA70D6" },
  { name: "pink", hex: "FFC0CB" }, { name: "plum", hex: "DDA0DD" }, { name: "purple", hex: "800080" },
  { name: "red", hex: "FF0000" }, { name: "salmon", hex: "FA8072" }, { name: "silver", hex: "C0C0C0" },
  { name: "teal", hex: "008080" }, { name: "tomato", hex: "FF6347" }, { name: "violet", hex: "EE82EE" },
  { name: "white", hex: "FFFFFF" }, { name: "yellow", hex: "FFFF00" },
];

export function filterHtmlColors(query: string): { name: string; hex: string }[] {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  if (!q) return HTML_COLOR_NAMES;
  return HTML_COLOR_NAMES.filter((c) => c.name.includes(q) || c.hex.toLowerCase().includes(q));
}
