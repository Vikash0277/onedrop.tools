import test from "node:test";
import assert from "node:assert/strict";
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
} from "./textPhase2";
import {
  aesDecryptText,
  aesEncryptText,
  base32Decode,
  generateHmac,
  generatePassphrase,
  generateRandomPins,
  generateTotp,
  hashBcrypt,
  verifyBcrypt,
} from "./securityPhase2";

test("sentence and paragraph count reports calculate averages", () => {
  const sample = "First sentence. Second sentence!\n\nSecond paragraph here.";
  assert.match(sentenceCountReport(sample), /Sentences: 3/);
  assert.match(paragraphCountReport(sample), /Paragraphs: 2/);
});

test("reverseText supports chars, words and lines", () => {
  assert.equal(reverseText("abc", "chars"), "cba");
  assert.equal(reverseText("one two three", "words"), "three two one");
  assert.equal(reverseText("a\nb\nc", "lines"), "c\nb\na");
});

test("repeatText, upside down and fancy styles work", () => {
  assert.equal(repeatText("hi", 3, "comma"), "hi, hi, hi");
  assert.equal(toUpsideDownText("abc"), "ɔqɐ");
  const styles = toFancyTextStyles("Hi");
  assert.ok(styles.length >= 5);
  assert.notEqual(styles[0].text, "Hi");
});

test("Morse code and ROT13 round-trip", () => {
  const morse = textToMorse("SOS 123");
  assert.equal(morse, "... --- ... / .---- ..--- ...--");
  assert.equal(morseToText(morse), "SOS 123");
  assert.equal(rot13(rot13("Hello, World!")), "Hello, World!");
});

test("removeAccents and removeEmojis clean text", () => {
  assert.equal(removeAccents("Café naïve résumé Straße"), "Cafe naive resume Strasse");
  assert.equal(removeEmojis("Launch 🚀 day 🎉!"), "Launch day !");
});

test("readability and keyword density analyze prose", () => {
  const prose =
    "Simple tools help people work faster. Fast tools save time every day. Good design keeps tools clear.";
  const readability = analyzeReadability(prose);
  assert.ok(readability.words > 10);
  assert.ok(readability.fleschReadingEase > 50);

  const density = analyzeKeywordDensity(prose, 1, true);
  assert.equal(density[0].phrase, "tools");
  assert.equal(density[0].count, 3);
});

test("textToList, randomizeList, generateRandomWords and htmlToMarkdown", () => {
  assert.equal(textToList("one\ntwo", "ol"), "1. one\n2. two");
  assert.equal(textToList("a, b", "json"), '[\n  "a",\n  "b"\n]');

  const shuffled = randomizeList("a\nb\nc\na", {
    deduplicate: true,
    rng: () => 0.1,
  });
  assert.equal(shuffled.split("\n").length, 3);

  const words = generateRandomWords(4, {
    separator: "comma",
    letterCase: "title",
    rng: () => 0,
  });
  assert.equal(words.split(", ").length, 4);

  const md = htmlToMarkdown('<h1>Title</h1><p>Hello <strong>world</strong> <a href="https://example.com">link</a>.</p>');
  assert.match(md, /^# Title/);
  assert.match(md, /\*\*world\*\*/);
  assert.match(md, /\[link\]\(https:\/\/example\.com\)/);
});

test("passphrase and PIN generators use deterministic RNG when provided", () => {
  const phrase = generatePassphrase(
    { words: 4, separator: "-", capitalize: true, includeNumber: false },
    () => 0
  );
  assert.equal(phrase.split("-").length, 4);
  assert.ok(/^[A-Z]/.test(phrase));

  const pins = generateRandomPins({ length: 4, count: 2, avoidRepeats: true }, () => 3);
  assert.equal(pins.length, 2);
  assert.equal(pins[0].length, 4);
});

test("HMAC, bcrypt, AES-GCM and RFC 6238 TOTP work", async () => {
  const hmac = await generateHmac("hello", "secret", "SHA-256");
  assert.equal(
    hmac.hex,
    "88aab3ede8d3adf94d26ab90d3bafd4a2083070c3bcce9c014ee04a443847c0b"
  );

  const hashed = await hashBcrypt("hunter2", 4);
  assert.equal(await verifyBcrypt("hunter2", hashed), true);
  assert.equal(await verifyBcrypt("wrong", hashed), false);

  const encrypted = await aesEncryptText("private note", "my-passphrase");
  assert.equal(await aesDecryptText(encrypted, "my-passphrase"), "private note");
  await assert.rejects(() => aesDecryptText(encrypted, "wrong-passphrase"));

  // RFC 6238 SHA-1 test vector for secret "12345678901234567890" (Base32: GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ) at t=59s => 94287082 (8 digits)
  assert.equal(base32Decode("GEZDGNBVGY3TQOJQ").length, 10);
  const totp = await generateTotp(
    "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
    59_000,
    30,
    8
  );
  assert.equal(totp.code, "94287082");
});
