"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ClipboardCopy,
  Download,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { usePendingInput } from "@/hooks/usePendingInput";
import { consumePendingText } from "@/lib/pendingInputStore";
import {
  bioCountReport,
  extractEmails,
  extractHashtags,
  extractNumbers,
  extractUrls,
  generateRandomSentence,
  glitchText,
  joinLines,
  listToText,
  padText,
  removeNumbers,
  removePunctuation,
  smsCountReport,
  splitText,
  textToEmoji,
  truncateText,
  tweetCountReport,
  unicodeLookup,
  unicodeToText,
  vaporwaveText,
  wordFrequencyReport,
  zalgoText,
  type PadSide,
  type SplitMode,
} from "@/lib/engines/textPhase4";
import { markdownToHtml } from "@/lib/engines/text";

const TEXT_ACCEPT = ".txt,.md,.csv,.log,.json,.html,text/plain,text/markdown,text/csv,text/html";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";

function usePendingValue(pendingKey: string, setValue: (value: string) => void) {
  useEffect(() => {
    const apply = () => {
      const pending = consumePendingText(pendingKey);
      if (pending !== null) queueMicrotask(() => setValue(pending));
    };
    apply();
    window.addEventListener("onedrop:pending-input", apply);
    return () => window.removeEventListener("onedrop:pending-input", apply);
  }, [pendingKey, setValue]);
}

function ErrorAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

export function GlitchTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="glitch-text-generator"
      actions={[{ id: "glitch", label: "Make glitch text", run: glitchText, primary: true }]}
      sample="Signal lost in the city"
      placeholder="Type or paste text to add glitch-style combining marks…"
      inputLabel="Text input"
      outputLabel="Glitch text"
      downloadFileName="glitch-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function VaporwaveTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="vaporwave-text-generator"
      actions={[{ id: "vaporwave", label: "Make vaporwave text", run: vaporwaveText, primary: true }]}
      sample="Midnight arcade"
      placeholder="Type or paste text to turn it into spaced full-width characters…"
      inputLabel="Text input"
      outputLabel="Vaporwave text"
      downloadFileName="vaporwave-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemovePunctuation() {
  return (
    <TextTransformStudio
      pendingKey="remove-punctuation"
      actions={[{ id: "remove", label: "Remove punctuation", run: removePunctuation, primary: true }]}
      sample="Hello, world! This is (almost) punctuation-free."
      placeholder="Paste text to strip commas, full stops, quotes and other punctuation…"
      inputLabel="Text with punctuation"
      outputLabel="Text without punctuation"
      downloadFileName="clean-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RemoveNumbersFromText() {
  return (
    <TextTransformStudio
      pendingKey="remove-numbers-from-text"
      actions={[{ id: "remove", label: "Remove numbers", run: removeNumbers, primary: true }]}
      sample="Order 42 ships in 3 working days for 2026."
      placeholder="Paste text to remove digits and numeric characters…"
      inputLabel="Text with numbers"
      outputLabel="Text without numbers"
      downloadFileName="text-without-numbers.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ExtractEmailsFromText() {
  return (
    <TextTransformStudio
      pendingKey="extract-emails-from-text"
      actions={[{ id: "extract", label: "Extract emails", run: extractEmails, primary: true }]}
      sample="Contact asha@example.com or dev@tooldrop.online for details. asha@example.com"
      placeholder="Paste text containing email addresses…"
      inputLabel="Text to search"
      outputLabel="Extracted emails"
      downloadFileName="email-addresses.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ExtractUrlsFromText() {
  return (
    <TextTransformStudio
      pendingKey="extract-urls-from-text"
      actions={[{ id: "extract", label: "Extract URLs", run: extractUrls, primary: true }]}
      sample="Read https://tooldrop.online and visit www.example.com/docs for more."
      placeholder="Paste text containing links starting with http, https or www…"
      inputLabel="Text to search"
      outputLabel="Extracted URLs"
      downloadFileName="urls.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ExtractNumbersFromText() {
  return (
    <TextTransformStudio
      pendingKey="extract-numbers-from-text"
      actions={[{ id: "extract", label: "Extract numbers", run: extractNumbers, primary: true }]}
      sample="Revenue rose 12.5% to 4,200 while costs fell -3 this year."
      placeholder="Paste text to pull out every number, decimal and sign…"
      inputLabel="Text to search"
      outputLabel="Extracted numbers"
      downloadFileName="numbers.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ExtractHashtags() {
  return (
    <TextTransformStudio
      pendingKey="extract-hashtags"
      actions={[{ id: "extract", label: "Extract hashtags", run: extractHashtags, primary: true }]}
      sample="Launch day #Product #Launch #buildinpublic is finally here #Product"
      placeholder="Paste a post or caption to collect unique hashtags…"
      inputLabel="Text to search"
      outputLabel="Extracted hashtags"
      downloadFileName="hashtags.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function WordFrequencyCounter() {
  return (
    <TextTransformStudio
      pendingKey="word-frequency-counter"
      actions={[{ id: "count", label: "Count word frequency", run: wordFrequencyReport, primary: true }]}
      sample="The cat saw the hat and the cat wore the hat."
      placeholder="Paste a paragraph to see which words appear most often…"
      inputLabel="Text input"
      outputLabel="Word frequency report"
      downloadFileName="word-frequency.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ListToText() {
  return (
    <TextTransformStudio
      pendingKey="list-to-text"
      actions={[
        { id: "comma", label: "Join with commas", run: (input) => listToText(input, "comma"), primary: true },
        { id: "sentence", label: "Make a sentence", run: (input) => listToText(input, "sentence") },
        { id: "bullets", label: "Make bullet list", run: (input) => listToText(input, "bullets") },
        { id: "numbered", label: "Make numbered list", run: (input) => listToText(input, "numbered") },
      ]}
      sample={"Apples\nBananas\nGuavas\nMangoes"}
      placeholder="Paste one item per line or separate items with commas…"
      inputLabel="List items"
      outputLabel="Formatted text"
      downloadFileName="list-to-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function RandomSentenceGenerator() {
  const [output, setOutput] = useState(() => generateRandomSentence());

  const generate = useCallback(() => {
    setOutput(generateRandomSentence());
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Generate sentence
        </button>
        <ResultActions value={output} fileName="random-sentence.txt" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="random-sentence-output" className={labelClass}>
          Random sentence
        </label>
        <textarea
          id="random-sentence-output"
          value={output}
          readOnly
          rows={4}
          className={textareaClass}
        />
      </div>
      <p className="text-xs text-[var(--text-muted)]">
        Each click builds a fresh sentence from a local word bank. Nothing is generated on a server.
      </p>
    </div>
  );
}

export function TextSplitter() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<SplitMode>("characters");
  const [size, setSize] = useState("100");
  const [delimiter, setDelimiter] = useState(",");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  usePendingValue("text-splitter", setInput);

  const run = () => {
    setError(null);
    try {
      setOutput(splitText(input, mode, Number(size), delimiter));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not split the text.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} className={primaryButton}>
          Split text
        </button>
        <button
          type="button"
          onClick={() => {
            setInput(SAMPLE_SPLITTER);
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      <ErrorAlert message={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="text-splitter-input" className={labelClass}>
            Text to split
          </label>
          <textarea
            id="text-splitter-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste text to split into chunks, words, sentences or delimiter parts…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="text-splitter-mode" className={labelClass}>
                Split by
              </label>
              <select
                id="text-splitter-mode"
                value={mode}
                onChange={(event) => setMode(event.target.value as SplitMode)}
                className={selectClass}
              >
                <option value="characters">Characters</option>
                <option value="words">Words</option>
                <option value="sentences">Sentences</option>
                <option value="delimiter">Delimiter</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="text-splitter-size" className={labelClass}>
                Chunk size
              </label>
              <input
                id="text-splitter-size"
                type="number"
                min={1}
                value={size}
                onChange={(event) => setSize(event.target.value)}
                disabled={mode === "sentences" || mode === "delimiter"}
                className={`${inputClass} disabled:opacity-50`}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="text-splitter-delimiter" className={labelClass}>
              Delimiter (for delimiter mode)
            </label>
            <input
              id="text-splitter-delimiter"
              value={delimiter}
              onChange={(event) => setDelimiter(event.target.value)}
              disabled={mode !== "delimiter"}
              className={`${inputClass} disabled:opacity-50`}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="text-splitter-output" className={labelClass}>
                Split output
              </label>
              <ResultActions value={output} fileName="split-text.txt" />
            </div>
            <textarea
              id="text-splitter-output"
              value={output}
              readOnly
              rows={8}
              spellCheck={false}
              placeholder="Split chunks appear here"
              className={textareaClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const SAMPLE_SPLITTER =
  "Good writing keeps sentences clear. Short paragraphs are easier to scan! Split this sample into words, characters or sentences to see how each mode works.";

export function TextJoiner() {
  const [input, setInput] = useState("");
  const [separator, setSeparator] = useState("space");
  const [customSeparator, setCustomSeparator] = useState(" | ");
  const [skipEmpty, setSkipEmpty] = useState(true);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  usePendingValue("text-joiner", setInput);

  const run = () => {
    setError(null);
    try {
      const joiner = separator === "space" ? " " : separator === "comma" ? ", " : separator === "semicolon" ? "; " : customSeparator;
      setOutput(joinLines(input, joiner, skipEmpty));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not join the lines.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} className={primaryButton}>
          Join lines
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("First line\nSecond line\nThird line");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      <ErrorAlert message={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="text-joiner-input" className={labelClass}>
            Lines to join
          </label>
          <textarea
            id="text-joiner-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste one item per line to combine them into one string…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="text-joiner-separator" className={labelClass}>
                Separator
              </label>
              <select
                id="text-joiner-separator"
                value={separator}
                onChange={(event) => setSeparator(event.target.value)}
                className={selectClass}
              >
                <option value="space">Space</option>
                <option value="comma">Comma and space</option>
                <option value="semicolon">Semicolon and space</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="text-joiner-custom" className={labelClass}>
                Custom separator
              </label>
              <input
                id="text-joiner-custom"
                value={customSeparator}
                onChange={(event) => setCustomSeparator(event.target.value)}
                disabled={separator !== "custom"}
                className={`${inputClass} disabled:opacity-50`}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              id="text-joiner-skip"
              type="checkbox"
              checked={skipEmpty}
              onChange={(event) => setSkipEmpty(event.target.checked)}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            Skip blank lines
          </label>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="text-joiner-output" className={labelClass}>
                Joined text
              </label>
              <ResultActions value={output} fileName="joined-text.txt" />
            </div>
            <textarea
              id="text-joiner-output"
              value={output}
              readOnly
              rows={8}
              spellCheck={false}
              placeholder="Joined text appears here"
              className={textareaClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TextTruncator() {
  const [input, setInput] = useState("");
  const [maxLength, setMaxLength] = useState("100");
  const [ellipsis, setEllipsis] = useState("…");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  usePendingValue("text-truncator", setInput);

  const run = () => {
    setError(null);
    try {
      const limit = Number(maxLength);
      if (!Number.isFinite(limit) || limit < 0) throw new Error("Enter a non-negative maximum length.");
      setOutput(truncateText(input, limit, ellipsis));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not truncate the text.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} className={primaryButton}>
          Truncate text
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("This sample sentence is intentionally longer than the default limit so you can see the ellipsis in action.");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      <ErrorAlert message={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="text-truncator-input" className={labelClass}>
            Text to truncate
          </label>
          <textarea
            id="text-truncator-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={10}
            spellCheck={false}
            placeholder="Paste text to shorten to a maximum number of characters…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="text-truncator-length" className={labelClass}>
                Maximum characters
              </label>
              <input
                id="text-truncator-length"
                type="number"
                min={0}
                value={maxLength}
                onChange={(event) => setMaxLength(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="text-truncator-ellipsis" className={labelClass}>
                Ending
              </label>
              <select
                id="text-truncator-ellipsis"
                value={ellipsis}
                onChange={(event) => setEllipsis(event.target.value)}
                className={selectClass}
              >
                <option value="…">Single ellipsis (…)</option>
                <option value="...">Three dots (...)</option>
                <option value="">No ellipsis</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="text-truncator-output" className={labelClass}>
                Truncated text
              </label>
              <ResultActions value={output} fileName="truncated-text.txt" />
            </div>
            <textarea
              id="text-truncator-output"
              value={output}
              readOnly
              rows={7}
              spellCheck={false}
              placeholder="Truncated text appears here"
              className={textareaClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TextPadder() {
  const [input, setInput] = useState("");
  const [targetLength, setTargetLength] = useState("20");
  const [side, setSide] = useState<PadSide>("left");
  const [padChar, setPadChar] = useState("-");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  usePendingValue("text-padder", setInput);

  const run = () => {
    setError(null);
    try {
      const target = Number(targetLength);
      if (!Number.isFinite(target) || target < 0) throw new Error("Enter a non-negative target length.");
      setOutput(padText(input, target, side, padChar));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not pad the text.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={run} className={primaryButton}>
          Pad text
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("42");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      <ErrorAlert message={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="text-padder-input" className={labelClass}>
            Text to pad
          </label>
          <textarea
            id="text-padder-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={10}
            spellCheck={false}
            placeholder="Paste text to pad with extra characters…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="text-padder-length" className={labelClass}>
                Target length
              </label>
              <input
                id="text-padder-length"
                type="number"
                min={0}
                value={targetLength}
                onChange={(event) => setTargetLength(event.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="text-padder-side" className={labelClass}>
                Pad side
              </label>
              <select
                id="text-padder-side"
                value={side}
                onChange={(event) => setSide(event.target.value as PadSide)}
                className={selectClass}
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
                <option value="both">Both sides</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="text-padder-char" className={labelClass}>
                Pad character
              </label>
              <input
                id="text-padder-char"
                value={padChar}
                onChange={(event) => setPadChar(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="text-padder-output" className={labelClass}>
                Padded text
              </label>
              <ResultActions value={output} fileName="padded-text.txt" />
            </div>
            <textarea
              id="text-padder-output"
              value={output}
              readOnly
              rows={7}
              spellCheck={false}
              placeholder="Padded text appears here"
              className={textareaClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MarkdownPreviewer() {
  const [markdown, setMarkdown] = useState("");
  const [copied, setCopied] = useState<"markdown" | "html" | null>(null);

  const loadFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setMarkdown(reader.result);
    };
    reader.readAsText(file);
  }, []);

  usePendingValue("markdown-previewer", setMarkdown);
  usePendingInput("markdown-previewer", (files) => {
    if (files[0]) loadFile(files[0]);
  });

  const { html, error } = useMemo(() => {
    try {
      return { html: markdownToHtml(markdown), error: null as string | null };
    } catch (err) {
      return { html: "", error: err instanceof Error ? err.message : "Could not render Markdown." };
    }
  }, [markdown]);

  const copy = async (value: string, kind: "markdown" | "html") => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1600);
  };

  const download = (content: string, fileName: string, mime: string) => {
    if (!content) return;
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
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Upload</span>
          <input
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) loadFile(file);
              event.target.value = "";
            }}
            className="sr-only"
          />
        </label>
        <button
          type="button"
          onClick={() => setMarkdown(SAMPLE_MARKDOWN)}
          className={secondaryButton}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => setMarkdown("")}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void copy(markdown, "markdown")}
            disabled={!markdown}
            className={`${secondaryButton} disabled:opacity-40`}
          >
            {copied === "markdown" ? <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" /> : <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{copied === "markdown" ? "Copied" : "Copy Markdown"}</span>
          </button>
          <button
            type="button"
            onClick={() => void copy(html, "html")}
            disabled={!html}
            className={`${secondaryButton} disabled:opacity-40`}
          >
            {copied === "html" ? <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" /> : <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{copied === "html" ? "Copied HTML" : "Copy HTML"}</span>
          </button>
          <button
            type="button"
            onClick={() => download(markdown, "document.md", "text/markdown")}
            disabled={!markdown}
            className={`${secondaryButton} disabled:opacity-40`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.md</span>
          </button>
          <button
            type="button"
            onClick={() => download(html, "preview.html", "text/html")}
            disabled={!html}
            className={`${primaryButton} disabled:opacity-40`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download HTML</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="markdown-previewer-input" className={labelClass}>
            Markdown source
          </label>
          <textarea
            id="markdown-previewer-input"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            rows={18}
            spellCheck={false}
            placeholder="Type or paste Markdown to preview it here…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <span className={labelClass}>Live preview</span>
          {error ? (
            <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
              {error}
            </div>
          ) : (
            <div
              id="markdown-previewer-preview"
              className="markdown-preview min-h-[27rem] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-base leading-relaxed text-[var(--text-primary)]"
              dangerouslySetInnerHTML={{ __html: html || "<p class=\"text-[var(--text-muted)]\">Preview appears here</p>" }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

const SAMPLE_MARKDOWN = "# Weekend notes\n\nA short **Markdown** preview with a [link](https://tooldrop.online).\n\n- Paste or type on the left\n- Preview updates live on the right\n- Copy the HTML or download it\n\n> Everything stays in your browser.\n";

export function TextToEmoji() {
  return (
    <TextTransformStudio
      pendingKey="text-to-emoji"
      actions={[{ id: "emoji", label: "Convert to emoji", run: textToEmoji, primary: true }]}
      sample="I love coffee with friends at the beach"
      placeholder="Type a phrase such as “I love pizza with friends” and convert common words to emoji…"
      inputLabel="Text input"
      outputLabel="Emoji text"
      downloadFileName="emoji-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

const EMOJI_GROUPS: { name: string; emojis: string[] }[] = [
  {
    name: "Smileys and people",
    emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🙂", "🙃", "😉", "😊", "😍", "🥰", "😘", "😎", "🤓", "🤔", "😴", "😢", "😭", "😡", "🥳", "😇", "🤩", "🙌", "👏", "👍", "👎", "🙏", "💪", "👋", "🤝"],
  },
  {
    name: "Animals and nature",
    emojis: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🦋", "🐢", "🐙", "🦄", "🌸", "🌻", "🌹", "🌳", "🌴", "🌵", "🍀", "🌙", "⭐", "🔥"],
  },
  {
    name: "Food and drink",
    emojis: ["🍏", "🍎", "🍌", "🍉", "🍇", "🍓", "🥭", "🍍", "🥥", "🍕", "🍔", "🍟", "🌭", "🌮", "🍜", "🍛", "🍣", "🍩", "🍪", "🎂", "🍫", "🍿", "☕", "🍵", "🥤", "🍺", "🍷"],
  },
  {
    name: "Travel and places",
    emojis: ["🚗", "🚕", "🚌", "🚲", "🛵", "🚂", "✈️", "🚀", "⛵", "🏖️", "🏝️", "⛰️", "🏕️", "🏠", "🏢", "🏫", "🌉", "🗼", "🗽", "🌍", "🧭", "🎒", "🗺️", "🏨"],
  },
  {
    name: "Activities and objects",
    emojis: ["⚽", "🏏", "🏀", "🎾", "🏸", "🎯", "🎮", "🎲", "🎨", "🎬", "🎤", "🎧", "🎸", "📚", "📝", "💻", "📱", "📷", "💡", "🔑", "🎁", "🎈", "🏆", "💎", "💰", "⏰", "🔔"],
  },
  {
    name: "Symbols and marks",
    emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "✅", "❌", "❓", "❗", "➕", "➖", "✖️", "➗", "💯", "🔔", "🔒", "🔓", "⚡", "✨", "💫", "♻️", "⚠️"],
  },
];

export function EmojiPicker() {
  const [copied, setCopied] = useState<string | null>(null);

  const copyEmoji = async (emoji: string) => {
    try {
      await navigator.clipboard.writeText(emoji);
      setCopied(emoji);
      window.setTimeout(() => setCopied((current) => (current === emoji ? null : current)), 1600);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          Click any emoji to copy it. Emoji are grouped by theme so you can find one quickly.
        </p>
        <span role="status" aria-live="polite" className="shrink-0 text-sm font-medium text-[var(--accent-primary)]">
          {copied ? `Copied ${copied}` : ""}
        </span>
      </div>
      {EMOJI_GROUPS.map((group) => (
        <section key={group.name} className="space-y-2">
          <h3 className="text-sm font-medium text-[var(--text-primary)]">{group.name}</h3>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
            {group.emojis.map((emoji) => (
              <button
                key={`${group.name}-${emoji}`}
                type="button"
                onClick={() => void copyEmoji(emoji)}
                aria-label={`Copy ${group.name} emoji ${emoji}`}
                title={`Copy ${emoji}`}
                className="flex h-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xl transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                <span aria-hidden="true">{emoji}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function UnicodeCharacterLookup() {
  const [query, setQuery] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  usePendingValue("unicode-character-lookup", setQuery);

  const run = () => {
    setError(null);
    try {
      setOutput(unicodeLookup(query));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not look up that character.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} className={primaryButton}>
          Look up character
        </button>
        <button
          type="button"
          onClick={() => {
            setQuery("U+1F600");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Sample
        </button>
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      <ErrorAlert message={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="unicode-lookup-input" className={labelClass}>
            Character, code point or name
          </label>
          <input
            id="unicode-lookup-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try →, U+2192, 0x2192 or “arrow”"
            className={inputClass}
          />
          <p className="text-xs text-[var(--text-muted)]">
            Search the curated list by name, or enter a single character or code point such as U+20B9.
          </p>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>Character details</span>
            <ResultActions value={output} fileName="unicode-character.txt" />
          </div>
          <pre
            id="unicode-lookup-output"
            className="min-h-44 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)]"
          >
            {output || "Character details appear here"}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function UnicodeToText() {
  return (
    <TextTransformStudio
      pendingKey="unicode-to-text"
      actions={[{ id: "decode", label: "Decode Unicode", run: unicodeToText, primary: true }]}
      sample={"Hello \\u0048\\u0069 \\u{1F600} &#8377; &amp;"}
      placeholder="Paste escapes such as \\u0048, \\u{1F600}, &#8377; or &#x20B9;…"
      inputLabel="Escaped text"
      outputLabel="Decoded text"
      downloadFileName="unicode-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ZalgoTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="zalgo-text-generator"
      actions={[{ id: "zalgo", label: "Make zalgo text", run: (input) => zalgoText(input, 2), primary: true }]}
      sample="The signal is coming through"
      placeholder="Type or paste text to add stacked combining marks…"
      inputLabel="Text input"
      outputLabel="Zalgo text"
      downloadFileName="zalgo-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TweetCharacterCounter() {
  return (
    <TextTransformStudio
      pendingKey="tweet-character-counter"
      actions={[{ id: "count", label: "Count tweet length", run: tweetCountReport, primary: true }]}
      sample="Launch day is here! Read the notes at https://tooldrop.online 😀"
      placeholder="Paste your post to see the weighted length against the 280-character limit…"
      inputLabel="Post text"
      outputLabel="Tweet character count"
      downloadFileName="tweet-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function BioCharacterCounter() {
  return (
    <TextTransformStudio
      pendingKey="bio-character-counter"
      actions={[{ id: "count", label: "Count bio characters", run: bioCountReport, primary: true }]}
      sample="Privacy-first tools for everyday work. No uploads, no sign-up."
      placeholder="Paste your bio to compare it with X, Instagram, TikTok and Threads limits…"
      inputLabel="Bio text"
      outputLabel="Bio character count"
      downloadFileName="bio-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function SmsCharacterCounter() {
  return (
    <TextTransformStudio
      pendingKey="sms-character-counter"
      actions={[{ id: "count", label: "Count SMS segments", run: smsCountReport, primary: true }]}
      sample="Your order 4821 is ready for pickup. Reply STOP to opt out."
      placeholder="Paste an SMS message to see encoding, segment count and remaining space…"
      inputLabel="SMS text"
      outputLabel="SMS character count"
      downloadFileName="sms-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}
