export type ExifGroup = "IFD0" | "Exif" | "GPS" | "Interop";

export interface ExifTagInfo {
  tag: number;
  name: string;
  group: ExifGroup;
  value: string;
}

export interface ExifGps {
  latitude: number;
  longitude: number;
  altitude?: number;
}

export interface ExifResult {
  found: boolean;
  container: "jpeg" | "png" | "tiff" | "none";
  tags: ExifTagInfo[];
  gps?: ExifGps;
  error?: string;
}

interface RawValue {
  type: number;
  count: number;
  numbers: number[];
  text: string;
}

interface ParsedTag {
  tag: number;
  group: ExifGroup;
  raw: RawValue;
}

const TYPE_SIZES: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  6: 1,
  7: 1,
  8: 2,
  9: 4,
  10: 8,
  11: 4,
  12: 8,
};

const TAG_NAMES: Record<number, string> = {
  0x0100: "Image Width",
  0x0101: "Image Height",
  0x0102: "Bits per Sample",
  0x0103: "Compression",
  0x0106: "Photometric Interpretation",
  0x010e: "Image Description",
  0x010f: "Camera Make",
  0x0110: "Camera Model",
  0x0112: "Orientation",
  0x011a: "X Resolution",
  0x011b: "Y Resolution",
  0x0128: "Resolution Unit",
  0x0131: "Software",
  0x0132: "File Modified",
  0x013b: "Artist",
  0x0213: "YCbCr Positioning",
  0x8298: "Copyright",
  0x829a: "Exposure Time",
  0x829d: "Aperture (F-Number)",
  0x8769: "Exif IFD Pointer",
  0x8822: "Exposure Program",
  0x8827: "ISO Speed",
  0x882a: "Time Zone Offset",
  0x9000: "Exif Version",
  0x9003: "Date Taken",
  0x9004: "Date Digitized",
  0x9010: "Offset Time",
  0x9011: "Offset Time Original",
  0x9012: "Offset Time Digitized",
  0x9101: "Components Configuration",
  0x9201: "Shutter Speed Value",
  0x9202: "Aperture Value",
  0x9203: "Brightness Value",
  0x9204: "Exposure Bias",
  0x9205: "Max Aperture Value",
  0x9207: "Metering Mode",
  0x9208: "Light Source",
  0x9209: "Flash",
  0x920a: "Focal Length",
  0x9214: "Subject Area",
  0x927c: "Maker Note",
  0x9286: "User Comment",
  0xa000: "FlashPix Version",
  0xa001: "Color Space",
  0xa002: "Pixel X Dimension",
  0xa003: "Pixel Y Dimension",
  0xa005: "Interoperability IFD Pointer",
  0xa20e: "Focal Plane X Resolution",
  0xa20f: "Focal Plane Y Resolution",
  0xa210: "Focal Plane Resolution Unit",
  0xa402: "Exposure Mode",
  0xa403: "White Balance",
  0xa404: "Digital Zoom Ratio",
  0xa405: "Focal Length (35 mm)",
  0xa406: "Scene Capture Type",
  0xa408: "Contrast",
  0xa409: "Saturation",
  0xa40a: "Sharpness",
  0xa40c: "Subject Distance Range",
  0xa420: "Image Unique ID",
  0xa430: "Camera Owner",
  0xa431: "Body Serial Number",
  0xa432: "Lens Specification",
  0xa433: "Lens Make",
  0xa434: "Lens Model",
  0xa435: "Lens Serial Number",
  0x0001: "GPS Latitude Ref",
  0x0002: "GPS Latitude",
  0x0003: "GPS Longitude Ref",
  0x0004: "GPS Longitude",
  0x0005: "GPS Altitude Ref",
  0x0006: "GPS Altitude",
  0x0007: "GPS Time Stamp",
  0x001d: "GPS Date Stamp",
};

const ORIENTATION_NAMES: Record<number, string> = {
  1: "Normal",
  2: "Mirrored horizontally",
  3: "Rotated 180°",
  4: "Mirrored vertically",
  5: "Mirrored and rotated 90° CW",
  6: "Rotated 90° CW",
  7: "Mirrored and rotated 90° CCW",
  8: "Rotated 90° CCW",
};

const EXPOSURE_PROGRAM_NAMES: Record<number, string> = {
  0: "Not defined",
  1: "Manual",
  2: "Program AE",
  3: "Aperture priority",
  4: "Shutter priority",
  5: "Creative program",
  6: "Action program",
  7: "Portrait mode",
  8: "Landscape mode",
};

function decodeText(bytes: Uint8Array, start: number, length: number): string {
  const slice = bytes.subarray(start, start + length);
  let text = "";
  for (const byte of slice) {
    if (byte === 0) break;
    text += String.fromCharCode(byte);
  }
  return text.replace(/\s+$/g, "").trim();
}

function findTiffStart(bytes: Uint8Array): { container: ExifResult["container"]; offset: number } | null {
  if (bytes.length >= 8) {
    const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (pngSignature.every((value, index) => bytes[index] === value)) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let offset = 8;
      while (offset + 12 <= bytes.length) {
        const length = view.getUint32(offset, false);
        const type = decodeText(bytes, offset + 4, 4);
        const dataStart = offset + 8;
        if (type === "eXIf") {
          if (dataStart + length > bytes.length) return null;
          return { container: "png", offset: dataStart };
        }
        if (type === "IEND") break;
        offset = dataStart + length + 4;
      }
      return null;
    }
  }

  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break;
      while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
      if (offset >= bytes.length) break;
      const marker = bytes[offset];
      offset += 1;
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > bytes.length) break;
      const length = view.getUint16(offset, false);
      if (length < 2 || offset + length > bytes.length) break;
      const dataStart = offset + 2;
      if (
        marker === 0xe1 &&
        length >= 8 &&
        bytes[dataStart] === 0x45 &&
        bytes[dataStart + 1] === 0x78 &&
        bytes[dataStart + 2] === 0x69 &&
        bytes[dataStart + 3] === 0x66 &&
        bytes[dataStart + 4] === 0 &&
        bytes[dataStart + 5] === 0
      ) {
        return { container: "jpeg", offset: dataStart + 6 };
      }
      offset += length;
    }
    return null;
  }

  if (
    bytes.length >= 8 &&
    ((bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
      (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a))
  ) {
    return { container: "tiff", offset: 0 };
  }

  return null;
}

function groupForPointer(tag: number): ExifGroup | null {
  if (tag === 0x8769) return "Exif";
  if (tag === 0x8825) return "GPS";
  if (tag === 0xa005) return "Interop";
  return null;
}

export function parseExif(bytes: Uint8Array): ExifResult {
  const located = findTiffStart(bytes);
  if (!located) return { found: false, container: "none", tags: [] };

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tiff = located.offset;

  try {
    if (tiff + 8 > bytes.length) throw new Error("Missing TIFF header.");
    const byteOrder = bytes[tiff];
    let little: boolean;
    if (byteOrder === 0x49 && bytes[tiff + 1] === 0x49) little = true;
    else if (byteOrder === 0x4d && bytes[tiff + 1] === 0x4d) little = false;
    else throw new Error("Unknown byte order.");
    if (view.getUint16(tiff + 2, little) !== 42) throw new Error("Invalid TIFF signature.");
    const nextOffset = view.getUint32(tiff + 4, little);
    if (nextOffset === 0) return { found: true, container: located.container, tags: [] };

    const parsed: ParsedTag[] = [];
    const visited = new Set<number>();

    const readValue = (type: number, count: number, dataAbs: number, tag: number): RawValue => {
      const size = TYPE_SIZES[type] ?? 1;
      const total = count * size;
      const numbers: number[] = [];
      const maxNumbers = Math.min(count, 64);

      if (type === 2) {
        return { type, count, numbers, text: decodeText(bytes, dataAbs, total) };
      }
      if (type === 7 && (tag === 0x9000 || tag === 0xa000)) {
        return { type, count, numbers, text: decodeText(bytes, dataAbs, total) };
      }

      if (type === 1 || type === 6 || type === 7) {
        for (let index = 0; index < maxNumbers; index += 1) numbers.push(bytes[dataAbs + index]);
      } else if (type === 3) {
        for (let index = 0; index < maxNumbers; index += 1) {
          numbers.push(view.getUint16(dataAbs + index * 2, little));
        }
      } else if (type === 8) {
        for (let index = 0; index < maxNumbers; index += 1) {
          const value = view.getInt16(dataAbs + index * 2, little);
          numbers.push(value);
        }
      } else if (type === 4 || type === 13) {
        for (let index = 0; index < maxNumbers; index += 1) {
          numbers.push(view.getUint32(dataAbs + index * 4, little));
        }
      } else if (type === 9) {
        for (let index = 0; index < maxNumbers; index += 1) {
          numbers.push(view.getInt32(dataAbs + index * 4, little));
        }
      } else if (type === 5 || type === 10) {
        const pairs = Math.min(count, 32);
        for (let index = 0; index < pairs; index += 1) {
          const numerator =
            type === 5
              ? view.getUint32(dataAbs + index * 8, little)
              : view.getInt32(dataAbs + index * 8, little);
          const denominator =
            type === 5
              ? view.getUint32(dataAbs + index * 8 + 4, little)
              : view.getInt32(dataAbs + index * 8 + 4, little);
          numbers.push(numerator);
          numbers.push(denominator);
        }
      } else if (type === 11) {
        for (let index = 0; index < maxNumbers; index += 1) {
          numbers.push(view.getFloat32(dataAbs + index * 4, little));
        }
      } else if (type === 12) {
        for (let index = 0; index < maxNumbers; index += 1) {
          numbers.push(view.getFloat64(dataAbs + index * 8, little));
        }
      }
      return { type, count, numbers, text: "" };
    };

    const parseIfd = (relativeOffset: number, group: ExifGroup, depth: number): void => {
      if (depth > 4 || relativeOffset <= 0 || visited.has(relativeOffset)) return;
      visited.add(relativeOffset);

      const ifdAbs = tiff + relativeOffset;
      if (ifdAbs + 2 > bytes.length) return;
      const count = view.getUint16(ifdAbs, little);
      if (count > 512) return;
      if (ifdAbs + 2 + count * 12 > bytes.length) return;

      for (let index = 0; index < count; index += 1) {
        const entryAbs = ifdAbs + 2 + index * 12;
        const tag = view.getUint16(entryAbs, little);
        const type = view.getUint16(entryAbs + 2, little);
        const valueCount = view.getUint32(entryAbs + 4, little);
        const size = TYPE_SIZES[type];
        if (!size || valueCount > 1_000_000) continue;
        const total = valueCount * size;
        const valueAbs =
          total <= 4 ? entryAbs + 8 : tiff + view.getUint32(entryAbs + 8, little);
        if (valueAbs < 0 || valueAbs + total > bytes.length) continue;

        const raw = readValue(type, valueCount, valueAbs, tag);
        const pointerGroup = groupForPointer(tag);
        if (pointerGroup) {
          const pointer = raw.numbers[0];
          if (pointer && pointer > 0) parseIfd(pointer, pointerGroup, depth + 1);
          continue;
        }
        parsed.push({ tag, group, raw });
      }
    };

    parseIfd(nextOffset, "IFD0", 0);

    // Some files chain additional IFDs; only follow a short, safe chain.
    if (nextOffset > 0 && parsed.length === 0) {
      parseIfd(nextOffset, "IFD0", 0);
    }

    const tags: ExifTagInfo[] = [];
    let latRef = "";
    let lonRef = "";
    let altitudeRef = 0;
    let latDms: number[] = [];
    let lonDms: number[] = [];

    for (const item of parsed) {
      const { tag, group, raw } = item;
      if (tag === 0x927c || tag === 0x9286) continue; // opaque maker notes / user comments
      if (group === "GPS") {
        if (tag === 0x0001) {
          latRef = raw.text || String.fromCharCode(...raw.numbers);
          continue;
        }
        if (tag === 0x0003) {
          lonRef = raw.text || String.fromCharCode(...raw.numbers);
          continue;
        }
        if (tag === 0x0005) {
          altitudeRef = raw.numbers[0] ?? 0;
          continue;
        }
        if (tag === 0x0002) latDms = rationalList(raw);
        if (tag === 0x0004) lonDms = rationalList(raw);
      }

      const baseName = TAG_NAMES[tag] ?? `Tag 0x${tag.toString(16).padStart(4, "0")}`;
      const name = group === "GPS" && !baseName.startsWith("GPS ") ? `GPS ${baseName}` : baseName;
      const value = formatRawValue(tag, group, raw);
      if (value !== "") tags.push({ tag, name, group, value });
    }

    const gps = buildGps(latRef, latDms, lonRef, lonDms, altitudeRef, parsed);
    return { found: true, container: located.container, tags, gps };
  } catch (error) {
    return {
      found: false,
      container: located.container,
      tags: [],
      error: error instanceof Error ? error.message : "Could not parse EXIF metadata.",
    };
  }
}

function rationalList(raw: RawValue): number[] {
  if (raw.numbers.length < 2) return [];
  const result: number[] = [];
  for (let index = 0; index + 1 < raw.numbers.length; index += 2) {
    const numerator = raw.numbers[index];
    const denominator = raw.numbers[index + 1];
    result.push(denominator === 0 ? 0 : numerator / denominator);
  }
  return result;
}

function firstRational(raw: RawValue): number | null {
  if (raw.type === 5 || raw.type === 10) {
    if (raw.numbers.length < 2) return null;
    return raw.numbers[1] === 0 ? null : raw.numbers[0] / raw.numbers[1];
  }
  return raw.numbers.length > 0 ? raw.numbers[0] : null;
}

function trimNumber(value: number, digits = 2): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
}

function dmsToText(parts: number[], positiveRef: string): string {
  if (parts.length === 0) return "";
  const [degrees = 0, minutes = 0, seconds = 0] = parts;
  const ref = positiveRef ? ` ${positiveRef}` : "";
  return `${trimNumber(degrees, 0)}° ${trimNumber(minutes, 0)}' ${trimNumber(seconds, 2)}"${ref}`;
}

function formatRawValue(tag: number, group: ExifGroup, raw: RawValue): string {
  if (raw.type === 2) return raw.text;
  if (raw.text) return raw.text;

  if (group === "GPS") {
    if (tag === 0x0002 || tag === 0x0004) return dmsToText(rationalList(raw), "");
    if (tag === 0x0006) {
      const value = firstRational(raw);
      return value === null ? "" : `${trimNumber(value, 1)} m`;
    }
    if (tag === 0x0007) {
      const parts = rationalList(raw);
      return parts.map((part) => String(Math.floor(part)).padStart(2, "0")).join(":");
    }
    if (tag === 0x001d) return raw.text || raw.numbers.map((n) => String(n)).join("");
    return raw.numbers.map((n) => trimNumber(n, 4)).join(", ");
  }

  switch (tag) {
    case 0x0112: {
      const value = raw.numbers[0];
      return `${value} (${ORIENTATION_NAMES[value] ?? "Unknown"})`;
    }
    case 0x0128:
    case 0xa210: {
      const value = raw.numbers[0];
      return value === 2 ? "inches" : value === 3 ? "centimeters" : "none";
    }
    case 0x8822: {
      const value = raw.numbers[0];
      return EXPOSURE_PROGRAM_NAMES[value] ?? String(value);
    }
    case 0x829a: {
      const value = firstRational(raw);
      if (value === null) return raw.numbers.join("/");
      if (value > 0 && value < 1) return `1/${Math.round(1 / value)} s`;
      return `${trimNumber(value, 2)} s`;
    }
    case 0x829d: {
      const value = firstRational(raw);
      return value === null ? "" : `f/${trimNumber(value, 1)}`;
    }
    case 0x920a: {
      const value = firstRational(raw);
      return value === null ? "" : `${trimNumber(value, 1)} mm`;
    }
    case 0x9204: {
      const value = firstRational(raw);
      if (value === null) return "";
      return `${value > 0 ? "+" : ""}${trimNumber(value, 2)} EV`;
    }
    case 0x9209: {
      const value = raw.numbers[0] ?? 0;
      return value & 1 ? "Fired" : "Did not fire";
    }
    case 0xa402: {
      const value = raw.numbers[0];
      return value === 0 ? "Auto" : value === 1 ? "Manual" : value === 2 ? "Auto bracket" : String(value);
    }
    case 0xa403: {
      const value = raw.numbers[0];
      return value === 0 ? "Auto" : value === 1 ? "Manual" : String(value);
    }
    case 0xa001: {
      const value = raw.numbers[0];
      return value === 1 ? "sRGB" : value === 2 ? "Adobe RGB" : String(value ?? "");
    }
    case 0x9207: {
      const names: Record<number, string> = {
        0: "Unknown",
        1: "Average",
        2: "Center-weighted average",
        3: "Spot",
        4: "Multi-spot",
        5: "Pattern",
        6: "Partial",
      };
      const value = raw.numbers[0];
      return names[value] ?? String(value);
    }
    default:
      break;
  }

  if (raw.type === 5 || raw.type === 10) {
    return rationalList(raw)
      .map((value) => trimNumber(value, 4))
      .join(", ");
  }
  return raw.numbers.map((value) => trimNumber(value, 4)).join(", ");
}

function buildGps(
  latRef: string,
  latDms: number[],
  lonRef: string,
  lonDms: number[],
  altitudeRef: number,
  parsed: ParsedTag[]
): ExifGps | undefined {
  const toDecimal = (parts: number[], ref: string): number | null => {
    if (parts.length < 2) return null;
    const [degrees = 0, minutes = 0, seconds = 0] = parts;
    let value = Math.abs(degrees) + minutes / 60 + seconds / 3600;
    const upper = ref.trim().toUpperCase();
    if (upper === "S" || upper === "W") value = -value;
    return Number.isFinite(value) ? value : null;
  };
  const latitude = toDecimal(latDms, latRef);
  const longitude = toDecimal(lonDms, lonRef);
  if (latitude === null || longitude === null) return undefined;

  let altitude: number | undefined;
  const altTag = parsed.find((item) => item.group === "GPS" && item.tag === 0x0006);
  if (altTag) {
    const value = firstRational(altTag.raw);
    if (value !== null) altitude = altitudeRef === 1 ? -value : value;
  }
  return { latitude, longitude, altitude };
}

export function formatGps(gps: ExifGps): string {
  const latDir = gps.latitude >= 0 ? "N" : "S";
  const lonDir = gps.longitude >= 0 ? "E" : "W";
  return `${Math.abs(gps.latitude).toFixed(6)}° ${latDir}, ${Math.abs(gps.longitude).toFixed(6)}° ${lonDir}${
    gps.altitude !== undefined ? ` · ${trimNumber(gps.altitude, 1)} m` : ""
  }`;
}
