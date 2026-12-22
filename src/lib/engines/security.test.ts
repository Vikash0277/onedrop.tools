import test from "node:test";
import assert from "node:assert/strict";
import {
  generatePassword,
  generateRandomNumbers,
  generateRandomString,
  hashBytes,
  hashText,
  measurePasswordStrength,
} from "./security";

test("password generator honours length and character classes", () => {
  const password = generatePassword({
    length: 20,
    uppercase: true,
    numbers: true,
    symbols: true,
  });
  assert.equal(password.length, 20);
  assert.match(password, /[a-z]/);
  assert.match(password, /[A-Z]/);
  assert.match(password, /\d/);
  assert.match(password, /[^A-Za-z0-9]/);
  assert.throws(() => generatePassword({ length: 3 }), /between 4 and 128/);
});

test("password strength scores weak and strong inputs", () => {
  assert.equal(measurePasswordStrength("aaa").score, 0);
  const strong = measurePasswordStrength("vQ7!mN2#xR9@kL4$");
  assert.ok(strong.score >= 3);
  assert.ok(strong.entropyBits > 60);
  assert.equal(strong.checks.symbol, true);
});

test("random strings and numbers validate ranges", () => {
  const str = generateRandomString({ length: 32, lowercase: true, numbers: true });
  assert.equal(str.length, 32);
  assert.match(str, /^[a-z0-9]+$/);
  const numbers = generateRandomNumbers({ count: 5, min: 10, max: 20, unique: true, sorted: true });
  assert.equal(numbers.length, 5);
  assert.equal(new Set(numbers).size, 5);
  assert.deepEqual([...numbers].sort((a, b) => a - b), numbers);
  assert.throws(() => generateRandomNumbers({ count: 5, min: 1, max: 3, unique: true }), /unique/);
});

test("MD5 and SHA hashes match known test vectors", async () => {
  assert.equal(await hashText("", "MD5"), "d41d8cd98f00b204e9800998ecf8427e");
  assert.equal(await hashText("abc", "MD5"), "900150983cd24fb0d6963f7d28e17f72");
  assert.equal(await hashText("abc", "SHA-1"), "a9993e364706816aba3e25717850c26c9cd0d89d");
  assert.equal(
    await hashText("abc", "SHA-256"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
  assert.equal(
    await hashBytes(new TextEncoder().encode("abc"), "MD5"),
    "900150983cd24fb0d6963f7d28e17f72"
  );
});
