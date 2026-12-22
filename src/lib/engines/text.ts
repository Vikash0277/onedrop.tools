export interface TextStats {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  readingSeconds: number;
  speakingSeconds: number;
}

export function countTextStats(input: string): TextStats {
  const characters = input.length;
  const charactersNoSpaces = input.replace(/\s/g, "").length;
  const words = input.trim() ? input.trim().split(/\s+/).length : 0;
  const sentences = input.trim()
    ? (input.match(/[^\s.!?]+[.!?]+/g)?.length ?? 1)
    : 0;
  const paragraphs = input.trim()
    ? input.trim().split(/\n\s*\n+/).filter((p) => p.trim()).length
    : 0;
  const lines = input ? input.replace(/\r\n/g, "\n").split("\n").length : 0;

  return {
    characters,
    charactersNoSpaces,
    words,
    sentences,
    paragraphs,
    lines,
    readingSeconds: Math.max(0, Math.round((words / 225) * 60)),
    speakingSeconds: Math.max(0, Math.round((words / 130) * 60)),
  };
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} sec`;
}

export function wordCountReport(input: string): string {
  if (!input.trim()) throw new Error("Add some text to count.");
  const stats = countTextStats(input);
  return [
    "Text statistics",
    `Words: ${stats.words}`,
    `Characters: ${stats.characters}`,
    `Characters without spaces: ${stats.charactersNoSpaces}`,
    `Sentences: ${stats.sentences}`,
    `Paragraphs: ${stats.paragraphs}`,
    `Lines: ${stats.lines}`,
    `Reading time: ${formatDuration(stats.readingSeconds)}`,
    `Speaking time: ${formatDuration(stats.speakingSeconds)}`,
  ].join("\n");
}

export function characterCountReport(input: string): string {
  if (!input) throw new Error("Add some text to count characters.");
  const stats = countTextStats(input);
  return [
    "Character count",
    `Characters: ${stats.characters}`,
    `Characters without spaces: ${stats.charactersNoSpaces}`,
    `Words: ${stats.words}`,
    `Lines: ${stats.lines}`,
    `Paragraphs: ${stats.paragraphs}`,
  ].join("\n");
}

export function readingTimeReport(input: string): string {
  if (!input.trim()) throw new Error("Add some text to estimate reading time.");
  const stats = countTextStats(input);
  return [
    "Reading time estimate",
    `Reading (225 wpm): ${formatDuration(stats.readingSeconds)}`,
    `Speaking (130 wpm): ${formatDuration(stats.speakingSeconds)}`,
    `Words: ${stats.words}`,
    `Sentences: ${stats.sentences}`,
  ].join("\n");
}

export function toUpperCaseText(input: string): string {
  return input.toUpperCase();
}

export function toLowerCaseText(input: string): string {
  return input.toLowerCase();
}

export function toTitleCase(input: string): string {
  return input.replace(/\b([A-Za-zÀ-ÖØ-öø-ÿ])([A-Za-zÀ-ÖØ-öø-ÿ]*)/g, (_, first: string, rest: string) => {
    return `${first.toUpperCase()}${rest.toLowerCase()}`;
  });
}

export function toSentenceCase(input: string): string {
  return input
    .toLowerCase()
    .replace(/(^\s*[a-zà-öø-ÿ])|([.!?]\s+[a-zà-öø-ÿ])/g, (match) => match.toUpperCase());
}

export function removeDuplicateLines(input: string, caseSensitive = true): string {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  const seen = new Set<string>();
  const result: string[] = [];
  let removed = 0;
  for (const line of lines) {
    const key = caseSensitive ? line : line.toLowerCase();
    if (seen.has(key)) {
      removed += 1;
      continue;
    }
    seen.add(key);
    result.push(line);
  }
  if (removed === 0) {
    throw new Error("No duplicate lines were found.");
  }
  return result.join("\n");
}

export function sortLines(
  input: string,
  order: "asc" | "desc" = "asc",
  trim = false
): string {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  const sorted = [...lines].sort((a, b) => {
    const left = trim ? a.trim() : a;
    const right = trim ? b.trim() : b;
    return left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
  });
  if (order === "desc") sorted.reverse();
  return sorted.join("\n");
}

export function removeExtraSpaces(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

export function removeLineBreaks(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
}

export function replaceText(
  input: string,
  find: string,
  replacement: string,
  options: { caseSensitive?: boolean; wholeWord?: boolean } = {}
): string {
  if (!find) throw new Error("Enter the text to find.");
  const flags = `g${options.caseSensitive ? "" : "i"}`;
  const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = options.wholeWord ? `\\b${escaped}\\b` : escaped;
  const regex = new RegExp(pattern, flags);
  const result = input.replace(regex, replacement);
  if (result === input) {
    throw new Error("No matches were found for that search text.");
  }
  return result;
}

export function makeSlug(input: string): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  if (!slug) throw new Error("Enter text that contains letters or numbers.");
  return slug;
}

export function textToBinary(input: string): string {
  if (!input) throw new Error("Add some text to convert to binary.");
  const bytes = new TextEncoder().encode(input);
  return Array.from(bytes)
    .map((byte) => byte.toString(2).padStart(8, "0"))
    .join(" ");
}

export function binaryToText(input: string): string {
  const compact = input.trim();
  if (!compact) throw new Error("Add binary digits to convert back to text.");
  const groups = compact
    .split(/[\s,]+/)
    .filter(Boolean)
    .flatMap((group) => {
      const bits = group.replace(/^0b/i, "");
      if (!/^[01]+$/.test(bits)) {
        throw new Error("Binary input may contain only 0 and 1.");
      }
      if (bits.length <= 8) return [bits];
      if (bits.length % 8 !== 0) {
        throw new Error("A continuous bit string must be a multiple of 8 bits.");
      }
      return bits.match(/.{8}/g) ?? [];
    });
  const bytes = groups.map((group) => {
    if (group.length !== 8) {
      throw new Error("Each binary group must be exactly 8 bits.");
    }
    return parseInt(group, 2);
  });
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    throw new Error("These bits are not valid UTF-8 text.");
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(raw: string): string {
  const url = raw.trim();
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(url)) return url;
  return "#";
}

function renderInline(text: string): string {
  const codeSpans: string[] = [];
  let working = escapeHtml(text).replace(/`([^`]+)`/g, (_, code: string) => {
    const index = codeSpans.length;
    codeSpans.push(`<code>${code}</code>`);
    return `\u0000${index}\u0000`;
  });

  working = working.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_, alt: string, url: string) =>
      `<img src="${sanitizeUrl(url)}" alt="${alt}" />`
  );
  working = working.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_, label: string, url: string) =>
      `<a href="${sanitizeUrl(url)}" rel="noopener noreferrer">${label}</a>`
  );
  working = working.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  working = working.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  working = working.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  working = working.replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");
  working = working.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  working = working.replace(/\u0000(\d+)\u0000/g, (_, index: string) => codeSpans[Number(index)]);
  return working;
}

export function markdownToHtml(markdown: string): string {
  if (!markdown.trim()) return "";
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (line.trim().startsWith("```")) {
      const language = line.trim().slice(3).trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      if (index >= lines.length) {
        throw new Error("A fenced code block is missing its closing ``` line.");
      }
      index += 1;
      const languageClass = language ? ` class="language-${escapeHtml(language)}"` : "";
      html.push(`<pre><code${languageClass}>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      html.push("<hr />");
      index += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      html.push(`<blockquote>${renderInline(quote.join(" "))}</blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*+]\s+/, ""));
        index += 1;
      }
      html.push(`<ul>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ul>`);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d+[.)]\s+/, ""));
        index += 1;
      }
      html.push(`<ol>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ol>`);
      continue;
    }

    const paragraph: string[] = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{1,6}\s|```|\s*>|\s*[-*+]\s+|\s*\d+[.)]\s+)/.test(lines[index]) &&
      !/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(lines[index])
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    html.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
  }

  return html.join("\n");
}
