import test from "node:test";
import assert from "node:assert/strict";
import {
  convertNumberBase,
  csvToJson,
  dateStringToDetails,
  decodeBase64,
  decodeJwt,
  decodeUrlText,
  encodeBase64,
  encodeUrlText,
  jsonToCsv,
  jsonToTypeScript,
  jsonToYaml,
  markdownTableFromData,
  parseCsvRows,
  pxToRem,
  remToPx,
  unixTimestampToDetails,
  validateJsonText,
  yamlToJson,
} from "./developer/converters";
import {
  formatCss,
  formatHtml,
  formatJavaScript,
  formatSql,
  formatXml,
  minifyCss,
  minifyJavaScript,
  minifyJsonText,
} from "./developer/formatters";
import {
  buildCronExpression,
  describeCron,
  diffLines,
  generateUuids,
  runRegex,
  summarizeDiff,
} from "./developer/analyze";

test("Base64 round-trips unicode text", () => {
  const encoded = encodeBase64("Hello, tooldrop ✓");
  assert.equal(decodeBase64(encoded), "Hello, tooldrop ✓");
  assert.throws(() => decodeBase64("not base64!!"), /valid Base64/);
});

test("URL encoding round-trips and rejects bad percent escapes", () => {
  const encoded = encodeUrlText("a b&c=d/é");
  assert.equal(encoded, "a%20b%26c%3Dd%2F%C3%A9");
  assert.equal(decodeUrlText(encoded), "a b&c=d/é");
  assert.throws(() => decodeUrlText("%E0%A4%A"), /percent-encoding/);
});

test("JWT decoder exposes header, payload and expiry", () => {
  const header = encodeBase64('{"alg":"HS256","typ":"JWT"}')
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const payload = encodeBase64('{"sub":"42","exp":0}')
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const decoded = decodeJwt(`${header}.${payload}.sig`);
  assert.deepEqual(decoded.header, { alg: "HS256", typ: "JWT" });
  assert.equal((decoded.payload as { sub: string }).sub, "42");
  assert.equal(decoded.expired, true);
  assert.throws(() => decodeJwt("not-a-jwt"), /three dot-separated/);
});

test("CSV parser handles quotes, commas and newlines", () => {
  const rows = parseCsvRows('name,note\nAda,"hello, world"\nLinus,"a ""quote"""\n');
  assert.deepEqual(rows, [
    ["name", "note"],
    ["Ada", "hello, world"],
    ["Linus", 'a "quote"'],
  ]);
  assert.throws(() => parseCsvRows('a\n"open'), /unterminated/);
});

test("JSON and CSV convert both ways", () => {
  const csv = jsonToCsv('[{"name":"Ada","score":10},{"name":"Linus","note":"a,b"}]');
  assert.equal(csv, 'name,score,note\nAda,10,\nLinus,,"a,b"');
  const back = JSON.parse(csvToJson(csv));
  assert.deepEqual(back, [
    { name: "Ada", score: "10", note: "" },
    { name: "Linus", score: "", note: "a,b" },
  ]);
  assert.throws(() => jsonToCsv('{"a":1}'), /array of objects/);
  assert.throws(() => csvToJson("a,a\n1,2"), /unique/);
});

test("JSON and YAML convert both ways", async () => {
  const yaml = await jsonToYaml('{"app":"tooldrop","count":2,"tags":["a","b"]}');
  assert.match(yaml, /app: tooldrop/);
  const json = await yamlToJson(yaml);
  assert.deepEqual(JSON.parse(json), {
    app: "tooldrop",
    count: 2,
    tags: ["a", "b"],
  });
  await assert.rejects(() => yamlToJson("a: [1, 2"), /Invalid YAML/);
});

test("JSON to TypeScript generates interfaces and array types", () => {
  const output = jsonToTypeScript(
    '{"user":{"name":"Ada","age":36},"roles":["admin"],"items":[{"id":1}]}'
  );
  assert.match(output, /export interface Root/);
  assert.match(output, /name: string;/);
  assert.match(output, /age: number;/);
  assert.match(output, /roles: string\[\];/);
  assert.match(output, /export interface RootItemsItem/);
});

test("markdown table converts TSV and quoted CSV", () => {
  assert.equal(
    markdownTableFromData("Name\tScore\nAda\t10"),
    "| Name | Score |\n| --- | --- |\n| Ada | 10 |"
  );
  assert.match(markdownTableFromData('a,b\n"x|y",2'), /x\\\|y/);
});

test("number base conversion supports negative values and bases up to 36", () => {
  assert.equal(convertNumberBase("255", 10, 16), "FF");
  assert.equal(convertNumberBase("-1010", 2, 10), "-10");
  assert.equal(convertNumberBase("zz", 36, 10), "1295");
  assert.throws(() => convertNumberBase("2", 2, 10), /not a valid digit/);
  assert.throws(() => convertNumberBase("10", 1, 10), /between 2 and 36/);
});

test("PX and REM conversions round-trip", () => {
  assert.equal(pxToRem(24, 16), "1.5rem");
  assert.equal(remToPx(1.5, 16), "24px");
  assert.throws(() => pxToRem(10, 0), /greater than zero/);
});

test("timestamp conversions handle seconds, milliseconds and ISO dates", () => {
  assert.equal(
    unixTimestampToDetails("0").iso,
    "1970-01-01T00:00:00.000Z"
  );
  assert.equal(
    unixTimestampToDetails("1700000000000").iso,
    "2023-11-14T22:13:20.000Z"
  );
  assert.equal(
    unixTimestampToDetails("1700000000").unixMilliseconds,
    1700000000000
  );
  assert.equal(
    dateStringToDetails("2026-12-21T10:30:00Z").unixSeconds,
    1797849000
  );
  assert.throws(() => unixTimestampToDetails("abc"), /numeric/);
});

test("JSON validator reports valid and invalid input", () => {
  assert.match(validateJsonText('{"a":1}'), /Valid JSON/);
  assert.throws(() => validateJsonText("{bad"), /Invalid JSON/);
});

test("XML formatter indents nested elements and rejects mismatched tags", () => {
  assert.equal(
    formatXml("<root><item id='1'>Text</item><!-- note --><empty/></root>"),
    "<root>\n  <item id='1'>Text</item>\n  <!-- note -->\n  <empty/>\n</root>"
  );
  assert.throws(() => formatXml("<a><b></a>"), /Mismatched/);
});

test("CSS minifier strips comments and preserving strings", () => {
  assert.equal(
    minifyCss("/* note */\n.card { color: red; content: \"a  b\"; }"),
    '.card{color:red;content:"a  b"}'
  );
  assert.equal(minifyCss("a { width: calc(100% - 10px); }"), "a{width:calc(100% - 10px)}");
  assert.throws(() => minifyCss("a { color: red; /* open"), /unterminated/);
});

test("Prettier-backed formatters and minifiers work", async () => {
  assert.match(
    await formatHtml("<div><p>Hi</p><p>Bye</p></div>"),
    /<div>\n  <p>Hi<\/p>\n  <p>Bye<\/p>\n<\/div>/
  );
  assert.match(await formatCss("a{color:red}"), /a \{\n  color: red;\n\}/);
  assert.match(
    await formatJavaScript("const add=(a,b)=>a+b;"),
    /const add = \(a, b\) => a \+ b;/
  );
  assert.match(
    await minifyJavaScript("function add(a, b) { return a + b; }"),
    /^function add\([a-z],[a-z]\)\{return [a-z]\+[a-z]\}$/
  );
  assert.match(await formatSql("select id,name from users where id=1"), /SELECT\n  id,\n  name\nFROM\n  users\nWHERE\n  id = 1/);
  assert.equal(minifyJsonText('{ "a": 1 }'), '{"a":1}');
});

test("diffLines reports added, removed and unchanged rows", () => {
  const rows = diffLines("a\nb\nc", "a\nx\nc\nd");
  assert.deepEqual(summarizeDiff(rows), { added: 2, removed: 1, unchanged: 2 });
  assert.deepEqual(
    rows.map((row) => `${row.type}:${row.text}`),
    ["equal:a", "removed:b", "added:x", "equal:c", "added:d"]
  );
});

test("runRegex finds global matches, captures and rejects invalid patterns", () => {
  const result = runRegex("(\\w+)=(\\d+)", "i", "a=1 B=22");
  assert.equal(result.matches.length, 2);
  assert.equal(result.matches[0].value, "a=1");
  assert.deepEqual(result.matches[1].groups, ["B", "22"]);
  assert.throws(() => runRegex("(", "", "abc"), /Invalid regular expression/);
  const anchor = runRegex("^", "", "ab");
  assert.equal(anchor.matches.length, 1);
});

test("UUID generator returns valid v4 values", () => {
  const values = generateUuids(3, true);
  assert.equal(values.length, 3);
  for (const value of values) {
    assert.match(
      value,
      /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/
    );
  }
  assert.throws(() => generateUuids(0), /between 1 and 100/);
});

test("cron builder produces five-field expressions", () => {
  const options = {
    frequency: "weekdays" as const,
    hour: 9,
    minute: 30,
    weekday: 1,
    dayOfMonth: 1,
  };
  assert.equal(buildCronExpression(options), "30 9 * * 1-5");
  assert.match(describeCron(options), /Monday to Friday at 09:30/);
  assert.equal(
    buildCronExpression({ ...options, frequency: "every-5-minutes" }),
    "*/5 * * * *"
  );
  assert.throws(
    () => buildCronExpression({ ...options, hour: 24 }),
    /between 0 and 23/
  );
});
