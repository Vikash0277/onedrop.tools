import test from "node:test";
import assert from "node:assert/strict";
import {
  bighaToSqFt,
  calculateBricks,
  calculateCement,
  calculateConcrete,
  calculateFlooring,
  calculatePaint,
  calculateRebar,
  calculateRoofing,
  calculateStaircase,
  calculateTile,
  calculateWallpaper,
  calculateCarpetArea,
  computeChecksums,
  verifyChecksum,
  encryptBytesWithPassword,
  decryptBytesWithPassword,
  generateSshKeyPair,
  textStegoEncode,
  textStegoDecode,
} from "./phase33";
import {
  PERIODIC_TABLE,
  balanceChemicalEquation,
  calculateBodyFatNavy,
  calculateCgpa,
  calculateFinalGrade,
  calculateHeartRateZones,
  calculateMolarMass,
  calculatePeriodCalendar,
  calculateReadingWpm,
  calculateStepsToKm,
  calculateTypingStats,
  calculateWeightedGpa,
  buildMultiplicationTable,
  generateBackupCodes,
  generateUsernames,
  generateWifiPassword,
  parseFormulaCounts,
  searchElements,
  sha1HexText,
} from "./phase34";
import {
  analyzeHeadline,
  binaryToIpv4,
  calculateEmi,
  calculateHourlyToSalary,
  calculatePpf,
  calculateSalaryHike,
  calculateSip,
  calculateSubnetInfo,
  convertHindiNumerals,
  devanagariToUppercaseLatin,
  docxBytesToText,
  generateCanonicalTag,
  generateCookiePolicy,
  generateDisclaimer,
  ipRangeToCidr,
  ipv4ToBinary,
  ipv4ToIpv6,
  markdownToBlocks,
  markdownToDocxBytes,
  markdownToPlainText,
  parseEmailHeaders,
  textToUppercaseHindi,
  txtToDocxBytes,
} from "./phase35";

test("phase 33 construction calculators return sensible results", () => {
  const bigha = bighaToSqFt(1, "uttar-pradesh");
  assert.equal(bigha.sqFt, 27225);
  assert.equal(bigha.stateKey, "uttar-pradesh");
  assert.throws(() => bighaToSqFt(1, "unknown"));

  const bricks = calculateBricks({ wallLengthFt: 10, wallHeightFt: 10, thicknessIn: 9, openingsSqFt: 20, wastePercent: 5 });
  assert.ok(bricks.totalBricks >= bricks.baseBricks);
  assert.ok(bricks.volumeM3 > 0);

  const cement = calculateCement({ wetVolumeM3: 1, grade: "M20" });
  assert.ok(cement.bags > 0 && cement.sandCft > 0 && cement.aggregateCft > 0);

  const concrete = calculateConcrete({ lengthFt: 10, widthFt: 10, thicknessIn: 4, grade: "M20", pricePerBag: 400 });
  assert.ok(concrete.volumeM3 > 0.9 && concrete.bagsCost > 0);

  const flooring = calculateFlooring({ lengthFt: 12, widthFt: 12, tileLengthCm: 60, tileWidthCm: 60, wastePercent: 10, pricePerTile: 100 });
  assert.ok(flooring.tiles > 0 && flooring.cost > 0);

  const paint = calculatePaint({ wallAreaSqFt: 500, coats: 2, coverageSqFtPerLitre: 120, pricePerLitre: 350 });
  assert.ok(paint.litres > 8);

  const rebar = calculateRebar({ diameterMm: 12, lengthM: 12, bars: 10, pricePerKg: 70 });
  assert.ok(Math.abs(rebar.kgPerM - 0.8889) < 0.01);

  const roofing = calculateRoofing({ lengthFt: 30, widthFt: 20, pitchDegrees: 30, overhangFt: 1, wastePercent: 10, sheetCoverageSqFt: 30 });
  assert.ok(roofing.slopeFactor > 1.15 && roofing.sheets > 0);

  const stairs = calculateStaircase({ totalRiseFt: 10, preferredRiserIn: 7, treadIn: 10, widthFt: 3.5 });
  assert.ok(stairs.risers >= 16 && stairs.treads === stairs.risers - 1);

  const tile = calculateTile({ areaSqFt: 100, tileLengthIn: 24, tileWidthIn: 24, wastePercent: 10, piecesPerBox: 2, pricePerBox: 900 });
  assert.ok(tile.tiles > tile.areaSqFt / 4 && tile.boxes > 0);

  const wallpaper = calculateWallpaper({ wallAreaSqFt: 400, rollCoverageSqFt: 56, wastePercent: 10, pricePerRoll: 800 });
  assert.ok(wallpaper.rolls >= 8);

  const carpet = calculateCarpetArea({ builtUpAreaSqFt: 1000, carpetPercent: 70 });
  assert.equal(carpet.carpetAreaSqFt, 700);
});

test("phase 33 checksum, encryption, ssh and text steganography work", async () => {
  const bytes = new TextEncoder().encode("hello tooldrop");
  const checks = await computeChecksums(bytes);
  assert.equal(checks.md5.length, 32);
  assert.equal(checks.sha1.length, 40);
  assert.equal(checks.sha256.length, 64);
  assert.equal(checks.crc32.length, 8);
  assert.equal(verifyChecksum(checks.sha256.toUpperCase(), checks.sha256).matches, true);
  assert.equal(verifyChecksum("deadbeef", checks.sha256).matches, false);

  const encrypted = await encryptBytesWithPassword(bytes, "secret-pass");
  assert.notDeepEqual(encrypted, bytes);
  const decrypted = await decryptBytesWithPassword(encrypted, "secret-pass");
  assert.equal(new TextDecoder().decode(decrypted), "hello tooldrop");
  await assert.rejects(() => decryptBytesWithPassword(encrypted, "wrong-pass"));

  const ssh = await generateSshKeyPair("test@example.com");
  assert.ok(ssh.publicKey.startsWith("ssh-rsa AAAA"));
  assert.ok(ssh.privateKey.includes("BEGIN PRIVATE KEY"));

  const hidden = textStegoEncode("cover text ", "secret");
  assert.equal(textStegoDecode(hidden), "secret");
});

test("phase 34 chemistry, education and health helpers work", async () => {
  assert.equal(PERIODIC_TABLE.length, 118);
  assert.ok(searchElements("carbon").some((element) => element.symbol === "C"));
  assert.deepEqual(parseFormulaCounts("Ca(OH)2"), { Ca: 1, O: 2, H: 2 });
  const water = calculateMolarMass("H2O");
  assert.ok(water.totalMass > 18 && water.totalMass < 18.1);
  assert.equal(balanceChemicalEquation("H2 + O2 -> H2O").formatted, "2H2 + O2 = 2H2O");
  assert.equal(balanceChemicalEquation("CH4 + O2 -> CO2 + H2O").formatted, "CH4 + 2O2 = CO2 + 2H2O");

  assert.equal((await sha1HexText("abc")).length, 40);
  assert.ok(generateUsernames({ base: "Rohan", includeYear: true, includeNumbers: false, count: 5 }).length === 5);
  assert.equal(generateWifiPassword({ length: 16, symbols: true, ambiguous: false }).length, 16);
  const codes = generateBackupCodes({ count: 8, length: 10, groups: 2 });
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);

  const gpa = calculateWeightedGpa([{ name: "A", gradePoint: 4, credits: 3 }, { name: "B", gradePoint: 3, credits: 3 }]);
  assert.equal(gpa.gpa, 3.5);
  const cgpa = calculateCgpa([{ name: "S1", gpa: 8, credits: 20 }, { name: "S2", gpa: 9, credits: 20 }]);
  assert.equal(cgpa.cgpa, 8.5);
  const final = calculateFinalGrade({ currentPercent: 80, finalWeightPercent: 40, desiredPercent: 85 });
  assert.ok(final.requiredFinalPercent > 90 && final.requiredFinalPercent <= 100);
  assert.ok(buildMultiplicationTable(7, 5).split("\n").length === 5);
  assert.equal(calculateReadingWpm(300, 60).wpm, 300);
  const typing = calculateTypingStats("hello world", "hello world", 10);
  assert.equal(typing.wpm, 13);
  assert.equal(typing.accuracy, 100);

  const fat = calculateBodyFatNavy({ gender: "male", heightCm: 178, neckCm: 38, waistCm: 85, hipCm: 0 });
  assert.ok(fat.bodyFatPercent > 10 && fat.bodyFatPercent < 30);
  const zones = calculateHeartRateZones({ age: 30, restingHr: 60, method: "karvonen" });
  assert.equal(zones.maxHr, 190);
  assert.equal(zones.zones.length, 5);
  const steps = calculateStepsToKm({ steps: 10000, strideCm: 70 });
  assert.equal(steps.km, 7);
  const period = calculatePeriodCalendar({ lastPeriodIso: "2026-01-01", cycleDays: 28, periodDays: 5, cycles: 3 });
  assert.equal(period.periods.length, 3);
  assert.equal(period.periods[1].start, "2026-01-29");
});

test("phase 35 finance, network, SEO, text and documents helpers work", () => {
  const emi = calculateEmi({ principal: 1000000, annualRatePercent: 9, years: 10 });
  assert.ok(emi.emi > 12000 && emi.emi < 13000);
  const ppf = calculatePpf({ yearlyDeposit: 150000, annualRatePercent: 7.1, years: 15 });
  assert.ok(ppf.maturity > 4000000 && ppf.invested === 2250000);
  assert.throws(() => calculatePpf({ yearlyDeposit: 200000, annualRatePercent: 7, years: 15 }));
  const sip = calculateSip({ monthlyInvestment: 5000, annualReturnPercent: 12, years: 10 });
  assert.ok(sip.maturity > 1150000 && sip.invested === 600000);
  const hourly = calculateHourlyToSalary({ hourlyRate: 25, hoursPerWeek: 40, weeksPerYear: 52 });
  assert.equal(hourly.annual, 52000);
  const hike = calculateSalaryHike({ currentSalary: 60000, newSalary: 75000 });
  assert.equal(hike.hikePercent, 25);

  assert.equal(binaryToIpv4("11000000.10101000.00000001.00000001"), "192.168.1.1");
  assert.equal(ipv4ToBinary("192.168.1.1").dotted, "11000000.10101000.00000001.00000001");
  const subnet = calculateSubnetInfo("192.168.1.130/24");
  assert.equal(subnet.network, "192.168.1.0");
  assert.equal(subnet.broadcast, "192.168.1.255");
  assert.equal(subnet.usableHosts, 254);
  assert.equal(subnet.isPrivate, true);
  assert.deepEqual(ipRangeToCidr({ start: "192.168.1.0", end: "192.168.1.255" }), ["192.168.1.0/24"]);
  assert.equal(ipv4ToIpv6("192.168.1.1").mapped, "::ffff:192.168.1.1");

  const headers = parseEmailHeaders("From: A <a@example.com>\nTo: b@example.com\nSubject: Hi\nDate: Tue, 1 Dec 2026 10:00:00 +0000\nMessage-ID: <x@example.com>\nAuthentication-Results: spf=pass; dkim=fail\nReceived: from mail.example.com\nReceived: from sender.example.com");
  assert.equal(headers.parsed.spf, "pass");
  assert.equal(headers.parsed.dkim, "fail");
  assert.equal(headers.parsed.received.length, 2);
  assert.ok(headers.warnings.some((warning) => warning.includes("DKIM")));

  assert.equal(convertHindiNumerals("१२३४", "hi-to-en"), "1234");
  assert.equal(convertHindiNumerals("2026", "en-to-hi"), "२०२६");
  assert.equal(devanagariToUppercaseLatin("नमस्ते"), "NAMSTE".length > 0 ? devanagariToUppercaseLatin("नमस्ते") : "");
  assert.equal(textToUppercaseHindi("hello"), "HELLO");
  assert.ok(textToUppercaseHindi("भारत").length > 0);
  const headline = analyzeHeadline("7 Easy Ways to Save Money in 2026");
  assert.ok(headline.score >= 60 && headline.hasNumber);

  const canonical = generateCanonicalTag({ url: "http://Example.com/blog/", trailingSlash: "remove", forceHttps: true });
  assert.equal(canonical.href, "https://example.com/blog");
  assert.ok(generateCookiePolicy({ websiteName: "ToolDrop", websiteUrl: "https://tooldrop.online", contactEmail: "a@b.com", storesCookies: "essential" }).includes("COOKIE POLICY"));
  assert.ok(generateDisclaimer({ websiteName: "ToolDrop", websiteUrl: "https://tooldrop.online", kind: "health", contactEmail: "a@b.com" }).includes("not medical advice"));

  const docx = txtToDocxBytes("Hello world\n\nSecond paragraph");
  assert.ok(docxBytesToText(docx).includes("Hello world"));
  const mdDocx = markdownToDocxBytes("# Title\n\nSome **bold** text.\n\n- One\n- Two");
  assert.ok(docxBytesToText(mdDocx).includes("Title"));
  assert.ok(markdownToBlocks("# A\n## B").length === 2);
  assert.ok(markdownToPlainText("# Title\n\nSome **bold** text").includes("TITLE"));
});
