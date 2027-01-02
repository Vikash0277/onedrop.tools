export type SplitMode = "custom" | "every-n" | "every-page" | "extract";

export const MAX_SPLIT_FILES = 1000;

export interface PageRange {
  start: number;
  end: number;
}

export interface SplitPlanGroup {
  index: number;
  label: string;
  pages: number[];
  defaultName: string;
}

export interface SplitPlan {
  mode: SplitMode;
  groups: SplitPlanGroup[];
  /** Indexed by page number - 1. Value is the output group index or null. */
  pageGroups: Array<number | null>;
  ranges: PageRange[] | null;
  signature: string;
  coveredPages: number;
}

export type RangeParseResult =
  | { ok: true; ranges: PageRange[] }
  | { ok: false; error: string };

export type SplitPlanResult =
  | { ok: true; plan: SplitPlan }
  | { ok: false; error: string; code: "invalid" | "selection" };

export interface BuildSplitPlanInput {
  mode: SplitMode;
  pageCount: number;
  fileName: string;
  customRanges: string;
  pagesPerFile: string;
  selectedPages: number[];
}

export interface SplitWorkerJob {
  index: number;
  pages: number[];
}

export type SplitWorkerRequest =
  | { type: "split"; bytes: ArrayBuffer; jobs: SplitWorkerJob[] }
  | { type: "cancel" };

export type SplitWorkerMessage =
  | { type: "progress"; completed: number; total: number }
  | { type: "done"; files: { index: number; bytes: ArrayBuffer }[] }
  | { type: "cancelled" }
  | { type: "error"; message: string };

export interface SplitResultFile {
  bytes: Uint8Array;
  size: number;
}

export interface SplitResults {
  signature: string;
  files: SplitResultFile[];
}

export function formatRangeLabel(range: PageRange): string {
  return range.start === range.end
    ? String(range.start)
    : `${range.start}-${range.end}`;
}

export function serializeRanges(ranges: PageRange[]): string {
  return ranges.map(formatRangeLabel).join(", ");
}

export function formatPageList(pages: number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const parts: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];
  for (let index = 1; index < sorted.length; index += 1) {
    const page = sorted[index];
    if (page === previous + 1) {
      previous = page;
      continue;
    }
    parts.push(formatRangeLabel({ start, end: previous }));
    start = page;
    previous = page;
  }
  parts.push(formatRangeLabel({ start, end: previous }));
  return parts.join(", ");
}

export function rangeToPages(range: PageRange): number[] {
  const pages: number[] = [];
  for (let page = range.start; page <= range.end; page += 1) {
    pages.push(page);
  }
  return pages;
}

/**
 * Parse custom ranges where each comma/newline separated entry becomes one
 * output PDF. Rejects invalid syntax, reversed ranges, out-of-bounds pages,
 * duplicate pages across ranges, and excessive output counts.
 */
export function parseSplitRanges(input: string, pageCount: number): RangeParseResult {
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    return { ok: false, error: "This PDF has no pages." };
  }
  const tokens = input
    .split(/[,\n;]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      ok: false,
      error: "Enter at least one range, for example 1-3, 4-6, 7.",
    };
  }
  if (tokens.length > MAX_SPLIT_FILES) {
    return {
      ok: false,
      error: `Split into at most ${MAX_SPLIT_FILES} files at a time.`,
    };
  }

  const ranges: PageRange[] = [];

  for (const token of tokens) {
    const match = /^(\d+)(?:\s*[-–—]\s*(\d+))?$/.exec(token);
    if (!match) {
      return {
        ok: false,
        error: `"${token}" is not a valid range. Use values like 1-3 or 5.`,
      };
    }

    const start = Number.parseInt(match[1], 10);
    const end = match[2] ? Number.parseInt(match[2], 10) : start;

    if (start < 1 || end < 1) {
      return { ok: false, error: "Page numbers start at 1." };
    }
    if (start > pageCount || end > pageCount) {
      const offending = Math.max(start, end);
      return {
        ok: false,
        error: `Page ${offending} is out of bounds — this PDF has ${pageCount} page${
          pageCount === 1 ? "" : "s"
        }.`,
      };
    }
    if (end < start) {
      return {
        ok: false,
        error: `Range ${start}-${end} is reversed. Use ${end}-${start} instead.`,
      };
    }

    const overlapping = ranges.find(
      (range) => start <= range.end && end >= range.start
    );
    if (overlapping) {
      const duplicatePage = Math.max(start, overlapping.start);
      return {
        ok: false,
        error: `Page ${duplicatePage} appears in more than one range.`,
      };
    }

    ranges.push({ start, end });
  }

  return { ok: true, ranges };
}

export function parsePagesPerFile(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

export function sanitizePdfBaseName(value: string, fallback = "document"): string {
  const stripped = value.trim().replace(/\.pdf$/i, "");
  const cleaned = stripped
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();
  return cleaned.slice(0, 120) || fallback;
}

export function splitBaseName(fileName: string): string {
  return sanitizePdfBaseName(fileName.replace(/\.pdf$/i, ""), "document");
}

export function uniquePdfFileNames(names: string[], fallbackPrefix = "file"): string[] {
  const used = new Set<string>();
  return names.map((name, index) => {
    const safe = sanitizePdfBaseName(name, `${fallbackPrefix}-${index + 1}`);
    let candidate = safe;
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) {
      candidate = `${safe}-${suffix}`;
      suffix += 1;
    }
    used.add(candidate.toLowerCase());
    return `${candidate}.pdf`;
  });
}

export function getCutState(
  ranges: PageRange[],
  cutAfter: number,
  pageCount: number
): "active" | "inactive" | "disabled" {
  if (cutAfter < 1 || cutAfter >= pageCount) return "disabled";
  const left = ranges.find((range) => range.end === cutAfter);
  const right = ranges.find((range) => range.start === cutAfter + 1);
  if (left && right) return "active";
  const containing = ranges.find(
    (range) => range.start <= cutAfter && range.end >= cutAfter + 1
  );
  if (containing) return "inactive";
  return "disabled";
}

/**
 * Add or remove a cut between two adjacent pages by splitting a range or
 * merging two adjacent ranges. Ranges with gaps around the cut are unchanged.
 */
export function toggleRangeCut(
  ranges: PageRange[],
  cutAfter: number,
  pageCount: number
): PageRange[] {
  const state = getCutState(ranges, cutAfter, pageCount);
  if (state === "disabled") return ranges;

  if (state === "active") {
    const leftIndex = ranges.findIndex((range) => range.end === cutAfter);
    const rightIndex = ranges.findIndex((range) => range.start === cutAfter + 1);
    if (leftIndex < 0 || rightIndex < 0) return ranges;
    const left = ranges[leftIndex];
    const right = ranges[rightIndex];
    const merged: PageRange = {
      start: Math.min(left.start, right.start),
      end: Math.max(left.end, right.end),
    };
    const first = Math.min(leftIndex, rightIndex);
    const second = Math.max(leftIndex, rightIndex);
    const next = ranges.map((range) => ({ ...range }));
    next[first] = merged;
    next.splice(second, 1);
    return next;
  }

  const index = ranges.findIndex(
    (range) => range.start <= cutAfter && range.end >= cutAfter + 1
  );
  if (index < 0) return ranges;
  const range = ranges[index];
  const next = ranges.map((entry) => ({ ...entry }));
  next.splice(
    index,
    1,
    { start: range.start, end: cutAfter },
    { start: cutAfter + 1, end: range.end }
  );
  return next;
}

function buildPlan(
  mode: SplitMode,
  pageCount: number,
  groups: SplitPlanGroup[],
  ranges: PageRange[] | null
): SplitPlan {
  const pageGroups: Array<number | null> = new Array(pageCount).fill(null);
  let coveredPages = 0;
  for (const group of groups) {
    for (const page of group.pages) {
      if (page < 1 || page > pageCount) continue;
      if (pageGroups[page - 1] === null) coveredPages += 1;
      pageGroups[page - 1] = group.index;
    }
  }
  const signature = `${mode}|${groups
    .map((group) => `${group.pages.length}@${group.label}`)
    .join("|")}`;
  return {
    mode,
    groups,
    pageGroups,
    ranges,
    signature,
    coveredPages,
  };
}

export function buildSplitPlan(input: BuildSplitPlanInput): SplitPlanResult {
  const { mode, pageCount, fileName } = input;
  if (!Number.isInteger(pageCount) || pageCount < 1) {
    return { ok: false, error: "This PDF has no pages.", code: "invalid" };
  }
  const base = splitBaseName(fileName);

  if (mode === "custom") {
    const parsed = parseSplitRanges(input.customRanges, pageCount);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error, code: "invalid" };
    }
    if (parsed.ranges.length > MAX_SPLIT_FILES) {
      return {
        ok: false,
        error: `Split into at most ${MAX_SPLIT_FILES} files at a time.`,
        code: "invalid",
      };
    }
    const groups: SplitPlanGroup[] = parsed.ranges.map((range, index) => {
      const label = formatRangeLabel(range);
      return {
        index,
        label,
        pages: rangeToPages(range),
        defaultName: `${base}-pages-${label}`,
      };
    });
    return { ok: true, plan: buildPlan(mode, pageCount, groups, parsed.ranges) };
  }

  if (mode === "every-n") {
    const chunkSize = parsePagesPerFile(input.pagesPerFile);
    if (chunkSize === null) {
      return {
        ok: false,
        error: "Pages per file must be a whole number of at least 1.",
        code: "invalid",
      };
    }
    const ranges: PageRange[] = [];
    for (let start = 1; start <= pageCount; start += chunkSize) {
      ranges.push({
        start,
        end: Math.min(pageCount, start + chunkSize - 1),
      });
    }
    if (ranges.length > MAX_SPLIT_FILES) {
      return {
        ok: false,
        error: `This would create ${ranges.length} files. Use larger chunks or split into at most ${MAX_SPLIT_FILES} files at a time.`,
        code: "invalid",
      };
    }
    const groups: SplitPlanGroup[] = ranges.map((range, index) => {
      const label = formatRangeLabel(range);
      return {
        index,
        label,
        pages: rangeToPages(range),
        defaultName: `${base}-pages-${label}`,
      };
    });
    return { ok: true, plan: buildPlan(mode, pageCount, groups, ranges) };
  }

  if (mode === "every-page") {
    if (pageCount > MAX_SPLIT_FILES) {
      return {
        ok: false,
        error: `This PDF has ${pageCount} pages; one file per page would exceed the ${MAX_SPLIT_FILES} file limit. Use Every N pages instead.`,
        code: "invalid",
      };
    }
    const ranges: PageRange[] = [];
    const groups: SplitPlanGroup[] = [];
    for (let page = 1; page <= pageCount; page += 1) {
      ranges.push({ start: page, end: page });
      groups.push({
        index: page - 1,
        label: String(page),
        pages: [page],
        defaultName: `${base}-page-${page}`,
      });
    }
    return { ok: true, plan: buildPlan(mode, pageCount, groups, ranges) };
  }

  const selected = [
    ...new Set(
      input.selectedPages.filter(
        (page) => Number.isInteger(page) && page >= 1 && page <= pageCount
      )
    ),
  ].sort((a, b) => a - b);
  if (selected.length === 0) {
    return {
      ok: false,
      error: "Select one or more pages in the grid.",
      code: "selection",
    };
  }
  const label = formatPageList(selected);
  const groups: SplitPlanGroup[] = [
    {
      index: 0,
      label,
      pages: selected,
      defaultName: `${base}-selected-pages`,
    },
  ];
  return { ok: true, plan: buildPlan(mode, pageCount, groups, null) };
}

export function describePdfError(error: unknown, fallback = "Could not process this PDF."): string {
  const name = error instanceof Error ? error.name : "";
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const haystack = `${name} ${message}`.toLowerCase();

  if (/password|encrypt/.test(haystack)) {
    return "This PDF is password-protected or encrypted. Unlock it before splitting.";
  }
  if (/empty/.test(haystack)) {
    return "This PDF file is empty.";
  }
  if (/no pages/.test(haystack)) {
    return "This PDF has no pages.";
  }
  if (/invalidpdf|missingpdf|parse|header|not a valid pdf|corrupt|damaged/.test(haystack)) {
    return "This file is not a valid PDF, or it is damaged.";
  }
  if (/memory|allocation|out of memory/.test(haystack)) {
    return "This PDF is too large to process in the browser. Try closing other tabs or splitting it on desktop.";
  }
  return message || fallback;
}
