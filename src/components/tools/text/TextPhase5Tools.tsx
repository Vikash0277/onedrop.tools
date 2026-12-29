"use client";

import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { convertHindiNumerals, textToUppercaseHindi } from "@/lib/engines/phase35";

const CONFIGS: Record<string, FormToolConfig> = {
  "hindi-to-english-numerals-converter": {
    live: true,
    fields: [
      { id: "text", label: "Text containing numerals", type: "textarea", defaultValue: "संवत २०२६ में १५ अगस्त को स्वतंत्रता दिवस है।", rows: 5, wide: true },
      { id: "direction", label: "Direction", type: "select", defaultValue: "hi-to-en", options: [{ value: "hi-to-en", label: "Devanagari numerals → English (०-९ → 0-9)" }, { value: "en-to-hi", label: "English numerals → Devanagari (0-9 → ०-९)" }] },
    ],
    run: (v) => convertHindiNumerals(v.text, v.direction === "en-to-hi" ? "en-to-hi" : "hi-to-en"),
    outputLabel: "Converted text",
    fileName: "converted-numerals.txt",
  },
  "text-to-uppercase-hindi": {
    live: true,
    fields: [
      { id: "text", label: "Text to make uppercase", type: "textarea", defaultValue: "भारत एक विविध देश है", rows: 5, wide: true },
    ],
    run: (v) => {
      const result = textToUppercaseHindi(v.text);
      const isDevanagari = /[\u0900-\u097F]/.test(v.text);
      return [
        "Result:",
        result,
        "",
        isDevanagari
          ? "Note: Devanagari has no uppercase or lowercase letters, so this tool transliterates the Hindi text into uppercase Latin letters. It is a pronunciation aid, not an exact spelling system."
          : "Note: Latin letters are converted to uppercase. Devanagari text is rendered as uppercase Latin transliteration because Hindi has no letter case.",
      ].join("\n");
    },
    outputLabel: "Uppercase / transliterated text",
    fileName: "uppercase-hindi.txt",
  },
};

export function TextPhase5Tool({ slug }: { slug: string }) {
  const config = CONFIGS[slug];
  if (!config) return null;
  return <ConfigFormTool slug={slug} config={config} />;
}
