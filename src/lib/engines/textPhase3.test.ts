import test from "node:test";
import assert from "node:assert/strict";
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
} from "./textPhase3";

test("line counter separates total, non-empty and blank lines", () => {
  const report = lineCountReport("one\n\ntwo words\n");
  assert.match(report, /Total lines: 4/);
  assert.match(report, /Non-empty lines: 2/);
  assert.match(report, /Blank lines: 2/);
});

test("word case converters handle common styles", () => {
  assert.equal(convertWordCase("hello world", "upper"), "HELLO WORLD");
  assert.equal(convertWordCase("HELLO WORLD", "lower"), "hello world");
  assert.equal(convertWordCase("hello WORLD", "title"), "Hello World");
  assert.equal(convertWordCase("HELLO WORLD. SECOND SENTENCE!", "sentence"), "Hello world. Second sentence!");
  assert.equal(convertWordCase("user profile settings", "camel"), "userProfileSettings");
  assert.equal(convertWordCase("Order Total Amount", "snake"), "order_total_amount");
  assert.equal(convertWordCase("Blog Post Title", "kebab"), "blog-post-title");
});

test("addLineNumbers pads numbers and respects the starting index", () => {
  assert.equal(addLineNumbers("a\nb", 9), " 9. a\n10. b");
});

test("Unicode text styles map letters and keep punctuation", () => {
  assert.equal(boldText("Ab1!"), "𝐀𝐛𝟏!");
  assert.equal(italicText("Hi"), "𝐻𝑖");
  assert.equal(cursiveText("Ab"), "𝒜𝒷");
  assert.equal(gothicText("Ab"), "𝔄𝔟");
  assert.equal(bubbleText("Hi 2"), "Ⓗⓘ ②");
  assert.equal(strikethroughText("ab"), "a\u0336b\u0336");
  assert.equal(underlineText("ab"), "a\u0332b\u0332");
  assert.equal(smallText("abc"), "ᴀʙᴄ");
  assert.equal(wideText("A b"), "Ａ\u3000ｂ");
});

test("hex, octal and character code helpers round-trip", () => {
  const hex = textToHexBytes("Hello");
  assert.equal(hex, "48 65 6C 6C 6F");
  assert.equal(hexBytesToText(hex), "Hello");
  assert.equal(hexBytesToText("0x48,0x69"), "Hi");
  assert.equal(textToOctal("Hi"), "110 151");
  const codes = textToAscii("Hi");
  assert.equal(codes, "72 105");
  assert.equal(asciiToText(codes), "Hi");
  assert.throws(() => hexBytesToText("0G"), /only contain/);
  assert.throws(() => hexBytesToText("486"), /even number/);
  assert.throws(() => asciiToText("12x"), /not a decimal/);
});

test("atbash and pig latin transforms work", () => {
  assert.equal(atbashCipher("Hello, World!"), "Svool, Dliow!");
  assert.equal(pigLatin("Hello wonderful world"), "Ellohay onderfulway orldway");
  assert.equal(pigLatin("Apple"), "Appleway");
});
