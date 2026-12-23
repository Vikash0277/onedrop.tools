import test from "node:test";
import assert from "node:assert/strict";
import {
  blurPixels,
  extractPalette,
  grayscalePixels,
  hexToRgb,
  invertPixels,
  paletteToJson,
  pixelatePixels,
  rgbToHex,
} from "../imageEffects";

function solid(width: number, height: number, r: number, g: number, b: number, a = 255) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = r;
    data[index + 1] = g;
    data[index + 2] = b;
    data[index + 3] = a;
  }
  return { data, width, height };
}

test("grayscale uses luma weights and supports partial strength", () => {
  const input = solid(2, 1, 255, 0, 0);
  const gray = grayscalePixels(input);
  assert.equal(gray[0], 76);
  assert.equal(gray[1], 76);
  assert.equal(gray[2], 76);
  assert.equal(gray[3], 255);
  const half = grayscalePixels(input, 0.5);
  assert.equal(half[0], 166);
  assert.equal(half[1], 38);
  assert.equal(half[2], 38);
});

test("invert flips RGB channels and keeps alpha", () => {
  const input = solid(1, 1, 10, 20, 30, 128);
  const out = invertPixels(input);
  assert.deepEqual(Array.from(out), [245, 235, 225, 128]);
});

test("pixelate averages each block", () => {
  const data = new Uint8ClampedArray([
    0, 0, 0, 255, 100, 100, 100, 255,
    200, 200, 200, 255, 255, 0, 0, 255,
  ]);
  const out = pixelatePixels({ data, width: 2, height: 2 }, 2);
  assert.deepEqual(Array.from(out.slice(0, 4)), [139, 75, 75, 255]);
  assert.deepEqual(Array.from(out.slice(12, 16)), [139, 75, 75, 255]);
});

test("blur softens an edge while preserving solid colors", () => {
  const width = 5;
  const height = 1;
  const data = new Uint8ClampedArray(width * 4);
  for (let x = 0; x < width; x += 1) {
    const value = x < 2 ? 0 : 255;
    data[x * 4] = value;
    data[x * 4 + 1] = value;
    data[x * 4 + 2] = value;
    data[x * 4 + 3] = 255;
  }
  const out = blurPixels({ data, width, height }, 4);
  assert.ok(out[2 * 4] > 0 && out[2 * 4] < 255);
  const flat = blurPixels(solid(3, 3, 80, 90, 100), 5);
  assert.deepEqual(Array.from(flat.slice(0, 4)), [80, 90, 100, 255]);
});

test("extract palette finds dominant colors, skips transparency and exports JSON", () => {
  const width = 4;
  const height = 2;
  const data = new Uint8ClampedArray(width * height * 4);
  const colors = [
    [255, 0, 0, 255],
    [255, 0, 0, 255],
    [0, 0, 255, 255],
    [0, 0, 255, 255],
    [0, 255, 0, 255],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  colors.forEach((color, index) => data.set(color, index * 4));
  const palette = extractPalette({ data, width, height }, 3);
  assert.equal(palette.length, 3);
  const hexes = palette.map((color) => color.hex).sort();
  assert.deepEqual(hexes, ["#0000FF", "#00FF00", "#FF0000"]);
  for (const color of palette) {
    assert.ok(color.share > 0 && color.share <= 1);
    assert.match(paletteToJson([color]), new RegExp(color.hex));
  }
  assert.equal(rgbToHex(255, 0, 16), "#FF0010");
  assert.deepEqual(hexToRgb("#00ff10"), { r: 0, g: 255, b: 16 });
  assert.equal(hexToRgb("bad"), null);
});
