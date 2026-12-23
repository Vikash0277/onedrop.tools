import test from "node:test";
import assert from "node:assert/strict";
import { formatGps, parseExif } from "../exifReader";

interface TestEntry {
  tag: number;
  type: number;
  values: number[] | string;
}

function buildIfd(
  entries: TestEntry[],
  extraOffset: number,
  little = true,
  pointerOffset = 0
): { bytes: Uint8Array; size: number } {
  const headerSize = 2 + entries.length * 12 + 4;
  const chunks: number[] = [];
  const pushU16 = (arr: number[], value: number) => {
    arr.push(little ? value & 0xff : (value >> 8) & 0xff, little ? (value >> 8) & 0xff : value & 0xff);
  };
  const pushU32 = (arr: number[], value: number) => {
    const bytes = [value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >>> 24) & 0xff];
    arr.push(...(little ? bytes : bytes.reverse()));
  };

  pushU16(chunks, entries.length);
  let dataOffset = extraOffset + pointerOffset + headerSize;
  const data: number[] = [];

  // First pass computes data area sizes.
  const encoded = entries.map((entry) => {
    if (typeof entry.values === "string") {
      const bytes = [...Buffer.from(entry.values, "latin1"), 0];
      return {
        ...entry,
        type: 2,
        count: bytes.length,
        bytes,
      };
    }
    const bytes: number[] = [];
    for (const value of entry.values) {
      if (entry.type === 3) pushU16(bytes, value);
      else if (entry.type === 4) pushU32(bytes, value);
      else if (entry.type === 5) pushU32(bytes, value);
      else bytes.push(value);
    }
    return { ...entry, count: entry.values.length, bytes };
  });

  const localData: number[] = [];
  for (const entry of encoded) {
    pushU16(chunks, entry.tag);
    pushU16(chunks, entry.type);
    pushU32(chunks, entry.count);
    if (entry.bytes.length <= 4) {
      const inline = [...entry.bytes];
      while (inline.length < 4) inline.push(0);
      chunks.push(...inline);
    } else {
      if (entry.tag === 0x8769 || entry.tag === 0x8825) {
        pushU32(chunks, entry.values as unknown as number);
      } else {
        pushU32(chunks, dataOffset);
        localData.push(...entry.bytes);
        dataOffset += entry.bytes.length;
      }
    }
  }
  pushU32(chunks, 0);
  chunks.push(...localData);
  return { bytes: new Uint8Array([...chunks, ...data]), size: chunks.length + data.length };
}

function makeTiff(): Uint8Array {
  // TIFF header + IFD0 at 8. Exif IFD and GPS IFD placed after IFD0 using fixed offsets.
  const tiffHeader = [0x49, 0x49, 0x2a, 0x00, 8, 0, 0, 0];
  const ifd0Base = 8;

  // Build IFD0 with 4 inline/short + 2 pointers; reserve pointer values via placeholder pass.
  const make = (pointerExif: number, pointerGps: number, exifOffset: number, gpsOffset: number) => {
    const u16 = (v: number) => [v & 0xff, (v >> 8) & 0xff];
    const u32 = (v: number) => [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff];
    const ascii = (s: string) => [...Buffer.from(s, "latin1"), 0];
    const entries: number[] = [];
    const add = (tag: number, type: number, count: number, value: number[]) => {
      entries.push(...u16(tag), ...u16(type), ...u32(count), ...value);
    };
    const addAscii = (tag: number, text: string, dataStart: number) => {
      add(tag, 2, text.length + 1, u32(dataStart));
    };
    const addShort = (tag: number, value: number) => add(tag, 3, 1, [...u16(value), 0, 0]);
    const addLong = (tag: number, value: number) => add(tag, 4, 1, u32(value));
    const addRational = (tag: number, num: number, den: number, dataStart: number) =>
      add(tag, 5, 1, u32(dataStart));

    let dataStart = ifd0Base + 2 + 12 * 8 + 4;
    entries.push(...u16(8));
    addShort(0x0112, 6);
    addLong(0x0100, 4000);
    addLong(0x0101, 3000);
    addAscii(0x010f, "TestCam", dataStart); dataStart += 8;
    addAscii(0x0110, "Model X", dataStart); dataStart += 8;
    addRational(0x011a, 300, 1, dataStart); dataStart += 8;
    addLong(0x8769, exifOffset);
    addLong(0x8825, gpsOffset);
    entries.push(...u32(0));

    const offsetAfterIfd0 = ifd0Base + 2 + 12 * 8 + 4 + 8 + 8 + 8;
    // Actual data starts right after IFD0 body+data; compute exact offsets.
    const dataBytes = [
      ...ascii("TestCam"),
      ...ascii("Model X"),
      ...u32(300), ...u32(1),
    ];
    const ifd0End = ifd0Base + 2 + 12 * 8 + 4 + dataBytes.length;
    // Fix ascii offsets (we added before knowing), so rebuild with correct offsets.
    entries.length = 0;
    dataStart = ifd0Base + 2 + 12 * 8 + 4;
    entries.push(...u16(8));
    addShort(0x0112, 6);
    addLong(0x0100, 4000);
    addLong(0x0101, 3000);
    addAscii(0x010f, "TestCam", dataStart); dataStart += 8;
    addAscii(0x0110, "Model X", dataStart); dataStart += 8;
    addRational(0x011a, 300, 1, dataStart); dataStart += 8;
    addLong(0x8769, exifOffset);
    addLong(0x8825, gpsOffset);
    entries.push(...u32(0));
    return { entries: new Uint8Array([...entries, ...dataBytes]), end: ifd0End };
  };

  // Choose offsets: IFD0 size = 8 (header) offset... compute using placeholder size.
  const placeholder = make(0, 0, 0, 0);
  const exifOffset = ifd0Base + placeholder.entries.length;
  // Exif IFD: 4 entries: ExposureTime, FNumber, ISO, FocalLength; 2 rationals in data area.
  const exifBodyLen = 2 + 3 * 12 + 4;
  const exifDataStart = exifOffset + exifBodyLen;
  const gpsOffset = exifDataStart + 16;
  const gpsBodyLen = 2 + 5 * 12 + 4;
  const gpsDataStart = gpsOffset + gpsBodyLen;

  const u16 = (v: number) => [v & 0xff, (v >> 8) & 0xff];
  const u32 = (v: number) => [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff];
  const exif: number[] = [];
  exif.push(...u16(4));
  // ExposureTime 1/125
  exif.push(...u16(0x829a), ...u16(5), ...u32(1), ...u32(exifDataStart));
  // FNumber 28/10
  exif.push(...u16(0x829d), ...u16(5), ...u32(1), ...u32(exifDataStart + 8));
  // ISO 200 inline
  exif.push(...u16(0x8827), ...u16(3), ...u32(1), ...u16(200), 0, 0);
  // FocalLength 50/1? place after rationals at gpsOffset? no need; use inline SHORT? Use rational values at exifDataStart+16 but gpsOffset assumes +16. Let's skip focal length? Keep 3 entries: adjust.
  exif.length = 0;
  exif.push(...u16(3));
  exif.push(...u16(0x829a), ...u16(5), ...u32(1), ...u32(exifDataStart));
  exif.push(...u16(0x829d), ...u16(5), ...u32(1), ...u32(exifDataStart + 8));
  exif.push(...u16(0x8827), ...u16(3), ...u32(1), ...u16(200), 0, 0);
  exif.push(...u32(0));
  exif.push(...u32(1), ...u32(125), ...u32(28), ...u32(10));

  const gps: number[] = [];
  gps.push(...u16(5));
  // Latitude ref "N"
  gps.push(...u16(0x0001), ...u16(2), ...u32(2), ...Buffer.from("N\0"), 0, 0);
  // Latitude 28/1, 36/1, 50/1
  gps.push(...u16(0x0002), ...u16(5), ...u32(3), ...u32(gpsDataStart));
  // Longitude ref "E"
  gps.push(...u16(0x0003), ...u16(2), ...u32(2), ...Buffer.from("E\0"), 0, 0);
  // Longitude 77/1, 12/1, 30/1
  gps.push(...u16(0x0004), ...u16(5), ...u32(3), ...u32(gpsDataStart + 24));
  // Altitude 216/1 at gpsDataStart + 48
  gps.push(...u16(0x0006), ...u16(5), ...u32(1), ...u32(gpsDataStart + 48));
  gps.push(...u32(0));
  gps.push(
    ...u32(28), ...u32(1), ...u32(36), ...u32(1), ...u32(50), ...u32(1),
    ...u32(77), ...u32(1), ...u32(12), ...u32(1), ...u32(30), ...u32(1),
    ...u32(216), ...u32(1)
  );

  const actualIfd0 = make(0, 0, exifOffset, gpsOffset);
  // Recompute because make used offsets but same length regardless.
  const all = [
    ...tiffHeader,
    ...actualIfd0.entries,
    ...exif,
    ...gps,
  ];
  // Exif offset should equal 8 + entries length; yes.
  return new Uint8Array(all);
}

function wrapJpeg(tiff: Uint8Array): Uint8Array {
  const length = tiff.length + 8;
  const header = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe1,
    (length >> 8) & 0xff, length & 0xff,
    0x45, 0x78, 0x69, 0x66, 0, 0,
  ]);
  return new Uint8Array([...header, ...tiff, 0xff, 0xd9]);
}

test("parse JPEG EXIF metadata, camera settings and GPS", () => {
  const tiff = makeTiff();
  const bytes = wrapJpeg(tiff);
  const result = parseExif(bytes);
  assert.equal(result.found, true);
  assert.equal(result.container, "jpeg");
  const values = Object.fromEntries(result.tags.map((tag) => [tag.name, tag.value]));
  assert.equal(values["Camera Make"], "TestCam");
  assert.equal(values["Camera Model"], "Model X");
  assert.match(values["Orientation"], /Rotated 90° CW/);
  assert.equal(values["Exposure Time"], "1/125 s");
  assert.equal(values["Aperture (F-Number)"], "f/2.8");
  assert.equal(values["ISO Speed"], "200");
  assert.match(values["GPS Latitude"], /28°/);
  assert.ok(result.gps);
  assert.ok(Math.abs(result.gps.latitude - (28 + 36 / 60 + 50 / 3600)) < 1e-6);
  assert.ok(Math.abs(result.gps.longitude - (77 + 12 / 60 + 30 / 3600)) < 1e-6);
  assert.equal(result.gps.altitude, 216);
  assert.match(formatGps(result.gps), /28\.614|77\.208/);
});

test("parse raw TIFF and reject missing or malformed metadata", () => {
  const raw = parseExif(makeTiff());
  assert.equal(raw.found, true);
  assert.equal(raw.container, "tiff");
  assert.ok(raw.tags.length >= 8);

  const none = parseExif(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]));
  assert.equal(none.found, false);
  // TIFF header claiming a bad IFD offset should return an error, not throw.
  const broken = new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0xff, 0xff, 0xff, 0x7f]);
  const parsed = parseExif(broken);
  assert.equal(parsed.found, true);
  assert.deepEqual(parsed.tags, []);
});
