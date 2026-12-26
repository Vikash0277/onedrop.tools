"use client";

import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import {
  addLineNumbers,
  asciiToText,
  atbashCipher,
  boldText,
  bubbleText,
  convertWordCase,
  cursiveText,
  gothicText,
  hexBytesToText,
  italicText,
  lineCountReport,
  pigLatin,
  smallText,
  strikethroughText,
  textToAscii,
  textToHexBytes,
  textToOctal,
  underlineText,
  wideText,
} from "@/lib/engines/textPhase3";

const TEXT_ACCEPT = ".txt,.md,.csv,.log,text/plain,text/markdown,text/csv";

export function LineCounter() {
  return (
    <TextTransformStudio
      pendingKey="line-counter"
      actions={[{ id: "count", label: "Count lines", run: lineCountReport, primary: true }]}
      sample={"First line\n\nThird line\nFourth line"}
      placeholder="Paste or type text to count total, non-empty and blank lines…"
      inputLabel="Text input"
      outputLabel="Line count report"
      downloadFileName="line-count.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function UppercaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="uppercase-converter"
      actions={[{ id: "upper", label: "Convert to UPPERCASE", run: (input) => convertWordCase(input, "upper"), primary: true }]}
      sample="Make this headline stand out"
      placeholder="Paste text to convert every letter to uppercase…"
      inputLabel="Text input"
      outputLabel="Uppercase text"
      downloadFileName="uppercase.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function LowercaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="lowercase-converter"
      actions={[{ id: "lower", label: "Convert to lowercase", run: (input) => convertWordCase(input, "lower"), primary: true }]}
      sample="Quiet Down THIS MIXED CASE SENTENCE"
      placeholder="Paste text to convert every letter to lowercase…"
      inputLabel="Text input"
      outputLabel="Lowercase text"
      downloadFileName="lowercase.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TitleCaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="title-case-converter"
      actions={[{ id: "title", label: "Convert to Title Case", run: (input) => convertWordCase(input, "title"), primary: true }]}
      sample="a short guide to clean titles"
      placeholder="Paste a heading or sentence to capitalize each word…"
      inputLabel="Text input"
      outputLabel="Title case text"
      downloadFileName="title-case.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function SentenceCaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="sentence-case-converter"
      actions={[{ id: "sentence", label: "Convert to Sentence case", run: (input) => convertWordCase(input, "sentence"), primary: true }]}
      sample="THIS IS THE FIRST SENTENCE. here IS another ONE!"
      placeholder="Paste text to capitalize the start of each sentence…"
      inputLabel="Text input"
      outputLabel="Sentence case text"
      downloadFileName="sentence-case.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function CamelCaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="camel-case-converter"
      actions={[{ id: "camel", label: "Convert to camelCase", run: (input) => convertWordCase(input, "camel"), primary: true }]}
      sample="user profile settings"
      placeholder="Paste words or a phrase to convert to camelCase…"
      inputLabel="Words or phrase"
      outputLabel="camelCase output"
      downloadFileName="camel-case.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function SnakeCaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="snake-case-converter"
      actions={[{ id: "snake", label: "Convert to snake_case", run: (input) => convertWordCase(input, "snake"), primary: true }]}
      sample="Order Total Amount"
      placeholder="Paste words or a phrase to convert to snake_case…"
      inputLabel="Words or phrase"
      outputLabel="snake_case output"
      downloadFileName="snake-case.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function KebabCaseConverter() {
  return (
    <TextTransformStudio
      pendingKey="kebab-case-converter"
      actions={[{ id: "kebab", label: "Convert to kebab-case", run: (input) => convertWordCase(input, "kebab"), primary: true }]}
      sample="Blog Post Title Here"
      placeholder="Paste words or a phrase to convert to kebab-case…"
      inputLabel="Words or phrase"
      outputLabel="kebab-case output"
      downloadFileName="kebab-case.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function AddLineNumbers() {
  return (
    <TextTransformStudio
      pendingKey="add-line-numbers"
      actions={[{ id: "number", label: "Add line numbers", run: (input) => addLineNumbers(input), primary: true }]}
      sample={"Alpha item\nBeta item\nGamma item"}
      placeholder="Paste lines to prefix each one with a number…"
      inputLabel="Lines input"
      outputLabel="Numbered lines"
      downloadFileName="numbered-lines.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function BoldTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="bold-text-generator"
      actions={[{ id: "bold", label: "Make bold text", run: boldText, primary: true }]}
      sample="Strong headline 2026"
      placeholder="Type text to turn into Unicode bold characters…"
      inputLabel="Text input"
      outputLabel="Bold text"
      downloadFileName="bold-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function ItalicTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="italic-text-generator"
      actions={[{ id: "italic", label: "Make italic text", run: italicText, primary: true }]}
      sample="Soft emphasis for captions"
      placeholder="Type text to turn into Unicode italic characters…"
      inputLabel="Text input"
      outputLabel="Italic text"
      downloadFileName="italic-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function CursiveTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="cursive-text-generator"
      actions={[{ id: "cursive", label: "Make cursive text", run: cursiveText, primary: true }]}
      sample="Wedding invitation"
      placeholder="Type text to turn into Unicode cursive script…"
      inputLabel="Text input"
      outputLabel="Cursive text"
      downloadFileName="cursive-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function GothicTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="gothic-text-generator"
      actions={[{ id: "gothic", label: "Make gothic text", run: gothicText, primary: true }]}
      sample="Night market"
      placeholder="Type text to turn into gothic blackletter characters…"
      inputLabel="Text input"
      outputLabel="Gothic text"
      downloadFileName="gothic-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function BubbleTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="bubble-text-generator"
      actions={[{ id: "bubble", label: "Make bubble text", run: bubbleText, primary: true }]}
      sample="Fresh bubble tea 24"
      placeholder="Type text to turn letters and digits into bubble characters…"
      inputLabel="Text input"
      outputLabel="Bubble text"
      downloadFileName="bubble-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function StrikethroughTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="strikethrough-text-generator"
      actions={[{ id: "strike", label: "Strike through text", run: strikethroughText, primary: true }]}
      sample="Old price 499"
      placeholder="Type text to draw a line through every character…"
      inputLabel="Text input"
      outputLabel="Strikethrough text"
      downloadFileName="strikethrough.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function UnderlineTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="underline-text-generator"
      actions={[{ id: "underline", label: "Underline text", run: underlineText, primary: true }]}
      sample="Important note"
      placeholder="Type text to underline every character with a combining mark…"
      inputLabel="Text input"
      outputLabel="Underlined text"
      downloadFileName="underlined.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function SmallTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="small-text-generator"
      actions={[{ id: "small", label: "Make small text", run: smallText, primary: true }]}
      sample="Compact caption for bio"
      placeholder="Type text to turn letters into small caps…"
      inputLabel="Text input"
      outputLabel="Small caps text"
      downloadFileName="small-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function WideTextGenerator() {
  return (
    <TextTransformStudio
      pendingKey="wide-text-generator"
      actions={[{ id: "wide", label: "Make wide text", run: wideText, primary: true }]}
      sample="Spaced out title"
      placeholder="Type text to turn characters into full-width forms…"
      inputLabel="Text input"
      outputLabel="Wide text"
      downloadFileName="wide-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TextToHex() {
  return (
    <TextTransformStudio
      pendingKey="text-to-hex"
      actions={[{ id: "encode", label: "Convert to HEX", run: textToHexBytes, primary: true }]}
      sample="Hello"
      placeholder="Type text to convert its UTF-8 bytes to hexadecimal…"
      inputLabel="Text input"
      outputLabel="HEX bytes"
      downloadFileName="text-hex.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function HexToText() {
  return (
    <TextTransformStudio
      pendingKey="hex-to-text"
      actions={[{ id: "decode", label: "Convert HEX to text", run: hexBytesToText, primary: true }]}
      sample="48 65 6C 6C 6F"
      placeholder="Paste hex bytes such as 48 65 6C 6C 6F…"
      inputLabel="HEX bytes"
      outputLabel="Decoded text"
      downloadFileName="hex-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TextToOctal() {
  return (
    <TextTransformStudio
      pendingKey="text-to-octal"
      actions={[{ id: "encode", label: "Convert to octal", run: textToOctal, primary: true }]}
      sample="Hi"
      placeholder="Type text to convert its UTF-8 bytes to octal…"
      inputLabel="Text input"
      outputLabel="Octal bytes"
      downloadFileName="text-octal.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function TextToAscii() {
  return (
    <TextTransformStudio
      pendingKey="text-to-ascii"
      actions={[{ id: "encode", label: "Get character codes", run: textToAscii, primary: true }]}
      sample="A B C"
      placeholder="Type text to list each character's decimal code point…"
      inputLabel="Text input"
      outputLabel="Decimal character codes"
      downloadFileName="character-codes.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function AsciiToText() {
  return (
    <TextTransformStudio
      pendingKey="ascii-to-text"
      actions={[{ id: "decode", label: "Decode to text", run: asciiToText, primary: true }]}
      sample="65 66 67"
      placeholder="Paste decimal character codes separated by spaces or commas…"
      inputLabel="Decimal character codes"
      outputLabel="Decoded text"
      downloadFileName="decoded-text.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function AtbashCipher() {
  return (
    <TextTransformStudio
      pendingKey="atbash-cipher"
      actions={[{ id: "encode", label: "Apply Atbash cipher", run: atbashCipher, primary: true }]}
      sample="Hello World"
      placeholder="Type text to swap each letter with its reverse-alphabet partner…"
      inputLabel="Plain or encoded text"
      outputLabel="Atbash output"
      downloadFileName="atbash.txt"
      accept={TEXT_ACCEPT}
    />
  );
}

export function PigLatinTranslator() {
  return (
    <TextTransformStudio
      pendingKey="pig-latin-translator"
      actions={[{ id: "translate", label: "Translate to Pig Latin", run: pigLatin, primary: true }]}
      sample="Hello wonderful world"
      placeholder="Type a sentence to translate each word into Pig Latin…"
      inputLabel="English text"
      outputLabel="Pig Latin text"
      downloadFileName="pig-latin.txt"
      accept={TEXT_ACCEPT}
    />
  );
}
