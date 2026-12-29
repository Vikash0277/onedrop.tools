import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import {
  csvSplit,
  csvToYaml,
  curlToPython,
  decimalToHex,
  epochToDates,
  fakeAddressIndia,
  fakeName,
  filterHtmlColors,
  filterHttpHeaders,
  generateDateFormats,
  hexToDecimal,
  htmlToJson,
  jsonToGo,
  jsonToHtml,
  jsonToJavaClass,
  jsonToKotlinClass,
  jsonToPythonClass,
  octalToDecimal,
} from "./phase26";
import {
  calculateBrokerage,
  filterMimeTypes,
  formatBrokerage,
  generateKsuid,
  generateMockData,
  generateNanoId,
  generateNginxConfig,
  jsonToExcelRows,
  jsonToSql,
  jsonToTsv,
  parseCsvObjects,
  REGEX_CHEAT_SHEET,
  sha256Bytes,
  signJwt,
  sqlToCsv,
  sqlToJson,
  sqlToRows,
  svgToCssBackground,
  svgToJsx,
  textCompare,
  xpathTester,
  yamlToCsv,
} from "./phase27";
import {
  budgetPlanner,
  cashFlow,
  commissionCalculator,
  creditCardInterest,
  debtPayoff,
  dividendYield,
  emergencyFund,
  expenseTrackerReport,
  fireCalculator,
  formatBudget,
  formatFire,
  generateBingoCard,
  grossMargin,
  hasMoves,
  homeLoanTaxBenefit,
  irr,
  loanEligibility,
  moveBoard,
  netWorth,
  npv,
  parseNumberList,
  parseXirrInput,
  retirementCalculator,
  roi,
  salesTax,
  savingsGoal,
  slideRow,
  spawnTile,
  stockAverage,
  xirr,
} from "./phase28";
import {
  checkPaletteColourBlindness,
  formatCrossword,
  formatSudokuBoard,
  generateBabyNames,
  generateBlobPath,
  generateBusinessNames,
  generateColorTints,
  generateCrossword,
  generateCssPattern,
  generateDeviceFrame,
  generateHashtags,
  generateLottery,
  generateSudoku,
  generateUsernames,
  generateWordSearch,
  parseSudoku,
  randomColor,
  randomFunPassword,
  randomJoke,
  randomQuote,
  randomTruthOrDare,
  solveSudoku,
  ticTacToeWinner,
} from "./phase29";
import { bytesToBase64, rowsToHtml, rowsToXlsxBytes, rowsToXml, xmlToRows, xlsxBytesToRows } from "./xlsx";

const sha256Hex = (input: Uint8Array) => Buffer.from(input).toString("hex");

test("phase 26 text and code conversion helpers", () => {
  assert.match(csvToYaml("name,city\nAsha,Pune\nRohan,Delhi"), /name: Asha/);
  assert.match(csvToYaml("name,city\nAsha,Pune\nRohan,Delhi"), /- name: Rohan/);
  const parts = csvSplit("name,score\nAsha,92\nRohan,85\nMeera,78", 2);
  assert.match(parts, /Part 1 \(2 rows\)/);
  assert.match(parts, /Part 2 \(1 rows\)/);
  assert.ok(parts.split("name,score").length === 3);

  const py = curlToPython("curl -X POST 'https://api.example.com/items' -H 'Content-Type: application/json' -d '{\"name\":\"demo\"}'");
  assert.match(py, /requests\.post\(/);
  assert.match(py, /json=json_body/);
  assert.match(py, /Content-Type/);
  assert.throws(() => curlToPython("wget example.com"), /curl/);

  assert.match(generateDateFormats("0"), /1970-01-01/);
  assert.match(epochToDates("1700000000"), /2023-11-14/);
  assert.throws(() => epochToDates("not-a-number"), /Unix timestamp/);
  assert.equal(decimalToHex("255"), "0xFF");
  assert.equal(decimalToHex("255"), "0xFF");
  assert.equal(hexToDecimal("0xFF"), "255");
  assert.equal(octalToDecimal("755"), "493");
  assert.throws(() => octalToDecimal("89"), /octal/i);

  assert.deepEqual(JSON.parse(htmlToJson("<table><tr><th>Name</th></tr><tr><td>Asha</td></tr></table>")), [{ Name: "Asha" }]);
  assert.deepEqual(JSON.parse(htmlToJson("<ul><li>One</li><li>Two</li></ul>")), { items: ["One", "Two"] });
  assert.deepEqual(JSON.parse(htmlToJson("<h1>Title</h1>")), { headings: [{ level: 1, text: "Title" }] });

  const sample = JSON.stringify({ id: 1, name: "Asha", tags: ["admin"], address: { city: "Pune" } });
  assert.match(jsonToGo(sample), /type Root struct/);
  assert.match(jsonToGo(sample), /Address struct/);
  assert.match(jsonToJavaClass(sample), /public class Root/);
  assert.match(jsonToKotlinClass(sample), /data class Root/);
  assert.match(jsonToPythonClass(sample), /@dataclass/);
  assert.match(jsonToPythonClass(sample), /class Address:/);
  assert.match(jsonToHtml('[{"name":"Asha","city":"Pune"}]'), /<th>name<\/th>|<td>Asha<\/td>/);

  assert.match(fakeName(() => 0.1), /^[A-Z][a-z]+ [A-Z][a-z]+$/);
  assert.match(fakeAddressIndia(() => 0.2), /Phone: \+91 9/);
  assert.equal(filterHttpHeaders("cache")[0].name, "Cache-Control");
  assert.ok(filterHtmlColors("blue").some((c) => c.name === "blue"));
  assert.equal(filterHtmlColors("#00ff").some((c) => c.hex === "00FFFF"), true);
});

test("phase 27 crypto, identifiers and conversions", () => {
  assert.equal(sha256Hex(sha256Bytes(new TextEncoder().encode("abc"))), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");

  const token = signJwt('{"sub":"user_123"}', "secret", '{"alg":"HS256","typ":"JWT"}');
  const [header, payload, signature] = token.split(".");
  assert.equal(Buffer.from(header, "base64url").toString(), '{"alg":"HS256","typ":"JWT"}');
  assert.equal(Buffer.from(payload, "base64url").toString(), '{"sub":"user_123"}');
  const expected = createHmac("sha256", "secret").update(`${header}.${payload}`).digest("base64url");
  assert.equal(signature, expected);
  assert.throws(() => signJwt('{"a":1}', "secret", '{"alg":"HS512"}'), /HS256/);
  assert.throws(() => signJwt("[]", "secret"), /object/);

  const ksuid = generateKsuid(1700000000, new Uint8Array(16).fill(1));
  assert.equal(ksuid.length, 27);
  assert.match(ksuid, /^[0-9A-Za-z]{27}$/);
  const nano = generateNanoId(24);
  assert.equal(nano.length, 24);
  assert.throws(() => generateNanoId(0), /length/);
  assert.throws(() => generateNanoId(10, "aa"), /unique/);

  const json = '[{"id":1,"name":"Asha","active":true},{"id":2,"name":"Rohan","active":false}]';
  assert.match(jsonToTsv(json), /^id\tname\tactive\n/);
  const sql = jsonToSql(json, "users");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS "users"/);
  assert.match(sql, /INSERT INTO "users"/);
  assert.equal(jsonToExcelRows(json).length, 3);
  assert.deepEqual(parseCsvObjects("id,name\n1,Asha\n2,Rohan"), [{ id: "1", name: "Asha" }, { id: "2", name: "Rohan" }]);
  assert.match(yamlToCsv("- name: Asha\n  city: Pune\n- name: Rohan\n  city: Delhi"), /name,city/);

  const parsedSql = sqlToRows("INSERT INTO users (id, name) VALUES (1, 'Asha'), (2, 'O''Brien');");
  assert.deepEqual(parsedSql, [["id", "name"], ["1", "Asha"], ["2", "O'Brien"]]);
  assert.match(sqlToCsv("INSERT INTO users (id, name) VALUES (1, 'Asha');"), /id,name/);
  assert.deepEqual(JSON.parse(sqlToJson("INSERT INTO users (id, name) VALUES (1, 'Asha');")), [{ id: "1", name: "Asha" }]);

  const css = svgToCssBackground('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle fill="#22c55e"/></svg>');
  assert.match(css, /background-image: url\("data:image\/svg\+xml,/);
  assert.match(css, /%2322c55e/);
  assert.match(svgToJsx('<svg viewBox="0 0 24 24" class="icon" stroke-width="2" style="stroke-width: 2px"><circle /></svg>'), /className="icon"/);
  assert.match(svgToJsx('<svg class="icon" stroke-width="2" style="stroke-width: 2px"><circle /></svg>'), /strokeWidth="2"/);
  assert.match(svgToJsx('<svg class="icon" style="stroke-width: 2px"><circle /></svg>'), /style=\{\{/);

  const diff = textCompare("one\ntwo\nthree", "one\nTWO\nthree");
  assert.match(diff, /- two/);
  assert.match(diff, /\+ TWO/);
  assert.throws(() => textCompare("", ""), /compare/);

  const xml = '<books><book id="1"><title>Dune</title></book><book id="2"><title>Foundation</title></book></books>';
  assert.match(xpathTester(xml, "//book[@id='1']"), /<title>Dune<\/title>/);
  assert.match(xpathTester(xml, "/books/book"), /Matched 2 nodes/);
  assert.match(xpathTester(xml, "//title"), /Foundation/);
  assert.match(xpathTester(xml, "//missing"), /No nodes matched/);

  assert.equal(JSON.parse(generateMockData({ rows: 2, format: "json", seed: 42 })).length, 2);
  assert.equal(generateMockData({ rows: 2, format: "csv", seed: 42 }), generateMockData({ rows: 2, format: "csv", seed: 42 }));
  assert.match(generateMockData({ rows: 1, format: "sql", seed: 1 }), /CREATE TABLE mock_users/);
  assert.throws(() => generateMockData({ rows: 0, format: "json" }), /between 1 and 500/);

  const nginx = generateNginxConfig({ domain: "example.com", root: "/var/www/site", proxyTarget: "", port: "80", ssl: false, spa: true });
  assert.match(nginx, /listen 80;/);
  assert.match(nginx, /try_files \$uri \$uri\/ \/index.html;/);
  assert.throws(() => generateNginxConfig({ domain: "bad domain", root: "/var/www", proxyTarget: "", port: "80", ssl: false, spa: true }), /domain/);
  assert.ok(filterMimeTypes("json").some((m) => m.type === "application/json"));
  assert.ok(REGEX_CHEAT_SHEET.some((r) => r.token === "\\d"));

  const brokerage = calculateBrokerage({ buyPrice: 100, sellPrice: 110, quantity: 50, segment: "delivery", exchange: "NSE" });
  assert.ok(brokerage.netProfit > 0);
  assert.ok(brokerage.netProfit < brokerage.grossProfit);
  assert.match(formatBrokerage({ buyPrice: 100, sellPrice: 110, quantity: 50, segment: "intraday", exchange: "BSE" }), /Net P&L/);
});

test("xlsx engine writes and reads valid workbooks and XML", () => {
  const rows = [["name", "score", "code"], ["Asha", "92", "00123"], ["Rohan", "85.5", "AB-9"]];
  const bytes = rowsToXlsxBytes(rows, "Scores");
  assert.ok(bytes.length > 100);
  const back = xlsxBytesToRows(bytes);
  assert.deepEqual(back, rows);
  assert.throws(() => xlsxBytesToRows(new Uint8Array([1, 2, 3])), /XLSX/);
  assert.throws(() => rowsToXlsxBytes([]), /at least one row/);

  assert.match(rowsToHtml(rows), /<th>name<\/th>/);
  assert.match(rowsToHtml(rows), /<td>Asha<\/td>/);
  const xml = rowsToXml(rows);
  assert.match(xml, /<name>Asha<\/name>/);
  assert.deepEqual(xmlToRows(xml), rows);
  assert.equal(typeof bytesToBase64(bytes), "string");
});

test("phase 28 finance calculators and game helpers", () => {
  const budget = budgetPlanner({ income: 80000, housing: 20000, food: 10000, transport: 5000, utilities: 5000, savings: 20000, other: 10000 });
  assert.equal(budget.remaining, 10000);
  assert.ok(budget.savingsRate > 0.3);
  assert.match(formatBudget({ income: 80000, housing: 20000, food: 10000, transport: 5000, utilities: 5000, savings: 20000, other: 10000 }), /Savings rate/);
  assert.throws(() => budgetPlanner({ income: 0, housing: 0, food: 0, transport: 0, utilities: 0, savings: 0, other: 0 }), /income/);

  assert.deepEqual(cashFlow({ salary: 50000, otherIncome: 0, fixedExpenses: 20000, variableExpenses: 10000, debtPayments: 5000 }), { inflow: 50000, outflow: 35000, net: 15000, annualNet: 180000 });
  assert.deepEqual(commissionCalculator(100000, 5, 20000), { commission: 5000, total: 25000 });
  const cc = creditCardInterest(50000, 36, 5000);
  assert.ok(cc.months > 0 && cc.totalInterest > 0);
  assert.ok(debtPayoff(100000, 12, 5000, 1000).months < debtPayoff(100000, 12, 5000).months);
  assert.ok(dividendYield(10, 200, 100).yieldPercent === 5);
  assert.deepEqual(emergencyFund(30000, 6, 50000), { target: 180000, gap: 130000, progress: 50000 / 180000 });
  assert.match(expenseTrackerReport("Food, 200, Meals\nTravel, 300, Transport"), /Total: ₹500/);
  assert.match(expenseTrackerReport("Free, 0, Other"), /0\.0%/);

  const fire = fireCalculator(600000, 4, 0, 600000, 8);
  assert.equal(fire.fireNumber, 15000000);
  assert.ok(fire.years !== null && fire.years > 0);
  assert.match(formatFire([600000, 4, 0, 600000, 8]), /FIRE number/);
  assert.equal(grossMargin(1000, 600).marginPercent, 40);
  assert.ok(homeLoanTaxBenefit(4000000, 8.5, 20, 30).taxSaved > 0);

  assert.deepEqual(parseNumberList("1, 2 3"), [1, 2, 3]);
  assert.ok(Math.abs(npv(10, [-100, 110]) - 0) < 1e-9);
  assert.ok(Math.abs(irr([-1000, 600, 600]) - 13.06) < 0.1);
  assert.ok(Math.abs(xirr(parseXirrInput("2020-01-01, -1000\n2021-01-01, 1100")) - 10) < 0.5);
  assert.throws(() => irr([100, 200]), /negative/);
  assert.throws(() => parseXirrInput("bad"), /two lines/);

  const loan = loanEligibility(100000, 10000, 9, 20, 50);
  assert.ok(loan.maxEmi === 40000);
  assert.ok(loan.maxLoan > 3000000);
  assert.deepEqual(netWorth([100, 200], [50]), { totalAssets: 300, totalLiabilities: 50, net: 250 });
  assert.ok(retirementCalculator(30, 60, 50000, 6, 1000000, 20000, 10).corpusNeeded > 0);
  assert.ok(Math.abs(roi(100, 121, 2).annualizedPercent - 10) < 1e-9);
  assert.deepEqual(salesTax(100, 10, "add"), { tax: 10, net: 100, gross: 110 });
  assert.ok(Math.abs(salesTax(110, 10, "remove").tax - 10) < 1e-9);
  assert.ok(savingsGoal(100000, 0, 10, 0).monthlyNeeded === 10000);
  assert.equal(stockAverage(50, 120, 50, 100).averagePrice, 110);

  assert.deepEqual(slideRow([2, 2, 2, 2]), { row: [4, 4, 0, 0], gained: 8 });
  assert.deepEqual(slideRow([4, 4, 8, 0]), { row: [8, 8, 0, 0], gained: 8 });
  const board = [
    [2, 2, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  assert.deepEqual(moveBoard(board, "left").board[0], [4, 0, 0, 0]);
  assert.deepEqual(moveBoard(board, "right").board[0], [0, 0, 0, 4]);
  assert.deepEqual(moveBoard(board, "up").board[0], [2, 2, 0, 0]);
  assert.deepEqual(moveBoard(board, "down").board[3], [2, 2, 0, 0]);
  assert.equal(moveBoard(board, "left").moved, true);
  assert.equal(hasMoves(board), true);
  assert.equal(hasMoves([[2,4,8,16],[4,8,16,32],[8,16,32,64],[16,32,64,128]]), false);
  const spawned = spawnTile([[0, 0], [0, 0]], () => 0);
  assert.equal(spawned.flat().filter((n) => n === 2).length, 1);

  const odd = generateBingoCard(["A", "B", "C", "D", "E", "F", "G", "H", "I"], 3, () => 0.1);
  assert.equal(odd[1][1], null);
  assert.equal(odd.flat().filter((x) => x !== null).length, 8);
  const even = generateBingoCard(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"], 4, () => 0.1);
  assert.equal(even.flat().filter((x) => x !== null).length, 16);
  assert.throws(() => generateBingoCard(["A", "B"], 5), /Add at least/);
});

test("phase 29 fun, puzzle and design helpers", () => {
  assert.equal(generateHashtags("home cooking", 8).split(" ").length, 8);
  assert.throws(() => generateHashtags(""), /topic/);
  const numbers = generateLottery(6, 1, 49, true, 42);
  assert.equal(new Set(numbers).size, 6);
  assert.throws(() => generateLottery(10, 1, 5, true), /Not enough/);
  assert.ok(generateBabyNames("girl", 5, 1).length === 5);
  assert.ok(generateBusinessNames("coffee", 6, 1).length === 6);
  assert.match(randomColor(3).hex, /^#[0-9A-F]{6}$/);
  assert.ok(randomJoke(1).length > 10);
  assert.match(randomQuote(1), /^“/);
  assert.ok(["truth", "dare"].includes(randomTruthOrDare("random", 2).kind));
  const password = randomFunPassword(4, true, "-", 1);
  assert.match(password, /^[A-Za-z]+-[A-Za-z]+-[A-Za-z]+-[A-Za-z]+-\d{2}$/);
  assert.equal(generateUsernames("Aarav", 5, 1).length, 5);
  assert.throws(() => generateUsernames("!!!"), /name/);

  const puzzle = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
  const board = parseSudoku(puzzle);
  assert.equal(board.length, 81);
  const solved = solveSudoku(puzzle);
  assert.equal(solved.replace(/\s/g, "").length, 81);
  assert.equal(solved.replace(/\s/g, "").slice(0, 9), "534678912");
  assert.throws(() => solveSudoku("11"), /exactly 81/);
  assert.throws(() => parseSudoku("110000000" + "0".repeat(72)), /Duplicate/);
  const generated = generateSudoku(36, 7);
  assert.equal(generated.puzzle.replace(/[^0-9.]/g, "").length, 81);
  const generatedClues = generated.puzzle.replace(/[^1-9]/g, "").length;
  assert.ok(generatedClues >= 36);
  assert.equal(solveSudoku(generated.puzzle).replace(/\s/g, ""), generated.solution.replace(/\s/g, ""));
  assert.equal(formatSudokuBoard(board).split("\n").length, 9);

  const search = generateWordSearch("river, earth\ntiger\nplanet", 10, 5);
  assert.equal(search.grid.length, 10);
  assert.ok(search.grid.every((row) => row.length === 10));
  for (const placement of search.placements) {
    const word = [...placement.word].map((_, i) => search.grid[placement.row + placement.dy * i][placement.col + placement.dx * i]).join("");
    assert.equal(word, placement.word);
  }
  assert.throws(() => generateWordSearch("a"), /at least one word/);

  const crossword = generateCrossword("RIVER, Flowing water\nEARTH, Third planet\nTIGER, Striped cat", 13);
  assert.ok(crossword.clues.length >= 1);
  assert.match(formatCrossword(crossword), /Across/);
  assert.ok(crossword.grid.length === 13);
  assert.throws(() => generateCrossword(""), /at least one/);

  assert.equal(ticTacToeWinner(["X", "X", "X", "O", "O", null, null, null, null]), "X");
  assert.equal(ticTacToeWinner(["X", "O", "X", "X", "O", "O", "O", "X", "X"]), "draw");
  assert.equal(ticTacToeWinner(["X", null, null, null, null, null, null, null, null]), null);

  const blob = generateBlobPath(7, 6, 0.18);
  assert.match(blob.clipPath, /clip-path: path\(/);
  assert.match(blob.svg, /<svg/);
  const tints = generateColorTints("#2563eb", 5);
  assert.equal(tints.length, 5);
  assert.ok(tints[4].hex > tints[0].hex);
  assert.throws(() => generateColorTints("not-a-color"), /hex/);
  assert.match(checkPaletteColourBlindness("#2563eb", "deuteranopia"), /^#[0-9A-F]{6}$/);
  assert.match(generateCssPattern("dots", "#2563eb", "#ffffff", 24), /radial-gradient/);
  assert.match(generateCssPattern("stripes", "#2563eb", "#ffffff", 24), /repeating-linear-gradient/);
  assert.match(generateDeviceFrame("phone", "#1f2937"), /device-frame-phone/);
});
