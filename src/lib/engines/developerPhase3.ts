import { parse as parseYaml, parseDocument, stringify as stringifyYaml } from "yaml";

function parseJsonValue(input: string): unknown {
  try {
    return JSON.parse(input) as unknown;
  } catch (error) {
    throw new Error(`Invalid JSON: ${error instanceof Error ? error.message : "could not parse"}`);
  }
}

export function jsonViewer(input: string): string {
  const value = parseJsonValue(input);
  return JSON.stringify(value, null, 2);
}

function treeLines(value: unknown, label: string, prefix: string, isLast: boolean, out: string[]): void {
  const connector = isLast ? "└─ " : "├─ ";
  if (Array.isArray(value)) {
    out.push(`${prefix}${connector}${label} [${value.length}]`);
    const childPrefix = prefix + (isLast ? "   " : "│  ");
    value.forEach((entry, index) => treeLines(entry, `[${index}]`, childPrefix, index === value.length - 1, out));
    return;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    out.push(`${prefix}${connector}${label} {${entries.length}}`);
    const childPrefix = prefix + (isLast ? "   " : "│  ");
    entries.forEach(([key, entry], index) => treeLines(entry, key, childPrefix, index === entries.length - 1, out));
    return;
  }
  out.push(`${prefix}${connector}${label}: ${JSON.stringify(value)}`);
}

export function jsonTreeViewer(input: string): string {
  const value = parseJsonValue(input);
  const lines: string[] = ["root"];
  if (Array.isArray(value)) {
    value.forEach((entry, index) => treeLines(entry, `[${index}]`, "", index === value.length - 1, lines));
  } else if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    entries.forEach(([key, entry], index) => treeLines(entry, key, "", index === entries.length - 1, lines));
  } else {
    lines.push(`└─ ${JSON.stringify(value)}`);
  }
  return lines.join("\n");
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortValue(record[key]);
    }
    return sorted;
  }
  return value;
}

export function jsonSortKeys(input: string): string {
  const value = parseJsonValue(input);
  return JSON.stringify(sortValue(value), null, 2);
}

function flattenInto(value: unknown, prefix: string, target: Record<string, unknown>): void {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      target[prefix] = [];
      return;
    }
    value.forEach((entry, index) => flattenInto(entry, prefix ? `${prefix}.${index}` : String(index), target));
    return;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) {
      target[prefix] = {};
      return;
    }
    entries.forEach(([key, entry]) => flattenInto(entry, prefix ? `${prefix}.${key}` : key, target));
    return;
  }
  target[prefix] = value;
}

export function jsonFlatten(input: string): string {
  const value = parseJsonValue(input);
  const target: Record<string, unknown> = {};
  if (value && typeof value === "object" && !Array.isArray(value)) {
    flattenInto(value, "", target);
  } else if (Array.isArray(value)) {
    flattenInto(value, "", target);
  } else {
    throw new Error("JSON Flatten expects an object or array at the top level.");
  }
  return JSON.stringify(target, null, 2);
}

export function jsonUnflatten(input: string): string {
  const value = parseJsonValue(input);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("JSON Unflatten expects an object whose keys are dot-separated paths.");
  }
  const root: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const parts = key.split(".").filter(Boolean);
    if (parts.length === 0) throw new Error("Found an empty key path.");
    let cursor: Record<string, unknown> | unknown[] = root;
    for (let index = 0; index < parts.length; index += 1) {
      const part = parts[index];
      const isLast = index === parts.length - 1;
      const nextIsIndex = !isLast && /^\d+$/.test(parts[index + 1]);
      if (Array.isArray(cursor)) {
        const position = /^\d+$/.test(part) ? Number(part) : NaN;
        if (!Number.isFinite(position)) throw new Error(`Expected a numeric array index at "${key}".`);
        if (isLast) {
          cursor[position] = raw;
        } else {
          const existing = cursor[position];
          if (!existing || typeof existing !== "object") cursor[position] = nextIsIndex ? [] : {};
          cursor = cursor[position] as Record<string, unknown> | unknown[];
        }
      } else {
        if (isLast) {
          cursor[part] = raw;
        } else {
          const existing = cursor[part];
          if (!existing || typeof existing !== "object") cursor[part] = nextIsIndex ? [] : {};
          cursor = cursor[part] as Record<string, unknown> | unknown[];
        }
      }
    }
  }
  return JSON.stringify(root, null, 2);
}

function cellValue(value: unknown): string {
  if (value === null) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function jsonToTable(input: string): string {
  const value = parseJsonValue(input);
  const rows: Record<string, unknown>[] = Array.isArray(value)
    ? value.map((entry, index) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
          throw new Error(`Row ${index + 1} is not a JSON object.`);
        }
        return entry as Record<string, unknown>;
      })
    : value && typeof value === "object"
      ? [value as Record<string, unknown>]
      : [];
  if (rows.length === 0) throw new Error("Provide a JSON object or an array of objects to build a table.");
  const columns: string[] = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!columns.includes(key)) columns.push(key);
    }
  }
  const escapeCell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const header = `| ${columns.map(escapeCell).join(" | ")} |`;
  const divider = `| ${columns.map(() => "---").join(" | ")} |`;
  const body = rows.map((row) => `| ${columns.map((column) => escapeCell(cellValue(row[column]))).join(" | ")} |`);
  return [header, divider, ...body].join("\n");
}

function inferSchema(value: unknown): Record<string, unknown> {
  if (value === null) return { type: "null" };
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: "array", items: {} };
    const schemas = value.map(inferSchema);
    const first = JSON.stringify(schemas[0]);
    const same = schemas.every((schema) => JSON.stringify(schema) === first);
    return { type: "array", items: same ? schemas[0] : { anyOf: schemas } };
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    const properties: Record<string, unknown> = {};
    for (const [key, entry] of entries) properties[key] = inferSchema(entry);
    return { type: "object", properties, required: entries.map(([key]) => key) };
  }
  if (typeof value === "number") {
    return { type: Number.isInteger(value) ? "integer" : "number" };
  }
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return { type: "string", format: "date-time" };
    return { type: "string" };
  }
  return {};
}

export function jsonSchemaGenerator(input: string): string {
  const value = parseJsonValue(input);
  const schema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    ...inferSchema(value),
  };
  return JSON.stringify(schema, null, 2);
}

function tomlKey(key: string): string {
  return /^[A-Za-z0-9_-]+$/.test(key) ? key : JSON.stringify(key);
}

function tomlValue(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null) return '""';
  if (Array.isArray(value)) return `[${value.map(tomlValue).join(", ")}]`;
  if (typeof value === "object") {
    return `{ ${Object.entries(value as Record<string, unknown>).map(([key, entry]) => `${tomlKey(key)} = ${tomlValue(entry)}`).join(", ")} }`;
  }
  return JSON.stringify(value);
}

function emitTomlTable(record: Record<string, unknown>, path: string[], out: string[]): void {
  const scalars: string[] = [];
  const tables: [string, Record<string, unknown>][] = [];
  const arrayTables: [string, unknown[]][] = [];
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined) continue;
    if (Array.isArray(value) && value.length > 0 && value.every((entry) => entry && typeof entry === "object" && !Array.isArray(entry))) {
      arrayTables.push([key, value]);
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      tables.push([key, value as Record<string, unknown>]);
    } else {
      scalars.push(`${tomlKey(key)} = ${tomlValue(value)}`);
    }
  }
  const fullPath = path.map(tomlKey).join(".");
  if (path.length > 0 && scalars.length > 0) {
    if (out.length > 0) out.push("");
    out.push(`[${fullPath}]`);
  }
  if (scalars.length > 0) out.push(...scalars);
  for (const [key, child] of tables) emitTomlTable(child, [...path, key], out);
  for (const [key, entries] of arrayTables) {
    for (const entry of entries) {
      if (out.length > 0) out.push("");
      out.push(`[[${[...path, key].map(tomlKey).join(".")}]]`);
      const childOut: string[] = [];
      emitTomlTable(entry as Record<string, unknown>, [], childOut);
      out.push(...childOut);
    }
  }
}

export function jsonToToml(input: string): string {
  const value = parseJsonValue(input);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("JSON to TOML expects an object at the top level.");
  }
  const out: string[] = [];
  emitTomlTable(value as Record<string, unknown>, [], out);
  return out.join("\n");
}

function splitTopLevel(input: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quote) {
      current += char;
      if (char === "\\" && quote === '"' && index + 1 < input.length) {
        index += 1;
        current += input[index];
      } else if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
    } else if (char === "[" || char === "{") {
      depth += 1;
      current += char;
    } else if (char === "]" || char === "}") {
      depth -= 1;
      current += char;
    } else if (char === separator && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (quote) throw new Error("Unterminated string in TOML value.");
  parts.push(current);
  return parts;
}

function parseTomlValue(raw: string): unknown {
  const text = raw.trim();
  if (text.startsWith('"') && text.endsWith('"')) {
    return JSON.parse(text) as unknown;
  }
  if (text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1);
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^[+-]?\d[\d_]*$/.test(text)) return Number(text.replace(/_/g, ""));
  if (/^[+-]?(\d[\d_]*)?\.\d[\d_]*([eE][+-]?\d+)?$/.test(text)) return Number(text.replace(/_/g, ""));
  if (text.startsWith("[") && text.endsWith("]")) {
    const inner = text.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ",").filter((part) => part.trim()).map(parseTomlValue);
  }
  if (text.startsWith("{") && text.endsWith("}")) {
    const inner = text.slice(1, -1).trim();
    const record: Record<string, unknown> = {};
    if (!inner) return record;
    for (const pair of splitTopLevel(inner, ",")) {
      const [keyPart, ...rest] = pair.split("=");
      if (!rest.length) throw new Error(`Invalid inline table entry: ${pair.trim()}`);
      const key = keyPart.trim().replace(/^["']|["']$/g, "");
      record[key] = parseTomlValue(rest.join("="));
    }
    return record;
  }
  throw new Error(`Unsupported TOML value: ${text}`);
}

function tomlStatementValue(source: string): string {
  // Join multi-line arrays or inline tables until brackets balance.
  let quote = "";
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === "\\" && quote === '"') index += 1;
      else if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") quote = char;
  }
  return source;
}

export function tomlToJson(input: string): string {
  const root: Record<string, unknown> = {};
  let current: Record<string, unknown> = root;
  const sourceLines = input.replace(/\r\n/g, "\n").split("\n");
  for (let index = 0; index < sourceLines.length; index += 1) {
    let line = sourceLines[index].trim();
    if (!line || line.startsWith("#")) continue;
    // Strip trailing comments outside quotes.
    let quote = "";
    for (let pos = 0; pos < line.length; pos += 1) {
      const char = line[pos];
      if (quote) {
        if (char === "\\" && quote === '"') pos += 1;
        else if (char === quote) quote = "";
      } else if (char === '"' || char === "'") quote = char;
      else if (char === "#") {
        line = line.slice(0, pos).trim();
        break;
      }
    }
    if (!line) continue;
    if (line.startsWith("[[") && line.endsWith("]]")) {
      const path = line.slice(2, -2).trim().split(".").map((part) => part.trim().replace(/^["']|["']$/g, ""));
      let target = root;
      for (let i = 0; i < path.length - 1; i += 1) {
        const key = path[i];
        const next = target[key];
        if (Array.isArray(next)) {
          target = next[next.length - 1] as Record<string, unknown>;
        } else if (next && typeof next === "object") {
          target = next as Record<string, unknown>;
        } else {
          const created: Record<string, unknown> = {};
          target[key] = created;
          target = created;
        }
      }
      const leaf = path[path.length - 1];
      const existing = target[leaf];
      const list = Array.isArray(existing) ? existing : [];
      const entry: Record<string, unknown> = {};
      list.push(entry);
      target[leaf] = list;
      current = entry;
      continue;
    }
    if (line.startsWith("[") && line.endsWith("]")) {
      const path = line.slice(1, -1).trim().split(".").map((part) => part.trim().replace(/^["']|["']$/g, ""));
      let target = root;
      for (const key of path) {
        const next = target[key];
        if (Array.isArray(next)) {
          target = next[next.length - 1] as Record<string, unknown>;
        } else if (next && typeof next === "object") {
          target = next as Record<string, unknown>;
        } else {
          const created: Record<string, unknown> = {};
          target[key] = created;
          target = created;
        }
      }
      current = target;
      continue;
    }
    const eq = line.indexOf("=");
    if (eq === -1) throw new Error(`Expected key = value on TOML line ${index + 1}.`);
    const keyPath = line.slice(0, eq).trim().split(".").map((part) => part.trim().replace(/^["']|["']$/g, ""));
    let valueSource = line.slice(eq + 1).trim();
    // Balance multiline arrays/objects.
    const openCount = (text: string) => {
      let depth = 0;
      let q = "";
      for (let pos = 0; pos < text.length; pos += 1) {
        const char = text[pos];
        if (q) {
          if (char === "\\" && q === '"') pos += 1;
          else if (char === q) q = "";
        } else if (char === '"' || char === "'") q = char;
        else if (char === "[" || char === "{") depth += 1;
        else if (char === "]" || char === "}") depth -= 1;
      }
      return depth;
    };
    while (openCount(tomlStatementValue(valueSource)) > 0 && index + 1 < sourceLines.length) {
      index += 1;
      const nextLine = sourceLines[index].trim();
      if (nextLine.startsWith("#")) continue;
      valueSource += `\n${nextLine}`;
    }
    let target = current;
    for (let i = 0; i < keyPath.length - 1; i += 1) {
      const key = keyPath[i];
      const next = target[key];
      if (next && typeof next === "object" && !Array.isArray(next)) target = next as Record<string, unknown>;
      else {
        const created: Record<string, unknown> = {};
        target[key] = created;
        target = created;
      }
    }
    target[keyPath[keyPath.length - 1]] = parseTomlValue(valueSource);
  }
  return JSON.stringify(root, null, 2);
}

function parseKeyValueLines(input: string, mode: "ini" | "env" | "properties"): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  let current = result;
  const lines = mode === "properties"
    ? input.replace(/\r\n/g, "\n").replace(/\\\n\s*/g, "").split("\n")
    : input.replace(/\r\n/g, "\n").split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (mode !== "env" && (line.startsWith(";") || line.startsWith("#") || (mode === "properties" && line.startsWith("!")))) continue;
    if (mode === "env" && line.startsWith("#")) continue;
    if (mode === "ini" && line.startsWith("[") && line.endsWith("]")) {
      const section = line.slice(1, -1).trim();
      const next: Record<string, unknown> = {};
      result[section] = next;
      current = next;
      continue;
    }
    let entry = line;
    if (mode === "env" && entry.startsWith("export ")) entry = entry.slice(7).trim();
    let separator = -1;
    if (mode === "ini") separator = entry.indexOf("=");
    else if (mode === "env") separator = entry.indexOf("=");
    else {
      const eq = entry.indexOf("=");
      const colon = entry.indexOf(":");
      if (eq === -1) separator = colon;
      else if (colon === -1) separator = eq;
      else separator = Math.min(eq, colon);
    }
    if (separator <= 0) continue;
    let key = entry.slice(0, separator).trim();
    let value = entry.slice(separator + 1).trim();
    if (mode === "properties") {
      key = key.replace(/\\(.)/g, "$1");
      value = value.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\r/g, "\r").replace(/\\(.)/g, "$1");
    } else if (mode === "env") {
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        const quote = value[0];
        value = value.slice(1, -1).replace(/\\(.)/g, (_, char: string) => (char === "n" ? "\n" : char === "t" ? "\t" : char));
        if (quote === "'") value = value;
      }
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    current[key] = value;
  }
  return result;
}

export function iniToJson(input: string): string {
  return JSON.stringify(parseKeyValueLines(input, "ini"), null, 2);
}

export function envToJson(input: string): string {
  return JSON.stringify(parseKeyValueLines(input, "env"), null, 2);
}

export function propertiesToJson(input: string): string {
  return JSON.stringify(parseKeyValueLines(input, "properties"), null, 2);
}

function yamlErrorText(document: ReturnType<typeof parseDocument>): string {
  return document.errors
    .slice(0, 3)
    .map((error) => error.message)
    .join("; ");
}

export function yamlValidator(input: string): string {
  const document = parseDocument(input);
  if (document.errors.length > 0) throw new Error(`Invalid YAML: ${yamlErrorText(document)}`);
  const value = document.toJS() as unknown;
  let summary = "scalar";
  if (value === null || value === undefined) summary = "empty/null";
  else if (Array.isArray(value)) summary = `array with ${value.length} item${value.length === 1 ? "" : "s"}`;
  else if (typeof value === "object") {
    const count = Object.keys(value as Record<string, unknown>).length;
    summary = `object with ${count} key${count === 1 ? "" : "s"}`;
  }
  return `Valid YAML\nTop-level value: ${summary}\nErrors: 0`;
}

export function yamlFormatter(input: string): string {
  const document = parseDocument(input);
  if (document.errors.length > 0) throw new Error(`Invalid YAML: ${yamlErrorText(document)}`);
  const value = parseYaml(input) as unknown;
  return stringifyYaml(value, { indent: 2, lineWidth: 0 });
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "©", reg: "®", trade: "™",
  hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", euro: "€", pound: "£",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

export function htmlToText(input: string): string {
  const withoutNonContent = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const withBreaks = withoutNonContent
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|section|article|header|footer|h[1-6]|li|tr|blockquote|pre)>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<\/(td|th)>/gi, "\t")
    .replace(/<[^>]+>/g, "");
  return decodeEntities(withBreaks)
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function jsxStyle(styleText: string): string {
  const entries = styleText
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const colon = part.indexOf(":");
      if (colon === -1) return null;
      const property = part.slice(0, colon).trim().replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());
      const value = part.slice(colon + 1).trim();
      if (!property) return null;
      return `${property}: ${JSON.stringify(value)}`;
    })
    .filter((entry): entry is string => entry !== null);
  return entries.length > 0 ? `{{ ${entries.join(", ")} }}` : "{{}}";
}

export function htmlToJsx(input: string): string {
  const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
  let output = input.replace(/<!--[\s\S]*?-->/g, (comment) => `{/*${comment.slice(4, -3)}*/}`);
  output = output.replace(/<([a-zA-Z][\w:-]*)([^<>]*?)(\/?)>/g, (match, tagName: string, rawAttrs: string, selfClose: string) => {
    const tag = tagName;
    let attrs = rawAttrs.replace(/\s(class|for|tabindex|readonly|maxlength|colspan|rowspan|contenteditable|autocomplete|autofocus|spellcheck|srcset|crossorigin|datetime|enctype|formaction|novalidate)="([^"]*)"/g, (_, name: string, value: string) => {
      const jsxName = name === "class" ? "className" : name === "for" ? "htmlFor" : name.replace(/^([a-z])/, (first) => first) ;
      const camel: Record<string, string> = {
        tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength", colspan: "colSpan", rowspan: "rowSpan",
        contenteditable: "contentEditable", autocomplete: "autoComplete", autofocus: "autoFocus", spellcheck: "spellCheck",
        srcset: "srcSet", crossorigin: "crossOrigin", datetime: "dateTime", enctype: "encType", formaction: "formAction", novalidate: "noValidate",
      };
      return ` ${camel[name] ?? jsxName}="${value}"`;
    });
    attrs = attrs.replace(/\sstyle="([^"]*)"/g, (_, style: string) => ` style=${jsxStyle(style)}`);
    attrs = attrs.replace(/\s(checked|selected|disabled|required|open|hidden|multiple)=""/g, " $1");
    const isVoid = voidTags.has(tag.toLowerCase());
    const close = isVoid ? " />" : selfClose ? " />" : ">";
    return `<${tag}${attrs}${close}`;
  });
  return output;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quote = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quote) {
      if (char === '"' && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else if (char === '"') {
        quote = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quote = true;
    } else if (char === delimiter) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

export function htmlTableGenerator(input: string): string {
  const lines = input.replace(/\r\n/g, "\n").split("\n").filter((line) => line.trim().length > 0);
  if (lines.length === 0) throw new Error("Paste CSV or TSV rows to build a table.");
  const delimiter = lines[0].includes("\t") ? "\t" : lines[0].includes(",") ? "," : /\s+/.test(lines[0]) && !lines[0].includes(" ") ? " " : ",";
  const rows = lines.map((line) => splitDelimitedLine(line, delimiter).map((cell) => cell.trim()));
  const width = Math.max(...rows.map((row) => row.length));
  const normalized = rows.map((row) => [...row, ...Array.from({ length: width - row.length }, () => "")]);
  const [header, ...body] = normalized;
  const htmlRows = body.map((row) => `      <tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`);
  return [
    "<table>",
    "  <thead>",
    `    <tr>${header.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr>`,
    "  </thead>",
    "  <tbody>",
    ...htmlRows,
    "  </tbody>",
    "</table>",
  ].join("\n");
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(text: string): Uint8Array {
  const clean = text.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/_-]*={0,2}$/.test(clean)) throw new Error("Input is not valid Base64.");
  const binary = atob(clean.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function base64UrlEncode(input: string): string {
  return bytesToBase64(new TextEncoder().encode(input)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlDecode(input: string): string {
  const clean = input.trim().replace(/\s+/g, "");
  if (!/^[A-Za-z0-9_-]+$/.test(clean)) throw new Error("Base64URL input can only contain A-Z, a-z, 0-9, - and _.");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(base64ToBytes(padded));
  } catch {
    throw new Error("Base64URL input could not be decoded as UTF-8.");
  }
}

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function base58Encode(input: string): string {
  const bytes = new TextEncoder().encode(input);
  if (bytes.length === 0) return "";
  let value = 0n;
  for (const byte of bytes) value = value * 256n + BigInt(byte);
  let encoded = "";
  const base = 58n;
  while (value > 0n) {
    encoded = BASE58_ALPHABET[Number(value % base)] + encoded;
    value /= base;
  }
  for (const byte of bytes) {
    if (byte === 0) encoded = "1" + encoded;
    else break;
  }
  return encoded;
}

export function base58Decode(input: string): string {
  const clean = input.trim();
  if (!clean) throw new Error("Enter Base58 text to decode.");
  let value = 0n;
  for (const char of clean) {
    const index = BASE58_ALPHABET.indexOf(char);
    if (index === -1) throw new Error(`"${char}" is not a Base58 character.`);
    value = value * 58n + BigInt(index);
  }
  const bytes: number[] = [];
  while (value > 0n) {
    bytes.unshift(Number(value % 256n));
    value /= 256n;
  }
  let leadingZeros = 0;
  for (const char of clean) {
    if (char === "1") leadingZeros += 1;
    else break;
  }
  const decoded = new Uint8Array([...Array.from({ length: leadingZeros }, () => 0), ...bytes]);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(decoded);
  } catch {
    throw new Error("Base58 input does not decode to valid UTF-8 text.");
  }
}

export function hexEncodeText(input: string): string {
  return Array.from(new TextEncoder().encode(input))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function hexDecodeText(input: string): string {
  const clean = input.replace(/\s+/g, "");
  if (!clean) throw new Error("Enter hexadecimal text to decode.");
  if (!/^[0-9a-fA-F]+$/.test(clean)) throw new Error("Hex input can only contain 0-9 and A-F.");
  if (clean.length % 2 !== 0) throw new Error("Hex input needs an even number of digits.");
  const bytes = new Uint8Array(clean.length / 2);
  for (let index = 0; index < clean.length; index += 2) bytes[index / 2] = Number.parseInt(clean.slice(index, index + 2), 16);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("These bytes are not valid UTF-8 text.");
  }
}

export function utf8EncodeEscapes(input: string): string {
  return Array.from(new TextEncoder().encode(input))
    .map((byte) => `\\x${byte.toString(16).padStart(2, "0").toUpperCase()}`)
    .join("");
}

export function utf8DecodeEscapes(input: string): string {
  const matches = input.match(/\\x[0-9a-fA-F]{2}/g);
  if (!matches) throw new Error("No \\xHH byte escapes were found.");
  const bytes = new Uint8Array(matches.map((token) => Number.parseInt(token.slice(2), 16)));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("These UTF-8 byte escapes are not valid text.");
  }
}

export function sqlMinifier(input: string): string {
  const strings: string[] = [];
  const masked = input.replace(/'((?:''|\\'|[^'])*)'|"((?:""|\\"|[^"])*)"|`((?:``|[^`])*)`/g, (match) => {
    const token = `\u0000${strings.length}\u0000`;
    strings.push(match);
    return token;
  });
  let minified = masked
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s*([(),;=<>+\-*/])\s*/g, "$1")
    .replace(/\b(select|from|where|and|or|insert|into|values|update|set|delete|join|left|right|inner|outer|on|group|by|order|limit|as|create|table|primary|key|not|null|is|in|like)\b/gi, (word) => word.toUpperCase())
    .trim();
  minified = minified.replace(/\u0000(\d+)\u0000/g, (_, index: string) => strings[Number(index)]);
  return minified;
}

export function graphqlFormatter(input: string): string {
  const source = input.trim();
  if (!source) throw new Error("Paste a GraphQL query or schema to format.");
  const lines: string[] = [];
  let current = "";
  let indent = 0;
  let quote = "";
  const push = () => {
    if (current.trim()) lines.push(`${"  ".repeat(indent)}${current.trim()}`);
    current = "";
  };
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      current += char;
      if (char === "\\") {
        index += 1;
        if (index < source.length) current += source[index];
      } else if (char === quote) {
        quote = "";
      }
      continue;
    }
    if (char === '"') {
      quote = char;
      current += char;
      continue;
    }
    if (char === "{" && source[index - 1] !== "$") {
      const trimmed = current.trim();
      lines.push(`${"  ".repeat(indent)}${trimmed ? `${trimmed} ` : ""}{`);
      indent += 1;
      current = "";
      continue;
    }
    if (char === "}") {
      push();
      indent = Math.max(0, indent - 1);
      lines.push(`${"  ".repeat(indent)}}`);
      current = "";
      continue;
    }
    if (char === "\n") {
      push();
      continue;
    }
    current += char;
  }
  push();
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

export function binaryToDecimal(input: string): string {
  const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0) throw new Error("Enter one or more binary numbers.");
  return tokens
    .map((token) => {
      const clean = token.replace(/^0b/i, "");
      if (!/^[01]+$/.test(clean)) throw new Error(`"${token}" is not a binary number.`);
      return BigInt(`0b${clean}`).toString(10);
    })
    .join("\n");
}

export function decimalToBinary(input: string): string {
  const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0) throw new Error("Enter one or more decimal integers.");
  return tokens
    .map((token) => {
      if (!/^[+-]?\d+$/.test(token)) throw new Error(`"${token}" is not a decimal integer.`);
      return BigInt(token).toString(2);
    })
    .join("\n");
}
