import test from "node:test";
import assert from "node:assert/strict";
import {
  binaryToText,
  characterCountReport,
  countTextStats,
  makeSlug,
  markdownToHtml,
  readingTimeReport,
  removeDuplicateLines,
  removeExtraSpaces,
  removeLineBreaks,
  replaceText,
  sortLines,
  textToBinary,
  toSentenceCase,
  toTitleCase,
  wordCountReport,
} from "./text";

test("text statistics count words, sentences and paragraphs", () => {
  const stats = countTextStats("Hello world. Second sentence!\n\nAnother paragraph.");
  assert.equal(stats.words, 6);
  assert.equal(stats.sentences, 3);
  assert.equal(stats.paragraphs, 2);
  assert.match(wordCountReport("one two three"), /Words: 3/);
  assert.match(characterCountReport("abc"), /Characters: 3/);
  assert.match(readingTimeReport("one two three"), /Reading/);
});

test("case conversion transforms headings and sentences", () => {
  assert.equal(toTitleCase("hello WORLD from tooldrop"), "Hello World From Tooldrop");
  assert.equal(toSentenceCase("HELLO WORLD. THIS IS A TEST!"), "Hello world. This is a test!");
});

test("line cleanup functions remove duplicates, sort and normalise", () => {
  assert.equal(removeDuplicateLines("b\na\nb\nc"), "b\na\nc");
  assert.throws(() => removeDuplicateLines("a\nb"), /No duplicate/);
  assert.equal(removeDuplicateLines("One\none", false), "One");
  assert.equal(sortLines("b\nA\nc", "asc", true), "A\nb\nc");
  assert.equal(sortLines("1\n10\n2"), "1\n2\n10");
  assert.equal(removeExtraSpaces("  a   b \n\n\n c "), "a b\n\nc");
  assert.equal(removeLineBreaks("one\n two \nthree"), "one two three");
});

test("find and replace supports case and whole-word options", () => {
  assert.equal(replaceText("cat Cat scatter", "cat", "dog", { wholeWord: true, caseSensitive: true }), "dog Cat scatter");
  assert.equal(replaceText("cat Cat scatter", "cat", "dog", { caseSensitive: true }), "dog Cat sdogter");
  assert.throws(() => replaceText("abc", "z", "x"), /No matches/);
});

test("slug, binary and markdown conversions work", () => {
  assert.equal(makeSlug("  Crème Brûlée & Café!  "), "creme-brulee-cafe");
  const binary = textToBinary("Hi ✓");
  assert.equal(binaryToText(binary), "Hi ✓");
  assert.throws(() => binaryToText("0100000"), /8 bits/);
  const html = markdownToHtml("# Title\n\nHello **bold** and [link](https://example.com).\n\n- one\n- two");
  assert.match(html, /<h1>Title<\/h1>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<a href="https:\/\/example.com"/);
  assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  assert.doesNotMatch(markdownToHtml("[x](javascript:alert(1))"), /javascript:/);
});
