import test from "node:test";
import assert from "node:assert/strict";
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
} from "./textPhase4";

test("glitch, zalgo and vaporwave styles transform text", () => {
  const glitch = glitchText("Hi there");
  assert.ok(glitch.includes("H"));
  assert.ok(Array.from(glitch).length > Array.from("Hi there").length);
  const zalgo = zalgoText("Hi", 2);
  assert.ok(Array.from(zalgo).length > 4);
  assert.equal(vaporwaveText("Hi"), "Ｈ\u2005ｉ");
  assert.equal(vaporwaveText("A B"), "Ａ\u2005\u3000\u2005Ｂ");
});

test("punctuation and number removal keep surrounding text", () => {
  assert.equal(removePunctuation("Hello, world! (2026)"), "Hello world 2026");
  assert.equal(removeNumbers("Order 42 ships in 3 days"), "Order  ships in  days");
});

test("extractors deduplicate and validate input", () => {
  assert.equal(extractEmails("Mail a@example.com or a@example.com and b@test.org."), "a@example.com\nb@test.org");
  assert.equal(extractUrls("See https://example.com/a?x=1. Also www.test.org, ok"), "https://example.com/a?x=1\nwww.test.org");
  assert.equal(extractNumbers("Pay 12.50 now, save -3 and 4,200 later"), "12.50\n-3\n4,200");
  assert.equal(extractHashtags("#Hello #hello #World_2026"), "#Hello\n#World_2026");
  assert.throws(() => extractEmails("no emails"), /No email/);
  assert.throws(() => extractUrls("no links"), /No URLs/);
  assert.throws(() => extractNumbers("no digits"), /No numbers/);
  assert.throws(() => extractHashtags("no tags"), /No hashtags/);
});

test("word frequency and list conversion work", () => {
  const report = wordFrequencyReport("The cat and the hat. The cat!");
  assert.match(report, /Total words: 7/);
  assert.match(report, /Unique words: 4/);
  assert.match(report, /the: 3/);
  assert.equal(listToText("apple\nbanana\nguava", "comma"), "apple, banana, guava");
  assert.equal(listToText("apple\nbanana\nguava", "sentence"), "apple, banana and guava");
  assert.equal(listToText("a, b", "bullets"), "- a\n- b");
  assert.equal(listToText("a\nb", "numbered"), "1. a\n2. b");
});

test("random sentence generation is deterministic with a seed", () => {
  assert.equal(generateRandomSentence(42), generateRandomSentence(42));
  assert.match(generateRandomSentence(7), /^\w.*\.$/);
  assert.ok(generateRandomSentence(9, 4).split(" ").length <= 4);
});

test("split, join, truncate and pad text", () => {
  assert.equal(splitText("abcdef", "characters", 2), "ab\n\ncd\n\nef");
  assert.equal(splitText("one two three four", "words", 2), "one two\n\nthree four");
  assert.equal(splitText("First. Second! Third?", "sentences"), "First.\nSecond!\nThird?");
  assert.equal(splitText("a|b|c", "delimiter", 0, "|"), "a\nb\nc");
  assert.equal(joinLines("a\n\nb\nc", ", "), "a, b, c");
  assert.equal(truncateText("Hello world", 8), "Hello w…");
  assert.equal(truncateText("Hello", 10), "Hello");
  assert.equal(truncateText("Hello world", 6, "..."), "Hel...");
  assert.equal(padText("42", 5, "left", "0"), "00042");
  assert.equal(padText("hi", 6, "both", "*"), "**hi**");
});

test("emoji translation and Unicode decoding", () => {
  assert.equal(textToEmoji("I love coffee with friends"), "🙋 ❤️ ☕ with 🤝");
  assert.equal(unicodeToText("\\u0048\\u0069 \\u{1F600} &#65; &#x42; &amp;"), "Hi 😀 A B &");
});

test("Unicode lookup handles code points, characters and names", () => {
  const arrow = unicodeLookup("U+2192");
  assert.match(arrow, /Character: →/);
  assert.match(arrow, /Rightwards Arrow/);
  assert.match(unicodeLookup("😀"), /Code point: U\+1F600/);
  assert.match(unicodeLookup("check mark"), /✓/);
  assert.throws(() => unicodeLookup(""), /Enter a character/);
  assert.throws(() => unicodeLookup("U+110000"), /between U\+0000/);
});

test("tweet, bio and SMS counters report limits", () => {
  const tweet = tweetCountReport("Hello 😀 https://example.com");
  assert.match(tweet, /URLs detected: 1/);
  assert.match(tweet, /Fits in one post/);
  const longTweet = tweetCountReport("a".repeat(281));
  assert.match(longTweet, /Too long/);
  const bio = bioCountReport("Short bio");
  assert.match(bio, /TikTok limit 80: 71 left/);
  assert.match(smsCountReport("Hello world"), /Encoding: GSM-7/);
  assert.match(smsCountReport("Hello world"), /Segments: 1/);
  assert.match(smsCountReport("Hello 😀"), /Encoding: Unicode/);
  assert.match(smsCountReport("a".repeat(161)), /Segments: 2/);
});
