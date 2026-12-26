import test from "node:test";
import assert from "node:assert/strict";
import {
  base58Decode,
  base58Encode,
  base64UrlDecode,
  base64UrlEncode,
  envToJson,
  hexDecodeText,
  hexEncodeText,
  htmlTableGenerator,
  htmlToJsx,
  htmlToText,
  iniToJson,
  jsonFlatten,
  jsonSchemaGenerator,
  jsonSortKeys,
  jsonToTable,
  jsonToToml,
  jsonTreeViewer,
  jsonUnflatten,
  jsonViewer,
  propertiesToJson,
  tomlToJson,
  utf8DecodeEscapes,
  utf8EncodeEscapes,
  yamlFormatter,
  yamlValidator,
} from "./developerPhase3";

test("JSON viewer and tree viewer format nested data", () => {
  const input = '{"name":"Asha","tags":["a","b"],"meta":{"ok":true}}';
  assert.match(jsonViewer(input), /"name": "Asha"/);
  const tree = jsonTreeViewer(input);
  assert.match(tree, /├─ name: "Asha"/);
  assert.match(tree, /└─ meta \{1\}/);
  assert.match(tree, /└─ ok: true/);
});

test("JSON key sorting, flattening and unflattening round-trip", () => {
  assert.equal(
    jsonSortKeys('{"b":1,"a":{"d":2,"c":3}}'),
    '{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}'
  );
  const flat = jsonFlatten('{"user":{"name":"Asha","roles":["admin","editor"]}}');
  assert.deepEqual(JSON.parse(flat), {
    "user.name": "Asha",
    "user.roles.0": "admin",
    "user.roles.1": "editor",
  });
  assert.deepEqual(JSON.parse(jsonUnflatten(flat)), {
    user: { name: "Asha", roles: ["admin", "editor"] },
  });
  assert.throws(() => jsonViewer("{bad"), /Invalid JSON/);
});

test("JSON to table and schema generator handle rows", () => {
  const table = jsonToTable('[{"name":"Asha","score":9},{"name":"Dev","score":7}]');
  assert.equal(table, "| name | score |\n| --- | --- |\n| Asha | 9 |\n| Dev | 7 |");
  const schema = JSON.parse(jsonSchemaGenerator('{"id":1,"tags":["a"]}')) as {
    type: string;
    required: string[];
    properties: Record<string, { type: string }>;
  };
  assert.equal(schema.type, "object");
  assert.deepEqual(schema.required, ["id", "tags"]);
  assert.equal(schema.properties.id.type, "integer");
  assert.equal(schema.properties.tags.type, "array");
});

test("JSON and TOML convert in both directions", () => {
  const toml = jsonToToml('{"title":"Config","server":{"port":8080,"enabled":true},"tags":["a","b"]}');
  assert.match(toml, /title = "Config"/);
  assert.match(toml, /\[server\]/);
  assert.match(toml, /port = 8080/);
  assert.match(toml, /tags = \["a", "b"\]/);
  const parsed = JSON.parse(tomlToJson(toml)) as {
    title: string;
    server: { port: number; enabled: boolean };
    tags: string[];
  };
  assert.deepEqual(parsed, { title: "Config", server: { port: 8080, enabled: true }, tags: ["a", "b"] });
  const arrayToml = '[[products]]\nname = "Hammer"\n[[products]]\nname = "Nails"';
  assert.deepEqual(JSON.parse(tomlToJson(arrayToml)), {
    products: [{ name: "Hammer" }, { name: "Nails" }],
  });
});

test("INI, ENV and properties parsers build JSON objects", () => {
  assert.deepEqual(JSON.parse(iniToJson("[db]\nhost = localhost\nport = 5432")), {
    db: { host: "localhost", port: "5432" },
  });
  assert.deepEqual(JSON.parse(envToJson("export API_URL=https://example.com\nDEBUG=true\n# comment")), {
    API_URL: "https://example.com",
    DEBUG: "true",
  });
  assert.deepEqual(JSON.parse(propertiesToJson("app.name = tooldrop\napp.port:8080")), {
    "app.name": "tooldrop",
    "app.port": "8080",
  });
});

test("YAML validator and formatter report errors and clean output", () => {
  assert.match(yamlValidator("name: Asha\nitems:\n  - one"), /Valid YAML/);
  assert.throws(() => yamlValidator("name: [unclosed"), /Invalid YAML/);
  assert.equal(yamlFormatter("name:   Asha\nitems: [1,2]"), "name: Asha\nitems:\n  - 1\n  - 2\n");
});

test("HTML helpers convert to text, JSX and tables", () => {
  assert.equal(htmlToText("<h1>Title</h1><p>Hello <b>world</b> &amp; friends</p>"), "Title\nHello world & friends");
  const jsx = htmlToJsx('<div class="card" style="font-size: 12px; color: red"><label for="x">Hi</label><br></div>');
  assert.match(jsx, /className="card"/);
  assert.match(jsx, /style=\{\{ fontSize: "12px", color: "red" \}\}/);
  assert.match(jsx, /htmlFor="x"/);
  assert.match(jsx, /<br \/>/);
  assert.equal(
    htmlTableGenerator("name,score\nAsha,9\nDev,7"),
    '<table>\n  <thead>\n    <tr><th>name</th><th>score</th></tr>\n  </thead>\n  <tbody>\n      <tr><td>Asha</td><td>9</td></tr>\n      <tr><td>Dev</td><td>7</td></tr>\n  </tbody>\n</table>'
  );
});

test("encoders round-trip UTF-8 text", () => {
  const text = "café ✓";
  assert.equal(base64UrlDecode(base64UrlEncode(text)), text);
  assert.equal(base64UrlEncode("?ab"), "P2Fi");
  assert.equal(base58Decode(base58Encode(text)), text);
  assert.equal(base58Encode("hello"), "Cn8eVZg");
  assert.equal(hexDecodeText(hexEncodeText(text)), text);
  assert.equal(utf8DecodeEscapes(utf8EncodeEscapes(text)), text);
  assert.throws(() => base58Decode("0OIl"), /not a Base58/);
  assert.throws(() => base64UrlDecode("a+b/"), /can only contain/);
});

test("SQL minifier and GraphQL formatter tidy code", async () => {
  const { sqlMinifier, graphqlFormatter, binaryToDecimal, decimalToBinary } = await import("./developerPhase3");
  assert.equal(
    sqlMinifier("select  id, name\nfrom users -- list users\nwhere id = 1 and name = 'a  b'"),
    "SELECT id,name FROM users WHERE id=1 AND name='a  b'"
  );
  const gql = graphqlFormatter("query { user(id: 1) { name email } }");
  assert.match(gql, /query \{/);
  assert.match(gql, /\n  user\(id: 1\) \{/);
  assert.match(gql, /\n    name/);
  assert.equal(binaryToDecimal("1010 11111111"), "10\n255");
  assert.equal(decimalToBinary("10 255"), "1010\n11111111");
  assert.throws(() => binaryToDecimal("102"), /not a binary/);
});
