import test from "node:test";
import assert from "node:assert/strict";
import {
  csvChartPoints,
  csvColumnExtractor,
  csvDeduplicator,
  csvDiff,
  csvFilter,
  csvMerge,
  csvSorter,
  csvStatistics,
  csvToHtml,
  csvToMarkdown,
  csvToSql,
  csvToTsv,
  csvToXml,
  csvTransposer,
  csvValidator,
  formatCsv,
  formatCsvValidation,
  formatStatisticsReport,
  formatXmlValidation,
  generateChartSvg,
  htmlTableToCsv,
  markdownToCsv,
  parseDelimited,
  serializeDelimited,
  tsvToCsv,
  tsvToJson,
  xmlToCsv,
  xmlToYaml,
  xmlValidator,
  yamlToXml,
} from "./dataPhase1";

const CSV = "name,city,score\nAda,London,98\nLinus,New York,91\nGrace,Arlington,95";

test("delimited parser and serializer handle quotes, commas and newlines", () => {
  const rows = parseDelimited('name,note\n"Ada, Lovelace","said ""hi"""\n');
  assert.deepEqual(rows, [
    ["name", "note"],
    ["Ada, Lovelace", 'said "hi"'],
  ]);
  const csv = serializeDelimited(rows);
  assert.equal(csv, 'name,note\n"Ada, Lovelace","said ""hi"""');
  assert.throws(() => parseDelimited('name\n"open'), /Unclosed quote/);
  assert.deepEqual(parseDelimited(""), []);
});

test("csv formatter normalizes delimiters, quoting and line endings", () => {
  const input = 'name; city ;note\nAda ;London;"a;b"\n\n';
  const out = formatCsv(input, {
    inputDelimiter: ";",
    outputDelimiter: ",",
    trimCells: true,
    quoteAll: true,
    lineEnding: "\r\n",
  });
  assert.equal(out, '"name","city","note"\r\n"Ada","London","a;b"');
});

test("csv to tsv and tsv to csv round trip quoted values", () => {
  assert.equal(csvToTsv(CSV), "name\tcity\tscore\nAda\tLondon\t98\nLinus\tNew York\t91\nGrace\tArlington\t95");
  const tsv = 'name\tnote\nAda\t"tab\there"\n';
  assert.equal(tsvToCsv(tsv), 'name,note\nAda,tab\there');
});

test("csv to sql infers integer, real and text columns", () => {
  const csv = "id,name,price\n1,Notebook,4.5\n2,Backpack,29.99";
  const result = csvToSql(csv, "products");
  assert.deepEqual(result.columns, [
    { name: "id", type: "INTEGER" },
    { name: "name", type: "TEXT" },
    { name: "price", type: "REAL" },
  ]);
  assert.match(result.sql, /CREATE TABLE "products"/);
  assert.match(result.sql, /"id" INTEGER/);
  assert.match(result.sql, /INSERT INTO "products" \("id", "name", "price"\) VALUES/);
  assert.match(result.sql, /\(1, 'Notebook', 4\.5\)/);
  assert.equal(result.rowCount, 2);
  assert.throws(() => csvToSql(csv, "bad name!"), /Table name/);
  const noCreate = csvToSql("a\n\n", "t", { includeCreate: false });
  assert.match(noCreate.sql, /NULL/);
});

test("csv and xml convert in both directions with escaping", () => {
  const xml = csvToXml('name,note\nAda,"a < b & c"', "people", "person");
  assert.match(xml, /<people>/);
  assert.match(xml, /<note>a &lt; b &amp; c<\/note>/);
  const back = xmlToCsv(`<people><person><name>Ada</name><note>x</note></person><person><name>Linus</name><note>y</note></person></people>`);
  assert.equal(back, "name,note\nAda,x\nLinus,y");
  assert.equal(
    xmlToCsv("<person><name>Ada</name><city>London</city></person>"),
    "name,city\nAda,London"
  );
  assert.throws(() => xmlToCsv("<root></root>"), /no child elements/i);
});

test("csv to markdown and markdown to csv handle pipes and breaks", () => {
  const md = csvToMarkdown('name,note\nAda,"a|b"');
  assert.equal(md, "| name | note |\n| --- | --- |\n| Ada | a\\|b |");
  const table = "| name | note |\n| :--- | ---: |\n| Ada | a\\|b |\n| Linus | x<br>y |";
  assert.equal(markdownToCsv(table), 'name,note\nAda,a|b\nLinus,"x\ny"');
  assert.throws(() => markdownToCsv("no table"), /No Markdown table/);
});

test("csv to html escapes cells and html table to csv extracts rows", () => {
  const html = csvToHtml('name,note\nAda,"<b>hi</b>"');
  assert.match(html, /<thead>/);
  assert.match(html, /&lt;b&gt;hi&lt;\/b&gt;/);
  const sample = `<table><tr><th>Name</th><th>Note</th></tr><tr><td>Ada &amp; Co</td><td>a<br>b</td></tr></table>`;
  assert.equal(htmlTableToCsv(sample), 'Name,Note\nAda & Co,"a\nb"');
  assert.throws(() => htmlTableToCsv("<div>none</div>"), /No <table>/);
});

test("csv column extractor selects columns by name and index", () => {
  const result = csvColumnExtractor(CSV, "city,1");
  assert.deepEqual(result.columns, ["city", "name"]);
  assert.equal(result.csv, "city,name\nLondon,Ada\nNew York,Linus\nArlington,Grace");
  assert.equal(csvColumnExtractor(CSV, "").columns.length, 3);
  assert.throws(() => csvColumnExtractor(CSV, "missing"), /not found/);
  assert.throws(() => csvColumnExtractor(CSV, "9"), /out of range/);
});

test("csv sorter sorts numerically, textually and in both directions", () => {
  const csv = "name,score\nAda,9\nLinus,100\nGrace,20";
  assert.equal(
    csvSorter(csv, { column: "score", direction: "asc", mode: "number" }),
    "name,score\nAda,9\nGrace,20\nLinus,100"
  );
  assert.equal(
    csvSorter(csv, { column: "score", direction: "desc", mode: "auto" }),
    "name,score\nLinus,100\nGrace,20\nAda,9"
  );
  assert.equal(
    csvSorter(csv, { column: "name", direction: "asc", mode: "text" }).split("\n")[1],
    "Ada,9"
  );
  assert.throws(
    () => csvSorter("a,b\nx,nope\ny,1", { column: "b", mode: "number" }),
    /not a number/
  );
});

test("csv filter supports text and numeric conditions", () => {
  const csv = "name,dept,salary\nAda,Engineering,120000\nLinus,Engineering,130000\nGrace,Research,115000";
  const equals = csvFilter(csv, { column: "dept", operator: "equals", value: "engineering" });
  assert.equal(equals.matched, 2);
  const gt = csvFilter(csv, { column: "salary", operator: "gt", value: "119000" });
  assert.equal(gt.matched, 2);
  const empty = csvFilter(csv, { column: "name", operator: "is-empty", value: "" });
  assert.equal(empty.matched, 0);
  assert.throws(
    () => csvFilter(csv, { column: "salary", operator: "gt", value: "abc" }),
    /numeric value/
  );
});

test("csv deduplicator removes duplicates by full row or key column", () => {
  const csv = "name,email\nAda,ada@example.com\nLinus,linus@example.com\nAda,ada@example.com\nADA,ADA@example.com";
  const all = csvDeduplicator(csv);
  assert.equal(all.kept, 2);
  assert.equal(all.removed, 2);
  const key = csvDeduplicator(csv, "email");
  assert.equal(key.kept, 2);
  const sensitive = csvDeduplicator(csv, "email", { caseSensitive: true });
  assert.equal(sensitive.kept, 3);
});

test("csv transposer swaps rows and columns", () => {
  const out = csvTransposer("name,score\nAda,98\nLinus,91");
  assert.equal(out, "name,Ada,Linus\nscore,98,91");
  assert.equal(csvTransposer(""), "");
});

test("csv statistics calculates population summary per numeric column", () => {
  const csv = "name,score,salary\nAda,90,100\nLinus,100,200\nGrace,,300";
  const stats = csvStatistics(csv);
  assert.equal(stats.length, 2);
  assert.equal(stats[0].column, "score");
  assert.equal(stats[0].numericCount, 2);
  assert.equal(stats[0].emptyCount, 1);
  assert.equal(stats[0].mean, 95);
  assert.equal(stats[0].median, 95);
  const salary = stats[1];
  assert.equal(salary.mean, 200);
  assert.equal(salary.median, 200);
  assert.ok(Math.abs(salary.stdDev - Math.sqrt(6666.666666666667)) < 0.001);
  assert.match(formatStatisticsReport(stats), /score/);
  assert.equal(formatStatisticsReport([]), "No numeric columns found.");
});

test("csv chart points and svg generator render bars and lines", () => {
  const csv = "month,revenue\nJan,10\nFeb,20\nMar,15";
  const points = csvChartPoints(csv, "month", "revenue");
  assert.deepEqual(points, [
    { label: "Jan", value: 10 },
    { label: "Feb", value: 20 },
    { label: "Mar", value: 15 },
  ]);
  const bar = generateChartSvg(points, { type: "bar", title: "Revenue" });
  assert.match(bar, /<svg/);
  assert.match(bar, /<rect/);
  assert.match(bar, /Revenue/);
  const line = generateChartSvg(points, { type: "line" });
  assert.match(line, /<path/);
  assert.match(line, /<circle/);
  assert.throws(() => csvChartPoints("m,v\nJan,abc", "m", "v"), /not numeric/);
});

test("csv validator reports errors and warnings", () => {
  const valid = csvValidator("name,score\nAda,98\nLinus,91");
  assert.equal(valid.valid, true);
  assert.equal(valid.rowCount, 2);
  assert.match(formatCsvValidation(valid), /VALID CSV/);
  const duplicate = csvValidator("name,name\nAda,98\nAda,98,extra");
  assert.equal(duplicate.valid, false);
  assert.ok(duplicate.errors.some((e) => /Duplicate header/.test(e)));
  assert.ok(duplicate.warnings.length >= 1);
  const broken = csvValidator('name\n"open');
  assert.equal(broken.valid, false);
  assert.match(broken.errors[0], /Unclosed quote/);
  assert.equal(csvValidator("").valid, false);
});

test("tsv to json keeps values as strings", () => {
  const json = JSON.parse(tsvToJson("name\tage\nAda\t36\nLinus\t"));
  assert.deepEqual(json, [
    { name: "Ada", age: "36" },
    { name: "Linus", age: "" },
  ]);
  assert.throws(() => tsvToJson("name\tname\nAda\tx"), /Duplicate/);
});

test("xml to yaml and yaml to xml preserve structure and attributes", () => {
  const yaml = xmlToYaml('<users count="2"><user id="1"><name>Ada</name></user><user id="2"><name>Linus</name></user></users>');
  assert.match(yaml, /users:/);
  assert.match(yaml, /"@count": "2"/);
  assert.match(yaml, /name: Ada/);
  const xml = yamlToXml("users:\n  - name: Ada\n    city: London\n  - name: Linus\n    city: New York", "people", "person");
  assert.match(xml, /<users>/);
  assert.match(xml, /<person>/);
  assert.match(xml, /<name>Ada<\/name>/);
  const attrs = yamlToXml("person:\n  \"@id\": '7'\n  name: Ada");
  assert.match(attrs, /<person id="7">/);
  assert.throws(() => yamlToXml("a: [unclosed"), /Invalid YAML/);
});

test("xml validator reports well-formed and malformed documents", () => {
  const ok = xmlValidator('<catalog><book title="A"><title>One</title></book></catalog>');
  assert.equal(ok.valid, true);
  assert.equal(ok.rootName, "catalog");
  assert.equal(ok.elementCount, 3);
  assert.equal(ok.maxDepth, 3);
  assert.match(formatXmlValidation(ok), /WELL-FORMED XML/);
  const bad = xmlValidator("<catalog><book></catalog>");
  assert.equal(bad.valid, false);
  assert.match(bad.error ?? "", /Mismatched closing tag/);
  assert.match(formatXmlValidation(bad), /MALFORMED XML/);
  const unclosed = xmlValidator("<a><b></a>");
  assert.equal(unclosed.valid, false);
});

test("csv diff checker compares headers, cells, extra and missing rows", () => {
  const same = csvDiff("a,b\n1,2", "a,b\n1,2");
  assert.equal(same.identical, true);
  assert.equal(same.differenceCount, 0);
  const changed = csvDiff("name,score\nAda,98\nLinus,91", "name,score\nAda,99\nGrace,95");
  assert.equal(changed.identical, false);
  assert.ok(changed.differenceCount >= 3);
  assert.match(changed.report, /Row 2, score: "98" → "99"/);
  assert.throws(() => csvDiff("", "a\n1"), /at least one row/);
});

test("csv merge unions headers and fills missing cells", () => {
  const merged = csvMerge("name,city\nAda,London", "name,score,email\nGrace,95,grace@example.com");
  assert.deepEqual(merged.columns, ["name", "city", "score", "email"]);
  assert.equal(merged.rowsA, 1);
  assert.equal(merged.rowsB, 1);
  assert.equal(merged.total, 2);
  assert.equal(merged.csv, "name,city,score,email\nAda,London,,\nGrace,,95,grace@example.com");
});
