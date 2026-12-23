import test from "node:test";
import assert from "node:assert/strict";
import {
  buildUpiUri,
  buildWhatsAppLink,
  buildWifiQrPayload,
  embedLogoInQrSvg,
  escapeWifiField,
  normalizeUpiId,
} from "./qr";
import { encodeCode128B, encodeCode39 } from "../barcode";
import {
  daysBetweenDates,
  formatClock,
  formatUtcOffset,
  getUtcOffsetMinutes,
  splitCountdown,
  zonedWallTimeToUtc,
} from "./timeTools";
import {
  flipCoin,
  parseNameList,
  pickRandom,
  rollDice,
} from "./random";
import {
  buildMetaTags,
  buildOpenGraphTags,
  buildRobotsTxt,
  buildUtmUrl,
  escapeHtmlAttribute,
} from "./seo";
import { hasExifOrXmpMetadata } from "../exif";

test("Wi-Fi QR payload escapes special characters and supports open networks", () => {
  const payload = buildWifiQrPayload({
    ssid: "Cafe;Guest",
    password: "p:a,ss",
    security: "WPA",
    hidden: true,
  });
  assert.equal(payload, "WIFI:T:WPA;S:Cafe\\;Guest;P:p\\:a\\,ss;H:true;;");
  assert.equal(escapeWifiField('a"b\\c'), 'a\\"b\\\\c');

  const open = buildWifiQrPayload({
    ssid: "Library",
    password: "",
    security: "nopass",
  });
  assert.equal(open, "WIFI:T:nopass;S:Library;;");
  assert.throws(() =>
    buildWifiQrPayload({ ssid: "Home", password: "", security: "WPA" })
  );
});

test("UPI URI validates the VPA and formats the amount", () => {
  assert.equal(normalizeUpiId("  Shop@OKHDFCBANK "), "shop@okhdfcbank");
  const uri = buildUpiUri({
    upiId: "shop@okhdfcbank",
    payeeName: "Corner Shop",
    amount: "125.5",
    note: "Order 42",
  });
  assert.equal(
    uri,
    "upi://pay?pa=shop%40okhdfcbank&pn=Corner%20Shop&am=125.50&cu=INR&tn=Order%2042"
  );
  assert.equal(
    buildUpiUri({ upiId: "shop@okhdfcbank" }),
    "upi://pay?pa=shop%40okhdfcbank&cu=INR"
  );
  assert.throws(() => buildUpiUri({ upiId: "not-a-vpa" }));
  assert.throws(() => buildUpiUri({ upiId: "shop@bank", amount: "0" }));
});

test("WhatsApp links normalise phone numbers and encode messages", () => {
  assert.equal(
    buildWhatsAppLink({ phone: "+91 98765 43210" }),
    "https://wa.me/919876543210"
  );
  assert.equal(
    buildWhatsAppLink({
      phone: "+91 98765 43210",
      message: "Hi there & welcome",
    }),
    "https://wa.me/919876543210?text=Hi%20there%20%26%20welcome"
  );
  assert.throws(() => buildWhatsAppLink({ phone: "123" }));
});

test("barcode encoders produce bars and validate input", () => {
  const code39 = encodeCode39("SKU-1048", 2, 2.5);
  assert.ok(code39.bars.length > 20);
  assert.equal(code39.normalizedText, "SKU-1048");

  const code128A = encodeCode128B("Order #42", 2);
  const code128B = encodeCode128B("Order #42", 2);
  assert.deepEqual(code128A.bars, code128B.bars);
  assert.ok(code128A.bars.every((bar) => bar.width > 0));
  assert.throws(() => encodeCode128B(""));
  assert.throws(() => encodeCode128B("bad—dash"));
});

test("embedded logo keeps the QR SVG valid", () => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/></svg>';
  const branded = embedLogoInQrSvg(svg, "data:image/png;base64,AAAA", "#ffffff");
  assert.match(branded, /<image href="data:image\/png;base64,AAAA"/);
  assert.ok(branded.endsWith("</svg>"));
  assert.throws(() => embedLogoInQrSvg("<svg></svg>", "data:image/png;base64,AAAA", "#fff"));
});

test("time zone conversion handles India and daylight saving", () => {
  const india = zonedWallTimeToUtc("2026-01-15", "10:00", "Asia/Kolkata");
  assert.equal(india.toISOString(), "2026-01-15T04:30:00.000Z");
  assert.equal(getUtcOffsetMinutes(india, "Asia/Kolkata"), 330);
  assert.equal(formatUtcOffset(330), "UTC+05:30");
  assert.equal(formatUtcOffset(-300), "UTC-05:00");

  const winter = zonedWallTimeToUtc("2026-01-15", "12:00", "America/New_York");
  assert.equal(winter.toISOString(), "2026-01-15T17:00:00.000Z");
  assert.equal(getUtcOffsetMinutes(winter, "America/New_York"), -300);
  const summer = zonedWallTimeToUtc("2026-07-15", "12:00", "America/New_York");
  assert.equal(summer.toISOString(), "2026-07-15T16:00:00.000Z");
  assert.equal(getUtcOffsetMinutes(summer, "America/New_York"), -240);

  assert.throws(() => zonedWallTimeToUtc("2026-01-15", "25:00", "UTC"));
  assert.throws(() => zonedWallTimeToUtc("bad-date", "10:00", "UTC"));
});

test("date and timer helpers handle edge cases", () => {
  const range = daysBetweenDates("2026-01-01", "2026-01-10", true);
  assert.equal(range.totalDays, 10);
  assert.equal(range.weeks, 1);
  assert.equal(range.extraDays, 3);
  assert.throws(() => daysBetweenDates("2026-01-10", "2026-01-01"));

  assert.equal(formatClock(3661000), "01:01:01.00");
  const parts = splitCountdown(90061000);
  assert.deepEqual(
    { days: parts.days, hours: parts.hours, minutes: parts.minutes, seconds: parts.seconds },
    { days: 1, hours: 1, minutes: 1, seconds: 1 }
  );
  assert.equal(splitCountdown(0).finished, true);
  assert.equal(splitCountdown(-50).totalSeconds, 0);
});

test("random helpers are deterministic with an injected RNG", () => {
  assert.deepEqual(parseNameList("A, B\nC"), ["A", "B", "C"]);
  assert.equal(pickRandom(["a", "b", "c"], () => 0.5), "b");
  assert.throws(() => pickRandom([]));
  assert.equal(flipCoin(() => 0.1), "Heads");
  assert.equal(flipCoin(() => 0.9), "Tails");

  const roll = rollDice({ count: 3, sides: 6 }, () => 0.5);
  assert.deepEqual(roll.values, [4, 4, 4]);
  assert.equal(roll.total, 12);
  assert.throws(() => rollDice({ count: 0, sides: 6 }));
  assert.throws(() => rollDice({ count: 2, sides: 1 }));
});

test("SEO generators escape HTML and build valid files", () => {
  assert.equal(escapeHtmlAttribute('a&"<>'), "a&amp;&quot;&lt;&gt;");
  const meta = buildMetaTags({
    title: 'Tom & "Jerry"',
    description: "A <b>test</b>",
    canonical: "https://example.com/?a=1&b=2",
    viewport: "width=device-width, initial-scale=1",
  });
  assert.match(meta, /<title>Tom &amp; &quot;Jerry&quot;<\/title>/);
  assert.match(meta, /<link rel="canonical" href="https:\/\/example.com\/\?a=1&amp;b=2"/);

  const og = buildOpenGraphTags({
    title: "Launch",
    url: "https://example.com/launch",
    description: "New page",
    image: "https://example.com/og.png",
    siteName: "Example",
    type: "article",
  });
  assert.match(og, /property="og:title" content="Launch"/);
  assert.match(og, /name="twitter:card" content="summary_large_image"/);
  assert.throws(() => buildOpenGraphTags({ title: "", url: "https://example.com" }));

  const robots = buildRobotsTxt({
    disallowAll: false,
    rules: [
      { userAgent: "*", allow: ["/public"], disallow: ["/admin", "/private"], crawlDelay: "5" },
    ],
    sitemaps: ["https://example.com/sitemap.xml"],
  });
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Disallow: \/admin/);
  assert.match(robots, /Crawl-delay: 5/);
  assert.match(robots, /Sitemap: https:\/\/example.com\/sitemap.xml/);
  assert.equal(
    buildRobotsTxt({ disallowAll: true, rules: [] }),
    "User-agent: *\nDisallow: /"
  );
  assert.throws(() =>
    buildRobotsTxt({ rules: [{ userAgent: "*", allow: [], disallow: [], crawlDelay: "-1" }] })
  );

  assert.equal(
    buildUtmUrl("example.com/page?ref=1", {
      source: "Google",
      medium: "CPC",
      campaign: "Spring Sale",
      term: "Shoes",
    }),
    "https://example.com/page?ref=1&utm_source=google&utm_medium=cpc&utm_campaign=spring+sale&utm_term=shoes"
  );
  assert.throws(() =>
    buildUtmUrl("https://example.com", { source: "", medium: "cpc", campaign: "x" })
  );
});

test("EXIF probe detects JPEG EXIF and XMP markers", () => {
  const exif = new Uint8Array([0xff, 0xd8, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0xff, 0xd9]);
  assert.equal(hasExifOrXmpMetadata(exif), true);
  const xmp = new TextEncoder().encode("<x:xmpmeta xmlns:x='adobe:ns:meta/'>");
  assert.equal(hasExifOrXmpMetadata(xmp), true);
  const clean = new TextEncoder().encode("plain file bytes with no metadata");
  assert.equal(hasExifOrXmpMetadata(clean), false);
});
