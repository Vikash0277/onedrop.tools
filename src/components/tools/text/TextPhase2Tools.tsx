"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Check,
  Copy,
  Download,
  Pause,
  Play,
  RefreshCw,
  Square,
  Volume2,
} from "lucide-react";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  analyzeKeywordDensity,
  analyzeReadability,
  generateRandomWords,
  htmlToMarkdown,
  morseToText,
  paragraphCountReport,
  randomizeList,
  removeAccents,
  removeEmojis,
  repeatText,
  reverseText,
  rot13,
  sentenceCountReport,
  textToList,
  textToMorse,
  toFancyTextStyles,
  toUpsideDownText,
  type ListFormat,
} from "@/lib/engines/textPhase2";

const TEXT_ACCEPT = ".txt,.md,.csv,.log,text/plain,text/markdown,text/csv";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-44 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function SentenceCounter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "count-sentences",
          label: "Count sentences",
          run: sentenceCountReport,
          primary: true,
        },
      ]}
      sample="Short sentences keep readers engaged. Each one delivers a single thought! How many sentences are in your draft?"
      placeholder="Paste or type text to count sentences and average sentence length…"
      inputLabel="Text input"
      outputLabel="Sentence count report"
      downloadFileName="sentence-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ParagraphCounter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "count-paragraphs",
          label: "Count paragraphs",
          run: paragraphCountReport,
          primary: true,
        },
      ]}
      sample={"First paragraph introduces the main topic clearly.\n\nSecond paragraph adds supporting details and examples.\n\nThird paragraph wraps up with next steps."}
      placeholder="Paste text separated by blank lines to count paragraphs…"
      inputLabel="Text input"
      outputLabel="Paragraph count report"
      downloadFileName="paragraph-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ReverseTextTool() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "chars",
          label: "Reverse characters",
          run: (input) => reverseText(input, "chars"),
          primary: true,
        },
        {
          id: "words",
          label: "Reverse word order",
          run: (input) => reverseText(input, "words"),
        },
        {
          id: "lines",
          label: "Reverse lines",
          run: (input) => reverseText(input, "lines"),
        },
      ]}
      sample={"First line of text\nSecond line of text"}
      placeholder="Paste text to reverse characters, words or lines…"
      inputLabel="Original text"
      outputLabel="Reversed text"
      downloadFileName="reversed-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TextRepeater() {
  const [text, setText] = useState("");
  const [count, setCount] = useState(5);
  const [separator, setSeparator] = useState<"newline" | "space" | "comma" | "none">("newline");

  const output = useMemo(
    () => repeatText(text, count, separator),
    [text, count, separator]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-1">
          <label htmlFor="repeat-count" className={labelClass}>
            Repeat count (1–1000)
          </label>
          <input
            id="repeat-count"
            type="number"
            min={1}
            max={1000}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
            className={`${inputClass} font-mono`}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="repeat-sep" className={labelClass}>
            Separator between copies
          </label>
          <select
            id="repeat-sep"
            value={separator}
            onChange={(e) =>
              setSeparator(e.target.value as "newline" | "space" | "comma" | "none")
            }
            className={selectClass}
          >
            <option value="newline">New line</option>
            <option value="space">Single space</option>
            <option value="comma">Comma + space</option>
            <option value="none">No separator</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="repeat-input" className={labelClass}>
            Text to repeat
          </label>
          <textarea
            id="repeat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a word, phrase or line to repeat…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="repeat-output" className={labelClass}>
              Repeated output
            </label>
            <ResultActions
              value={output}
              fileName="repeated-text.txt"
              mimeType="text/plain"
            />
          </div>
          <textarea
            id="repeat-output"
            readOnly
            value={output}
            placeholder="Repeated text appears here…"
            className={`${textareaClass} font-mono`}
          />
        </div>
      </div>
    </div>
  );
}

export function UpsideDownTextGenerator() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "flip",
          label: "Flip upside down",
          run: toUpsideDownText,
          primary: true,
        },
      ]}
      sample="Hello from tooldrop!"
      placeholder="Type text to flip upside down using Unicode characters…"
      inputLabel="Normal text"
      outputLabel="Upside down text"
      downloadFileName="upside-down-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function FancyTextGenerator() {
  const [text, setText] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const styles = useMemo(() => toFancyTextStyles(text), [text]);

  const copyStyle = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="fancy-text-input" className={labelClass}>
          Your text
        </label>
        <input
          id="fancy-text-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a name, bio or heading to preview Unicode font styles…"
          className={inputClass}
        />
      </div>

      {styles.length === 0 ? (
        <div className={`${cardClass} text-sm text-[var(--text-secondary)]`}>
          Enter text above to generate Bold, Italic, Monospace, Script and Small Caps styles.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {styles.map((style) => (
            <div
              key={style.id}
              className={`${cardClass} flex items-center justify-between gap-3`}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {style.label}
                </p>
                <p className="mt-1 truncate text-base text-[var(--text-primary)]">
                  {style.text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyStyle(style.id, style.text)}
                className={secondaryButton}
              >
                {copiedId === style.id ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copiedId === style.id ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TextToMorseCode() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "to-morse",
          label: "Encode to Morse",
          run: textToMorse,
          primary: true,
        },
        {
          id: "to-text",
          label: "Decode Morse",
          run: morseToText,
        },
      ]}
      sample="SOS tooldrop 2026"
      placeholder="Type letters, numbers or punctuation to convert to Morse code…"
      inputLabel="Plain text"
      outputLabel="Morse code (dots & dashes)"
      downloadFileName="morse-code.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function MorseCodeTranslator() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "decode",
          label: "Morse → Text",
          run: morseToText,
          primary: true,
        },
        {
          id: "encode",
          label: "Text → Morse",
          run: textToMorse,
        },
      ]}
      sample="... --- ... / - --- --- .-.. -.. .-. --- .--."
      placeholder="Paste Morse code separated by spaces and / between words…"
      inputLabel="Morse code or text"
      outputLabel="Translated output"
      downloadFileName="morse-translation.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function Rot13EncoderDecoder() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "rot13",
          label: "Apply ROT13",
          run: rot13,
          primary: true,
        },
      ]}
      sample="Uryyb sebz gbbyqebc!"
      placeholder="Paste text to encode or decode with ROT13…"
      inputLabel="Input text"
      outputLabel="ROT13 output"
      downloadFileName="rot13.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemoveAccentsTool() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "strip-accents",
          label: "Remove accents",
          run: removeAccents,
          primary: true,
        },
      ]}
      sample="Café, naïve, résumé, Zürich, São Paulo, Łódź"
      placeholder="Paste accented text to convert to plain ASCII letters…"
      inputLabel="Accented text"
      outputLabel="Plain text"
      downloadFileName="no-accents.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemoveEmojisTool() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "strip-emojis",
          label: "Remove emojis",
          run: removeEmojis,
          primary: true,
        },
      ]}
      sample="Shipped v2.0 today 🚀✨ Check the release notes 👇"
      placeholder="Paste text containing emojis or symbols to strip them…"
      inputLabel="Text with emojis"
      outputLabel="Clean text"
      downloadFileName="no-emojis.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ReadabilityScoreChecker() {
  const [text, setText] = useState("");
  const result = useMemo(() => analyzeReadability(text), [text]);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="readability-input" className={labelClass}>
          Paste article, essay or landing page copy
        </label>
        <textarea
          id="readability-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste at least a few sentences to measure Flesch Reading Ease and grade level…"
          className={textareaClass}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={cardClass}>
          <p className="text-xs text-[var(--text-muted)]">Flesch Reading Ease</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.fleschReadingEase}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{result.level}</p>
        </div>
        <div className={cardClass}>
          <p className="text-xs text-[var(--text-muted)]">Grade Level</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.fleschKincaidGrade}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Flesch-Kincaid</p>
        </div>
        <div className={cardClass}>
          <p className="text-xs text-[var(--text-muted)]">Words & Sentences</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.words} / {result.sentences}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Total counts</p>
        </div>
        <div className={cardClass}>
          <p className="text-xs text-[var(--text-muted)]">Estimated Syllables</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[var(--text-primary)]">
            {result.syllables}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Across all words</p>
        </div>
      </div>
    </div>
  );
}

export function KeywordDensityChecker() {
  const [text, setText] = useState("");
  const [ngramSize, setNgramSize] = useState<1 | 2 | 3>(1);
  const [excludeStopWords, setExcludeStopWords] = useState(true);

  const entries = useMemo(
    () => analyzeKeywordDensity(text, ngramSize, excludeStopWords),
    [text, ngramSize, excludeStopWords]
  );

  const exportCsv = useMemo(() => {
    if (!entries.length) return "";
    return [
      "phrase,count,density_percent",
      ...entries.map((entry) => `"${entry.phrase}",${entry.count},${entry.densityPercent}`),
    ].join("\n");
  }, [entries]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1.5">
          <label htmlFor="ngram-select" className={labelClass}>
            Phrase length
          </label>
          <select
            id="ngram-select"
            value={ngramSize}
            onChange={(e) => setNgramSize(Number(e.target.value) as 1 | 2 | 3)}
            className={selectClass}
          >
            <option value={1}>1-word keywords</option>
            <option value={2}>2-word phrases</option>
            <option value={3}>3-word phrases</option>
          </select>
        </div>
        <label className="inline-flex items-center gap-2 pb-2 text-xs font-medium text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={excludeStopWords}
            onChange={(e) => setExcludeStopWords(e.target.checked)}
          />
          <span>Ignore common stop words</span>
        </label>
        <div className="ml-auto">
          <ResultActions
            value={exportCsv}
            fileName="keyword-density.csv"
            mimeType="text/csv"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="keyword-input" className={labelClass}>
          Article or page text
        </label>
        <textarea
          id="keyword-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text to inspect top recurring words and phrases…"
          className={textareaClass}
        />
      </div>

      {entries.length === 0 ? (
        <div className={`${cardClass} text-sm text-[var(--text-secondary)]`}>
          Paste text above to see keyword frequency and density percentages.
        </div>
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <th className="py-2 pr-4 font-medium">Keyword / Phrase</th>
                <th className="py-2 pr-4 font-medium">Count</th>
                <th className="py-2 font-medium">Density</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr
                  key={entry.phrase}
                  className="border-b border-[var(--border-subtle)] last:border-none"
                >
                  <td className="py-2 pr-4 font-mono text-[var(--text-primary)]">
                    {entry.phrase}
                  </td>
                  <td className="py-2 pr-4 font-mono text-[var(--text-secondary)]">
                    {entry.count}
                  </td>
                  <td className="py-2 font-mono text-[var(--text-secondary)]">
                    {entry.densityPercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function TextToListConverter() {
  const [text, setText] = useState("");
  const [format, setFormat] = useState<ListFormat>("ul");
  const [splitBy, setSplitBy] = useState<"auto" | "line" | "comma">("auto");

  const output = useMemo(
    () => textToList(text, format, splitBy),
    [text, format, splitBy]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="list-format" className={labelClass}>
            Output list format
          </label>
          <select
            id="list-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as ListFormat)}
            className={selectClass}
          >
            <option value="ul">Markdown bullet list (- item)</option>
            <option value="ol">Numbered list (1. item)</option>
            <option value="html-ul">HTML &lt;ul&gt; list</option>
            <option value="csv">Comma-separated (CSV)</option>
            <option value="json">JSON array</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="list-split" className={labelClass}>
            Input delimiter
          </label>
          <select
            id="list-split"
            value={splitBy}
            onChange={(e) => setSplitBy(e.target.value as "auto" | "line" | "comma")}
            className={selectClass}
          >
            <option value="auto">Auto-detect (lines or commas)</option>
            <option value="line">New lines</option>
            <option value="comma">Commas</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="list-input" className={labelClass}>
            Items input
          </label>
          <textarea
            id="list-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste one item per line or comma-separated values…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="list-output" className={labelClass}>
              Formatted list
            </label>
            <ResultActions
              value={output}
              fileName="formatted-list.txt"
              mimeType="text/plain"
            />
          </div>
          <textarea
            id="list-output"
            readOnly
            value={output}
            placeholder="Formatted list appears here…"
            className={`${textareaClass} font-mono`}
          />
        </div>
      </div>
    </div>
  );
}

export function ListRandomizer() {
  const [text, setText] = useState("");
  const [deduplicate, setDeduplicate] = useState(false);
  const [output, setOutput] = useState("");

  const shuffle = () => {
    setOutput(randomizeList(text, { deduplicate }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={shuffle} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Shuffle list
        </button>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={deduplicate}
            onChange={(e) => setDeduplicate(e.target.checked)}
          />
          <span>Remove duplicate items</span>
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="rand-list-input" className={labelClass}>
            List items (one per line)
          </label>
          <textarea
            id="rand-list-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste names, tasks or items, one per line…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="rand-list-output" className={labelClass}>
              Shuffled order
            </label>
            <ResultActions
              value={output}
              fileName="shuffled-list.txt"
              mimeType="text/plain"
            />
          </div>
          <textarea
            id="rand-list-output"
            readOnly
            value={output}
            placeholder="Click Shuffle list to randomize order…"
            className={`${textareaClass} font-mono`}
          />
        </div>
      </div>
    </div>
  );
}

export function RandomWordGenerator() {
  const [count, setCount] = useState(12);
  const [separator, setSeparator] = useState<"newline" | "space" | "comma">("newline");
  const [letterCase, setLetterCase] = useState<"lower" | "title" | "upper">("lower");
  const [output, setOutput] = useState("");

  const generate = () => {
    setOutput(generateRandomWords(count, { separator, letterCase }));
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="word-count" className={labelClass}>
            Word count (1–200)
          </label>
          <input
            id="word-count"
            type="number"
            min={1}
            max={200}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
            className={`${inputClass} font-mono`}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="word-sep" className={labelClass}>
            Separator
          </label>
          <select
            id="word-sep"
            value={separator}
            onChange={(e) => setSeparator(e.target.value as "newline" | "space" | "comma")}
            className={selectClass}
          >
            <option value="newline">One per line</option>
            <option value="space">Spaces</option>
            <option value="comma">Commas</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="word-case" className={labelClass}>
            Case
          </label>
          <select
            id="word-case"
            value={letterCase}
            onChange={(e) => setLetterCase(e.target.value as "lower" | "title" | "upper")}
            className={selectClass}
          >
            <option value="lower">lowercase</option>
            <option value="title">Title Case</option>
            <option value="upper">UPPERCASE</option>
          </select>
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Generate words
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="random-words-out" className={labelClass}>
            Generated words
          </label>
          <ResultActions
            value={output}
            fileName="random-words.txt"
            mimeType="text/plain"
          />
        </div>
        <textarea
          id="random-words-out"
          readOnly
          value={output}
          placeholder="Click Generate words to create a random list…"
          className={`${textareaClass} font-mono`}
        />
      </div>
    </div>
  );
}

export function HtmlToMarkdown() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert",
          label: "Convert to Markdown",
          run: htmlToMarkdown,
          primary: true,
        },
      ]}
      sample={'<h1>Release Notes</h1>\n<p>Added <strong>offline</strong> support and <a href="https://tooldrop.online">faster tools</a>.</p>\n<ul><li>Fast</li><li>Private</li></ul>'}
      placeholder="Paste HTML markup to convert into clean Markdown…"
      inputLabel="HTML input"
      outputLabel="Markdown output"
      downloadFileName="converted.md"
      accept=".html,.htm,.txt,text/html,text/plain"
    />
  );
}

export function TextToHandwriting() {
  const [text, setText] = useState(
    "Write notes locally in your browser.\nDownload as a clean handwritten page."
  );
  const [inkColor, setInkColor] = useState<"blue" | "black" | "sepia">("blue");
  const [paperStyle, setPaperStyle] = useState<"ruled" | "plain">("ruled");
  const [fontSize, setFontSize] = useState(26);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const drawPage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 960;
    const height = 1240;
    canvas.width = width;
    canvas.height = height;

    // Paper background
    ctx.fillStyle = "#fcfaf2";
    ctx.fillRect(0, 0, width, height);

    const lineHeight = Math.round(fontSize * 1.65);
    const marginLeft = 88;
    const marginRight = 56;
    const topStart = 96;

    if (paperStyle === "ruled") {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1;
      for (let y = topStart; y < height - 48; y += lineHeight) {
        ctx.beginPath();
        ctx.moveTo(40, y + 6);
        ctx.lineTo(width - 40, y + 6);
        ctx.stroke();
      }
      ctx.strokeStyle = "#fca5a5";
      ctx.beginPath();
      ctx.moveTo(marginLeft - 18, 36);
      ctx.lineTo(marginLeft - 18, height - 36);
      ctx.stroke();
    }

    ctx.fillStyle =
      inkColor === "blue" ? "#1e3a8a" : inkColor === "sepia" ? "#451a03" : "#111827";
    ctx.font = `${fontSize}px var(--font-caveat), "Caveat", cursive, sans-serif`;
    ctx.textBaseline = "alphabetic";

    const maxWidth = width - marginLeft - marginRight;
    const paragraphs = (text || " ").replace(/\r\n/g, "\n").split("\n");
    let y = topStart;

    for (const para of paragraphs) {
      const words = para.split(" ");
      let line = "";
      for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;
        if (ctx.measureText(testLine).width > maxWidth && line) {
          ctx.fillText(line, marginLeft, y);
          y += lineHeight;
          line = word;
          if (y > height - 56) break;
        } else {
          line = testLine;
        }
      }
      if (y <= height - 56) {
        ctx.fillText(line, marginLeft, y);
        y += lineHeight;
      }
      if (y > height - 56) break;
    }
  }, [text, inkColor, paperStyle, fontSize]);

  useEffect(() => {
    drawPage();
  }, [drawPage]);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "handwriting-page.png";
    link.click();
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="hw-ink" className={labelClass}>
            Ink color
          </label>
          <select
            id="hw-ink"
            value={inkColor}
            onChange={(e) => setInkColor(e.target.value as "blue" | "black" | "sepia")}
            className={selectClass}
          >
            <option value="blue">Blue ballpoint</option>
            <option value="black">Black ink</option>
            <option value="sepia">Dark sepia</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="hw-paper" className={labelClass}>
            Paper style
          </label>
          <select
            id="hw-paper"
            value={paperStyle}
            onChange={(e) => setPaperStyle(e.target.value as "ruled" | "plain")}
            className={selectClass}
          >
            <option value="ruled">Ruled notebook</option>
            <option value="plain">Plain cream</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="hw-size" className={labelClass}>
            Font size: {fontSize}px
          </label>
          <input
            id="hw-size"
            type="range"
            min={18}
            max={40}
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <button type="button" onClick={downloadPng} className={primaryButton}>
          <Download className="size-3.5" aria-hidden="true" />
          Download PNG
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="hw-text" className={labelClass}>
            Text to render
          </label>
          <textarea
            id="hw-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste notes to turn into a handwritten page…"
            className="min-h-80 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <span className={labelClass}>Page preview</span>
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
            <canvas
              ref={canvasRef}
              className="h-auto w-full rounded-lg"
              aria-label="Handwriting page preview"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

export function TextToSpeech() {
  const [text, setText] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceUri, setVoiceUri] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const supported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => true
  );

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const list = synth.getVoices();
      setVoices(list);
      if (list.length > 0 && !voiceUri) {
        setVoiceUri(list[0].voiceURI);
      }
    };
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
      synth.cancel();
    };
  }, [supported, voiceUri]);

  const speak = () => {
    if (!supported || !text.trim()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const selected = voices.find((v) => v.voiceURI === voiceUri);
    if (selected) utterance.voice = selected;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };
    setSpeaking(true);
    setPaused(false);
    synth.speak(utterance);
  };

  const togglePause = () => {
    if (!supported || !speaking) return;
    const synth = window.speechSynthesis;
    if (paused) {
      synth.resume();
      setPaused(false);
    } else {
      synth.pause();
      setPaused(true);
    }
  };

  const stop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  return (
    <div className="space-y-4">
      {!supported && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          Speech synthesis is not supported in this browser.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="tts-voice" className={labelClass}>
            Voice
          </label>
          <select
            id="tts-voice"
            value={voiceUri}
            onChange={(e) => setVoiceUri(e.target.value)}
            className={selectClass}
            disabled={!supported || voices.length === 0}
          >
            {voices.length === 0 ? (
              <option value="">System default voice</option>
            ) : (
              voices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} ({voice.lang})
                </option>
              ))
            )}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tts-rate" className={labelClass}>
            Speed: {rate.toFixed(1)}x
          </label>
          <input
            id="tts-rate"
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tts-pitch" className={labelClass}>
            Pitch: {pitch.toFixed(1)}
          </label>
          <input
            id="tts-pitch"
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={pitch}
            onChange={(e) => setPitch(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="tts-input" className={labelClass}>
          Text to read aloud
        </label>
        <textarea
          id="tts-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text to listen with your browser's built-in speech voices…"
          className={textareaClass}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={speak}
          disabled={!supported || !text.trim()}
          className={primaryButton}
        >
          <Volume2 className="size-3.5" aria-hidden="true" />
          Speak
        </button>
        <button
          type="button"
          onClick={togglePause}
          disabled={!supported || !speaking}
          className={secondaryButton}
        >
          {paused ? (
            <Play className="size-3.5" aria-hidden="true" />
          ) : (
            <Pause className="size-3.5" aria-hidden="true" />
          )}
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          onClick={stop}
          disabled={!supported || !speaking}
          className={secondaryButton}
        >
          <Square className="size-3.5" aria-hidden="true" />
          Stop
        </button>
      </div>
    </div>
  );
}
