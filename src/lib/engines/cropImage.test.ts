import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TRANSFORM,
  applyAspectRatio,
  calculateTransformedSize,
  centeredCrop,
  constrainCrop,
  cropOutputFileName,
  estimateFileSizeBytes,
  moveCrop,
  nudgeCrop,
  ratioForAspect,
  resizeCropFromHandle,
  rotateCropClockwise,
  rotateTransformClockwise,
  sanitizeCropBaseName,
  sourcePointToTransformed,
  type CropHandle,
  type CropRect,
  type ImageTransform,
} from "../cropImage";

const bounds = { width: 1200, height: 800 };

function transform(partial: Partial<ImageTransform> = {}): ImageTransform {
  return { ...DEFAULT_TRANSFORM, ...partial };
}

function assertWithin(rect: CropRect, area = bounds) {
  assert.ok(rect.x >= 0, `x ${rect.x} >= 0`);
  assert.ok(rect.y >= 0, `y ${rect.y} >= 0`);
  assert.ok(rect.x + rect.width <= area.width, `right ${rect.x + rect.width} <= ${area.width}`);
  assert.ok(rect.y + rect.height <= area.height, `bottom ${rect.y + rect.height} <= ${area.height}`);
  assert.ok(rect.width >= 1 && rect.height >= 1);
}

function assertAspect(rect: CropRect, ratio: number, tolerance = 0.025) {
  assert.ok(
    Math.abs(rect.width / rect.height - ratio) <= tolerance,
    `expected ratio ${ratio}, got ${rect.width}/${rect.height} = ${rect.width / rect.height}`
  );
}

test("transformed size accounts for quarter rotation and straighten", () => {
  assert.deepEqual(calculateTransformedSize(1200, 800, transform()), {
    width: 1200,
    height: 800,
  });
  assert.deepEqual(
    calculateTransformedSize(1200, 800, transform({ rotation: 90 })),
    { width: 800, height: 1200 }
  );
  assert.deepEqual(
    calculateTransformedSize(1200, 800, transform({ rotation: 180 })),
    { width: 1200, height: 800 }
  );
  assert.deepEqual(
    calculateTransformedSize(1200, 800, transform({ rotation: 270 })),
    { width: 800, height: 1200 }
  );
  const square = calculateTransformedSize(100, 100, transform({ straighten: 45 }));
  assert.equal(square.width, 141);
  assert.equal(square.height, 141);
  const tilted = calculateTransformedSize(200, 100, transform({ straighten: 30 }));
  assert.equal(tilted.width, Math.round(200 * Math.cos(Math.PI / 6) + 100 * 0.5));
  assert.equal(tilted.height, Math.round(200 * 0.5 + 100 * Math.cos(Math.PI / 6)));
});

test("source points map to the displayed transform including flip and rotation", () => {
  const topLeft = sourcePointToTransformed(0, 0, 100, 50, transform());
  assert.deepEqual(topLeft, { x: 0, y: 0 });

  const rotated = sourcePointToTransformed(0, 0, 100, 50, transform({ rotation: 90 }));
  assert.deepEqual(rotated, { x: 50, y: 0 });

  const flipped = sourcePointToTransformed(0, 0, 100, 50, transform({ flipH: true }));
  assert.deepEqual(flipped, { x: 100, y: 0 });

  const flippedRotated = sourcePointToTransformed(
    0,
    0,
    100,
    50,
    transform({ rotation: 90, flipH: true })
  );
  assert.ok(Math.abs(flippedRotated.x) < 1e-9);
  assert.ok(Math.abs(flippedRotated.y) < 1e-9);

  const tiltedTransform = transform({ rotation: 270, straighten: 30 });
  const tiltedSize = calculateTransformedSize(100, 50, tiltedTransform);
  const center = sourcePointToTransformed(50, 25, 100, 50, tiltedTransform);
  assert.ok(Math.abs(center.x - tiltedSize.width / 2) < 0.01);
  assert.ok(Math.abs(center.y - tiltedSize.height / 2) < 0.01);
});

test("rotateTransformClockwise swaps flip axes when turning 90 degrees", () => {
  assert.deepEqual(rotateTransformClockwise(transform()), {
    rotation: 90,
    straighten: 0,
    flipH: false,
    flipV: false,
  });
  assert.deepEqual(rotateTransformClockwise(transform({ rotation: 90, flipH: true })), {
    rotation: 180,
    straighten: 0,
    flipH: false,
    flipV: true,
  });
  assert.deepEqual(rotateTransformClockwise(transform({ rotation: 270, flipV: true })), {
    rotation: 0,
    straighten: 0,
    flipH: true,
    flipV: false,
  });
});

test("rotateCropClockwise rotates a selection into the swapped bounds", () => {
  const crop = { x: 100, y: 50, width: 300, height: 200 };
  const next = rotateCropClockwise(crop, bounds);
  assert.deepEqual(next, { x: 550, y: 100, width: 200, height: 300 });
  assertWithin(next, { width: 800, height: 1200 });
});

test("centeredCrop creates an in-bounds default selection with optional ratio", () => {
  const free = centeredCrop(1200, 800, null);
  assert.deepEqual(free, { x: 120, y: 80, width: 960, height: 640 });

  const square = centeredCrop(1200, 800, 1);
  assert.equal(square.width, 640);
  assert.equal(square.height, 640);
  assert.equal(square.x, 280);
  assert.equal(square.y, 80);

  const wide = centeredCrop(800, 1200, 16 / 9);
  assert.equal(wide.width, 640);
  assert.equal(wide.height, 360);
  assertWithin(wide, { width: 800, height: 1200 });
  assertAspect(wide, 16 / 9);
});

test("constrainCrop clamps out-of-bounds and tiny selections", () => {
  assert.deepEqual(
    constrainCrop({ x: -40, y: -20, width: 400, height: 300 }, bounds),
    { x: 0, y: 0, width: 400, height: 300 }
  );
  assert.deepEqual(
    constrainCrop({ x: 1100, y: 700, width: 400, height: 300 }, bounds),
    { x: 800, y: 500, width: 400, height: 300 }
  );
  assert.deepEqual(
    constrainCrop({ x: 10, y: 10, width: 2, height: 1 }, bounds),
    { x: 10, y: 10, width: 8, height: 8 }
  );
  assert.deepEqual(
    constrainCrop({ x: 0, y: 0, width: 2000, height: 2000 }, bounds),
    { x: 0, y: 0, width: 1200, height: 800 }
  );
});

test("applyAspectRatio preserves ratio and stays centred in bounds", () => {
  const crop = { x: 400, y: 250, width: 400, height: 300 };
  const square = applyAspectRatio(crop, bounds, 1);
  assertAspect(square, 1);
  assertWithin(square);
  assert.ok(Math.abs(square.x + square.width / 2 - 600) <= 1);
  assert.ok(Math.abs(square.y + square.height / 2 - 400) <= 1);

  const portrait = applyAspectRatio(crop, bounds, 9 / 16);
  assertAspect(portrait, 9 / 16);
  assertWithin(portrait);

  const free = applyAspectRatio(crop, bounds, null);
  assert.deepEqual(free, crop);

  const ratio = ratioForAspect("custom", 5, 4);
  assert.equal(ratio, 1.25);
  assert.equal(ratioForAspect("16:9", 1, 1), 16 / 9);
});

test("moveCrop and nudgeCrop keep selection inside bounds", () => {
  const crop = { x: 100, y: 100, width: 200, height: 150 };
  assert.deepEqual(moveCrop(crop, 2000, -2000, bounds), {
    x: 1000,
    y: 0,
    width: 200,
    height: 150,
  });
  assert.deepEqual(nudgeCrop(crop, "left", 1, bounds), {
    x: 99,
    y: 100,
    width: 200,
    height: 150,
  });
  assert.deepEqual(nudgeCrop(crop, "down", 10, bounds), {
    x: 100,
    y: 110,
    width: 200,
    height: 150,
  });
  assert.deepEqual(nudgeCrop({ ...crop, x: 0 }, "left", 1, bounds).x, 0);
});

test("all 8 free handles resize from the opposite anchor and clamp to bounds", () => {
  const crop = { x: 300, y: 200, width: 400, height: 300 };
  const cases: Array<{
    handle: CropHandle;
    pointer: { x: number; y: number };
    expected: CropRect;
  }> = [
    { handle: "e", pointer: { x: 800, y: 0 }, expected: { x: 300, y: 200, width: 500, height: 300 } },
    { handle: "w", pointer: { x: 100, y: 0 }, expected: { x: 100, y: 200, width: 600, height: 300 } },
    { handle: "s", pointer: { x: 0, y: 600 }, expected: { x: 300, y: 200, width: 400, height: 400 } },
    { handle: "n", pointer: { x: 0, y: 100 }, expected: { x: 300, y: 100, width: 400, height: 400 } },
    { handle: "se", pointer: { x: 900, y: 700 }, expected: { x: 300, y: 200, width: 600, height: 500 } },
    { handle: "sw", pointer: { x: 50, y: 700 }, expected: { x: 50, y: 200, width: 650, height: 500 } },
    { handle: "ne", pointer: { x: 900, y: 50 }, expected: { x: 300, y: 50, width: 600, height: 450 } },
    { handle: "nw", pointer: { x: 50, y: 50 }, expected: { x: 50, y: 50, width: 650, height: 450 } },
  ];

  for (const item of cases) {
    const result = resizeCropFromHandle(crop, item.handle, item.pointer, bounds, null);
    assert.deepEqual(result, item.expected, item.handle);
    assertWithin(result);
  }
});

test("ratio handles preserve the aspect ratio for corners and edges", () => {
  const crop = { x: 300, y: 200, width: 400, height: 300 };
  const handles: CropHandle[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
  for (const handle of handles) {
    for (const ratio of [1, 4 / 3, 9 / 16, 16 / 9]) {
      const result = resizeCropFromHandle(
        crop,
        handle,
        { x: 950, y: 700 },
        bounds,
        ratio
      );
      assertWithin(result);
      assertAspect(result, ratio, 0.08);
    }
  }
});

test("ratio handles keep the opposite corner anchored", () => {
  const crop = { x: 200, y: 150, width: 400, height: 300 };
  const result = resizeCropFromHandle(
    crop,
    "se",
    { x: 1000, y: 700 },
    bounds,
    1
  );
  assert.equal(result.x, 200);
  assert.equal(result.y, 150);
  assert.equal(result.width, result.height);
  assert.ok(result.width > 400);
});

test("resize handles respect the minimum crop size", () => {
  const crop = { x: 300, y: 200, width: 400, height: 300 };
  const tiny = resizeCropFromHandle(crop, "se", { x: 301, y: 201 }, bounds, null);
  assert.equal(tiny.width, 8);
  assert.equal(tiny.height, 8);

  const tinyRatio = resizeCropFromHandle(crop, "se", { x: 301, y: 201 }, bounds, 2);
  assert.ok(tinyRatio.width >= 8);
  assert.ok(tinyRatio.height >= 8);
  assertAspect(tinyRatio, 2, 0.05);
});

test("estimated file size scales with pixel area", () => {
  assert.equal(estimateFileSizeBytes(1000, 100, 100, 200, 200), 4000);
  assert.equal(estimateFileSizeBytes(1000, 100, 100, 50, 50), 250);
  assert.equal(estimateFileSizeBytes(0, 0, 0, 1, 1), 1);
});

test("crop filenames sanitize unsafe characters and apply the format extension", () => {
  assert.equal(
    cropOutputFileName("  my: crop?  ", "photo.jpeg", "image/png"),
    "my- crop.png"
  );
  assert.equal(cropOutputFileName("   ", "photo.jpeg", "image/webp"), "photo-cropped.webp");
  assert.equal(sanitizeCropBaseName("///"), "cropped-image");
});
