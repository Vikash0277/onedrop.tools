import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGitignore,
  chmodToStrings,
  curlToFetch,
  decodeHtmlEntities,
  diffJsonStrings,
  encodeHtmlEntities,
  escapeJsonString,
  evaluateJsonPath,
  explainCronExpression,
  generateUlid,
  jsonToXml,
  minifyHtml,
  octalToChmod,
  optimizeSvg,
  parseQueryString,
  parseUrlDetails,
  parseUserAgent,
  unescapeJsonString,
  xmlToJson,
} from "./developerPhase2";
import {
  buildMeshGradientCss,
  buildPlaceholderSvg,
  buildSvgPattern,
  generateColorShades,
} from "./designPhase2";

test("jsonToXml and xmlToJson convert structured objects", () => {
  const xml = jsonToXml('{"user":{"name":"Ada","active":true}}');
  assert.match(xml, /<user>/);
  assert.match(xml, /<name>Ada<\/name>/);

  const json = JSON.parse(xmlToJson('<user id="1"><name>Ada</name><active>true</active></user>'));
  assert.equal(json.user["@id"], "1");
  assert.equal(json.user.name, "Ada");
  assert.equal(json.user.active, true);
});

test("diffJsonStrings and evaluateJsonPath work", () => {
  const diff = diffJsonStrings('{"a":1,"b":2}', '{"a":1,"b":3,"c":4}');
  assert.equal(diff.length, 2);
  assert.equal(diff[0].kind, "changed");
  assert.equal(diff[1].kind, "added");

  const data = '{"store":{"book":[{"author":"Nigel"},{"author":"Evelyn"}]}}';
  assert.deepEqual(evaluateJsonPath(data, "$.store.book[*].author"), ["Nigel", "Evelyn"]);
  assert.deepEqual(evaluateJsonPath(data, "$..author"), ["Nigel", "Evelyn"]);
});

test("HTML minifier, entities, ULID and cron explainer", () => {
  assert.equal(minifyHtml("<div>  <!-- comment -->  <p>Hello</p>  </div>"), "<div><p>Hello</p></div>");
  const encoded = encodeHtmlEntities('<a href="x">&');
  assert.equal(decodeHtmlEntities(encoded), '<a href="x">&');

  const ulid = generateUlid(1700000000000, new Uint8Array(16).fill(1));
  assert.equal(ulid.length, 26);
  assert.match(ulid, /^[0-9A-HJKMNP-TV-Z]{26}$/);

  const cron = explainCronExpression("*/15 * * * 1");
  assert.equal(cron.fields.length, 5);
  assert.match(cron.summary, /Every 15 minutes/);
});

test("User-Agent parser, chmod, gitignore and cURL to fetch", () => {
  const ua = parseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36");
  assert.equal(ua.os, "Windows 10/11");
  assert.equal(ua.deviceType, "Desktop");
  assert.match(ua.browser, /Chrome 131/);

  const matrix = octalToChmod("755");
  assert.deepEqual(chmodToStrings(matrix), {
    octal: "755",
    symbolic: "rwxr-xr-x",
    command: "chmod 755 file",
  });

  const gi = buildGitignore(["node", "nextjs"]);
  assert.match(gi, /node_modules\//);
  assert.match(gi, /\.next\//);

  const fetchCode = curlToFetch('curl -X POST -H "Content-Type: application/json" -d \'{"ok":true}\' https://api.example.com/items');
  assert.match(fetchCode, /method: "POST"/);
  assert.match(fetchCode, /https:\/\/api\.example\.com\/items/);
});

test("Query string, URL parser, JSON escape and SVG optimizer", () => {
  assert.deepEqual(parseQueryString("https://example.com/?a=1&b=two"), [
    { key: "a", value: "1" },
    { key: "b", value: "two" },
  ]);

  const parsed = parseUrlDetails("https://example.com:8443/docs?page=2#intro");
  assert.equal(parsed.hostname, "example.com");
  assert.equal(parsed.port, "8443");
  assert.equal(parsed.hash, "#intro");

  const escaped = escapeJsonString('line1\n"quoted"');
  assert.equal(escaped, 'line1\\n\\"quoted\\"');
  assert.equal(unescapeJsonString(escaped), 'line1\n"quoted"');

  const svg = optimizeSvg('<?xml version="1.0"?><!-- note --><svg viewBox="0 0 24 24">  <path id="x" d="M 1.12345 2.12345" />  </svg>');
  assert.ok(svg.afterBytes < svg.beforeBytes);
  assert.doesNotMatch(svg.output, /id="x"/);
});

test("Design phase 2 helpers generate shades, mesh CSS, placeholders and patterns", () => {
  const shades = generateColorShades("#16a34a", 9);
  assert.equal(shades.length, 9);
  assert.match(shades[0].hex, /^#[0-9a-f]{6}$/i);

  const mesh = buildMeshGradientCss("#0f172a", [{ x: 20, y: 30, color: "#22c55e", spread: 50 }]);
  assert.match(mesh, /radial-gradient\(at 20% 30%/);

  const placeholder = buildPlaceholderSvg({
    width: 600,
    height: 400,
    bgColor: "#e2e8f0",
    textColor: "#0f172a",
  });
  assert.match(placeholder, /600 × 400/);

  const pattern = buildSvgPattern({
    kind: "dots",
    size: 24,
    strokeWidth: 2,
    fgColor: "#16a34a",
    bgColor: "#ffffff",
    opacity: 0.4,
  });
  assert.match(pattern.svg, /<circle/);
  assert.match(pattern.cssBackground, /data:image\/svg\+xml/);
});
