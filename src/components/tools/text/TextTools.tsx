"use client";

import { useMemo, useState } from "react";
import { Check, ClipboardCopy, Download, Play, Sparkles, Trash2 } from "lucide-react";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  binaryToText,
  characterCountReport,
  makeSlug,
  markdownToHtml,
  readingTimeReport,
  removeDuplicateLines,
  removeExtraSpaces,
  removeLineBreaks,
  replaceText,
  sortLines,
  textToBinary,
  toLowerCaseText,
  toSentenceCase,
  toTitleCase,
  toUpperCaseText,
  wordCountReport,
} from "@/lib/engines/text";

const TEXT_ACCEPT = ".txt,.md,.csv,.log,text/plain,text/markdown,text/csv";

export function WordCounter() {
  return (
    <TextTransformStudio
      actions={[{ id: "count", label: "Count words", run: wordCountReport, primary: true }]}
      sample="Clear writing starts with short sentences and one focused idea."
      placeholder="Paste or type text to count words, characters, sentences and reading time…"
      inputLabel="Text input"
      outputLabel="Word count report"
      downloadFileName="word-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function CharacterCounter() {
  return (
    <TextTransformStudio
      actions={[{ id: "count", label: "Count characters", run: characterCountReport, primary: true }]}
      sample="Count every character with or without spaces."
      placeholder="Paste text to count characters, words and lines…"
      inputLabel="Text input"
      outputLabel="Character count report"
      downloadFileName="character-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function CaseConverter() {
  return (
    <TextTransformStudio
      actions={[
        { id: "title", label: "Title Case", run: toTitleCase, primary: true },
        { id: "upper", label: "UPPERCASE", run: toUpperCaseText },
        { id: "lower", label: "lowercase", run: toLowerCaseText },
        { id: "sentence", label: "Sentence case", run: toSentenceCase },
      ]}
      sample="the quick brown fox jumps over the lazy dog"
      placeholder="Paste text and choose a letter case…"
      inputLabel="Text input"
      outputLabel="Converted text"
      downloadFileName="case-converted.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemoveDuplicateLines() {
  return (
    <TextTransformStudio
      actions={[
        { id: "exact", label: "Remove duplicates", run: (input) => removeDuplicateLines(input, true), primary: true },
        { id: "ignore-case", label: "Ignore letter case", run: (input) => removeDuplicateLines(input, false) },
      ]}
      sample={"apple\nbanana\napple\ncherry\nbanana"}
      placeholder="Paste lines to remove repeated entries while keeping the first one…"
      inputLabel="Lines input"
      outputLabel="Unique lines"
      downloadFileName="unique-lines.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function SortLines() {
  return (
    <TextTransformStudio
      actions={[
        { id: "asc", label: "Sort A → Z", run: (input) => sortLines(input, "asc", true), primary: true },
        { id: "desc", label: "Sort Z → A", run: (input) => sortLines(input, "desc", true) },
      ]}
      sample={"banana\napple\ncherry\napple pie"}
      placeholder="Paste one item per line to sort alphabetically…"
      inputLabel="Lines input"
      outputLabel="Sorted lines"
      downloadFileName="sorted-lines.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemoveExtraSpaces() {
  return (
    <TextTransformStudio
      actions={[{ id: "clean", label: "Remove extra spaces", run: removeExtraSpaces, primary: true }]}
      sample={"  Hello    world   from   tooldrop.  \n\n\n  Second paragraph here."}
      placeholder="Paste text with extra spaces, tabs or blank lines…"
      inputLabel="Text input"
      outputLabel="Cleaned text"
      downloadFileName="cleaned-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemoveLineBreaks() {
  return (
    <TextTransformStudio
      actions={[{ id: "join", label: "Remove line breaks", run: removeLineBreaks, primary: true }]}
      sample={"This sentence was split\nacross several lines\nfor no reason."}
      placeholder="Paste multi-line text to join it into one paragraph…"
      inputLabel="Multi-line text"
      outputLabel="Single-line text"
      downloadFileName="joined-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function SlugGenerator() {
  return (
    <TextTransformStudio
      actions={[{ id: "slug", label: "Generate slug", run: makeSlug, primary: true }]}
      sample="Crème Brûlée & Café — Open 24/7!"
      placeholder="Type a page title or headline to turn into a URL slug…"
      inputLabel="Title or phrase"
      outputLabel="URL slug"
      downloadFileName="slug.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TextToBinary() {
  return (
    <TextTransformStudio
      actions={[{ id: "encode", label: "To binary", run: textToBinary, primary: true }]}
      sample="Hello, tooldrop"
      placeholder="Type text to convert to 8-bit UTF-8 binary…"
      inputLabel="Text input"
      outputLabel="Binary output"
      downloadFileName="binary.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function BinaryToText() {
  return (
    <TextTransformStudio
      actions={[{ id: "decode", label: "To text", run: binaryToText, primary: true }]}
      sample="01001000 01100101 01101100 01101100 01101111"
      placeholder="Paste space-separated 8-bit binary groups or a continuous bit string…"
      inputLabel="Binary input"
      outputLabel="Decoded text"
      downloadFileName="decoded-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ReadingTimeCalculator() {
  return (
    <TextTransformStudio
      actions={[{ id: "estimate", label: "Estimate reading time", run: readingTimeReport, primary: true }]}
      sample="Reading speed varies by subject and language. Most adults read a general article at about 225 words per minute and speak at roughly 130 words per minute."
      placeholder="Paste an article, script or notes to estimate reading and speaking time…"
      inputLabel="Text input"
      outputLabel="Reading time estimate"
      downloadFileName="reading-time.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function MarkdownToHtml() {
  return (
    <TextTransformStudio
      actions={[{ id: "convert", label: "Convert to HTML", run: markdownToHtml, primary: true }]}
      sample={"# Release notes\n\n- Faster exports\n- **Offline** support\n\n[Read the guide](https://example.com/guide)"}
      placeholder="Paste Markdown with headings, lists, links, emphasis or code blocks…"
      inputLabel="Markdown input"
      outputLabel="HTML output"
      downloadFileName="document.html"
      downloadMime="text/html"
      accept={TEXT_ACCEPT}
    />
  );
}

export function FindReplaceText() {
  const [input, setInput] = useState("");
  const [find, setFind] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [wholeWord, setWholeWord] = useState(false);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    if (!input.trim()) {
      setError("Add or paste some input text first.");
      setOutput("");
      return;
    }
    try {
      setOutput(replaceText(input, find, replacement, { caseSensitive, wholeWord }));
      setError(null);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not replace text.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={run}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Replace all</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("The quick brown fox jumps over the lazy dog. The fox is quick.");
            setFind("fox");
            setReplacement("cat");
            setOutput("");
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sample</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setFind("");
            setReplacement("");
            setOutput("");
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)]"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="find-replace-find" className="block text-xs font-medium text-[var(--text-secondary)]">
            Find
          </label>
          <input
            id="find-replace-find"
            value={find}
            onChange={(event) => setFind(event.target.value)}
            placeholder="Text to find"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="find-replace-with" className="block text-xs font-medium text-[var(--text-secondary)]">
            Replace with
          </label>
          <input
            id="find-replace-with"
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
            placeholder="Leave empty to delete matches"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={caseSensitive} onChange={(event) => setCaseSensitive(event.target.checked)} />
          Match case
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={wholeWord} onChange={(event) => setWholeWord(event.target.checked)} />
          Whole words only
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="find-replace-input" className="block text-xs font-medium text-[var(--text-secondary)]">
            Input text
          </label>
          <textarea
            id="find-replace-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste text to edit…"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="find-replace-output" className="block text-xs font-medium text-[var(--text-secondary)]">
              Result
            </label>
            <ResultActions value={output} fileName="replaced-text.txt" />
          </div>
          <textarea
            id="find-replace-output"
            value={output}
            readOnly
            rows={12}
            spellCheck={false}
            placeholder="Replaced text appears here"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)]"
          />
        </div>
      </div>
    </div>
  );
}

const MARKDOWN_SAMPLE = `# Project notes

Write in **Markdown** and see the formatted preview instantly.

## Checklist

- Draft the outline
- Review *tone and clarity*
- Publish the page

> Keep formatting simple and readable.

\`\`\`js
const ready = true;
\`\`\`

[Learn more](https://example.com)`;

export function MarkdownEditor() {
  const [markdown, setMarkdown] = useState(MARKDOWN_SAMPLE);
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    try {
      return markdownToHtml(markdown);
    } catch (error) {
      return `<p>${error instanceof Error ? error.message : "Could not render Markdown."}</p>`;
    }
  }, [markdown]);

  const copyMarkdown = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const download = (content: string, fileName: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copyMarkdown()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" /> : <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{copied ? "Copied" : "Copy Markdown"}</span>
        </button>
        <button
          type="button"
          onClick={() => download(markdown, "document.md", "text/markdown")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download .md</span>
        </button>
        <button
          type="button"
          onClick={() => download(`<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Document</title></head>\n<body>\n${html}\n</body>\n</html>`, "document.html", "text/html")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download HTML</span>
        </button>
        <span className="ml-auto font-mono text-[11px] text-[var(--text-muted)]">
          {markdown.length} chars
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="markdown-editor-input" className="block text-xs font-medium text-[var(--text-secondary)]">
            Markdown source
          </label>
          <textarea
            id="markdown-editor-input"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            rows={18}
            spellCheck={false}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[var(--text-secondary)]">Live preview</span>
          <div
            className="markdown-preview min-h-[27rem] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-base leading-relaxed text-[var(--text-primary)]"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
    </div>
  );
}
