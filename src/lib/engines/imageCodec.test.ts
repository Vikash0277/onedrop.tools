import test from "node:test";
import assert from "node:assert/strict";
import {
  adjustPixels,
  applyPhotoFilter,
  aspectRatioLabel,
  createRgbaImage,
  decodeBmp,
  decodeGifAnimation,
  decodeGifFirstFrame,
  decodeTiff,
  duotonePixels,
  encodeBmp,
  encodeGifAnimation,
  encodeGifRgba,
  encodeTiff,
  formatPrintSize,
  pixelArtPixels,
  readImageDpi,
  replaceColorPixels,
  setJpegDpi,
  setPngDpi,
  sharpenPixels,
  traceRgbaToSvg,
  type RgbaImage,
} from "./imageCodec";

function sampleImage(): RgbaImage {
  const image = createRgbaImage(4, 3);
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const index = (y * image.width + x) * 4;
      image.data[index] = Math.min(255, 40 + x * 50);
      image.data[index + 1] = Math.min(255, 80 + y * 40);
      image.data[index + 2] = 160;
      image.data[index + 3] = 255;
    }
  }
  return image;
}

test("BMP encode/decode round trip preserves visible pixels", () => {
  const image = sampleImage();
  const bytes = encodeBmp(image.width, image.height, image.data);
  assert.equal(String.fromCharCode(...bytes.slice(0, 2)), "BM");
  const decoded = decodeBmp(bytes);
  assert.equal(decoded.width, 4);
  assert.equal(decoded.height, 3);
  for (let i = 0; i < decoded.data.length; i += 4) {
    assert.equal(decoded.data[i], image.data[i]);
    assert.equal(decoded.data[i + 1], image.data[i + 1]);
    assert.equal(decoded.data[i + 2], image.data[i + 2]);
    assert.equal(decoded.data[i + 3], 255);
  }
});

test("BMP decode rejects invalid data", () => {
  assert.throws(() => decodeBmp(new Uint8Array([1, 2, 3, 4])));
});

test("TIFF encode/decode round trip keeps RGB and DPI", () => {
  const image = sampleImage();
  const bytes = encodeTiff(image.width, image.height, image.data, 240);
  const decoded = decodeTiff(bytes);
  assert.equal(decoded.width, 4);
  assert.equal(decoded.height, 3);
  for (let i = 0; i < decoded.data.length; i += 4) {
    assert.equal(decoded.data[i], image.data[i]);
    assert.equal(decoded.data[i + 1], image.data[i + 1]);
    assert.equal(decoded.data[i + 2], image.data[i + 2]);
  }
  const dpi = readImageDpi(bytes);
  assert.equal(dpi.xDpi, 240);
  assert.equal(dpi.yDpi, 240);
});

test("GIF still encode/decode returns a valid image", () => {
  const image = sampleImage();
  const bytes = encodeGifRgba(image, 10);
  const decoded = decodeGifFirstFrame(bytes);
  assert.equal(decoded.width, 4);
  assert.equal(decoded.height, 3);
  assert.equal(decoded.data.length, 4 * 3 * 4);
});

test("GIF animation encode/decode preserves frame count and dimensions", () => {
  const first = sampleImage();
  const second = sampleImage();
  for (let i = 0; i < second.data.length; i += 4) {
    second.data[i] = 255 - second.data[i];
  }
  const bytes = encodeGifAnimation({
    width: 4,
    height: 3,
    frames: [
      { data: first.data, delayCs: 10 },
      { data: second.data, delayCs: 25 },
    ],
  });
  const animation = decodeGifAnimation(bytes);
  assert.equal(animation.width, 4);
  assert.equal(animation.height, 3);
  assert.equal(animation.frames.length, 2);
  assert.equal(animation.frames[1].delayCs, 25);
});

test("PNG DPI metadata can be written and read back", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z0YQAAAAASUVORK5CYII=",
    "base64"
  );
  const updated = setPngDpi(new Uint8Array(png), 300);
  const dpi = readImageDpi(updated);
  assert.equal(dpi.xDpi, 300);
  assert.equal(dpi.yDpi, 300);
});

test("JPEG DPI metadata can be written and read back", () => {
  const jpeg = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00,
    0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xd9,
  ]);
  const updated = setJpegDpi(jpeg, 150);
  const dpi = readImageDpi(updated);
  assert.equal(dpi.xDpi, 150);
  assert.equal(dpi.yDpi, 150);
});

test("adjustPixels changes brightness and keeps alpha", () => {
  const image = sampleImage();
  const brighter = adjustPixels(image, { brightness: 30 });
  assert.ok(brighter[0] >= image.data[0]);
  assert.equal(brighter[3], image.data[3]);
  assert.equal(brighter.length, image.data.length);
});

test("duotonePixels maps to the provided shadow and highlight", () => {
  const image = createRgbaImage(2, 1);
  image.data.set([0, 0, 0, 255, 255, 255, 255, 255]);
  const result = duotonePixels(image, { r: 10, g: 20, b: 30 }, { r: 240, g: 230, b: 220 });
  assert.deepEqual(Array.from(result.slice(0, 3)), [10, 20, 30]);
  assert.deepEqual(Array.from(result.slice(4, 7)), [240, 230, 220]);
});

test("replaceColorPixels replaces matching colors within tolerance", () => {
  const image = createRgbaImage(2, 1);
  image.data.set([250, 10, 10, 255, 20, 20, 20, 255]);
  const result = replaceColorPixels(
    image,
    { r: 255, g: 0, b: 0 },
    { r: 0, g: 200, b: 0 },
    10,
    false
  );
  assert.deepEqual(Array.from(result.slice(0, 3)), [0, 200, 0]);
  assert.deepEqual(Array.from(result.slice(4, 7)), [20, 20, 20]);
});

test("sharpenPixels returns a same-size buffer", () => {
  const image = sampleImage();
  const result = sharpenPixels(image, 80);
  assert.equal(result.length, image.data.length);
});

test("photo filters and pixel art return same-size buffers", () => {
  const image = sampleImage();
  for (const preset of ["vivid", "warm", "cool", "fade", "vintage", "drama", "mono", "sepia"] as const) {
    const result = applyPhotoFilter(image, preset, 80);
    assert.equal(result.length, image.data.length);
  }
  const pixel = pixelArtPixels(image, 2, 8);
  assert.equal(pixel.length, image.data.length);
});

test("traceRgbaToSvg produces valid SVG markup", () => {
  const image = sampleImage();
  const svg = traceRgbaToSvg(image, { colors: 4, maxDimension: 8, alphaThreshold: 128 });
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("</svg>"));
  assert.ok(svg.includes("<rect"));
});

test("aspect ratio and print size helpers format values", () => {
  assert.equal(aspectRatioLabel(1920, 1080), "16:9");
  assert.match(formatPrintSize(3000, 2400, 300), /10\.00/);
  assert.match(formatPrintSize(3000, 2400, 300), /8\.00/);
});
