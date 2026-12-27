import { GifReader, GifWriter } from "omggif";

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface RgbTriplet {
  r: number;
  g: number;
  b: number;
}

export type StudioFormat =
  | "png"
  | "jpg"
  | "webp"
  | "avif"
  | "bmp"
  | "gif"
  | "tiff"
  | "ico"
  | "svg";

export interface StudioFormatMeta {
  format: StudioFormat;
  label: string;
  mime: string;
  ext: string;
  lossy: boolean;
}

export const STUDIO_FORMATS: Record<StudioFormat, StudioFormatMeta> = {
  png: { format: "png", label: "PNG", mime: "image/png", ext: "png", lossy: false },
  jpg: { format: "jpg", label: "JPG", mime: "image/jpeg", ext: "jpg", lossy: true },
  webp: { format: "webp", label: "WebP", mime: "image/webp", ext: "webp", lossy: true },
  avif: { format: "avif", label: "AVIF", mime: "image/avif", ext: "avif", lossy: true },
  bmp: { format: "bmp", label: "BMP", mime: "image/bmp", ext: "bmp", lossy: false },
  gif: { format: "gif", label: "GIF", mime: "image/gif", ext: "gif", lossy: false },
  tiff: { format: "tiff", label: "TIFF", mime: "image/tiff", ext: "tiff", lossy: false },
  ico: { format: "ico", label: "ICO", mime: "image/x-icon", ext: "ico", lossy: false },
  svg: { format: "svg", label: "SVG", mime: "image/svg+xml", ext: "svg", lossy: false },
};

export function createRgbaImage(width: number, height: number): RgbaImage {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error("Image dimensions must be positive integers.");
  }
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  };
}

function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(255, Math.round(value)));
}

/* ------------------------------------------------------------------ */
/* BMP                                                                 */
/* ------------------------------------------------------------------ */

export function encodeBmp(
  width: number,
  height: number,
  rgba: Uint8Array | Uint8ClampedArray
): Uint8Array {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error("BMP width and height must be positive integers.");
  }
  if (rgba.length < width * height * 4) {
    throw new Error("RGBA pixel buffer is smaller than the image dimensions.");
  }
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const pixelBytes = rowSize * height;
  const out = new Uint8Array(54 + pixelBytes);
  const view = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  view.setUint32(2, out.length, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(30, 0, true);
  view.setUint32(34, pixelBytes, true);
  view.setUint32(38, 2835, true);
  view.setUint32(42, 2835, true);

  for (let y = 0; y < height; y += 1) {
    const sourceY = height - 1 - y;
    let outIndex = 54 + y * rowSize;
    for (let x = 0; x < width; x += 1) {
      const source = (sourceY * width + x) * 4;
      const alpha = rgba[source + 3] / 255;
      out[outIndex] = clampByte(rgba[source + 2] * alpha + 255 * (1 - alpha));
      out[outIndex + 1] = clampByte(rgba[source + 1] * alpha + 255 * (1 - alpha));
      out[outIndex + 2] = clampByte(rgba[source] * alpha + 255 * (1 - alpha));
      outIndex += 3;
    }
  }
  return out;
}

export function decodeBmp(bytes: Uint8Array): RgbaImage {
  if (bytes.length < 54 || bytes[0] !== 0x42 || bytes[1] !== 0x4d) {
    throw new Error("This file is not a valid BMP image.");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pixelOffset = view.getUint32(10, true);
  const dibSize = view.getUint32(14, true);
  if (dibSize < 40 || bytes.length < 14 + dibSize) {
    throw new Error("Unsupported BMP header.");
  }
  const width = view.getInt32(18, true);
  const rawHeight = view.getInt32(22, true);
  const height = Math.abs(rawHeight);
  const bpp = view.getUint16(28, true);
  const compression = view.getUint32(30, true);
  if (width < 1 || height < 1) throw new Error("BMP has invalid dimensions.");
  if (compression !== 0 && compression !== 3) {
    throw new Error("Only uncompressed BMP images are supported.");
  }
  if (![8, 24, 32].includes(bpp)) {
    throw new Error(`BMP with ${bpp}-bit pixels is not supported.`);
  }
  const topDown = rawHeight < 0;
  const rowSize = Math.floor((bpp * width + 31) / 32) * 4;
  if (pixelOffset + rowSize * height > bytes.length) {
    throw new Error("BMP pixel data is truncated.");
  }

  const palette: Array<[number, number, number]> = [];
  if (bpp === 8) {
    const colorsUsed = view.getUint32(46, true) || 256;
    const paletteOffset = 14 + dibSize;
    for (let i = 0; i < colorsUsed; i += 1) {
      const p = paletteOffset + i * 4;
      if (p + 2 >= bytes.length) break;
      palette.push([bytes[p + 2], bytes[p + 1], bytes[p]]);
    }
    if (palette.length === 0) throw new Error("BMP palette is missing.");
  }

  const img = createRgbaImage(width, height);
  const out = img.data;
  let hasAlpha = false;
  for (let y = 0; y < height; y += 1) {
    const sourceY = topDown ? y : height - 1 - y;
    const row = pixelOffset + sourceY * rowSize;
    for (let x = 0; x < width; x += 1) {
      const dest = (y * width + x) * 4;
      if (bpp === 24) {
        const p = row + x * 3;
        out[dest] = bytes[p + 2];
        out[dest + 1] = bytes[p + 1];
        out[dest + 2] = bytes[p];
        out[dest + 3] = 255;
      } else if (bpp === 32) {
        const p = row + x * 4;
        const alpha = bytes[p + 3];
        if (alpha !== 0) hasAlpha = true;
        out[dest] = bytes[p + 2];
        out[dest + 1] = bytes[p + 1];
        out[dest + 2] = bytes[p];
        out[dest + 3] = alpha;
      } else {
        const p = row + x;
        const color = palette[bytes[p]] ?? [0, 0, 0];
        out[dest] = color[0];
        out[dest + 1] = color[1];
        out[dest + 2] = color[2];
        out[dest + 3] = 255;
      }
    }
  }
  if (bpp === 32 && !hasAlpha) {
    for (let i = 3; i < out.length; i += 4) out[i] = 255;
  }
  return img;
}

/* ------------------------------------------------------------------ */
/* TIFF                                                                */
/* ------------------------------------------------------------------ */

interface TiffEntry {
  tag: number;
  type: number;
  count: number;
  entryOffset: number;
}

const TIFF_TYPE_SIZE: Record<number, number> = {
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

function readTiffValues(
  bytes: Uint8Array,
  view: DataView,
  entry: TiffEntry,
  little: boolean
): number[] {
  const size = TIFF_TYPE_SIZE[entry.type] ?? 1;
  const total = size * entry.count;
  const valueOffset =
    total <= 4 ? entry.entryOffset + 8 : view.getUint32(entry.entryOffset + 8, little);
  if (valueOffset < 0 || valueOffset + total > bytes.length) {
    throw new Error("TIFF tag data is outside the file.");
  }
  const values: number[] = [];
  for (let i = 0; i < entry.count; i += 1) {
    const p = valueOffset + i * size;
    switch (entry.type) {
      case 1:
      case 7:
        values.push(bytes[p]);
        break;
      case 3:
        values.push(view.getUint16(p, little));
        break;
      case 4:
        values.push(view.getUint32(p, little));
        break;
      case 5:
        values.push(view.getUint32(p, little) / Math.max(1, view.getUint32(p + 4, little)));
        break;
      case 6:
        values.push(view.getInt8(p));
        break;
      case 8:
        values.push(view.getInt16(p, little));
        break;
      case 9:
        values.push(view.getInt32(p, little));
        break;
      case 10:
        values.push(view.getInt32(p, little) / Math.max(1, view.getInt32(p + 4, little)));
        break;
      case 11:
        values.push(view.getFloat32(p, little));
        break;
      case 12:
        values.push(view.getFloat64(p, little));
        break;
      default:
        values.push(0);
    }
  }
  return values;
}

function decompressPackBits(input: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let inPos = 0;
  let outPos = 0;
  while (inPos < input.length && outPos < expected) {
    const header = (input[inPos] << 24) >> 24;
    inPos += 1;
    if (header >= 0) {
      const count = Math.min(header + 1, input.length - inPos, expected - outPos);
      out.set(input.subarray(inPos, inPos + count), outPos);
      inPos += header + 1;
      outPos += count;
    } else if (header !== -128) {
      const count = Math.min(1 - header, expected - outPos);
      if (inPos >= input.length) break;
      out.fill(input[inPos], outPos, outPos + count);
      inPos += 1;
      outPos += count;
    }
  }
  return out;
}

function decompressTiffLzw(input: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let outPos = 0;
  let bitBuffer = 0;
  let bitCount = 0;
  let inPos = 0;
  let codeSize = 9;
  let nextCode = 258;
  let dictionary: Uint8Array[] = [];
  let previous: Uint8Array | null = null;

  const reset = () => {
    dictionary = [];
    for (let i = 0; i < 256; i += 1) dictionary.push(new Uint8Array([i]));
    dictionary[256] = new Uint8Array(0);
    dictionary[257] = new Uint8Array(0);
    nextCode = 258;
    codeSize = 9;
    previous = null;
  };
  reset();

  const readCode = (): number => {
    while (bitCount < codeSize) {
      if (inPos >= input.length) return -1;
      bitBuffer = (bitBuffer << 8) | input[inPos];
      inPos += 1;
      bitCount += 8;
    }
    bitCount -= codeSize;
    const code = (bitBuffer >> bitCount) & ((1 << codeSize) - 1);
    bitBuffer &= (1 << bitCount) - 1;
    return code;
  };

  while (outPos < expected) {
    const code = readCode();
    if (code < 0) break;
    if (code === 256) {
      reset();
      continue;
    }
    if (code === 257) break;
    let entry: Uint8Array;
    if (code < nextCode && dictionary[code]) {
      entry = dictionary[code];
    } else if (code === nextCode && previous) {
      entry = new Uint8Array(previous.length + 1);
      entry.set(previous);
      entry[previous.length] = previous[0];
    } else {
      throw new Error("Invalid LZW data inside this TIFF file.");
    }
    const writeCount = Math.min(entry.length, expected - outPos);
    out.set(entry.subarray(0, writeCount), outPos);
    outPos += writeCount;
    if (previous && nextCode < 4096) {
      const next = new Uint8Array(previous.length + 1);
      next.set(previous);
      next[previous.length] = entry[0];
      dictionary[nextCode] = next;
      nextCode += 1;
      if (nextCode === (1 << codeSize) - 1 && codeSize < 12) codeSize += 1;
    }
    previous = entry;
  }
  return out;
}

export function decodeTiff(bytes: Uint8Array): RgbaImage {
  if (bytes.length < 8) throw new Error("This file is not a valid TIFF image.");
  const little = bytes[0] === 0x49 && bytes[1] === 0x49;
  const big = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!little && !big) throw new Error("Invalid TIFF byte order marker.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(2, little) !== 42) throw new Error("Invalid TIFF signature.");
  const ifdOffset = view.getUint32(4, little);
  if (ifdOffset + 2 > bytes.length) throw new Error("TIFF IFD is truncated.");
  const count = view.getUint16(ifdOffset, little);
  const entries = new Map<number, TiffEntry>();
  for (let i = 0; i < count; i += 1) {
    const offset = ifdOffset + 2 + i * 12;
    if (offset + 12 > bytes.length) throw new Error("TIFF IFD is truncated.");
    entries.set(view.getUint16(offset, little), {
      tag: view.getUint16(offset, little),
      type: view.getUint16(offset + 2, little),
      count: view.getUint32(offset + 4, little),
      entryOffset: offset,
    });
  }
  const get = (tag: number, fallback?: number[]): number[] => {
    const entry = entries.get(tag);
    return entry ? readTiffValues(bytes, view, entry, little) : fallback ?? [];
  };

  const width = get(256)[0] ?? 0;
  const height = get(257)[0] ?? 0;
  if (width < 1 || height < 1) throw new Error("TIFF has invalid dimensions.");
  const bits = get(258, [8]);
  const compression = get(259, [1])[0];
  const photometric = get(262, [2])[0];
  const stripOffsets = get(273);
  const samplesPerPixel = get(277, [1])[0];
  const rowsPerStrip = get(278, [height])[0] || height;
  const stripByteCounts = get(279);
  const planar = get(284, [1])[0];
  const predictor = get(317, [1])[0];
  const colorMap = get(320);
  if (planar !== 1) throw new Error("Planar TIFF files are not supported.");
  if (bits.some((bit) => bit !== 8)) throw new Error("Only 8-bit TIFF samples are supported.");
  if (!Array.isArray(stripOffsets) || stripOffsets.length === 0) {
    throw new Error("TIFF strip offsets are missing.");
  }
  if (![1, 5, 32773].includes(compression)) {
    throw new Error("This TIFF compression is not supported. Use uncompressed, LZW or PackBits TIFF.");
  }
  const bytesPerPixel = samplesPerPixel;
  const fullSize = width * height * bytesPerPixel;
  const strips: Uint8Array[] = [];
  for (let index = 0; index < stripOffsets.length; index += 1) {
    const offset = stripOffsets[index];
    const byteCount = stripByteCounts[index] ?? bytes.length - offset;
    if (offset + byteCount > bytes.length) throw new Error("TIFF strip is truncated.");
    const raw = bytes.subarray(offset, offset + byteCount);
    let decoded: Uint8Array;
    if (compression === 1) decoded = raw;
    else {
      const rowsInStrip = Math.min(rowsPerStrip, Math.max(0, height - index * rowsPerStrip));
      const expected = rowsInStrip * width * bytesPerPixel;
      decoded =
        compression === 32773
          ? decompressPackBits(raw, expected)
          : decompressTiffLzw(raw, expected);
    }
    strips.push(decoded);
  }
  let pixels = new Uint8Array(fullSize);
  let written = 0;
  for (const strip of strips) {
    const copy = Math.min(strip.length, fullSize - written);
    pixels.set(strip.subarray(0, copy), written);
    written += copy;
  }
  if (written < fullSize) {
    const padded = new Uint8Array(fullSize);
    padded.set(pixels.subarray(0, written));
    pixels = padded;
  }

  if (predictor === 2) {
    const rowBytes = width * bytesPerPixel;
    for (let y = 0; y < height; y += 1) {
      const rowStart = y * rowBytes;
      for (let x = 1; x < width; x += 1) {
        for (let c = 0; c < bytesPerPixel; c += 1) {
          const p = rowStart + x * bytesPerPixel + c;
          pixels[p] = (pixels[p] + pixels[p - bytesPerPixel]) & 0xff;
        }
      }
    }
  }

  const img = createRgbaImage(width, height);
  const out = img.data;
  const pixelCount = width * height;
  for (let i = 0; i < pixelCount; i += 1) {
    const src = i * bytesPerPixel;
    const dst = i * 4;
    if (photometric === 3 && colorMap.length >= 3 * 256) {
      const idx = pixels[src] * 2;
      out[dst] = colorMap[idx] >> 8;
      out[dst + 1] = colorMap[idx + 1] >> 8;
      out[dst + 2] = colorMap[idx + 2] >> 8;
      out[dst + 3] = 255;
    } else if (photometric === 2 && samplesPerPixel >= 3) {
      out[dst] = pixels[src];
      out[dst + 1] = pixels[src + 1];
      out[dst + 2] = pixels[src + 2];
      out[dst + 3] = samplesPerPixel >= 4 ? pixels[src + 3] : 255;
    } else if (photometric === 0 || photometric === 1) {
      const gray = photometric === 0 ? 255 - pixels[src] : pixels[src];
      out[dst] = gray;
      out[dst + 1] = gray;
      out[dst + 2] = gray;
      out[dst + 3] = samplesPerPixel >= 2 ? pixels[src + 1] : 255;
    } else {
      throw new Error("Unsupported TIFF color layout.");
    }
  }
  return img;
}

export function encodeTiff(
  width: number,
  height: number,
  rgba: Uint8Array | Uint8ClampedArray,
  dpi = 300
): Uint8Array {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error("TIFF width and height must be positive integers.");
  }
  if (rgba.length < width * height * 4) {
    throw new Error("RGBA pixel buffer is smaller than the image dimensions.");
  }
  const tags: Array<{ tag: number; type: number; count: number; value: number }> = [];
  const entryCount = 14;
  const ifdStart = 8;
  const ifdSize = 2 + entryCount * 12 + 4;
  const extraStart = ifdStart + ifdSize;
  const bitsOffset = extraStart;
  const xResOffset = bitsOffset + 8;
  const yResOffset = xResOffset + 8;
  const pixelOffset = yResOffset + 8;
  const pixelBytes = width * height * 4;
  const out = new Uint8Array(pixelOffset + pixelBytes);
  const view = new DataView(out.buffer);
  out[0] = 0x49;
  out[1] = 0x49;
  view.setUint16(2, 42, true);
  view.setUint32(4, ifdStart, true);
  const dpiValue = Math.max(1, Math.round(dpi));

  tags.push({ tag: 256, type: 4, count: 1, value: width });
  tags.push({ tag: 257, type: 4, count: 1, value: height });
  tags.push({ tag: 258, type: 3, count: 4, value: bitsOffset });
  tags.push({ tag: 259, type: 3, count: 1, value: 1 });
  tags.push({ tag: 262, type: 3, count: 1, value: 2 });
  tags.push({ tag: 273, type: 4, count: 1, value: pixelOffset });
  tags.push({ tag: 277, type: 3, count: 1, value: 4 });
  tags.push({ tag: 278, type: 4, count: 1, value: height });
  tags.push({ tag: 279, type: 4, count: 1, value: pixelBytes });
  tags.push({ tag: 282, type: 5, count: 1, value: xResOffset });
  tags.push({ tag: 283, type: 5, count: 1, value: yResOffset });
  tags.push({ tag: 284, type: 3, count: 1, value: 1 });
  tags.push({ tag: 296, type: 3, count: 1, value: 2 });
  tags.push({ tag: 338, type: 3, count: 1, value: 2 });
  tags.sort((a, b) => a.tag - b.tag);

  view.setUint16(ifdStart, tags.length, true);
  tags.forEach((entry, index) => {
    const offset = ifdStart + 2 + index * 12;
    view.setUint16(offset, entry.tag, true);
    view.setUint16(offset + 2, entry.type, true);
    view.setUint32(offset + 4, entry.count, true);
    if (entry.type === 3 && entry.count === 1) {
      view.setUint16(offset + 8, entry.value, true);
    } else {
      view.setUint32(offset + 8, entry.value, true);
    }
  });
  view.setUint32(ifdStart + 2 + tags.length * 12, 0, true);
  [8, 8, 8, 8].forEach((value, index) => {
    view.setUint16(bitsOffset + index * 2, value, true);
  });
  view.setUint32(xResOffset, dpiValue, true);
  view.setUint32(xResOffset + 4, 1, true);
  view.setUint32(yResOffset, dpiValue, true);
  view.setUint32(yResOffset + 4, 1, true);
  out.set(rgba.subarray(0, pixelBytes), pixelOffset);
  return out;
}

/* ------------------------------------------------------------------ */
/* GIF                                                                 */
/* ------------------------------------------------------------------ */

const RGB332_PALETTE: number[] = (() => {
  const palette: number[] = [];
  for (let i = 0; i < 256; i += 1) {
    const r = Math.round(((i >> 5) & 0x07) * (255 / 7));
    const g = Math.round(((i >> 2) & 0x07) * (255 / 7));
    const b = Math.round((i & 0x03) * (255 / 3));
    palette.push((r << 16) | (g << 8) | b);
  }
  return palette;
})();

export function quantizeRgb332(rgba: Uint8Array | Uint8ClampedArray, pixelCount: number): Uint8Array {
  const indexed = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i += 1) {
    const p = i * 4;
    const alpha = rgba[p + 3];
    const r = alpha < 128 ? 255 : rgba[p];
    const g = alpha < 128 ? 255 : rgba[p + 1];
    const b = alpha < 128 ? 255 : rgba[p + 2];
    indexed[i] = ((r >> 5) << 5) | ((g >> 5) << 2) | (b >> 6);
  }
  return indexed;
}

export interface GifFrame {
  data: Uint8ClampedArray;
  delayCs: number;
}

export interface GifAnimation {
  width: number;
  height: number;
  frames: GifFrame[];
}

export function decodeGifFirstFrame(bytes: Uint8Array): RgbaImage {
  if (bytes.length < 13 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) {
    throw new Error("This file is not a valid GIF image.");
  }
  const reader = new GifReader(bytes);
  if (reader.numFrames() < 1) throw new Error("This GIF does not contain any frames.");
  const rgba = new Uint8ClampedArray(reader.width * reader.height * 4);
  reader.decodeAndBlitFrameRGBA(0, rgba);
  return { width: reader.width, height: reader.height, data: rgba };
}

export function decodeGifAnimation(bytes: Uint8Array, maxFrames = 240): GifAnimation {
  if (bytes.length < 13 || bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) {
    throw new Error("This file is not a valid GIF image.");
  }
  const reader = new GifReader(bytes);
  const total = reader.numFrames();
  if (total < 1) throw new Error("This GIF does not contain any frames.");
  const count = Math.min(total, maxFrames);
  const width = reader.width;
  const height = reader.height;
  const canvas = new Uint8ClampedArray(width * height * 4);
  const frames: GifFrame[] = [];

  for (let index = 0; index < count; index += 1) {
    const info = reader.frameInfo(index);
    const previous = info.disposal === 3 ? new Uint8ClampedArray(canvas) : null;
    reader.decodeAndBlitFrameRGBA(index, canvas);
    frames.push({
      data: new Uint8ClampedArray(canvas),
      delayCs: Math.max(2, info.delay || 10),
    });
    if (info.disposal === 2) {
      for (let y = info.y; y < Math.min(height, info.y + info.height); y += 1) {
        const start = (y * width + info.x) * 4;
        const end = start + Math.min(width - info.x, info.width) * 4;
        canvas.fill(0, start, end);
      }
    } else if (info.disposal === 3 && previous) {
      canvas.set(previous);
    }
  }
  return { width, height, frames };
}

export function encodeGifRgba(image: RgbaImage, delayCs = 20): Uint8Array {
  return encodeGifAnimation({ width: image.width, height: image.height, frames: [{ data: image.data, delayCs }] });
}

export function encodeGifAnimation(animation: GifAnimation): Uint8Array {
  const { width, height, frames } = animation;
  if (frames.length === 0) throw new Error("Add at least one frame to encode a GIF.");
  const pixelCount = width * height;
  const buffer = new Uint8Array(pixelCount * Math.max(1, frames.length) * 4 + 32768);
  const writer = new GifWriter(buffer, width, height, { loop: 0, palette: RGB332_PALETTE });
  for (const frame of frames) {
    if (frame.data.length < pixelCount * 4) {
      throw new Error("GIF frame data is smaller than the image dimensions.");
    }
    const indexed = quantizeRgb332(frame.data, pixelCount);
    writer.addFrame(0, 0, width, height, Array.from(indexed), {
      delay: Math.max(2, Math.round(frame.delayCs)),
      disposal: 1,
    });
  }
  const length = writer.end();
  return buffer.slice(0, length);
}

/* ------------------------------------------------------------------ */
/* DPI metadata                                                        */
/* ------------------------------------------------------------------ */

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface DpiInfo {
  xDpi: number | null;
  yDpi: number | null;
  source: "png-phys" | "jpeg-jfif" | "jpeg-exif" | "tiff" | "none";
}

function readPngDpi(bytes: Uint8Array): DpiInfo | null {
  if (bytes.length < 33 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 8;
  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos, false);
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    if (type === "pHYs" && length >= 9 && pos + 17 <= bytes.length) {
      const xPpm = view.getUint32(pos + 8, false);
      const yPpm = view.getUint32(pos + 12, false);
      const unit = bytes[pos + 16];
      if (unit === 1) {
        return {
          xDpi: Math.round(xPpm * 0.0254 * 10) / 10,
          yDpi: Math.round(yPpm * 0.0254 * 10) / 10,
          source: "png-phys",
        };
      }
      return { xDpi: null, yDpi: null, source: "none" };
    }
    if (type === "IEND") break;
    pos += 12 + length;
  }
  return { xDpi: null, yDpi: null, source: "none" };
}

function readJpegExifDpi(bytes: Uint8Array, start: number, length: number): DpiInfo | null {
  if (length < 14) return null;
  if (bytes[start] !== 0x45 || bytes[start + 1] !== 0x78 || bytes[start + 2] !== 0x69 || bytes[start + 3] !== 0x66) {
    return null;
  }
  const tiffStart = start + 6;
  const end = start + length;
  if (tiffStart + 8 > end) return null;
  const little = bytes[tiffStart] === 0x49 && bytes[tiffStart + 1] === 0x49;
  const big = bytes[tiffStart] === 0x4d && bytes[tiffStart + 1] === 0x4d;
  if (!little && !big) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(tiffStart + 2, little) !== 42) return null;
  const ifd = tiffStart + view.getUint32(tiffStart + 4, little);
  if (ifd + 2 > end) return null;
  const count = view.getUint16(ifd, little);
  let xDpi: number | null = null;
  let yDpi: number | null = null;
  let unit = 2;
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) break;
    const tag = view.getUint16(entry, little);
    if (tag === 282 || tag === 283) {
      const offset = tiffStart + view.getUint32(entry + 8, little);
      if (offset + 8 <= end) {
        const value = view.getUint32(offset, little) / Math.max(1, view.getUint32(offset + 4, little));
        if (tag === 282) xDpi = value;
        else yDpi = value;
      }
    } else if (tag === 296) {
      unit = view.getUint16(entry + 8, little);
    }
  }
  if (xDpi === null && yDpi === null) return null;
  const factor = unit === 3 ? 2.54 : 1;
  return {
    xDpi: xDpi === null ? null : Math.round(xDpi * factor * 10) / 10,
    yDpi: yDpi === null ? null : Math.round(yDpi * factor * 10) / 10,
    source: "jpeg-exif",
  };
}

function readJpegDpi(bytes: Uint8Array): DpiInfo | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let exif: DpiInfo | null = null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 2;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    while (pos < bytes.length && bytes[pos] === 0xff) pos += 1;
    if (pos >= bytes.length) break;
    const marker = bytes[pos];
    pos += 1;
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker >= 0xd0 && marker <= 0xd7) continue;
    if (pos + 2 > bytes.length) break;
    const length = view.getUint16(pos, false);
    if (length < 2 || pos + length > bytes.length) break;
    const dataStart = pos + 2;
    const dataLength = length - 2;
    if (marker === 0xe0 && dataLength >= 12) {
      if (
        bytes[dataStart] === 0x4a &&
        bytes[dataStart + 1] === 0x46 &&
        bytes[dataStart + 2] === 0x49 &&
        bytes[dataStart + 3] === 0x46 &&
        bytes[dataStart + 4] === 0x00
      ) {
        const units = bytes[dataStart + 7];
        const x = view.getUint16(dataStart + 8, false);
        const y = view.getUint16(dataStart + 10, false);
        if (units === 1) return { xDpi: x, yDpi: y, source: "jpeg-jfif" };
        if (units === 2) {
          return { xDpi: Math.round(x * 2.54 * 10) / 10, yDpi: Math.round(y * 2.54 * 10) / 10, source: "jpeg-jfif" };
        }
      }
    } else if (marker === 0xe1 && !exif) {
      exif = readJpegExifDpi(bytes, dataStart, dataLength);
    }
    pos += length;
  }
  return exif ?? { xDpi: null, yDpi: null, source: "none" };
}


function readTiffDpi(bytes: Uint8Array): DpiInfo | null {
  if (bytes.length < 8) return null;
  const little = bytes[0] === 0x49 && bytes[1] === 0x49;
  const big = bytes[0] === 0x4d && bytes[1] === 0x4d;
  if (!little && !big) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint16(2, little) !== 42) return null;
  const ifd = view.getUint32(4, little);
  if (ifd + 2 > bytes.length) return null;
  const count = view.getUint16(ifd, little);
  let xDpi: number | null = null;
  let yDpi: number | null = null;
  let unit = 2;
  for (let i = 0; i < count; i += 1) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > bytes.length) break;
    const tag = view.getUint16(entry, little);
    if (tag === 282 || tag === 283) {
      const type = view.getUint16(entry + 2, little);
      const valueOffset = view.getUint32(entry + 8, little);
      let value: number | null = null;
      if (type === 5 && valueOffset + 8 <= bytes.length) {
        const numerator = view.getUint32(valueOffset, little);
        const denominator = Math.max(1, view.getUint32(valueOffset + 4, little));
        value = numerator / denominator;
      } else if (type === 3) {
        value = view.getUint16(entry + 8, little);
      } else if (type === 4) {
        value = view.getUint32(entry + 8, little);
      }
      if (value !== null) {
        if (tag === 282) xDpi = value;
        else yDpi = value;
      }
    } else if (tag === 296) {
      unit = view.getUint16(entry + 8, little);
    }
  }
  if (xDpi === null && yDpi === null) return null;
  const factor = unit === 3 ? 2.54 : 1;
  return {
    xDpi: xDpi === null ? null : Math.round(xDpi * factor * 10) / 10,
    yDpi: yDpi === null ? null : Math.round(yDpi * factor * 10) / 10,
    source: "tiff",
  };
}

export function readImageDpi(bytes: Uint8Array): DpiInfo {
  const png = readPngDpi(bytes);
  if (png) return png;
  const jpeg = readJpegDpi(bytes);
  if (jpeg) return jpeg;
  const tiff = readTiffDpi(bytes);
  if (tiff) return tiff;
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return { xDpi: null, yDpi: null, source: "none" };
  }
  return { xDpi: null, yDpi: null, source: "none" };
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return out;
}

export function setPngDpi(bytes: Uint8Array, xDpi: number, yDpi = xDpi): Uint8Array {
  if (bytes.length < 33 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e) {
    throw new Error("This file is not a PNG image.");
  }
  const xPpm = Math.max(1, Math.round(xDpi / 0.0254));
  const yPpm = Math.max(1, Math.round(yDpi / 0.0254));
  const phys = new Uint8Array(9);
  const pv = new DataView(phys.buffer);
  pv.setUint32(0, xPpm, false);
  pv.setUint32(4, yPpm, false);
  phys[8] = 1;
  const physChunk = makePngChunk("pHYs", phys);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  let inserted = false;
  while (pos + 12 <= bytes.length) {
    const length = view.getUint32(pos, false);
    const end = pos + 12 + length;
    if (end > bytes.length) throw new Error("PNG chunk data is truncated.");
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    if (type === "pHYs") {
      pos = end;
      continue;
    }
    if (type === "IEND" && !inserted) {
      chunks.push(physChunk);
      inserted = true;
    }
    chunks.push(bytes.subarray(pos, end));
    pos = end;
    if (type === "IEND") break;
  }
  if (!inserted) throw new Error("PNG is missing its IEND chunk.");
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export function setJpegDpi(bytes: Uint8Array, xDpi: number, yDpi = xDpi): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error("This file is not a JPEG image.");
  }
  const x = Math.max(1, Math.min(65535, Math.round(xDpi)));
  const y = Math.max(1, Math.min(65535, Math.round(yDpi)));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 2;
  while (pos + 4 <= bytes.length && bytes[pos] === 0xff) {
    let markerPos = pos;
    while (markerPos < bytes.length && bytes[markerPos] === 0xff) markerPos += 1;
    if (markerPos >= bytes.length) break;
    const marker = bytes[markerPos];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker >= 0xd0 && marker <= 0xd7) {
      pos = markerPos + 1;
      continue;
    }
    if (markerPos + 3 > bytes.length) break;
    const length = view.getUint16(markerPos + 1, false);
    const dataStart = markerPos + 3;
    if (length >= 2 && marker === 0xe0 && length >= 16) {
      if (
        bytes[dataStart] === 0x4a &&
        bytes[dataStart + 1] === 0x46 &&
        bytes[dataStart + 2] === 0x49 &&
        bytes[dataStart + 3] === 0x46 &&
        bytes[dataStart + 4] === 0x00
      ) {
        const out = new Uint8Array(bytes);
        const ov = new DataView(out.buffer);
        out[dataStart + 7] = 1;
        ov.setUint16(dataStart + 8, x, false);
        ov.setUint16(dataStart + 10, y, false);
        return out;
      }
    }
    pos = markerPos + 1 + length;
  }
  const app0 = new Uint8Array(18);
  app0[0] = 0xff;
  app0[1] = 0xe0;
  app0[2] = 0x00;
  app0[3] = 0x10;
  app0.set([0x4a, 0x46, 0x49, 0x46, 0x00], 4);
  app0[9] = 1;
  app0[10] = 1;
  app0[11] = 1;
  app0[12] = (x >> 8) & 0xff;
  app0[13] = x & 0xff;
  app0[14] = (y >> 8) & 0xff;
  app0[15] = y & 0xff;
  const out = new Uint8Array(bytes.length + 18);
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 20);
  return out;
}

/* ------------------------------------------------------------------ */
/* Pixel effects                                                       */
/* ------------------------------------------------------------------ */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return clamp(value, 0, 1);
}

export interface AdjustOptions {
  brightness?: number;
  contrast?: number;
  saturation?: number;
}

export function adjustPixels(input: RgbaImage, options: AdjustOptions): Uint8ClampedArray {
  const brightness = clamp(options.brightness ?? 0, -100, 100) * 2.55;
  const contrast = clamp(options.contrast ?? 0, -100, 100) * 2.55;
  const saturation = 1 + clamp(options.saturation ?? 0, -100, 100) / 100;
  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  const out = new Uint8ClampedArray(input.data.length);
  for (let i = 0; i < input.data.length; i += 4) {
    let r = input.data[i] + brightness;
    let g = input.data[i + 1] + brightness;
    let b = input.data[i + 2] + brightness;
    r = contrastFactor * (r - 128) + 128;
    g = contrastFactor * (g - 128) + 128;
    b = contrastFactor * (b - 128) + 128;
    if (saturation !== 1) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * saturation;
      g = gray + (g - gray) * saturation;
      b = gray + (b - gray) * saturation;
    }
    out[i] = clampByte(r);
    out[i + 1] = clampByte(g);
    out[i + 2] = clampByte(b);
    out[i + 3] = input.data[i + 3];
  }
  return out;
}

export function sepiaPixels(input: RgbaImage, amount = 1): Uint8ClampedArray {
  const mix = clampUnit(amount);
  const out = new Uint8ClampedArray(input.data.length);
  for (let i = 0; i < input.data.length; i += 4) {
    const r = input.data[i];
    const g = input.data[i + 1];
    const b = input.data[i + 2];
    const sr = 0.393 * r + 0.769 * g + 0.189 * b;
    const sg = 0.349 * r + 0.686 * g + 0.168 * b;
    const sb = 0.272 * r + 0.534 * g + 0.131 * b;
    out[i] = clampByte(r + (sr - r) * mix);
    out[i + 1] = clampByte(g + (sg - g) * mix);
    out[i + 2] = clampByte(b + (sb - b) * mix);
    out[i + 3] = input.data[i + 3];
  }
  return out;
}

export function duotonePixels(
  input: RgbaImage,
  shadow: RgbTriplet,
  highlight: RgbTriplet,
  contrast = 0
): Uint8ClampedArray {
  const adjusted = contrast === 0 ? input.data : adjustPixels(input, { contrast }).slice();
  const out = new Uint8ClampedArray(input.data.length);
  for (let i = 0; i < adjusted.length; i += 4) {
    const luma = 0.299 * adjusted[i] + 0.587 * adjusted[i + 1] + 0.114 * adjusted[i + 2];
    const t = clampUnit(luma / 255);
    out[i] = clampByte(shadow.r + (highlight.r - shadow.r) * t);
    out[i + 1] = clampByte(shadow.g + (highlight.g - shadow.g) * t);
    out[i + 2] = clampByte(shadow.b + (highlight.b - shadow.b) * t);
    out[i + 3] = input.data[i + 3];
  }
  return out;
}

export function replaceColorPixels(
  input: RgbaImage,
  target: RgbTriplet,
  replacement: RgbTriplet,
  tolerance = 12,
  preserveShading = true
): Uint8ClampedArray {
  const threshold = clampUnit(tolerance / 100) * 441.6729559;
  const targetLuma = Math.max(1, 0.299 * target.r + 0.587 * target.g + 0.114 * target.b);
  const out = new Uint8ClampedArray(input.data.length);
  for (let i = 0; i < input.data.length; i += 4) {
    const r = input.data[i];
    const g = input.data[i + 1];
    const b = input.data[i + 2];
    const dr = r - target.r;
    const dg = g - target.g;
    const db = b - target.b;
    const distance = Math.sqrt(dr * dr + dg * dg + db * db);
    if (distance <= threshold) {
      let factor = 1;
      if (preserveShading) {
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        factor = clamp(luma / targetLuma, 0.25, 1.75);
      }
      out[i] = clampByte(replacement.r * factor);
      out[i + 1] = clampByte(replacement.g * factor);
      out[i + 2] = clampByte(replacement.b * factor);
    } else {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
    }
    out[i + 3] = input.data[i + 3];
  }
  return out;
}

export function sharpenPixels(input: RgbaImage, amount = 50): Uint8ClampedArray {
  const strength = clamp(amount, 0, 100) / 100;
  if (strength === 0) return new Uint8ClampedArray(input.data);
  const { width, height, data } = input;
  const out = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        const center = data[i + c];
        const average = (data[i - 4 + c] + data[i + 4 + c] + data[i - width * 4 + c] + data[i + width * 4 + c]) / 4;
        out[i + c] = clampByte(center + (center - average) * strength * 1.5);
      }
    }
  }
  return out;
}

export function vignettePixels(
  input: RgbaImage,
  amount = 45,
  radius = 55,
  softness = 60
): Uint8ClampedArray {
  const strength = clampUnit(amount / 100);
  const { width, height, data } = input;
  const out = new Uint8ClampedArray(data.length);
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const maxDistance = Math.hypot(cx, cy) || 1;
  const inner = clampUnit(radius / 100) * maxDistance;
  const outer = Math.max(inner + 1, inner + clampUnit(softness / 100) * (maxDistance - inner));
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const distance = Math.hypot(x - cx, y - cy);
      const t = clampUnit((distance - inner) / (outer - inner));
      const factor = 1 - strength * t * t;
      out[i] = clampByte(data[i] * factor);
      out[i + 1] = clampByte(data[i + 1] * factor);
      out[i + 2] = clampByte(data[i + 2] * factor);
      out[i + 3] = data[i + 3];
    }
  }
  return out;
}

export function pixelArtPixels(
  input: RgbaImage,
  blockSize = 8,
  colors = 16
): Uint8ClampedArray {
  const block = clamp(Math.round(blockSize), 1, 128);
  const levels = clamp(Math.round(Math.cbrt(clamp(colors, 2, 256))), 2, 7);
  const smallW = Math.max(1, Math.ceil(input.width / block));
  const smallH = Math.max(1, Math.ceil(input.height / block));
  const small = new Uint8ClampedArray(smallW * smallH * 4);
  for (let sy = 0; sy < smallH; sy += 1) {
    for (let sx = 0; sx < smallW; sx += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let count = 0;
      const y0 = sy * block;
      const x0 = sx * block;
      for (let y = y0; y < Math.min(input.height, y0 + block); y += 1) {
        for (let x = x0; x < Math.min(input.width, x0 + block); x += 1) {
          const i = (y * input.width + x) * 4;
          r += input.data[i];
          g += input.data[i + 1];
          b += input.data[i + 2];
          a += input.data[i + 3];
          count += 1;
        }
      }
      const dst = (sy * smallW + sx) * 4;
      const q = (value: number) => {
        const step = 255 / (levels - 1);
        return Math.round(Math.round(value / step) * step);
      };
      small[dst] = q(r / Math.max(1, count));
      small[dst + 1] = q(g / Math.max(1, count));
      small[dst + 2] = q(b / Math.max(1, count));
      small[dst + 3] = a / Math.max(1, count);
    }
  }
  const out = new Uint8ClampedArray(input.width * input.height * 4);
  for (let y = 0; y < input.height; y += 1) {
    const sy = Math.min(smallH - 1, Math.floor(y / block));
    for (let x = 0; x < input.width; x += 1) {
      const sx = Math.min(smallW - 1, Math.floor(x / block));
      const src = (sy * smallW + sx) * 4;
      const dst = (y * input.width + x) * 4;
      out[dst] = small[src];
      out[dst + 1] = small[src + 1];
      out[dst + 2] = small[src + 2];
      out[dst + 3] = small[src + 3];
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Photo filter presets                                                */
/* ------------------------------------------------------------------ */

export type PhotoFilterPreset = "none" | "vivid" | "warm" | "cool" | "fade" | "vintage" | "drama" | "mono" | "sepia";

export function applyPhotoFilter(
  input: RgbaImage,
  preset: PhotoFilterPreset,
  intensity = 100
): Uint8ClampedArray {
  const mix = clampUnit(intensity / 100);
  let processed: Uint8ClampedArray = new Uint8ClampedArray(input.data);
  switch (preset) {
    case "vivid":
      processed = adjustPixels(input, { saturation: 38, contrast: 14 });
      break;
    case "warm":
      processed = adjustPixels(input, { saturation: 12, contrast: 4, brightness: 3 });
      for (let i = 0; i < processed.length; i += 4) {
        processed[i] = clampByte(processed[i] + 14);
        processed[i + 2] = clampByte(processed[i + 2] - 12);
      }
      break;
    case "cool":
      processed = adjustPixels(input, { saturation: 8, contrast: 6 });
      for (let i = 0; i < processed.length; i += 4) {
        processed[i] = clampByte(processed[i] - 10);
        processed[i + 2] = clampByte(processed[i + 2] + 16);
      }
      break;
    case "fade":
      processed = adjustPixels(input, { saturation: -22, contrast: -16, brightness: 8 });
      for (let i = 0; i < processed.length; i += 4) {
        processed[i] = clampByte(processed[i] * 0.88 + 24);
        processed[i + 1] = clampByte(processed[i + 1] * 0.88 + 24);
        processed[i + 2] = clampByte(processed[i + 2] * 0.88 + 24);
      }
      break;
    case "vintage":
      processed = sepiaPixels(input, 0.45);
      for (let i = 0; i < processed.length; i += 4) {
        processed[i] = clampByte(processed[i] * 0.95 + 12);
        processed[i + 2] = clampByte(processed[i + 2] * 0.9);
      }
      break;
    case "drama":
      processed = adjustPixels(input, { contrast: 32, saturation: -18, brightness: -6 });
      break;
    case "mono":
      processed = adjustPixels(input, { saturation: -100, contrast: 16 });
      break;
    case "sepia":
      processed = sepiaPixels(input, 1);
      break;
    case "none":
      return processed;
  }
  if (mix === 1) return processed;
  const out = new Uint8ClampedArray(input.data.length);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = clampByte(input.data[i] + (processed[i] - input.data[i]) * mix);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* SVG tracing                                                         */
/* ------------------------------------------------------------------ */

export interface TraceOptions {
  colors?: number;
  maxDimension?: number;
  alphaThreshold?: number;
}

function hexColor(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((value) => clampByte(value).toString(16).padStart(2, "0")).join("")}`;
}

export function traceRgbaToSvg(
  input: RgbaImage,
  options: TraceOptions = {}
): string {
  const maxDimension = clamp(Math.round(options.maxDimension ?? 96), 8, 512);
  const levels = clamp(Math.round(Math.cbrt(clamp(options.colors ?? 8, 2, 256))), 2, 6);
  const alphaThreshold = clamp(options.alphaThreshold ?? 128, 0, 255);
  const scale = Math.min(1, maxDimension / Math.max(input.width, input.height));
  const gridW = Math.max(1, Math.round(input.width * scale));
  const gridH = Math.max(1, Math.round(input.height * scale));
  const step = 255 / (levels - 1);
  const grid = new Array<string | null>(gridW * gridH);
  for (let y = 0; y < gridH; y += 1) {
    const sy = Math.min(input.height - 1, Math.floor(((y + 0.5) * input.height) / gridH));
    for (let x = 0; x < gridW; x += 1) {
      const sx = Math.min(input.width - 1, Math.floor(((x + 0.5) * input.width) / gridW));
      const i = (sy * input.width + sx) * 4;
      if (input.data[i + 3] < alphaThreshold) {
        grid[y * gridW + x] = null;
        continue;
      }
      const q = (value: number) => Math.round(Math.round(value / step) * step);
      grid[y * gridW + x] = hexColor(q(input.data[i]), q(input.data[i + 1]), q(input.data[i + 2]));
    }
  }
  const rects: string[] = [];
  for (let y = 0; y < gridH; y += 1) {
    let x = 0;
    while (x < gridW) {
      const color = grid[y * gridW + x];
      if (!color) {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < gridW && grid[y * gridW + x + run] === color) run += 1;
      rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${color}"/>`);
      x += run;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${gridW} ${gridH}" width="${input.width}" height="${input.height}" shape-rendering="crispEdges">${rects.join("")}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Misc geometry helpers                                               */
/* ------------------------------------------------------------------ */

export function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function aspectRatioLabel(width: number, height: number): string {
  const divisor = greatestCommonDivisor(width, height);
  return `${Math.round(width / divisor)}:${Math.round(height / divisor)}`;
}

export function formatPrintSize(widthPx: number, heightPx: number, dpi: number): string {
  const safeDpi = Math.max(1, dpi);
  const inchesW = widthPx / safeDpi;
  const inchesH = heightPx / safeDpi;
  return `${inchesW.toFixed(2)} × ${inchesH.toFixed(2)} in (${(inchesW * 2.54).toFixed(1)} × ${(inchesH * 2.54).toFixed(1)} cm)`;
}
