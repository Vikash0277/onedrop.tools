import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { parseXml, type XmlNode } from "./dataPhase1";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, "&");
}

function columnName(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function columnIndex(ref: string): number {
  const letters = ref.replace(/[^A-Z]/gi, "").toUpperCase();
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return Math.max(0, n - 1);
}

function isNumericCell(value: string): boolean {
  const trimmed = value.trim();
  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) return false;
  const digits = trimmed.replace(/^-/, "").replace(".", "").replace(/^0+/, "");
  // Keep leading-zero codes, very long identifiers and plus-less phone numbers as text.
  if (/^-?0\d/.test(trimmed)) return false;
  if (digits.length > 15) return false;
  return true;
}

export function rowsToXlsxBytes(rows: string[][], sheetName = "Sheet1"): Uint8Array {
  if (rows.length === 0) throw new Error("Add at least one row before exporting XLSX.");
  const safeSheet = sheetName.replace(/[\\/?*[\]:]/g, "").slice(0, 31) || "Sheet1";
  const maxCols = Math.max(...rows.map((r) => r.length), 1);
  const rowsXml = rows
    .map((row, r) => {
      const cells = row
        .map((raw, c) => {
          const value = raw ?? "";
          const ref = `${columnName(c)}${r + 1}`;
          if (isNumericCell(value)) {
            return `<c r="${ref}"><v>${value.trim()}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  const dimension = `A1:${columnName(maxCols - 1)}${rows.length}`;
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="${dimension}"/><sheetData>${rowsXml}</sheetData></worksheet>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${escapeXml(safeSheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
  const zipped = zipSync({
    "[Content_Types].xml": strToU8(contentTypes),
    "_rels/.rels": strToU8(rels),
    "xl/workbook.xml": strToU8(workbook),
    "xl/_rels/workbook.xml.rels": strToU8(wbRels),
    "xl/worksheets/sheet1.xml": strToU8(sheet),
  });
  return zipped;
}

export function xlsxBytesToRows(bytes: Uint8Array): string[][] {
  if (bytes.length === 0) throw new Error("The XLSX file is empty.");
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new Error("Could not read this file as a valid XLSX workbook.");
  }
  const sharedXml = files["xl/sharedStrings.xml"] ? strFromU8(files["xl/sharedStrings.xml"]) : "";
  const shared: string[] = [];
  if (sharedXml) {
    for (const match of sharedXml.matchAll(/<si[^>]*>([\s\S]*?)<\/si>/g)) {
      const text = [...match[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)]
        .map((m) => unescapeXml(m[1]))
        .join("");
      shared.push(text);
    }
  }
  const sheetKey =
    Object.keys(files).find((key) => /^xl\/worksheets\/sheet1\.xml$/.test(key)) ??
    Object.keys(files).sort().find((key) => /^xl\/worksheets\/.+\.xml$/.test(key));
  if (!sheetKey) throw new Error("No worksheet was found in this XLSX workbook.");
  const sheetXml = strFromU8(files[sheetKey]);
  const rows: string[][] = [];
  for (const rowMatch of sheetXml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const cellMatch of rowMatch[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attrs = cellMatch[1];
      const body = cellMatch[2];
      const refMatch = attrs.match(/\br="([A-Z]+\d+)"/);
      const col = refMatch ? columnIndex(refMatch[1]) : row.length;
      while (row.length < col) row.push("");
      const type = attrs.match(/\bt="([^"]+)"/)?.[1] ?? "";
      let value = "";
      if (type === "inlineStr") {
        value = [...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join("");
      } else {
        const v = body.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1] ?? "";
        value = type === "s" ? shared[Number(v)] ?? "" : unescapeXml(v);
      }
      row[col] = value;
    }
    if (row.some((cell) => cell !== "")) rows.push(row);
  }
  if (rows.length === 0) throw new Error("The workbook does not contain any rows.");
  return rows;
}

export function rowsToHtml(rows: string[][]): string {
  if (rows.length === 0) return "<table></table>";
  const [head, ...body] = rows;
  const esc = (v: string) => escapeXml(v);
  return `<table>\n<thead><tr>${head.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>\n<tbody>\n${body
    .map((row) => `<tr>${row.map((c) => `<td>${esc(c ?? "")}</td>`).join("")}</tr>`)
    .join("\n")}\n</tbody>\n</table>`;
}

export function rowsToXml(rows: string[][], root = "rows", item = "row"): string {
  if (rows.length === 0) return `<${root} />`;
  const [head, ...body] = rows;
  const safeTag = (value: string) => {
    const cleaned = value.trim().replace(/[^A-Za-z0-9_-]/g, "_");
    return /^[A-Za-z_]/.test(cleaned) ? cleaned : `col_${cleaned}`;
  };
  const tags = head.map((h, i) => safeTag(h || `col${i + 1}`));
  const lines = body.map((row) => {
    const cells = tags.map((tag, i) => `<${tag}>${escapeXml(row[i] ?? "")}</${tag}>`).join("");
    return `  <${item}>${cells}</${item}>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n${lines.join("\n")}\n</${root}>`;
}

function flattenNodeText(node: XmlNode): string {
  if (node.children.length === 0) return node.text.trim();
  return node.children.map((child) => flattenNodeText(child)).join("; ");
}

export function xmlToRows(xml: string): string[][] {
  const { root } = parseXml(xml);
  const items = root.children;
  if (items.length === 0) throw new Error("XML needs at least one child element to build rows.");
  const objectItems = items.filter((node) => node.children.length > 0);
  if (objectItems.length === 0) {
    return [["value"], ...items.map((node) => [flattenNodeText(node)])];
  }
  const headers = Array.from(new Set(objectItems.flatMap((node) => node.children.map((child) => child.name))));
  const rows = objectItems.map((node) => headers.map((header) => {
    const child = node.children.find((c) => c.name === header);
    return child ? flattenNodeText(child) : "";
  }));
  return [headers, ...rows];
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
