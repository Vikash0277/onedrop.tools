import test from "node:test";
import assert from "node:assert/strict";
import {
  CITY_DATABASE,
  DEFAULT_CITIES,
  DEFAULT_ZONE_IDS,
  buildIcsInvite,
  buildPlannerDay,
  canonicalizeZone,
  buildPlannerView,
  formatClockTime,
  formatDateLongInZone,
  formatDateShortInZone,
  formatHourTick,
  formatOffsetDifference,
  getCitySnapshot,
  getDateKey,
  getDayRelation,
  getDayState,
  getLocalDateKey,
  getPlannerWindowStart,
  getZonedClockParts,
  getZoneOffsetMinutes,
  isValidDateString,
  isValidTimeZone,
  moveCity,
  msUntilNextSecond,
  normalizeWorkingHours,
  parseStoredCities,
  parseZonesParam,
  resolveCityForZone,
  searchCities,
  serializeStoredCities,
  serializeZonesParam,
  snapPlannerMinutes,
} from "../worldClock";

test("default cities match the original eight world clock zones", () => {
  assert.equal(DEFAULT_CITIES.length, 8);
  assert.deepEqual(
    DEFAULT_CITIES.map((entry) => entry.zone),
    [...DEFAULT_ZONE_IDS]
  );
  assert.deepEqual(
    DEFAULT_CITIES.map((entry) => entry.city),
    [
      "New Delhi / Mumbai",
      "London",
      "New York",
      "San Francisco",
      "Dubai",
      "Singapore",
      "Tokyo",
      "Sydney",
    ]
  );
  assert.equal(CITY_DATABASE.filter((entry) => !isValidTimeZone(entry.zone)).length, 0);
});

test("time zone validation, zone resolution and URL helpers work", () => {
  assert.equal(isValidTimeZone("Asia/Kolkata"), true);
  assert.equal(isValidTimeZone("Mars/Olympus"), false);
  assert.equal(canonicalizeZone("Asia/Calcutta"), "Asia/Kolkata");
  assert.equal(canonicalizeZone("Europe/Kiev"), "Europe/Kyiv");
  assert.equal(canonicalizeZone("Asia/Tokyo"), "Asia/Tokyo");
  assert.equal(resolveCityForZone("Asia/Kolkata").city, "New Delhi / Mumbai");
  assert.equal(resolveCityForZone("Europe/Prague").city, "Prague");
  assert.equal(
    resolveCityForZone("America/Indiana/Indianapolis").city,
    "Indianapolis"
  );

  assert.deepEqual(
    parseZonesParam("Asia/Kolkata, Europe/London,not a zone,Asia/Kolkata"),
    ["Asia/Kolkata", "Europe/London"]
  );
  assert.deepEqual(parseZonesParam(""), []);
  assert.deepEqual(
    parseZonesParam("Asia/Tokyo,Europe/London,Asia/Dubai", 2),
    ["Asia/Tokyo", "Europe/London"]
  );
  assert.equal(
    serializeZonesParam(["Asia/Kolkata", "Europe/London"]),
    "Asia/Kolkata,Europe/London"
  );

  const stored = serializeStoredCities(DEFAULT_CITIES.slice(0, 2));
  assert.deepEqual(
    parseStoredCities(stored).map((entry) => entry.zone),
    ["Asia/Kolkata", "Europe/London"]
  );
  assert.deepEqual(
    parseStoredCities(
      JSON.stringify(["Asia/Tokyo", { zone: "Europe/London" }, { nope: true }])
    ).map((entry) => entry.zone),
    ["Asia/Tokyo", "Europe/London"]
  );
  assert.deepEqual(parseStoredCities("not-json"), []);
  assert.deepEqual(parseStoredCities(null), []);
});

test("searchCities matches city names, aliases, countries and raw IANA zones", () => {
  const mumbai = searchCities("Mumbai", [], 5);
  assert.ok(mumbai.length > 0);
  assert.equal(mumbai[0].zone, "Asia/Kolkata");
  assert.match(mumbai[0].city, /Mumbai/);

  const prague = searchCities("europe/prague", [], 5);
  assert.equal(prague[0].zone, "Europe/Prague");

  const indy = searchCities("Indianapolis", [], 5);
  assert.ok(indy.some((entry) => entry.zone.endsWith("Indianapolis")));

  const noTokyo = searchCities("Tokyo", ["Asia/Tokyo"], 10);
  assert.equal(noTokyo.some((entry) => entry.zone === "Asia/Tokyo"), false);

  assert.equal(searchCities("", [], 6).length, 6);
  assert.deepEqual(searchCities("zzzzzzzz", [], 5), []);
});

test("moveCity reorders without mutating and ignores invalid indexes", () => {
  const source = ["a", "b", "c", "d"];
  assert.deepEqual(moveCity(source, 0, 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveCity(source, 3, 1), ["a", "d", "b", "c"]);
  assert.equal(moveCity(source, 1, 1), source);
  assert.equal(moveCity(source, -1, 1), source);
  assert.equal(moveCity(source, 0, 9), source);
  assert.deepEqual(source, ["a", "b", "c", "d"]);
});

test("getZonedClockParts and formatters follow the requested zone and 12/24 hour", () => {
  const date = new Date("2026-12-30T23:30:45Z");
  const utc = getZonedClockParts(date, "UTC");
  assert.deepEqual(
    { ...utc },
    {
      year: 2026,
      month: 12,
      day: 30,
      hour: 23,
      minute: 30,
      second: 45,
      weekday: "Wed",
    }
  );
  assert.equal(formatClockTime(utc, false, true), "23:30:45");
  assert.equal(formatClockTime(utc, false, false), "23:30");
  assert.equal(formatClockTime(utc, true, true), "11:30:45 PM");
  assert.equal(formatClockTime(utc, true, false), "11:30 PM");
  assert.equal(formatClockTime({ hour: 0, minute: 5, second: 0 }, true, false), "12:05 AM");
  assert.equal(formatClockTime({ hour: 12, minute: 5, second: 0 }, true, false), "12:05 PM");

  assert.equal(formatDateShortInZone(date, "UTC"), "Wed, Dec 30");
  assert.equal(formatDateLongInZone(date, "UTC"), "Wednesday, December 30, 2026");
  assert.equal(getDateKey(utc), "2026-12-30");
  assert.equal(getLocalDateKey(date, "UTC"), "2026-12-30");

  assert.equal(formatHourTick(0, 0, false), "00");
  assert.equal(formatHourTick(13, 0, false), "13");
  assert.equal(formatHourTick(0, 0, true), "12a");
  assert.equal(formatHourTick(13, 0, true), "1p");
  assert.equal(formatHourTick(23, 30, true), "11:30p");
});

test("DST transitions in New York and London resolve the correct offsets", () => {
  const beforeSpring = new Date("2026-03-08T06:30:00Z");
  const afterSpring = new Date("2026-03-08T07:30:00Z");
  const nyBefore = getZonedClockParts(beforeSpring, "America/New_York");
  const nyAfter = getZonedClockParts(afterSpring, "America/New_York");
  assert.equal(nyBefore.hour, 1);
  assert.equal(nyBefore.minute, 30);
  assert.equal(nyAfter.hour, 3);
  assert.equal(nyAfter.minute, 30);
  assert.equal(getZoneOffsetMinutes(beforeSpring, "America/New_York"), -300);
  assert.equal(getZoneOffsetMinutes(afterSpring, "America/New_York"), -240);

  const londonBefore = new Date("2026-03-29T00:30:00Z");
  const londonAfter = new Date("2026-03-29T01:30:00Z");
  assert.equal(getZonedClockParts(londonBefore, "Europe/London").hour, 0);
  assert.equal(getZonedClockParts(londonAfter, "Europe/London").hour, 2);
  assert.equal(getZoneOffsetMinutes(londonBefore, "Europe/London"), 0);
  assert.equal(getZoneOffsetMinutes(londonAfter, "Europe/London"), 60);

  const fallEarlier = new Date("2026-11-01T05:30:00Z");
  const fallLater = new Date("2026-11-01T06:30:00Z");
  const fallBeforeParts = getZonedClockParts(fallEarlier, "America/New_York");
  const fallAfterParts = getZonedClockParts(fallLater, "America/New_York");
  assert.equal(fallBeforeParts.hour, 1);
  assert.equal(fallAfterParts.hour, 1);
  assert.equal(getZoneOffsetMinutes(fallEarlier, "America/New_York"), -240);
  assert.equal(getZoneOffsetMinutes(fallLater, "America/New_York"), -300);
});

test("half-hour and quarter-hour offsets are measured from the user's zone", () => {
  const summer = new Date("2026-06-01T12:00:00Z");
  const winter = new Date("2026-01-15T12:00:00Z");

  assert.equal(getZoneOffsetMinutes(summer, "Asia/Kolkata"), 330);
  assert.equal(getZoneOffsetMinutes(summer, "Asia/Kathmandu"), 345);
  assert.equal(getZoneOffsetMinutes(winter, "Australia/Adelaide"), 630);
  assert.equal(getZoneOffsetMinutes(new Date("2026-07-15T12:00:00Z"), "Australia/Adelaide"), 570);

  const indiaFromUtc = getCitySnapshot(summer, "Asia/Kolkata", "UTC");
  assert.equal(indiaFromUtc.offsetFromLocalMinutes, 330);
  assert.equal(indiaFromUtc.offsetLabel, "+5:30 ahead");
  assert.equal(indiaFromUtc.utcOffsetLabel, "UTC+05:30");

  const nepalFromUtc = getCitySnapshot(summer, "Asia/Kathmandu", "UTC");
  assert.equal(nepalFromUtc.offsetFromLocalMinutes, 345);
  assert.equal(nepalFromUtc.offsetLabel, "+5:45 ahead");

  const adelaideSummer = getCitySnapshot(winter, "Australia/Adelaide", "UTC");
  assert.equal(adelaideSummer.offsetLabel, "+10:30 ahead");

  assert.equal(formatOffsetDifference(0), "Same time as you");
  assert.equal(formatOffsetDifference(-300), "-5:00 behind");
});

test("Today / Tomorrow / Yesterday and day/night state follow local dates", () => {
  const instant = new Date("2026-12-30T23:30:00Z");
  const tokyo = getCitySnapshot(instant, "Asia/Tokyo", "America/New_York");
  assert.equal(tokyo.relation, "tomorrow");
  assert.equal(tokyo.relationLabel, "Tomorrow");
  assert.equal(tokyo.dayState, "day");
  assert.equal(tokyo.dayStateLabel, "Day");

  const newYork = getCitySnapshot(instant, "America/New_York", "America/New_York");
  assert.equal(newYork.relation, "today");
  assert.equal(newYork.relationLabel, "Today");
  assert.equal(newYork.dayState, "night");
  assert.equal(newYork.dayStateLabel, "Night");

  const kiritimati = new Date("2026-12-30T12:00:00Z");
  const honolulu = getCitySnapshot(kiritimati, "Pacific/Honolulu", "Pacific/Kiritimati");
  assert.equal(honolulu.relation, "yesterday");
  assert.equal(honolulu.relationLabel, "Yesterday");

  assert.equal(getDayRelation("2026-12-31", "2026-12-30"), "tomorrow");
  assert.equal(getDayRelation("2026-12-29", "2026-12-30"), "yesterday");
  assert.equal(getDayRelation("2026-12-30", "2026-12-30"), "today");
  assert.equal(getDayState({ hour: 5 }), "night");
  assert.equal(getDayState({ hour: 6 }), "day");
  assert.equal(getDayState({ hour: 18 }), "night");
});

test("planner day handles DST days and working-hour overlap", () => {
  const springStart = getPlannerWindowStart("2026-03-08", "America/New_York");
  assert.equal(springStart.toISOString(), "2026-03-08T05:00:00.000Z");

  const springDay = buildPlannerDay({
    date: "2026-03-08",
    localZone: "America/New_York",
    cities: [{ city: "New York", zone: "America/New_York" }],
  });
  // 02:00 is skipped: 07:00Z is 03:00 EDT, three hours after local midnight.
  const threeHoursIn = new Date(springDay.windowStartMs + 3 * 3600000);
  assert.equal(getZonedClockParts(threeHoursIn, "America/New_York").hour, 4);
  assert.equal(springDay.rulerMarks.find((mark) => mark.minute === 180)?.hour, 4);
  const springWorking = springDay.cities[0].workingSlots.filter(Boolean).length;
  assert.equal(springWorking, 36);
  assert.equal(springDay.overlapSlots.filter(Boolean).length, 36);

  const fallDay = buildPlannerDay({
    date: "2026-11-01",
    localZone: "America/New_York",
    cities: [{ city: "New York", zone: "America/New_York" }],
  });
  assert.equal(new Date(fallDay.windowStartMs).toISOString(), "2026-11-01T04:00:00.000Z");
  const fallWorking = fallDay.cities[0].workingSlots.filter(Boolean).length;
  assert.equal(fallWorking, 36);
  assert.equal(fallDay.overlapSlots.filter(Boolean).length, 36);

  // Half-hour offset: Kolkata's 09:00 starts at 03:30 UTC in winter London.
  const day = buildPlannerDay({
    date: "2026-01-15",
    localZone: "Europe/London",
    cities: [
      { city: "London", zone: "Europe/London" },
      { city: "New Delhi / Mumbai", zone: "Asia/Kolkata" },
    ],
  });
  const london = day.cities[0];
  const kolkata = day.cities[1];
  assert.equal(london.workingSlots.filter(Boolean).length, 36);
  assert.equal(kolkata.workingSlots.filter(Boolean).length, 36);
  assert.equal(kolkata.workingSlots.findIndex(Boolean), 14);
  assert.equal(day.overlapSlots.filter(Boolean).length, 14);
  assert.deepEqual(day.overlapRanges, [{ startMinute: 540, endMinute: 750 }]);

  const view = buildPlannerView(day, 600, false);
  assert.equal(view.localTimeAtMarker, "10:00");
  assert.equal(view.overlapLabel, "09:00–12:30 your time");
  assert.equal(view.strips[0].localTimeAtMarker, "10:00");
  assert.equal(view.strips[0].isWorkingAtMarker, true);
  assert.equal(view.strips[1].localTimeAtMarker, "15:30");
  assert.equal(view.strips[1].isWorkingAtMarker, true);
  assert.equal(view.strips[1].offsetLabel, "+5:30 ahead");
  assert.match(view.summary, /Meeting planner — Thursday, January 15, 2026/);
  assert.match(view.summary, /Your time \(Europe\/London\): 10:00/);
  assert.match(view.summary, /New Delhi \/ Mumbai \(Asia\/Kolkata\): 15:30/);
  assert.match(view.summary, /Overlap: 09:00–12:30 your time/);

  const view12 = buildPlannerView(day, 600, true);
  assert.equal(view12.localTimeAtMarker, "10:00 AM");
  assert.equal(view12.strips[1].localTimeAtMarker, "3:30 PM");
  assert.equal(view12.rulerMarks[0].label, "12a");

  const evening = buildPlannerView(day, 60, false);
  assert.equal(evening.strips[0].localTimeAtMarker, "01:00");
  assert.equal(evening.strips[0].isWorkingAtMarker, false);
  assert.equal(evening.strips[1].localTimeAtMarker, "06:30");
  assert.equal(evening.strips[1].isWorkingAtMarker, false);
  assert.match(evening.summary, /outside working hours/);
});

test("planner reports no overlap when working hours never line up", () => {
  const day = buildPlannerDay({
    date: "2026-06-01",
    localZone: "America/New_York",
    cities: [
      { city: "New York", zone: "America/New_York" },
      { city: "Tokyo", zone: "Asia/Tokyo" },
    ],
  });
  assert.equal(day.overlapRanges.length, 0);
  assert.equal(day.overlapSlots.some(Boolean), false);
  const view = buildPlannerView(day, 600, false);
  assert.equal(view.overlapLabel, "No shared working hours");
  assert.match(view.summary, /Overlap: No shared working hours/);
});

test("planner working hours can be edited and normalized", () => {
  assert.deepEqual(normalizeWorkingHours(), { start: 9, end: 18 });
  assert.deepEqual(normalizeWorkingHours({ start: 18, end: 9 }), { start: 18, end: 19 });
  assert.deepEqual(normalizeWorkingHours({ start: 0, end: 24 }), { start: 0, end: 24 });
  assert.deepEqual(normalizeWorkingHours({ start: 23, end: 24 }), { start: 23, end: 24 });

  const day = buildPlannerDay({
    date: "2026-01-15",
    localZone: "Europe/London",
    cities: [
      { city: "London", zone: "Europe/London", workingHours: { start: 9, end: 12 } },
    ],
  });
  assert.equal(day.overlapSlots.filter(Boolean).length, 12);
  const view = buildPlannerView(day, 11 * 60, false);
  assert.equal(view.strips[0].isWorkingAtMarker, true);
  const after = buildPlannerView(day, 12 * 60, false);
  assert.equal(after.strips[0].isWorkingAtMarker, false);
});

test("planner marker snaps to quarter hours and date helpers validate", () => {
  assert.equal(snapPlannerMinutes(0), 0);
  assert.equal(snapPlannerMinutes(7), 0);
  assert.equal(snapPlannerMinutes(8), 15);
  assert.equal(snapPlannerMinutes(607), 600);
  assert.equal(snapPlannerMinutes(1439), 1425);
  assert.equal(snapPlannerMinutes(-20), 0);
  assert.equal(snapPlannerMinutes(2000), 1425);

  assert.equal(isValidDateString("2026-12-30"), true);
  assert.equal(isValidDateString("2026-02-29"), false);
  assert.equal(isValidDateString("2024-02-29"), true);
  assert.equal(isValidDateString("30-12-2026"), false);
  assert.throws(() => getPlannerWindowStart("2026-02-29", "UTC"));
});

test("ICS export uses the selected local wall time even for half-hour zones", () => {
  const day = buildPlannerDay({
    date: "2026-06-01",
    localZone: "Asia/Kolkata",
    cities: [{ city: "Kolkata", zone: "Asia/Kolkata" }],
  });
  const view = buildPlannerView(day, 9 * 60 + 30, false);
  assert.equal(view.localTimeAtMarker, "09:30");
  assert.equal(view.markerInstant.toISOString(), "2026-06-01T04:00:00.000Z");

  const ics = buildIcsInvite({
    title: "Meeting — Tue, Jun 2",
    description: "Line one\nLine two; with, punctuation",
    start: view.markerInstant,
    durationMinutes: 60,
    stamp: new Date("2026-06-01T01:02:03Z"),
  });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nDTSTAMP:20260601T010203Z\r\n/);
  assert.match(ics, /\r\nDTSTART:20260601T040000Z\r\n/);
  assert.match(ics, /\r\nDTEND:20260601T050000Z\r\n/);
  assert.match(ics, /\r\nSUMMARY:Meeting — Tue\\, Jun 2\r\n/);
  assert.match(ics, /\r\nDESCRIPTION:Line one\\nLine two\\; with\\, punctuation\r\n/);
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
});

test("second-boundary scheduling waits until the next whole second", () => {
  assert.equal(msUntilNextSecond(1000), 1000);
  assert.equal(msUntilNextSecond(1250), 750);
  assert.equal(msUntilNextSecond(999), 1);
  assert.equal(msUntilNextSecond(0), 1000);
});
