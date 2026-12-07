"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, Shuffle, ArrowRight } from "lucide-react";
import { setPendingText } from "@/lib/pendingInputStore";

const CLASSIC_OPENING =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

const SENTENCE_POOL = [
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
  "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.",
  "Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.",
  "Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.",
  "Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam.",
  "Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur.",
];

export function LoremIpsumGenerator() {
  const router = useRouter();
  const [paragraphs, setParagraphs] = useState(3);
  const [sentencesPerParagraph, setSentencesPerParagraph] = useState(4);
  const [startWithClassic, setStartWithClassic] = useState(true);
  const [seed, setSeed] = useState(0);
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => {
    const blocks: string[] = [];
    for (let p = 0; p < paragraphs; p++) {
      const sentences: string[] = [];
      for (let s = 0; s < sentencesPerParagraph; s++) {
        if (p === 0 && s === 0 && startWithClassic) {
          sentences.push(CLASSIC_OPENING);
        } else {
          const idx = (p * 7 + s * 3 + seed) % SENTENCE_POOL.length;
          sentences.push(SENTENCE_POOL[idx]);
        }
      }
      blocks.push(sentences.join(" "));
    }
    return blocks.join("\n\n");
  }, [paragraphs, sentencesPerParagraph, startWithClassic, seed]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label
            htmlFor="lorem-paragraphs"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Paragraphs ({paragraphs})
          </label>
          <input
            id="lorem-paragraphs"
            type="range"
            min={1}
            max={15}
            value={paragraphs}
            onChange={(e) => setParagraphs(Number(e.target.value))}
            className="w-36 accent-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="lorem-sentences"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Sentences / Paragraph ({sentencesPerParagraph})
          </label>
          <input
            id="lorem-sentences"
            type="range"
            min={1}
            max={8}
            value={sentencesPerParagraph}
            onChange={(e) => setSentencesPerParagraph(Number(e.target.value))}
            className="w-40 accent-[var(--accent-primary)]"
          />
        </div>

        <label className="flex items-center gap-2 pb-1 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={startWithClassic}
            onChange={(e) => setStartWithClassic(e.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          <span>Start with &ldquo;Lorem ipsum...&rdquo;</span>
        </label>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSeed((prev) => prev + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPendingText("link-to-qr-generator", output);
              window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
              router.push("/link-to-qr-generator");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90"
          >
            <span>Send to QR</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy Text"}</span>
          </button>
        </div>
      </div>

      <textarea
        readOnly
        value={output}
        rows={11}
        aria-label="Generated Lorem Ipsum text"
        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none"
      />
    </div>
  );
}
