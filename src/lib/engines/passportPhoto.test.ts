import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PHOTO_PRESET_ID,
  PHOTO_BACKGROUND_SWATCHES,
  PHOTO_SIZE_PRESETS,
  getPhotoSizePreset,
  type PhotoSizePreset,
} from "@/config/passportPhotoPresets";
import {
  computeAutoAlign,
  computePrintSheetLayout,
  evaluateFramingChecks,
  faceGeometryFromLandmarks,
  normalizeRotation,
  presetAspect,
  presetPixelSize,
  printSheetCells,
  rotatedBoundingSize,
  sourcePointToCrop,
  type Point,
} from "../passportPhoto";

function makeLandmarks(overrides: Record<number, Point> = {}): Point[] {
  const points: Point[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  points[10] = { x: 0.5, y: 0.2 }; // forehead
  points[152] = { x: 0.5, y: 0.6 }; // chin
  points[33] = { x: 0.4, y: 0.4 };
  points[133] = { x: 0.46, y: 0.4 };
  points[362] = { x: 0.54, y: 0.4 };
  points[263] = { x: 0.6, y: 0.4 };
  points[234] = { x: 0.3, y: 0.4 };
  points[454] = { x: 0.7, y: 0.4 };
  for (const [index, point] of Object.entries(overrides)) {
    points[Number(index)] = point;
  }
  return points;
}

test("passport presets keep every requirement in one config", () => {
  assert.ok(PHOTO_SIZE_PRESETS.length >= 7);
  assert.equal(getPhotoSizePreset(DEFAULT_PHOTO_PRESET_ID).id, "in");
  assert.equal(getPhotoSizePreset("unknown").id, "in");
  const ids = new Set<string>();
  for (const preset of PHOTO_SIZE_PRESETS) {
    assert.ok(!ids.has(preset.id), `duplicate preset id ${preset.id}`);
    ids.add(preset.id);
    assert.ok(preset.width > 0 && preset.height > 0);
    assert.ok(["mm", "in", "px"].includes(preset.unit));
    assert.ok(preset.headSizeRatio.min < preset.headSizeRatio.max);
    assert.ok(preset.eyeLineRatio.min < preset.eyeLineRatio.max);
    assert.match(preset.officialSourceUrl, /^https:\/\//);
    assert.ok(preset.officialSourceName.length > 2);
    if (preset.maxKb !== undefined) assert.ok(preset.maxKb > 0);
  }
  assert.ok(PHOTO_BACKGROUND_SWATCHES.some((swatch) => swatch.hex === "#ffffff"));
});

test("presetPixelSize converts mm and inches at 300 DPI", () => {
  const byId = (id: string): PhotoSizePreset => getPhotoSizePreset(id);
  assert.deepEqual(presetPixelSize(byId("in")), {
    width: 413,
    height: 531,
    dpi: 300,
  });
  assert.deepEqual(presetPixelSize(byId("us")), {
    width: 600,
    height: 600,
    dpi: 300,
  });
  assert.deepEqual(presetPixelSize(byId("aadhaar")), {
    width: 200,
    height: 230,
    dpi: 300,
  });
  assert.deepEqual(presetPixelSize(byId("signature")), {
    width: 140,
    height: 60,
    dpi: 300,
  });
  assert.equal(Math.round(presetAspect(byId("in")) * 1000), 778);
});

test("normalizeRotation wraps angles into the slider range", () => {
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(-8), -8);
  assert.equal(normalizeRotation(350), -10);
  assert.equal(normalizeRotation(-190), 170);
  assert.equal(normalizeRotation(540), 180);
});

test("rotation geometry matches the cropped bounding box", () => {
  const bbox = rotatedBoundingSize(100, 100, 90);
  assert.ok(Math.abs(bbox.width - 100) < 1e-9);
  assert.ok(Math.abs(bbox.height - 100) < 1e-9);
  const crop = { x: 0, y: 0, width: 100, height: 100 };
  const rotatedBBox = rotatedBoundingSize(100, 100, 37);
  const mapped = sourcePointToCrop(
    { x: 0.5, y: 0.5 },
    100,
    100,
    { x: 0, y: 0, width: rotatedBBox.width, height: rotatedBBox.height },
    37
  );
  assert.ok(Math.abs(mapped.x - 0.5) < 1e-9);
  assert.ok(Math.abs(mapped.y - 0.5) < 1e-9);
  const rightEdge = sourcePointToCrop(
    { x: 1, y: 0.5 },
    100,
    100,
    crop,
    90
  );
  assert.ok(Math.abs(rightEdge.x - 0.5) < 1e-9);
  assert.ok(Math.abs(rightEdge.y - 1) < 1e-9);
});

test("faceGeometryFromLandmarks extracts eye level and head centre", () => {
  assert.equal(
    faceGeometryFromLandmarks(makeLandmarks().slice(0, 10), 1000, 1000),
    null
  );
  const level = faceGeometryFromLandmarks(makeLandmarks(), 1000, 1000);
  assert.ok(level);
  assert.ok(Math.abs(level.tiltDeg) < 1e-6);
  assert.equal(level.center.x, 0.5);
  assert.equal(level.eyeMid.x, 0.5);

  const tilted = faceGeometryFromLandmarks(
    makeLandmarks({
      362: { x: 0.54, y: 0.42 },
      263: { x: 0.6, y: 0.42 },
    }),
    1000,
    1000
  );
  assert.ok(tilted);
  assert.ok(tilted.tiltDeg > 5 && tilted.tiltDeg < 12);
});

test("auto-align levels eyes, centres face and hits the head range", () => {
  const preset = getPhotoSizePreset("in");
  const landmarks = makeLandmarks({
    362: { x: 0.54, y: 0.42 },
    263: { x: 0.6, y: 0.42 },
  });
  const face = faceGeometryFromLandmarks(landmarks, 1000, 1000);
  assert.ok(face);
  const plan = computeAutoAlign({
    preset,
    sourceWidth: 1000,
    sourceHeight: 1000,
    face,
  });
  assert.ok(plan.rotationDeg < -4);
  const output = presetPixelSize(preset);
  const checks = evaluateFramingChecks({
    preset,
    outputWidth: output.width,
    outputHeight: output.height,
    sourceWidth: 1000,
    sourceHeight: 1000,
    crop: plan.croppedAreaPixels,
    rotationDeg: plan.rotationDeg,
    face,
    faceStatus: "ready",
  });
  const byId = Object.fromEntries(checks.map((check) => [check.id, check]));
  assert.equal(byId.head.status, "pass");
  assert.equal(byId.center.status, "pass");
  assert.equal(byId.tilt.status, "pass");
  assert.equal(byId.resolution.status, "pass");
});

test("framing checks report unknown without landmarks and resolution warnings", () => {
  const preset = getPhotoSizePreset("aadhaar");
  const loading = evaluateFramingChecks({
    preset,
    outputWidth: 200,
    outputHeight: 230,
    sourceWidth: 100,
    sourceHeight: 100,
    crop: { x: 0, y: 0, width: 180, height: 200 },
    rotationDeg: 0,
    face: null,
    faceStatus: "loading",
  });
  assert.equal(loading.length, 4);
  assert.equal(loading[0].status, "unknown");
  assert.match(loading[0].detail, /Analysing/);
  assert.equal(loading[3].status, "warn");

  const lowRes = evaluateFramingChecks({
    preset,
    outputWidth: 200,
    outputHeight: 230,
    sourceWidth: 100,
    sourceHeight: 100,
    crop: { x: 0, y: 0, width: 80, height: 80 },
    rotationDeg: 0,
    face: null,
    faceStatus: "loading",
  });
  assert.equal(lowRes[3].status, "fail");
});

test("signature presets skip face framing but keep resolution", () => {
  const preset = getPhotoSizePreset("signature");
  const checks = evaluateFramingChecks({
    preset,
    outputWidth: 140,
    outputHeight: 60,
    sourceWidth: 1000,
    sourceHeight: 500,
    crop: { x: 0, y: 0, width: 1000, height: 500 },
    rotationDeg: 0,
    face: null,
    faceStatus: "idle",
  });
  assert.equal(checks[0].status, "unknown");
  assert.equal(checks[3].status, "pass");
});

test("print sheet layout fits exact pixel photos on 4x6 and A4", () => {
  const inPreset = presetPixelSize(getPhotoSizePreset("in"));
  const small = computePrintSheetLayout({
    paper: "4x6",
    photoWidthPx: inPreset.width,
    photoHeightPx: inPreset.height,
  });
  assert.equal(small.sheetWidthPx, 1800);
  assert.equal(small.sheetHeightPx, 1200);
  assert.equal(small.columns, 4);
  assert.equal(small.rows, 2);
  assert.equal(small.count, 8);
  assert.equal(printSheetCells(small).length, 8);

  const a4 = computePrintSheetLayout({
    paper: "a4",
    photoWidthPx: inPreset.width,
    photoHeightPx: inPreset.height,
  });
  assert.equal(a4.sheetWidthPx, 2480);
  assert.equal(a4.sheetHeightPx, 3508);
  assert.equal(a4.columns, 5);
  assert.equal(a4.rows, 6);
  assert.equal(a4.count, 30);
  assert.equal(printSheetCells(a4).length, 30);

  const cells = printSheetCells(a4);
  const last = cells[cells.length - 1];
  assert.ok(last.x + last.width <= a4.sheetWidthPx - a4.marginPx);
  assert.ok(last.y + last.height <= a4.sheetHeightPx - a4.marginPx);
});
