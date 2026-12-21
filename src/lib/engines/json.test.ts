import test from "node:test";
import assert from "node:assert/strict";
import {
  formatJsonIfValid,
  jsonEngine,
  parseJson,
  validateJsonInput,
} from "./json";
import { EngineError } from "./runtime";

const ctx = { signal: new AbortController().signal };

test("jsonEngine formats with 2 and 4 spaces", async () => {
  const input = { text: '{"b":1,"a":{"c":2}}' };

  const two = await jsonEngine.run(
    input,
    { mode: "format", indent: 2 },
    ctx
  );
  assert.equal(
    two.outputs[0].text,
    '{\n  "b": 1,\n  "a": {\n    "c": 2\n  }\n}'
  );

  const four = await jsonEngine.run(
    input,
    { mode: "format", indent: 4 },
    ctx
  );
  assert.equal(
    four.outputs[0].text,
    '{\n    "b": 1,\n    "a": {\n        "c": 2\n    }\n}'
  );
});

test("jsonEngine minifies valid JSON", async () => {
  const result = await jsonEngine.run(
    { text: '{ "a": 1, "b": [2, 3] }' },
    { mode: "minify", indent: 2 },
    ctx
  );
  assert.equal(result.outputs[0].text, '{"a":1,"b":[2,3]}');
  assert.equal(result.outputs[0].fileName, "minified.json");
});

test("jsonEngine validates invalid JSON with a syntax issue", async () => {
  assert.deepEqual(parseJson('{"a":}').ok, false);
  const issues = validateJsonInput(
    { text: '{"a":}' },
    { mode: "format", indent: 2 }
  );
  assert.equal(issues.length, 1);
  assert.equal(issues[0].code, "invalid-json");

  await assert.rejects(
    () =>
      jsonEngine.run(
        { text: '{"a":}' },
        { mode: "format", indent: 2 },
        ctx
      ),
    EngineError
  );
});

test("empty JSON input is valid and returns empty output", async () => {
  assert.deepEqual(
    validateJsonInput({ text: "  " }, { mode: "format", indent: 2 }),
    []
  );
  const result = await jsonEngine.run(
    { text: "  " },
    { mode: "format", indent: 2 },
    ctx
  );
  assert.equal(result.outputs[0].text, "");
});

test("formatJsonIfValid leaves invalid input untouched", () => {
  assert.equal(formatJsonIfValid('{"a":1}', 2), '{\n  "a": 1\n}');
  assert.equal(formatJsonIfValid("{bad", 2), "{bad");
});
