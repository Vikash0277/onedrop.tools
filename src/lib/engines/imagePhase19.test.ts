import test from "node:test";
import assert from "node:assert/strict";
import { CONVERSION_MATRIX, PLATFORM_PRESETS } from "./imageStudio";
import { sepiaPixels, vignettePixels } from "./imageCodec";

test("phase 19 conversion matrix includes new source formats", () => {
  assert.deepEqual(CONVERSION_MATRIX["png-to-tiff"], { from: "png", to: "tiff" });
  assert.deepEqual(CONVERSION_MATRIX["svg-to-webp"], { from: "svg", to: "webp" });
  assert.deepEqual(CONVERSION_MATRIX["tiff-to-avif"], { from: "tiff", to: "avif" });
  assert.deepEqual(CONVERSION_MATRIX["webp-to-tiff"], { from: "webp", to: "tiff" });
});

test("phase 19 platform presets cover the new social sizes", () => {
  const expected = [
    ["shopify-product-image-resizer", 2048, 2048],
    ["snapchat-geofilter-resizer", 1080, 1920],
    ["telegram-sticker-resizer", 512, 512],
    ["tiktok-cover-resizer", 1080, 1920],
    ["twitch-banner-resizer", 1200, 480],
    ["twitter-header-resizer", 1500, 500],
    ["twitter-post-size-resizer", 1600, 900],
    ["visa-photo-resizer", 600, 600],
    ["wallpaper-resizer", 1920, 1080],
    ["whatsapp-dp-resizer", 500, 500],
    ["whatsapp-status-resizer", 1080, 1920],
    ["youtube-banner-resizer", 2560, 1440],
    ["youtube-thumbnail-resizer", 1280, 720],
  ] as const;
  for (const [slug, width, height] of expected) {
    assert.equal(PLATFORM_PRESETS[slug]?.width, width, slug);
    assert.equal(PLATFORM_PRESETS[slug]?.height, height, slug);
  }
});

test("sepia and vignette pixel filters preserve image dimensions", () => {
  const image = {
    width: 4,
    height: 4,
    data: new Uint8ClampedArray(4 * 4 * 4).fill(180),
  };
  const sepia = sepiaPixels(image, 1);
  assert.equal(sepia.length, image.data.length);
  assert.ok(sepia[0] > sepia[2]);
  const vignette = vignettePixels(image, 60, 40, 60);
  assert.equal(vignette.length, image.data.length);
  assert.ok(vignette[0] < 180);
});
