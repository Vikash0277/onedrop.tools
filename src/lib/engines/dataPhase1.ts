/**
 * dataPhase1.ts — pure engine functions for Phase 7 data tools.
 * Runs in the browser and in Node tests. No network, no filesystem, no React.
 */

import { parse as parseYamlValue, stringify as stringifyYamlValue } from "yaml";

/* ─────────────────────────────────────────────────────────────────────────── */
/* Shared delimited-text helpers                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface DelimitedOptions {
  quoteAll?: boolean;
  lineEnding?: "\n" | "\r\n";
}

export interface ObjectTable {
  headers: string[];
  rows: string[][];
}

export function parseDelimited(text: string, delimiter = ","): string[][] {
  if (!text) return [];
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  if (clean === "") return [];
  if (delimiter.length !== 1) throw new Error("Delimiter must be a single character.");

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let quoteStartLine = 1;
  let line = 1;
  let i = 0;
  let endedWithNewline = false;

  const finishRow = () => {
    row.push(field);
    rows.push(row);
    row = [];
    field = "";
    endedWithNewline = true;
  };

  while (i < clean.length) {
    const ch = clean[i];

    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      if (ch === "\r" && clean[i + 1] === "\n") {
        field += "\r\n";
        line += 1;
        i += 2;
        continue;
      }
      if (ch === "\n" || ch === "\r") line += 1;
      field += ch;
      i += 1;
      continue;
    }

    if (ch === '"' && field === "") {
      inQuotes = true;
      quoteStartLine = line;
      i += 1;
      continue;
    }

    if (ch === delimiter) {
      row.push(field);
      field = "";
      endedWithNewline = false;
      i += 1;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      finishRow();
      if (ch === "\r" && clean[i + 1] === "\n") i += 2;
      else i += 1;
      line += 1;
      continue;
    }

    field += ch;
    endedWithNewline = false;
    i += 1;
  }

  if (inQuotes) {
    throw new Error(`Unclosed quote starting on row ${quoteStartLine}.`);
  }

  if (!endedWithNewline || field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function serializeDelimited(
  rows: string[][],
  delimiter = ",",
  options: DelimitedOptions = {}
): string {
  const { quoteAll = false, lineEnding = "\n" } = options;
  const needsQuote = (value: string) =>
    quoteAll ||
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r") ||
    /^\s|\s$/.test(value);
  const escape = (value: string) =>
    needsQuote(value) ? `"${value.replace(/"/g, '""')}"` : value;
  return rows.map((row) => row.map(escape).join(delimiter)).join(lineEnding);
}

export function matrixToObjects(matrix: string[][]): ObjectTable {
  if (matrix.length === 0) throw new Error("The input is empty.");
  const headers = matrix[0].map((cell) => cell.trim());
  if (headers.length === 0 || headers.every((h) => h === "")) {
    throw new Error("The first row must contain column headers.");
  }
  const seen = new Set<string>();
  for (const header of headers) {
    if (header === "") throw new Error("Every column header must be non-empty.");
    const key = header.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate column header: ${header}`);
    seen.add(key);
  }
  const rows = matrix.slice(1).map((row) =>
    headers.map((_, index) => row[index] ?? "")
  );
  return { headers, rows };
}

export function objectsToMatrix(table: ObjectTable): string[][] {
  return [table.headers, ...table.rows];
}

function parseTable(text: string, delimiter = ","): ObjectTable {
  return matrixToObjects(parseDelimited(text, delimiter));
}

function countTableRows(text: string, delimiter = ","): number {
  return Math.max(0, parseDelimited(text, delimiter).length - 1);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 1. CSV Formatter                                                            */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface CsvFormatOptions {
  inputDelimiter?: string;
  outputDelimiter?: string;
  quoteAll?: boolean;
  trimCells?: boolean;
  skipEmptyRows?: boolean;
  lineEnding?: "\n" | "\r\n";
}

export function formatCsv(text: string, options: CsvFormatOptions = {}): string {
  const {
    inputDelimiter = ",",
    outputDelimiter = ",",
    quoteAll = false,
    trimCells = false,
    skipEmptyRows = true,
    lineEnding = "\n",
  } = options;
  let rows = parseDelimited(text, inputDelimiter);
  if (trimCells) rows = rows.map((row) => row.map((cell) => cell.trim()));
  if (skipEmptyRows) rows = rows.filter((row) => row.some((cell) => cell !== ""));
  return serializeDelimited(rows, outputDelimiter, { quoteAll, lineEnding });
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 2-3. CSV ↔ TSV                                                              */
/* ─────────────────────────────────────────────────────────────────────────── */

export function csvToTsv(text: string, inputDelimiter = ","): string {
  const rows = parseDelimited(text, inputDelimiter);
  return serializeDelimited(rows, "\t", { quoteAll: false });
}

export function tsvToCsv(text: string, outputDelimiter = ","): string {
  const rows = parseDelimited(text, "\t");
  return serializeDelimited(rows, outputDelimiter);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 4. CSV to SQL                                                               */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface CsvToSqlOptions {
  inferTypes?: boolean;
  includeCreate?: boolean;
}

export interface CsvToSqlResult {
  sql: string;
  rowCount: number;
  columns: { name: string; type: string }[];
}

function quoteSqlIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function quoteSqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function isIntegerText(value: string): boolean {
  return /^-?\d+$/.test(value.trim());
}

function isNumberText(value: string): boolean {
  return /^-?\d+(\.\d+)?$/.test(value.trim());
}

export function csvToSql(text: string, tableName = "my_table", options: CsvToSqlOptions = {}): CsvToSqlResult {
  const trimmedName = tableName.trim();
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmedName)) {
    throw new Error("Table name must start with a letter or underscore and contain only letters, digits and underscores.");
  }
  const { headers, rows } = parseTable(text);
  const { inferTypes = true, includeCreate = true } = options;

  const columns = headers.map((name, index) => {
    if (!inferTypes) return { name, type: "TEXT" };
    const values = rows.map((row) => row[index] ?? "").filter((v) => v.trim() !== "");
    if (values.length > 0 && values.every(isIntegerText)) return { name, type: "INTEGER" };
    if (values.length > 0 && values.every(isNumberText)) return { name, type: "REAL" };
    return { name, type: "TEXT" };
  });

  const statements: string[] = [];
  if (includeCreate) {
    const defs = columns.map((col) => `  ${quoteSqlIdent(col.name)} ${col.type}`);
    statements.push(`CREATE TABLE ${quoteSqlIdent(trimmedName)} (\n${defs.join(",\n")}\n);`);
  }

  if (rows.length > 0) {
    const identList = columns.map((c) => quoteSqlIdent(c.name)).join(", ");
    const valueRows = rows.map((row) => {
      const values = columns.map((col, index) => {
        const raw = row[index] ?? "";
        if (raw === "") return "NULL";
        if (col.type === "INTEGER" || col.type === "REAL") {
          return isNumberText(raw) ? raw.trim() : quoteSqlString(raw);
        }
        return quoteSqlString(raw);
      });
      return `(${values.join(", ")})`;
    });
    statements.push(
      `INSERT INTO ${quoteSqlIdent(trimmedName)} (${identList}) VALUES\n${valueRows.join(",\n")};`
    );
  }

  return { sql: statements.join("\n\n") + (statements.length ? "\n" : ""), rowCount: rows.length, columns };
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Minimal pure XML parser shared by XML tools                                 */
/* ─────────────────────────────────────────────────────────────────────────── */

export interface XmlNode {
  name: string;
  attributes: Record<string, string>;
  children: XmlNode[];
  text: string;
}

export interface XmlParseResult {
  root: XmlNode;
  elementCount: number;
  maxDepth: number;
}

export function decodeXmlEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
    switch (code) {
      case "amp": return "&";
      case "lt": return "<";
      case "gt": return ">";
      case "quot": return '"';
      case "apos": return "'";
      default: {
        if (code.startsWith("#x") || code.startsWith("#X")) {
          const n = Number.parseInt(code.slice(2), 16);
          return Number.isFinite(n) ? String.fromCodePoint(n) : match;
        }
        if (code.startsWith("#")) {
          const n = Number.parseInt(code.slice(1), 10);
          return Number.isFinite(n) ? String.fromCodePoint(n) : match;
        }
        return match;
      }
    }
  });
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isXmlName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(name);
}

export function parseXml(xml: string): XmlParseResult {
  const text = xml.trim();
  if (!text) throw new Error("XML input is empty.");
  let i = 0;
  let line = 1;
  let col = 1;
  let elementCount = 0;
  let maxDepth = 0;

  const advance = (n = 1) => {
    for (let k = 0; k < n && i < text.length; k++) {
      if (text[i] === "\n") {
        line += 1;
        col = 1;
      } else {
        col += 1;
      }
      i += 1;
    }
  };
  const error = (message: string): never => {
    throw new Error(`Line ${line}, column ${col}: ${message}`);
  };
  const skipSpaces = () => {
    while (i < text.length && /\s/.test(text[i])) advance();
  };
  const readName = (): string => {
    const start = i;
    while (i < text.length && /[A-Za-z0-9_.:-]/.test(text[i])) advance();
    return text.slice(start, i);
  };

  const parseElement = (depth: number): XmlNode => {
    if (text[i] !== "<") error("Expected '<'.");
    advance();
    if (text[i] === "/") error("Unexpected closing tag.");
    const name = readName();
    if (!name || !isXmlName(name)) error("Invalid or missing element name.");
    elementCount += 1;
    maxDepth = Math.max(maxDepth, depth);

    const attributes: Record<string, string> = {};
    let selfClosing = false;
    while (i < text.length) {
      skipSpaces();
      if (text[i] === "/" && text[i + 1] === ">") {
        advance(2);
        selfClosing = true;
        break;
      }
      if (text[i] === ">") {
        advance();
        break;
      }
      if (i >= text.length) error(`Unclosed tag <${name}>.`);
      const attrName = readName();
      if (!attrName) error(`Invalid attribute in <${name}>.`);
      skipSpaces();
      if (text[i] !== "=") error(`Expected '=' after attribute ${attrName}.`);
      advance();
      skipSpaces();
      const quote = text[i];
      if (quote !== '"' && quote !== "'") error(`Attribute ${attrName} must be quoted.`);
      advance();
      const start = i;
      while (i < text.length && text[i] !== quote) advance();
      if (i >= text.length) error(`Unclosed attribute value for ${attrName}.`);
      const rawValue = text.slice(start, i);
      advance();
      if (Object.prototype.hasOwnProperty.call(attributes, attrName)) {
        error(`Duplicate attribute ${attrName}.`);
      }
      attributes[attrName] = decodeXmlEntities(rawValue);
    }
    if (selfClosing) return { name, attributes, children: [], text: "" };

    const node: XmlNode = { name, attributes, children: [], text: "" };
    let textBuffer = "";
    while (i < text.length) {
      if (text[i] === "<") {
        if (text.startsWith("</", i)) {
          advance(2);
          const closeName = readName();
          skipSpaces();
          if (text[i] !== ">") error(`Expected '>' in closing tag </${closeName}>.`);
          advance();
          if (closeName !== name) {
            error(`Mismatched closing tag </${closeName}>; expected </${name}>.`);
          }
          node.text = decodeXmlEntities(textBuffer);
          return node;
        }
        if (text.startsWith("<!--", i)) {
          const end = text.indexOf("-->", i + 4);
          if (end === -1) error("Unclosed XML comment.");
          advance(end + 3 - i);
          continue;
        }
        if (text.startsWith("<![CDATA[", i)) {
          const end = text.indexOf("]]>", i + 9);
          if (end === -1) error("Unclosed CDATA section.");
          textBuffer += text.slice(i + 9, end);
          advance(end + 3 - i);
          continue;
        }
        if (text.startsWith("<?", i)) {
          const end = text.indexOf("?>", i + 2);
          if (end === -1) error("Unclosed processing instruction.");
          advance(end + 2 - i);
          continue;
        }
        node.children.push(parseElement(depth + 1));
        continue;
      }
      if (text[i] === "&") {
        const end = text.indexOf(";", i);
        if (end === -1) {
          textBuffer += text[i];
          advance();
        } else {
          textBuffer += text.slice(i, end + 1);
          advance(end + 1 - i);
        }
        continue;
      }
      textBuffer += text[i];
      advance();
    }
    error(`Unclosed element <${name}>.`);
    return node;
  };

  let root: XmlNode | null = null;
  while (i < text.length) {
    skipSpaces();
    if (i >= text.length) break;
    if (text.startsWith("<?", i)) {
      const end = text.indexOf("?>", i + 2);
      if (end === -1) error("Unclosed processing instruction.");
      advance(end + 2 - i);
      continue;
    }
    if (text.startsWith("<!--", i)) {
      const end = text.indexOf("-->", i + 4);
      if (end === -1) error("Unclosed XML comment.");
      advance(end + 3 - i);
      continue;
    }
    if (text.startsWith("<!DOCTYPE", i) || text.startsWith("<!doctype", i)) {
      const end = text.indexOf(">", i + 9);
      if (end === -1) error("Unclosed DOCTYPE.");
      advance(end + 1 - i);
      continue;
    }
    if (text[i] === "<") {
      if (root) error("XML documents can only have one root element.");
      root = parseElement(1);
      continue;
    }
    error("Unexpected text outside the root element.");
  }
  if (!root) error("No root element found.");
  return { root: root as XmlNode, elementCount, maxDepth };
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 5-6. CSV ↔ XML                                                              */
/* ─────────────────────────────────────────────────────────────────────────── */

export function csvToXml(text: string, rootName = "rows", rowName = "row"): string {
  if (!isXmlName(rootName) || !isXmlName(rowName)) {
    throw new Error("Root and row names must be valid XML element names.");
  }
  const { headers, rows } = parseTable(text);
  const safeHeader = (header: string, index: number) => {
    const candidate = header.replace(/\s+/g, "_");
    return isXmlName(candidate) ? candidate : `field_${index + 1}`;
  };
  const names = headers.map(safeHeader);
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', `<${rootName}>`];
  for (const row of rows) {
    lines.push(`  <${rowName}>`);
    names.forEach((name, index) => {
      const value = row[index] ?? "";
      if (value === "") {
        lines.push(`    <${name} />`);
      } else {
        lines.push(`    <${name}>${escapeXml(value)}</${name}>`);
      }
    });
    lines.push(`  </${rowName}>`);
  }
  lines.push(`</${rootName}>`);
  return lines.join("\n");
}

function findChildText(node: XmlNode, name: string): string {
  const child = node.children.find((c) => c.name === name);
  if (!child) return "";
  if (child.children.length > 0) return xmlNodeToText(child).trim();
  return child.text.trim();
}

function xmlNodeToText(node: XmlNode): string {
  if (node.children.length === 0) return node.text;
  return node.children.map(xmlNodeToText).join(" ");
}

export function xmlToCsv(xml: string): string {
  const { root } = parseXml(xml);
  if (root.children.length === 0) {
    throw new Error("XML has no child elements to convert into rows.");
  }
  const hasNestedRecord = root.children.some((child) => child.children.length > 0);

  if (!hasNestedRecord) {
    const headers = root.children.map((c) => c.name);
    const values = root.children.map((c) => c.text.trim());
    return serializeDelimited([headers, values]);
  }

  const headerSet: string[] = [];
  for (const record of root.children) {
    for (const child of record.children) {
      if (!headerSet.includes(child.name)) headerSet.push(child.name);
    }
  }
  if (headerSet.length === 0) {
    throw new Error("No repeated record elements were found in the XML.");
  }
  const rows = root.children.map((record) => headerSet.map((header) => findChildText(record, header)));
  return serializeDelimited([headerSet, ...rows]);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 7-8. CSV ↔ Markdown                                                         */
/* ─────────────────────────────────────────────────────────────────────────── */

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
}

export function csvToMarkdown(text: string): string {
  const matrix = parseDelimited(text);
  if (matrix.length === 0) return "";
  const cleanRows = matrix.filter((row) => row.some((cell) => cell !== ""));
  if (cleanRows.length === 0) return "";
  const width = Math.max(...cleanRows.map((r) => r.length));
  const normalise = (row: string[]) => Array.from({ length: width }, (_, i) => row[i] ?? "");
  const header = normalise(cleanRows[0]);
  const body = cleanRows.slice(1).map(normalise);
  const line = (cells: string[]) => `| ${cells.map((c) => escapeMarkdownCell(c)).join(" | ")} |`;
  const separator = `| ${header.map(() => "---").join(" | ")} |`;
  return [line(header), separator, ...body.map(line)].join("\n");
}

function splitMarkdownRow(line: string): string[] {
  let value = line.trim();
  if (value.startsWith("|")) value = value.slice(1);
  if (value.endsWith("|") && !value.endsWith("\\|")) value = value.slice(0, -1);
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "\\" && value[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (ch === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells.map((cell) => cell.replace(/<br\s*\/?>/gi, "\n"));
}

export function markdownToCsv(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const tableLines: string[] = [];
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("|") && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
      start = i;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        tableLines.push(lines[i]);
        i += 1;
      }
      break;
    }
  }
  if (start === -1 || tableLines.length < 2) {
    throw new Error("No Markdown table found. Include a header row and a |---| separator row.");
  }
  const rows = [splitMarkdownRow(tableLines[0]), ...tableLines.slice(2).map(splitMarkdownRow)];
  return serializeDelimited(rows);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 9-10. CSV ↔ HTML table                                                      */
/* ─────────────────────────────────────────────────────────────────────────── */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function csvToHtml(text: string): string {
  const matrix = parseDelimited(text).filter((row) => row.some((cell) => cell !== ""));
  if (matrix.length === 0) return "";
  const width = Math.max(...matrix.map((r) => r.length));
  const normalise = (row: string[]) => Array.from({ length: width }, (_, i) => row[i] ?? "");
  const header = normalise(matrix[0]);
  const body = matrix.slice(1).map(normalise);
  const headCells = header.map((cell) => `      <th>${escapeHtml(cell)}</th>`).join("\n");
  const bodyRows = body
    .map((row) => `      <tr>\n${row.map((cell) => `        <td>${escapeHtml(cell)}</td>`).join("\n")}\n      </tr>`)
    .join("\n");
  return `<table>\n  <thead>\n    <tr>\n${headCells}\n    </tr>\n  </thead>\n  <tbody>\n${bodyRows}\n  </tbody>\n</table>`;
}

function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, code: string) => {
    switch (code.toLowerCase()) {
      case "amp": return "&";
      case "lt": return "<";
      case "gt": return ">";
      case "quot": return '"';
      case "apos": return "'";
      case "nbsp": return " ";
      default: {
        if (code.startsWith("#x") || code.startsWith("#X")) {
          const n = Number.parseInt(code.slice(2), 16);
          return Number.isFinite(n) ? String.fromCodePoint(n) : match;
        }
        if (code.startsWith("#")) {
          const n = Number.parseInt(code.slice(1), 10);
          return Number.isFinite(n) ? String.fromCodePoint(n) : match;
        }
        return match;
      }
    }
  });
}

export function htmlTableToCsv(html: string): string {
  const tableMatch = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) throw new Error("No <table> element found in the HTML.");
  const inner = tableMatch[1];
  const rowMatches = [...inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  if (rowMatches.length === 0) throw new Error("The HTML table has no rows.");
  const rows: string[][] = [];
  for (const rowMatch of rowMatches) {
    const cellMatches = [...rowMatch[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)];
    if (cellMatches.length === 0) continue;
    rows.push(
      cellMatches.map((cell) => {
        const withBreaks = cell[1].replace(/<br\s*\/?>/gi, "\n");
        const plain = withBreaks.replace(/<[^>]+>/g, " ");
        return decodeHtmlEntities(plain).replace(/[ \t]+/g, " ").trim();
      })
    );
  }
  if (rows.length === 0) throw new Error("The HTML table has no header or data cells.");
  return serializeDelimited(rows);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Column resolution + CSV transforms                                          */
/* ─────────────────────────────────────────────────────────────────────────── */

function resolveColumnIndex(headers: string[], token: string): number {
  const trimmed = token.trim();
  if (!trimmed) throw new Error("Column name cannot be empty.");
  if (/^\d+$/.test(trimmed)) {
    const index = Number(trimmed) - 1;
    if (index < 0 || index >= headers.length) {
      throw new Error(`Column index ${trimmed} is out of range (1-${headers.length}).`);
    }
    return index;
  }
  const lower = trimmed.toLowerCase();
  const found = headers.findIndex((h) => h.toLowerCase() === lower);
  if (found === -1) {
    throw new Error(`Column "${trimmed}" not found. Available columns: ${headers.join(", ")}`);
  }
  return found;
}

/* 11. CSV Column Extractor */

export interface ColumnExtractResult {
  csv: string;
  columns: string[];
  rowCount: number;
}

export function csvColumnExtractor(text: string, selection: string, delimiter = ","): ColumnExtractResult {
  const { headers, rows } = parseTable(text, delimiter);
  const tokens = selection
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean);
  const indices = tokens.length
    ? tokens.map((token) => resolveColumnIndex(headers, token))
    : headers.map((_, index) => index);
  const pickedHeaders = indices.map((i) => headers[i]);
  const pickedRows = rows.map((row) => indices.map((i) => row[i] ?? ""));
  return {
    csv: serializeDelimited([pickedHeaders, ...pickedRows], delimiter),
    columns: pickedHeaders,
    rowCount: rows.length,
  };
}

/* 12. CSV Sorter */

export interface CsvSortOptions {
  column?: string;
  columnIndex?: number;
  direction?: "asc" | "desc";
  mode?: "auto" | "text" | "number";
}

export function csvSorter(text: string, options: CsvSortOptions = {}, delimiter = ","): string {
  const { headers, rows } = parseTable(text, delimiter);
  const index =
    typeof options.columnIndex === "number"
      ? options.columnIndex
      : resolveColumnIndex(headers, options.column ?? headers[0]);
  if (index < 0 || index >= headers.length) throw new Error("Sort column is out of range.");
  const direction = options.direction ?? "asc";
  const mode = options.mode ?? "auto";

  const compare = (a: string, b: string): number => {
    const aEmpty = a.trim() === "";
    const bEmpty = b.trim() === "";
    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1; // empty values always last
    if (bEmpty) return -1;
    if (mode === "number") {
      const an = Number(a);
      const bn = Number(b);
      if (!Number.isFinite(an) || !Number.isFinite(bn)) {
        throw new Error("Sort mode is numeric, but a value in the selected column is not a number.");
      }
      return an - bn;
    }
    if (mode === "auto") {
      const an = Number(a);
      const bn = Number(b);
      if (a.trim() !== "" && b.trim() !== "" && Number.isFinite(an) && Number.isFinite(bn)) {
        return an - bn;
      }
    }
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  };

  const indexed = rows.map((row, i) => ({ row, i }));
  indexed.sort((x, y) => {
    const result = compare(x.row[index] ?? "", y.row[index] ?? "");
    return result !== 0 ? (direction === "desc" ? -result : result) : x.i - y.i;
  });
  return serializeDelimited([headers, ...indexed.map((x) => x.row)], delimiter);
}

/* 13. CSV Filter */

export const CSV_FILTER_OPERATORS = [
  { value: "equals", label: "Equals" },
  { value: "not-equals", label: "Does not equal" },
  { value: "contains", label: "Contains" },
  { value: "not-contains", label: "Does not contain" },
  { value: "starts-with", label: "Starts with" },
  { value: "ends-with", label: "Ends with" },
  { value: "gt", label: "Greater than" },
  { value: "gte", label: "Greater than or equal" },
  { value: "lt", label: "Less than" },
  { value: "lte", label: "Less than or equal" },
  { value: "is-empty", label: "Is empty" },
  { value: "is-not-empty", label: "Is not empty" },
] as const;

export type CsvFilterOperator = (typeof CSV_FILTER_OPERATORS)[number]["value"];

export interface CsvFilterOptions {
  column?: string;
  columnIndex?: number;
  operator?: CsvFilterOperator;
  value?: string;
  caseSensitive?: boolean;
}

export interface CsvFilterResult {
  csv: string;
  matched: number;
  total: number;
}

export function csvFilter(text: string, options: CsvFilterOptions = {}, delimiter = ","): CsvFilterResult {
  const { headers, rows } = parseTable(text, delimiter);
  const index =
    typeof options.columnIndex === "number"
      ? options.columnIndex
      : resolveColumnIndex(headers, options.column ?? headers[0]);
  if (index < 0 || index >= headers.length) throw new Error("Filter column is out of range.");
  const operator = options.operator ?? "contains";
  const rawValue = options.value ?? "";
  const caseSensitive = options.caseSensitive ?? false;
  const numericOps: CsvFilterOperator[] = ["gt", "gte", "lt", "lte"];
  let numericTarget = Number.NaN;
  if (numericOps.includes(operator)) {
    numericTarget = Number(rawValue.trim());
    if (rawValue.trim() === "" || !Number.isFinite(numericTarget)) {
      throw new Error("Enter a numeric value for greater-than or less-than filtering.");
    }
  }

  const matches = (cell: string): boolean => {
    const a = caseSensitive ? cell : cell.toLowerCase();
    const b = caseSensitive ? rawValue : rawValue.toLowerCase();
    switch (operator) {
      case "equals": return a === b;
      case "not-equals": return a !== b;
      case "contains": return a.includes(b);
      case "not-contains": return !a.includes(b);
      case "starts-with": return a.startsWith(b);
      case "ends-with": return a.endsWith(b);
      case "gt":
      case "gte":
      case "lt":
      case "lte": {
        const n = Number(cell.trim());
        if (cell.trim() === "" || !Number.isFinite(n)) return false;
        if (operator === "gt") return n > numericTarget;
        if (operator === "gte") return n >= numericTarget;
        if (operator === "lt") return n < numericTarget;
        return n <= numericTarget;
      }
      case "is-empty": return cell.trim() === "";
      case "is-not-empty": return cell.trim() !== "";
    }
  };

  const filtered = rows.filter((row) => matches(row[index] ?? ""));
  return {
    csv: serializeDelimited([headers, ...filtered], delimiter),
    matched: filtered.length,
    total: rows.length,
  };
}

/* 14. CSV Deduplicator */

export interface CsvDedupeResult {
  csv: string;
  removed: number;
  kept: number;
  total: number;
}

export function csvDeduplicator(
  text: string,
  keyColumns = "",
  options: { caseSensitive?: boolean; delimiter?: string } = {}
): CsvDedupeResult {
  const delimiter = options.delimiter ?? ",";
  const { headers, rows } = parseTable(text, delimiter);
  const tokens = keyColumns
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean);
  const indices = tokens.length
    ? tokens.map((token) => resolveColumnIndex(headers, token))
    : headers.map((_, index) => index);
  const caseSensitive = options.caseSensitive ?? false;
  const seen = new Set<string>();
  const keptRows: string[][] = [];
  for (const row of rows) {
    const key = indices
      .map((i) => {
        const value = row[i] ?? "";
        return caseSensitive ? value : value.toLowerCase();
      })
      .join("\u0000");
    if (seen.has(key)) continue;
    seen.add(key);
    keptRows.push(row);
  }
  return {
    csv: serializeDelimited([headers, ...keptRows], delimiter),
    removed: rows.length - keptRows.length,
    kept: keptRows.length,
    total: rows.length,
  };
}

/* 15. CSV Transposer */

export function csvTransposer(text: string, delimiter = ","): string {
  const matrix = parseDelimited(text, delimiter);
  if (matrix.length === 0) return "";
  const width = Math.max(...matrix.map((row) => row.length));
  const transposed: string[][] = [];
  for (let col = 0; col < width; col++) {
    transposed.push(matrix.map((row) => row[col] ?? ""));
  }
  return serializeDelimited(transposed, delimiter);
}

/* 16. CSV Statistics */

export interface ColumnStatistics {
  column: string;
  numericCount: number;
  emptyCount: number;
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
}

function medianSorted(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function csvStatistics(text: string, delimiter = ","): ColumnStatistics[] {
  const { headers, rows } = parseTable(text, delimiter);
  const result: ColumnStatistics[] = [];
  headers.forEach((column, index) => {
    const values: number[] = [];
    let emptyCount = 0;
    for (const row of rows) {
      const raw = (row[index] ?? "").trim();
      if (raw === "") {
        emptyCount += 1;
        continue;
      }
      const n = Number(raw);
      if (Number.isFinite(n)) values.push(n);
    }
    if (values.length === 0) return;
    const sorted = [...values].sort((a, b) => a - b);
    const mean = values.reduce((sum, n) => sum + n, 0) / values.length;
    const variance = values.reduce((sum, n) => sum + (n - mean) ** 2, 0) / values.length;
    result.push({
      column,
      numericCount: values.length,
      emptyCount,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      mean,
      median: medianSorted(sorted),
      stdDev: Math.sqrt(variance),
    });
  });
  return result;
}

export function formatStatisticsReport(stats: ColumnStatistics[]): string {
  if (stats.length === 0) return "No numeric columns found.";
  return stats
    .map(
      (s) =>
        `${s.column}\n  Numeric values: ${s.numericCount}\n  Empty cells: ${s.emptyCount}\n  Min: ${s.min}\n  Max: ${s.max}\n  Mean: ${s.mean.toFixed(4)}\n  Median: ${s.median}\n  Std dev: ${s.stdDev.toFixed(4)}`
    )
    .join("\n\n");
}

/* 17. CSV Chart Generator */

export interface ChartPoint {
  label: string;
  value: number;
}

export interface ChartOptions {
  type?: "bar" | "line";
  title?: string;
  width?: number;
  height?: number;
}

export function csvChartPoints(
  text: string,
  xSelection: string,
  ySelection: string,
  delimiter = ","
): ChartPoint[] {
  const { headers, rows } = parseTable(text, delimiter);
  const xIndex = resolveColumnIndex(headers, xSelection);
  const yIndex = resolveColumnIndex(headers, ySelection);
  const points: ChartPoint[] = [];
  rows.forEach((row, rowIndex) => {
    const rawY = (row[yIndex] ?? "").trim();
    if (rawY === "") return;
    const value = Number(rawY);
    if (!Number.isFinite(value)) {
      throw new Error(`Row ${rowIndex + 2}: value "${rawY}" in ${headers[yIndex]} is not numeric.`);
    }
    const label = (row[xIndex] ?? "").trim() || `Item ${rowIndex + 1}`;
    points.push({ label, value });
  });
  if (points.length === 0) throw new Error("No numeric data points found for the chart.");
  if (points.length > 200) throw new Error("Chart supports up to 200 data points.");
  return points;
}

export function generateChartSvg(points: ChartPoint[], options: ChartOptions = {}): string {
  const { type = "bar", title = "CSV Chart", width = 640, height = 320 } = options;
  if (points.length === 0) throw new Error("No chart points to draw.");
  const padding = { top: 44, right: 20, bottom: 64, left: 56 };
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;
  const values = points.map((p) => p.value);
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(0, ...values);
  const span = maxValue - minValue || 1;
  const yFor = (value: number) => padding.top + plotH - ((value - minValue) / span) * plotH;
  const baselineY = yFor(0);
  const step = plotW / points.length;
  const band = Math.min(step * 0.68, 64);

  const svg: string[] = [];
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">`);
  svg.push(`  <title>${escapeXml(title)}</title>`);
  svg.push(`  <rect x="0" y="0" width="${width}" height="${height}" fill="var(--bg-card)" />`);
  svg.push(`  <text x="${padding.left}" y="26" font-family="sans-serif" font-size="15" font-weight="600" fill="var(--text-primary)">${escapeXml(title)}</text>`);

  const ticks = 4;
  for (let t = 0; t <= ticks; t++) {
    const value = minValue + (span * t) / ticks;
    const y = yFor(value);
    svg.push(`  <line x1="${padding.left}" y1="${y.toFixed(2)}" x2="${width - padding.right}" y2="${y.toFixed(2)}" stroke="var(--border-subtle)" stroke-width="1" />`);
    svg.push(`  <text x="${padding.left - 8}" y="${(y + 4).toFixed(2)}" text-anchor="end" font-family="monospace" font-size="11" fill="var(--text-secondary)">${Number(value.toFixed(2))}</text>`);
  }
  svg.push(`  <line x1="${padding.left}" y1="${baselineY.toFixed(2)}" x2="${width - padding.right}" y2="${baselineY.toFixed(2)}" stroke="var(--text-muted)" stroke-width="1.5" />`);

  if (type === "bar") {
    points.forEach((point, index) => {
      const centerX = padding.left + step * index + step / 2;
      const y = yFor(point.value);
      const top = Math.min(y, baselineY);
      const h = Math.max(1, Math.abs(y - baselineY));
      svg.push(`  <rect x="${(centerX - band / 2).toFixed(2)}" y="${top.toFixed(2)}" width="${band.toFixed(2)}" height="${h.toFixed(2)}" rx="3" fill="var(--accent-primary)" />`);
    });
  } else {
    const coords = points.map((point, index) => ({
      x: padding.left + step * index + step / 2,
      y: yFor(point.value),
    }));
    const path = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`).join(" ");
    svg.push(`  <path d="${path}" fill="none" stroke="var(--accent-primary)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />`);
    coords.forEach((c) => {
      svg.push(`  <circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="4" fill="var(--accent-primary)" stroke="var(--bg-card)" stroke-width="1.5" />`);
    });
  }

  points.forEach((point, index) => {
    const centerX = padding.left + step * index + step / 2;
    const label = point.label.length > 12 ? `${point.label.slice(0, 11)}…` : point.label;
    svg.push(`  <text x="${centerX.toFixed(2)}" y="${height - 34}" text-anchor="middle" font-family="sans-serif" font-size="11" fill="var(--text-secondary)">${escapeXml(label)}</text>`);
    if (points.length <= 24) {
      svg.push(`  <text x="${centerX.toFixed(2)}" y="${height - 18}" text-anchor="middle" font-family="monospace" font-size="10" fill="var(--text-muted)">${Number(point.value.toFixed(2))}</text>`);
    }
  });

  svg.push("</svg>");
  return svg.join("\n");
}

/* 18. CSV Validator */

export interface CsvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  rowCount: number;
  columnCount: number;
}

export function csvValidator(text: string, delimiter = ","): CsvValidationResult {
  if (!text.trim()) {
    return { valid: false, errors: ["CSV input is empty."], warnings: [], rowCount: 0, columnCount: 0 };
  }
  let matrix: string[][];
  try {
    matrix = parseDelimited(text, delimiter);
  } catch (error) {
    return {
      valid: false,
      errors: [error instanceof Error ? error.message : "CSV could not be parsed."],
      warnings: [],
      rowCount: 0,
      columnCount: 0,
    };
  }
  const errors: string[] = [];
  const warnings: string[] = [];
  const header = matrix[0] ?? [];
  if (header.length === 0) errors.push("Missing header row.");
  const seen = new Map<string, number>();
  header.forEach((name, index) => {
    const trimmed = name.trim();
    if (trimmed === "") errors.push(`Column ${index + 1} has an empty header.`);
    const key = trimmed.toLowerCase();
    if (trimmed !== "") {
      const previous = seen.get(key);
      if (previous !== undefined) {
        errors.push(`Duplicate header "${trimmed}" in columns ${previous + 1} and ${index + 1}.`);
      } else {
        seen.set(key, index);
      }
    }
  });
  matrix.slice(1).forEach((row, index) => {
    const rowNumber = index + 2;
    if (row.every((cell) => cell === "")) warnings.push(`Row ${rowNumber} is blank.`);
    if (row.length !== header.length) {
      warnings.push(`Row ${rowNumber} has ${row.length} columns; header has ${header.length}.`);
    }
  });
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    rowCount: Math.max(0, matrix.length - 1),
    columnCount: header.length,
  };
}

export function formatCsvValidation(result: CsvValidationResult): string {
  const lines: string[] = [];
  lines.push(result.valid ? "VALID CSV" : "INVALID CSV");
  lines.push(`Rows: ${result.rowCount}`);
  lines.push(`Columns: ${result.columnCount}`);
  if (result.errors.length) {
    lines.push("", "Errors:");
    for (const error of result.errors) lines.push(`- ${error}`);
  }
  if (result.warnings.length) {
    lines.push("", "Warnings:");
    for (const warning of result.warnings) lines.push(`- ${warning}`);
  }
  if (result.valid && result.warnings.length === 0) lines.push("", "No issues found.");
  return lines.join("\n");
}

/* 19. TSV to JSON */

export function tsvToJson(text: string, pretty = true): string {
  const { headers, rows } = parseTable(text.replace(/\t/g, "\t"), "\t");
  const objects = rows.map((row) =>
    Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""]))
  );
  return JSON.stringify(objects, null, pretty ? 2 : 0);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 20. XML to YAML                                                             */
/* ─────────────────────────────────────────────────────────────────────────── */

function xmlNodeToValue(node: XmlNode): unknown {
  if (node.children.length === 0 && Object.keys(node.attributes).length === 0) {
    return node.text.trim();
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node.attributes)) result[`@${key}`] = value;
  if (node.children.length === 0) {
    const text = node.text.trim();
    if (text !== "") result["#text"] = text;
    return result;
  }
  for (const child of node.children) {
    const value = xmlNodeToValue(child);
    const existing = result[child.name];
    if (existing === undefined) {
      result[child.name] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      result[child.name] = [existing, value];
    }
  }
  const ownText = node.text.trim();
  if (ownText !== "") result["#text"] = ownText;
  return result;
}

export function xmlToYaml(xml: string): string {
  const { root } = parseXml(xml);
  return stringifyYamlValue({ [root.name]: xmlNodeToValue(root) }, { indent: 2, lineWidth: 0 });
}

/* 21. YAML to XML                                                             */

function sanitizeXmlName(name: string, fallback: string): string {
  const cleaned = name.trim().replace(/[^A-Za-z0-9_.:-]/g, "_");
  return isXmlName(cleaned) ? cleaned : fallback;
}

function scalarToXmlText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

function yamlValueToXml(
  value: unknown,
  tagName: string,
  indent: string,
  itemName: string
): string[] {
  if (Array.isArray(value)) {
    const lines: string[] = [];
    for (const item of value) {
      lines.push(...yamlValueToXml(item, tagName, indent, itemName));
    }
    return lines;
  }
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const attrs: string[] = [];
    let textContent: string | null = null;
    const childKeys: string[] = [];
    for (const [key, child] of Object.entries(obj)) {
      if (key.startsWith("@")) {
        attrs.push(`${sanitizeXmlName(key.slice(1), "attr")}="${escapeXml(scalarToXmlText(child))}"`);
      } else if (key === "#text") {
        textContent = scalarToXmlText(child);
      } else {
        childKeys.push(key);
      }
    }
    const attrText = attrs.length ? ` ${attrs.join(" ")}` : "";
    if (childKeys.length === 0) {
      if (textContent === null || textContent === "") {
        return [`${indent}<${tagName}${attrText} />`];
      }
      return [`${indent}<${tagName}${attrText}>${escapeXml(textContent)}</${tagName}>`];
    }
    const lines = [`${indent}<${tagName}${attrText}>`];
    if (textContent !== null && textContent !== "") {
      lines.push(`${indent}  ${escapeXml(textContent)}`);
    }
    for (const key of childKeys) {
      const child = obj[key];
      const childTag = Array.isArray(child) ? sanitizeXmlName(itemName, "item") : sanitizeXmlName(key, "item");
      if (Array.isArray(child)) {
        for (const item of child) {
          lines.push(...yamlValueToXml(item, childTag, indent + "  ", itemName));
        }
      } else {
        lines.push(...yamlValueToXml(child, childTag, indent + "  ", itemName));
      }
    }
    lines.push(`${indent}</${tagName}>`);
    return lines;
  }
  const text = scalarToXmlText(value);
  if (text === "") return [`${indent}<${tagName} />`];
  return [`${indent}<${tagName}>${escapeXml(text)}</${tagName}>`];
}

export function yamlToXml(yamlText: string, rootName = "root", itemName = "item"): string {
  if (!isXmlName(rootName)) throw new Error("Root name must be a valid XML element name.");
  if (!isXmlName(itemName)) throw new Error("Item name must be a valid XML element name.");
  let parsed: unknown;
  try {
    parsed = parseYamlValue(yamlText);
  } catch (error) {
    throw new Error(`Invalid YAML: ${error instanceof Error ? error.message : "parse error"}`);
  }
  if (parsed === null || parsed === undefined) throw new Error("YAML input is empty.");
  if (typeof parsed !== "object") {
    return [`<?xml version="1.0" encoding="UTF-8"?>`, ...yamlValueToXml(parsed, rootName, "", itemName)].join("\n");
  }
  const root = parsed as Record<string, unknown>;
  const keys = Object.keys(root);
  let lines: string[];
  if (keys.length === 1) {
    const key = sanitizeXmlName(keys[0], rootName);
    const value = root[keys[0]];
    if (Array.isArray(value)) {
      lines = [`<${key}>`, ...value.flatMap((item) => yamlValueToXml(item, itemName, "  ", itemName)), `</${key}>`];
    } else if (value !== null && typeof value === "object") {
      const child = yamlValueToXml(value, key, "", itemName);
      lines = child;
    } else {
      lines = yamlValueToXml(value, key, "", itemName);
    }
  } else {
    lines = [`<${rootName}>`];
    for (const key of keys) {
      const value = root[key];
      if (Array.isArray(value)) {
        for (const item of value) lines.push(...yamlValueToXml(item, sanitizeXmlName(key, itemName), "  ", itemName));
      } else {
        lines.push(...yamlValueToXml(value, sanitizeXmlName(key, itemName), "  ", itemName));
      }
    }
    lines.push(`</${rootName}>`);
  }
  return [`<?xml version="1.0" encoding="UTF-8"?>`, ...lines].join("\n");
}

/* 22. XML Validator */

export interface XmlValidationResult {
  valid: boolean;
  error?: string;
  rootName?: string;
  elementCount: number;
  maxDepth: number;
}

export function xmlValidator(xml: string): XmlValidationResult {
  try {
    const { root, elementCount, maxDepth } = parseXml(xml);
    return { valid: true, rootName: root.name, elementCount, maxDepth };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : "XML could not be parsed.",
      elementCount: 0,
      maxDepth: 0,
    };
  }
}

export function formatXmlValidation(result: XmlValidationResult): string {
  if (result.valid) {
    return `WELL-FORMED XML\nRoot element: ${result.rootName}\nElements: ${result.elementCount}\nMax nesting depth: ${result.maxDepth}`;
  }
  return `MALFORMED XML\n${result.error ?? "Unknown error"}`;
}

/* 23. CSV Diff Checker */

export interface CsvDiffResult {
  identical: boolean;
  report: string;
  differenceCount: number;
}

export function csvDiff(a: string, b: string, delimiter = ","): CsvDiffResult {
  const matrixA = parseDelimited(a, delimiter).filter((row) => row.some((cell) => cell !== ""));
  const matrixB = parseDelimited(b, delimiter).filter((row) => row.some((cell) => cell !== ""));
  if (matrixA.length === 0 || matrixB.length === 0) {
    throw new Error("Both CSV inputs need at least one row.");
  }
  const lines: string[] = [];
  const maxRows = Math.max(matrixA.length, matrixB.length);
  const headersA = matrixA[0];
  const headersB = matrixB[0];
  const maxCols = Math.max(
    headersA.length,
    headersB.length,
    ...matrixA.slice(1).map((r) => r.length),
    ...matrixB.slice(1).map((r) => r.length)
  );
  let differences = 0;
  const cap = 500;

  const record = (line: string) => {
    differences += 1;
    if (differences <= cap) lines.push(line);
  };

  if (matrixA.length !== matrixB.length) {
    record(`Row count differs: A has ${Math.max(0, matrixA.length - 1)} data rows, B has ${Math.max(0, matrixB.length - 1)}.`);
  }

  for (let r = 0; r < maxRows; r++) {
    const rowA = matrixA[r];
    const rowB = matrixB[r];
    if (!rowA) {
      record(`Row ${r + 1} only in B: ${(rowB ?? []).join(" | ")}`);
      continue;
    }
    if (!rowB) {
      record(`Row ${r + 1} only in A: ${(rowA ?? []).join(" | ")}`);
      continue;
    }
    const rowLabel = r === 0 ? "Header" : `Row ${r + 1}`;
    const cols = Math.max(rowA.length, rowB.length, r === 0 ? maxCols : 0);
    for (let c = 0; c < cols; c++) {
      const cellA = rowA[c] ?? "";
      const cellB = rowB[c] ?? "";
      if (cellA !== cellB) {
        const colName = r === 0 ? `Column ${c + 1}` : headersA[c] ?? headersB[c] ?? `Column ${c + 1}`;
        record(`${rowLabel}, ${colName}: "${cellA}" → "${cellB}"`);
      }
    }
  }
  if (differences > cap) lines.push(`… and ${differences - cap} more differences.`);

  if (differences === 0) {
    lines.push("The two CSV tables are identical.");
  }
  return {
    identical: differences === 0,
    differenceCount: differences,
    report: lines.join("\n"),
  };
}

/* 24. CSV Merge */

export interface CsvMergeResult {
  csv: string;
  rowsA: number;
  rowsB: number;
  total: number;
  columns: string[];
}

export function csvMerge(a: string, b: string, delimiter = ","): CsvMergeResult {
  const tableA = parseTable(a, delimiter);
  const tableB = parseTable(b, delimiter);
  const unionHeaders = [...tableA.headers];
  for (const header of tableB.headers) {
    if (!unionHeaders.some((h) => h.toLowerCase() === header.toLowerCase())) {
      unionHeaders.push(header);
    }
  }
  const mapRow = (headers: string[], row: string[]) =>
    unionHeaders.map((target) => {
      const index = headers.findIndex((h) => h.toLowerCase() === target.toLowerCase());
      return index === -1 ? "" : row[index] ?? "";
    });
  const rows = [
    ...tableA.rows.map((row) => mapRow(tableA.headers, row)),
    ...tableB.rows.map((row) => mapRow(tableB.headers, row)),
  ];
  return {
    csv: serializeDelimited([unionHeaders, ...rows], delimiter),
    rowsA: tableA.rows.length,
    rowsB: tableB.rows.length,
    total: rows.length,
    columns: unionHeaders,
  };
}

/* Keep helper referenced so unused warnings do not fire for table counts. */
export function countDataRows(text: string, delimiter = ","): number {
  return countTableRows(text, delimiter);
}
