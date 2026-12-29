import test from "node:test";
import assert from "node:assert/strict";
import {
  anniversaryInfo,
  birthdayCountdown,
  buildFaviconSvg,
  buildLogoSvg,
  buildNameBadgeSvg,
  buildNoiseTextureSvg,
  buildPosterSvg,
  buildWaveSvg,
  calculateHoursBetween,
  dateToDayInfo,
  daysInMonth,
  generateTailwindShades,
  gregorianToHijri,
  gregorianToJulianCalendar,
  hijriToGregorian,
  isLeapYear,
  julianCalendarToGregorian,
  militaryToTwelveHour,
  suggestFontPairings,
  twelveHourToMilitary,
} from "./phase30";
import {
  buildBitcoinQr,
  buildEventQr,
  buildLocationQr,
  buildMailtoLink,
  buildPdfLinkQr,
  buildPhoneQr,
  buildSocialProfileUrl,
  buildTelegramLink,
  ean13CheckDigit,
  isbn13FromInput,
  moonPhase,
  normalizeEan13,
  normalizeUpca,
  retirementDate,
  subtractDaysFromDate,
  sunriseSunset,
  timeCardTotals,
  timeDurationBetween,
  upcaCheckDigit,
  zodiacSign,
} from "./phase31";
import {
  GUITAR_STRINGS,
  PIANO_KEYS,
  UKULELE_STRINGS,
  bpmFromTaps,
  convertSubtitle,
  frequencyToNote,
  noteFrequency,
  parseSubtitleCues,
  serializeSrt,
  serializeVtt,
  shiftSubtitleCues,
  toggleHabitDate,
  weekDates,
} from "./phase32";

test("phase 30 design generators create valid SVG", () => {
  const poster = buildPosterSvg({ width: 1080, height: 1080, background: "#0f172a", foreground: "#f8fafc", accent: "#22c55e", title: "Launch night", subtitle: "Ideas into action", footer: "tooldrop" });
  assert.match(poster, /^<svg/);
  assert.match(poster, /Launch night/);
  assert.match(poster, /width="1080" height="1080"/);
  const logo = buildLogoSvg({ text: "North & Co", tagline: "design studio", background: "#ffffff", foreground: "#0f172a", accent: "#2563eb", shape: "circle" });
  assert.match(logo, /<circle/);
  assert.match(logo, /North &amp; Co/);
  assert.match(buildFaviconSvg({ text: "td", background: "#000000", foreground: "#ffffff", shape: "rounded" }), /TD/);
  assert.match(buildNameBadgeSvg({ name: "Asha Rao", role: "Speaker", organization: "tooldrop", background: "#ffffff", foreground: "#0f172a", accent: "#22c55e" }), /ASHA|Asha Rao/);
  const noise = buildNoiseTextureSvg({ size: 128, seed: 8, density: 100, opacity: 0.3, background: "#111827", foreground: "#ffffff" });
  assert.match(noise, /<circle/);
  assert.equal(noise, buildNoiseTextureSvg({ size: 128, seed: 8, density: 100, opacity: 0.3, background: "#111827", foreground: "#ffffff" }));
  assert.match(buildWaveSvg({ width: 600, height: 160, color: "#2563eb", background: "#ffffff", amplitude: 40, frequency: 2, layers: 2 }), /<path/);
  assert.match(suggestFontPairings("developer portfolio", 2)[0].tags.join(" "), /developer|portfolio/);
  assert.equal(suggestFontPairings("", 4).length, 4);
  const shades = generateTailwindShades("#2563eb");
  assert.equal(shades.length, 11);
  assert.equal(shades[0].step, 50);
  assert.equal(shades.find((s) => s.step === 500)?.hex, "#2563EB");
  assert.throws(() => generateTailwindShades("blue"), /hex/);
});

test("phase 30 date and time helpers", () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2025, 2), 28);
  const day = dateToDayInfo("2025-03-01");
  assert.equal(day.weekday, "Saturday");
  assert.equal(day.dayOfYear, 60);
  assert.equal(day.isLeapYear, false);
  assert.equal(militaryToTwelveHour("14:30"), "2:30 PM");
  assert.equal(militaryToTwelveHour("00:05"), "12:05 AM");
  assert.equal(militaryToTwelveHour("12:00"), "12:00 PM");
  assert.equal(twelveHourToMilitary("2:30 PM"), "14:30");
  assert.equal(twelveHourToMilitary("12 am"), "00:00");
  assert.equal(twelveHourToMilitary("12:15pm"), "12:15");
  const hours = calculateHoursBetween("09:00", "17:30", 30);
  assert.equal(hours.workedMinutes, 480);
  assert.equal(hours.formatted, "8h 0m");
  const overnight = calculateHoursBetween("22:00", "06:00", 0);
  assert.equal(overnight.overnight, true);
  assert.equal(overnight.workedMinutes, 480);
  const anniversary = anniversaryInfo("2020-02-29", "2025-03-01");
  assert.equal(anniversary.years, 5);
  assert.equal(anniversary.months, 0);
  assert.equal(anniversary.days, 1);
  assert.equal(anniversary.nextAnniversary, "2026-02-28");
  const birthday = birthdayCountdown("1995-03-09", new Date("2026-03-01T10:00:00"));
  assert.equal(birthday.daysRemaining, 8);
  assert.equal(birthday.turningAge, 31);
  const hijri = gregorianToHijri("2025-03-01");
  assert.equal(hijri.month, 9);
  assert.equal(hijri.day, 1);
  assert.equal(hijri.year, 1446);
  const back = hijriToGregorian(1446, 9, 1);
  assert.equal(back.iso, "2025-03-01");
  const julian = gregorianToJulianCalendar("2000-01-01");
  assert.equal(julian.iso, "1999-12-19");
  assert.equal(julian.julianDayNumber, 2451545);
  assert.equal(julianCalendarToGregorian("1999-12-19").iso, "2000-01-01");
  assert.throws(() => hijriToGregorian(1446, 13, 1), /month/);
});

test("phase 31 date, QR and barcode helpers", () => {
  assert.equal(subtractDaysFromDate("2025-03-01", 2).result, "2025-02-27");
  assert.throws(() => subtractDaysFromDate("2025-03-01", -1), /whole number/);
  const retired = retirementDate({ birthDate: "1990-06-15", retirementAge: 60, asOf: "2025-01-01" });
  assert.equal(retired.retirementDate, "2050-06-15");
  assert.ok(retired.daysRemaining > 8000);
  assert.equal(timeDurationBetween("09:15", "11:45").formatted, "2h 30m 0s");
  assert.equal(timeDurationBetween("23:00", "01:00").overnight, true);
  const card = timeCardTotals({ days: [8, 8, 8, 8, 8, 2, 0], hourlyRate: 100 });
  assert.equal(card.totalHours, 42);
  assert.equal(card.regularHours, 40);
  assert.equal(card.overtimeHours, 2);
  assert.equal(card.totalPay, 4300);
  const fullMoon = moonPhase("2025-03-14");
  assert.equal(fullMoon.phase, "Full Moon");
  assert.ok(fullMoon.illumination > 95);
  const newMoon = moonPhase("2025-02-28");
  assert.equal(newMoon.phase, "New Moon");
  const sun = sunriseSunset({ date: "2025-06-21", latitude: 28.6139, longitude: 77.209, timezoneOffsetHours: 5.5 });
  assert.match(sun.sunrise, /^\d{2}:\d{2}$/);
  assert.ok(sun.dayLengthMinutes > 800 && sun.dayLengthMinutes < 900);
  assert.equal(sunriseSunset({ date: "2025-06-21", latitude: 80, longitude: 0 }).polar, "midnight-sun");
  assert.equal(zodiacSign(3, 21).sign, "Aries");
  assert.equal(zodiacSign(1, 10).sign, "Capricorn");
  assert.equal(zodiacSign(8, 22).sign, "Leo");
  assert.throws(() => zodiacSign(2, 30), /valid day/);

  assert.match(buildBitcoinQr("bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh", "0.005", "Coffee", "Thanks"), /^bitcoin:bc1/);
  assert.throws(() => buildBitcoinQr("not-an-address"), /Bitcoin/);
  assert.match(buildMailtoLink("hello@example.com", "Hi", "Body"), /^mailto:hello@example.com\?subject=Hi&body=Body/);
  assert.equal(buildTelegramLink("@tooldrop", "Hello"), "https://t.me/tooldrop?text=Hello");
  assert.match(buildLocationQr(28.6139, 77.209, "Delhi"), /^geo:28.613900,77.209000\?q=/);
  assert.equal(buildPhoneQr("+91 98765 43210"), "tel:+919876543210");
  const event = buildEventQr({ title: "Launch", start: "2026-06-20T10:00", location: "Pune" });
  assert.match(event, /BEGIN:VEVENT/);
  assert.match(event, /DTSTART:20260620T100000/);
  assert.equal(buildSocialProfileUrl("github", "@tooldrop"), "https://github.com/tooldrop");
  assert.match(buildPdfLinkQr("https://example.com/a.pdf", "Guide"), /#page=1&title=Guide/);

  assert.equal(ean13CheckDigit("400638133393"), 1);
  assert.equal(normalizeEan13("400638133393").digits, "4006381333931");
  assert.throws(() => normalizeEan13("4006381333932"), /check digit/);
  assert.equal(isbn13FromInput("0-306-40615-2").isbn13, "9780306406157");
  assert.equal(isbn13FromInput("978-0-306-40615-7").isbn13, "9780306406157");
  assert.throws(() => isbn13FromInput("1234567890123"), /978/);
  assert.equal(upcaCheckDigit("03600029145"), 2);
  assert.equal(normalizeUpca("03600029145").digits, "036000291452");
});

test("phase 32 subtitle, audio and local helpers", () => {
  const srt = `1\n00:00:01,000 --> 00:00:03,500\nHello there\n\n2\n00:00:04,000 --> 00:00:06,000\nSecond line\ncontinued`;
  const parsed = parseSubtitleCues(srt);
  assert.equal(parsed.format, "srt");
  assert.equal(parsed.cues.length, 2);
  assert.equal(parsed.cues[1].text, "Second line\ncontinued");
  assert.equal(serializeSrt(parsed.cues), srt);
  const vtt = serializeVtt(parsed.cues);
  assert.match(vtt, /^WEBVTT/);
  assert.match(vtt, /00:00:01.000 --> 00:00:03.500/);
  const converted = convertSubtitle(srt, "vtt", 1.5);
  assert.equal(converted.cueCount, 2);
  assert.match(converted.output, /00:00:02.500 --> 00:00:05.000/);
  const back = convertSubtitle(vtt, "srt", -1);
  assert.match(back.output, /00:00:03,000/);
  assert.equal(shiftSubtitleCues(parsed.cues, -5000)[0].startMs, 0);
  assert.throws(() => parseSubtitleCues("not subtitles"), /No subtitle cues/);
  assert.throws(() => convertSubtitle(srt, "srt", -10), /before zero/);

  const bpm = bpmFromTaps([0, 500, 1000, 1500, 2000]);
  assert.equal(bpm.bpm, 120);
  assert.throws(() => bpmFromTaps([0]), /twice/);
  assert.equal(noteFrequency("A4"), 440);
  assert.equal(frequencyToNote(440).note, "A4");
  assert.ok(frequencyToNote(445).cents > 0);
  assert.equal(GUITAR_STRINGS.length, 6);
  assert.equal(GUITAR_STRINGS[0].label, "E2");
  assert.equal(UKULELE_STRINGS.length, 4);
  assert.equal(PIANO_KEYS.length, 24);
  assert.throws(() => frequencyToNote(5), /between/);

  const week = weekDates("2026-03-04");
  assert.equal(week.length, 7);
  assert.equal(week[0], "2026-03-02");
  assert.deepEqual(toggleHabitDate(["2026-03-02"], "2026-03-03"), ["2026-03-02", "2026-03-03"]);
  assert.deepEqual(toggleHabitDate(["2026-03-02", "2026-03-03"], "2026-03-02"), ["2026-03-03"]);
});
