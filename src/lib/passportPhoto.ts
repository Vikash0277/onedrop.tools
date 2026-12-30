import {
  PHOTO_DPI,
  type PhotoSizePreset,
} from "@/config/passportPhotoPresets";

export const PHOTO_MIN_ZOOM = 1;
export const PHOTO_MAX_ZOOM = 4;

/** Landmark 10 is the top of the forehead; the crown sits slightly higher. */
export const CROWN_FROM_FOREHEAD_FACTOR = 1.14;
/** Eyes sit slightly above the middle of the crown-to-chin head height. */
export const EYE_LINE_FROM_HEAD_TOP = 0.48;

export interface Point {
  x: number;
  y: number;
}

export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FaceAnalysisStatus =
  | "idle"
  | "loading"
  | "ready"
  | "none"
  | "error";

export interface FaceGeometry {
  /** All coordinates are normalised to the source image (0–1). */
  forehead: Point;
  chin: Point;
  leftEye: Point;
  rightEye: Point;
  eyeMid: Point;
  center: Point;
  /** Eye-line angle in degrees (positive = clockwise in screen coordinates). */
  tiltDeg: number;
}

export interface PixelSize {
  width: number;
  height: number;
  dpi: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function presetPixelSize(
  preset: PhotoSizePreset,
  dpi = PHOTO_DPI
): PixelSize {
  if (preset.unit === "px") {
    return {
      width: Math.max(1, Math.round(preset.width)),
      height: Math.max(1, Math.round(preset.height)),
      dpi,
    };
  }
  const factor = preset.unit === "in" ? dpi : dpi / 25.4;
  return {
    width: Math.max(1, Math.round(preset.width * factor)),
    height: Math.max(1, Math.round(preset.height * factor)),
    dpi,
  };
}

export function presetAspect(preset: PhotoSizePreset): number {
  const size = presetPixelSize(preset);
  return size.width / size.height;
}

export function normalizeRotation(deg: number): number {
  const wrapped = ((deg % 360) + 360) % 360;
  return wrapped > 180 ? wrapped - 360 : wrapped;
}

/**
 * Crop area size react-easy-crop fits inside a container for a media element
 * rendered with `object-fit: contain`, at a given rotation.
 */
export function cropAreaSize(
  mediaWidth: number,
  mediaHeight: number,
  containerWidth: number,
  containerHeight: number,
  aspect: number,
  rotationDeg = 0
): { width: number; height: number } {
  const rotated = rotatedBoundingSize(mediaWidth, mediaHeight, rotationDeg);
  const fittingWidth = Math.min(rotated.width, containerWidth);
  const fittingHeight = Math.min(rotated.height, containerHeight);
  if (fittingWidth > fittingHeight * aspect) {
    return { width: fittingHeight * aspect, height: fittingHeight };
  }
  return { width: fittingWidth, height: fittingWidth / aspect };
}

export function rotatedBoundingSize(
  width: number,
  height: number,
  rotationDeg: number
): { width: number; height: number } {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    width: width * cos + height * sin,
    height: width * sin + height * cos,
  };
}

/**
 * Transform a normalised source point into coordinates of the rotated
 * bounding box (the coordinate space react-easy-crop uses for
 * `croppedAreaPixels`).
 */
export function sourcePointToBBox(
  point: Point,
  sourceWidth: number,
  sourceHeight: number,
  rotationDeg: number
): Point {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = (point.x - 0.5) * sourceWidth;
  const dy = (point.y - 0.5) * sourceHeight;
  const bbox = rotatedBoundingSize(sourceWidth, sourceHeight, rotationDeg);
  return {
    x: dx * cos - dy * sin + bbox.width / 2,
    y: dx * sin + dy * cos + bbox.height / 2,
  };
}

export function sourcePointToCrop(
  point: Point,
  sourceWidth: number,
  sourceHeight: number,
  crop: CropBox,
  rotationDeg: number
): Point {
  const mapped = sourcePointToBBox(
    point,
    sourceWidth,
    sourceHeight,
    rotationDeg
  );
  return {
    x: (mapped.x - crop.x) / crop.width,
    y: (mapped.y - crop.y) / crop.height,
  };
}

export function defaultCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  aspect: number
): CropBox {
  const sourceAspect = sourceWidth / sourceHeight;
  let width: number;
  let height: number;
  if (sourceAspect > aspect) {
    height = sourceHeight;
    width = height * aspect;
  } else {
    width = sourceWidth;
    height = width / aspect;
  }
  return {
    x: (sourceWidth - width) / 2,
    y: (sourceHeight - height) / 2,
    width,
    height,
  };
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Extract the measurements used by the live framing checks from MediaPipe
 * Face Landmarker output. Returns null when the landmark set is incomplete.
 */
export function faceGeometryFromLandmarks(
  landmarks: readonly Point[],
  imageWidth: number,
  imageHeight: number
): FaceGeometry | null {
  if (landmarks.length < 468 || imageWidth <= 0 || imageHeight <= 0) {
    return null;
  }

  const forehead = landmarks[10];
  const chin = landmarks[152];
  const eyeA = midpoint(landmarks[33], landmarks[133]);
  const eyeB = midpoint(landmarks[362], landmarks[263]);
  const [leftEye, rightEye] =
    eyeA.x <= eyeB.x ? [eyeA, eyeB] : [eyeB, eyeA];
  const cheekA = landmarks[234];
  const cheekB = landmarks[454];

  const dx = (rightEye.x - leftEye.x) * imageWidth;
  const dy = (rightEye.y - leftEye.y) * imageHeight;

  return {
    forehead,
    chin,
    leftEye,
    rightEye,
    eyeMid: midpoint(leftEye, rightEye),
    center: {
      x: (cheekA.x + cheekB.x) / 2,
      y: (forehead.y + chin.y) / 2,
    },
    tiltDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

export interface AutoAlignInput {
  preset: PhotoSizePreset;
  sourceWidth: number;
  sourceHeight: number;
  face: FaceGeometry;
}

export interface AutoAlignPlan {
  rotationDeg: number;
  croppedAreaPixels: CropBox;
  targetHeadRatio: number;
  targetEyeRatio: number;
}

/**
 * Compute the rotation and cropped area (in source pixels) that levels the
 * eyes, centres the face horizontally and scales the head to the middle of
 * the preset's allowed range.
 */
export function computeAutoAlign(input: AutoAlignInput): AutoAlignPlan {
  const { preset, sourceWidth, sourceHeight, face } = input;
  const rotationDeg = normalizeRotation(-face.tiltDeg);
  const bbox = rotatedBoundingSize(sourceWidth, sourceHeight, rotationDeg);
  const forehead = sourcePointToBBox(
    face.forehead,
    sourceWidth,
    sourceHeight,
    rotationDeg
  );
  const chin = sourcePointToBBox(
    face.chin,
    sourceWidth,
    sourceHeight,
    rotationDeg
  );
  const eyeMid = sourcePointToBBox(
    face.eyeMid,
    sourceWidth,
    sourceHeight,
    rotationDeg
  );

  const headHeightPx =
    distance(forehead, chin) * CROWN_FROM_FOREHEAD_FACTOR;
  const targetHeadRatio =
    (preset.headSizeRatio.min + preset.headSizeRatio.max) / 2;
  const targetEyeRatio =
    (preset.eyeLineRatio.min + preset.eyeLineRatio.max) / 2;
  const aspect = presetAspect(preset);

  const maxCropHeight = Math.min(bbox.height, bbox.width / aspect);
  const cropHeight = Math.max(
    1,
    Math.min(headHeightPx / targetHeadRatio, maxCropHeight)
  );
  const cropWidth = cropHeight * aspect;

  const unclampedX = eyeMid.x - cropWidth / 2;
  const unclampedY = eyeMid.y - targetEyeRatio * cropHeight;
  const x = clamp(unclampedX, 0, Math.max(0, bbox.width - cropWidth));
  const y = clamp(unclampedY, 0, Math.max(0, bbox.height - cropHeight));

  return {
    rotationDeg,
    croppedAreaPixels: {
      x,
      y,
      width: cropWidth,
      height: cropHeight,
    },
    targetHeadRatio,
    targetEyeRatio,
  };
}

export type FramingCheckId = "head" | "center" | "tilt" | "resolution";
export type FramingCheckStatus = "pass" | "warn" | "fail" | "unknown";

export interface FramingCheck {
  id: FramingCheckId;
  label: string;
  status: FramingCheckStatus;
  detail: string;
}

export interface FramingCheckInput {
  preset: PhotoSizePreset;
  outputWidth: number;
  outputHeight: number;
  sourceWidth: number;
  sourceHeight: number;
  crop: CropBox;
  rotationDeg: number;
  face: FaceGeometry | null;
  faceStatus: FaceAnalysisStatus;
}

function outputSpace(point: Point, aspect: number): Point {
  return { x: point.x * aspect, y: point.y };
}

function unknownFaceDetail(status: FaceAnalysisStatus): string {
  switch (status) {
    case "loading":
      return "Analysing face alignment…";
    case "error":
      return "Face analysis could not load. You can crop manually.";
    case "none":
      return "No face detected. Adjust the crop manually.";
    case "idle":
      return "Add a photo to check this.";
    case "ready":
      return "Face landmarks were not available.";
  }
}

/**
 * Evaluate the live framing checks. Head size, centering and tilt need face
 * landmarks; source resolution is always available.
 */
export function evaluateFramingChecks(
  input: FramingCheckInput
): FramingCheck[] {
  const {
    preset,
    outputWidth,
    outputHeight,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg,
    face,
    faceStatus,
  } = input;

  const resolutionRatio = Math.min(
    crop.width / outputWidth,
    crop.height / outputHeight
  );
  const cropLabel = `${Math.round(crop.width)}×${Math.round(crop.height)} px`;
  const outputLabel = `${outputWidth}×${outputHeight} px`;

  let resolution: FramingCheck;
  if (resolutionRatio >= 1) {
    resolution = {
      id: "resolution",
      label: "Source resolution",
      status: "pass",
      detail: `${cropLabel} available for a ${outputLabel} export.`,
    };
  } else if (resolutionRatio >= 0.8) {
    resolution = {
      id: "resolution",
      label: "Source resolution",
      status: "warn",
      detail: `${cropLabel} for ${outputLabel} output — slightly soft.`,
    };
  } else {
    resolution = {
      id: "resolution",
      label: "Source resolution",
      status: "fail",
      detail: `${cropLabel} is below the ${outputLabel} output — use a larger photo.`,
    };
  }

  if (!preset.smartChecks) {
    return [
      {
        id: "head",
        label: "Head size",
        status: "unknown",
        detail: "Not used for signature crops.",
      },
      {
        id: "center",
        label: "Centering",
        status: "unknown",
        detail: "Not used for signature crops.",
      },
      {
        id: "tilt",
        label: "Eye level",
        status: "unknown",
        detail: "Not used for signature crops.",
      },
      resolution,
    ];
  }

  if (!face || faceStatus !== "ready") {
    const detail = unknownFaceDetail(faceStatus);
    return [
      { id: "head", label: "Head size", status: "unknown", detail },
      { id: "center", label: "Centering", status: "unknown", detail },
      { id: "tilt", label: "Eye level", status: "unknown", detail },
      resolution,
    ];
  }

  const aspect = outputWidth / outputHeight;
  const foreheadNorm = sourcePointToCrop(
    face.forehead,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg
  );
  const chinNorm = sourcePointToCrop(
    face.chin,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg
  );
  const centerNorm = sourcePointToCrop(
    face.center,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg
  );
  const leftEyeNorm = sourcePointToCrop(
    face.leftEye,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg
  );
  const rightEyeNorm = sourcePointToCrop(
    face.rightEye,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg
  );

  const forehead = outputSpace(foreheadNorm, aspect);
  const chin = outputSpace(chinNorm, aspect);
  const leftEye = outputSpace(leftEyeNorm, aspect);
  const rightEye = outputSpace(rightEyeNorm, aspect);

  const headRatio =
    distance(forehead, chin) * CROWN_FROM_FOREHEAD_FACTOR;
  const headTarget = `${Math.round(preset.headSizeRatio.min * 100)}–${Math.round(
    preset.headSizeRatio.max * 100
  )}%`;
  let head: FramingCheck;
  if (
    headRatio >= preset.headSizeRatio.min &&
    headRatio <= preset.headSizeRatio.max
  ) {
    head = {
      id: "head",
      label: "Head size",
      status: "pass",
      detail: `Head fills ${Math.round(headRatio * 100)}% of the photo (target ${headTarget}).`,
    };
  } else {
    const delta =
      headRatio < preset.headSizeRatio.min
        ? preset.headSizeRatio.min - headRatio
        : headRatio - preset.headSizeRatio.max;
    head = {
      id: "head",
      label: "Head size",
      status: delta <= 0.04 ? "warn" : "fail",
      detail: `Head fills ${Math.round(headRatio * 100)}% — target ${headTarget}. ${
        headRatio < preset.headSizeRatio.min ? "Zoom in." : "Zoom out."
      }`,
    };
  }

  const offset = centerNorm.x - 0.5;
  const offsetPct = Math.round(Math.abs(offset) * 100);
  const side = offset > 0 ? "right" : "left";
  let center: FramingCheck;
  if (Math.abs(offset) <= 0.05) {
    center = {
      id: "center",
      label: "Centering",
      status: "pass",
      detail: "Face is centred horizontally.",
    };
  } else {
    center = {
      id: "center",
      label: "Centering",
      status: Math.abs(offset) <= 0.1 ? "warn" : "fail",
      detail: `Face sits ${offsetPct}% ${side} of centre. Drag to centre.`,
    };
  }

  let tilt = (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) / Math.PI;
  if (tilt > 90) tilt -= 180;
  if (tilt < -90) tilt += 180;
  const absTilt = Math.abs(tilt);
  let tiltCheck: FramingCheck;
  if (absTilt <= 2.5) {
    tiltCheck = {
      id: "tilt",
      label: "Eye level",
      status: "pass",
      detail: "Eyes are level.",
    };
  } else {
    tiltCheck = {
      id: "tilt",
      label: "Eye level",
      status: absTilt <= 5 ? "warn" : "fail",
      detail: `${absTilt.toFixed(1)}° ${tilt > 0 ? "clockwise" : "anticlockwise"} tilt. Rotate to level.`,
    };
  }

  return [head, center, tiltCheck, resolution];
}

export type PrintSheetPaper = "4x6" | "a4";

/** Sensible starting number of copies when the user has not picked a count. */
export const DEFAULT_PRINT_SHEET_COUNT = 6;

export interface PrintSheetLayout {
  paper: PrintSheetPaper;
  sheetWidthPx: number;
  sheetHeightPx: number;
  photoWidthPx: number;
  photoHeightPx: number;
  /** Rows and columns used by the compact grid for the requested count. */
  columns: number;
  rows: number;
  /** Number of photos actually printed (clamped to 1…capacity). */
  count: number;
  /** Maximum number of photos of this size that fit on the sheet. */
  capacity: number;
  marginPx: number;
  gapPx: number;
  offsetX: number;
  offsetY: number;
}

const PRINT_PAPERS: Record<
  PrintSheetPaper,
  { widthMm: number; heightMm: number }
> = {
  "4x6": { widthMm: 152.4, heightMm: 101.6 },
  a4: { widthMm: 210, heightMm: 297 },
};

const SHEET_MARGIN_MM = 2.5;
const SHEET_GAP_MM = 1.5;

/**
 * Lay out exact-size photos on a 4×6 in or A4 sheet at the chosen DPI. The
 * requested count defaults to 6 and is clamped to the sheet capacity; the
 * grid is chosen to stay balanced, minimize empty slots and is centred on
 * the sheet.
 */
export function computePrintSheetLayout(args: {
  paper: PrintSheetPaper;
  photoWidthPx: number;
  photoHeightPx: number;
  dpi?: number;
  count?: number;
}): PrintSheetLayout {
  const dpi = args.dpi ?? PHOTO_DPI;
  const paper = PRINT_PAPERS[args.paper];
  const sheetWidthPx = Math.round((paper.widthMm / 25.4) * dpi);
  const sheetHeightPx = Math.round((paper.heightMm / 25.4) * dpi);
  const photoWidthPx = Math.max(1, Math.round(args.photoWidthPx));
  const photoHeightPx = Math.max(1, Math.round(args.photoHeightPx));
  const marginPx = Math.round((SHEET_MARGIN_MM / 25.4) * dpi);
  const gapPx = Math.round((SHEET_GAP_MM / 25.4) * dpi);

  const maxColumns = Math.max(
    0,
    Math.floor(
      (sheetWidthPx - marginPx * 2 + gapPx) / (photoWidthPx + gapPx)
    )
  );
  const maxRows = Math.max(
    0,
    Math.floor(
      (sheetHeightPx - marginPx * 2 + gapPx) / (photoHeightPx + gapPx)
    )
  );
  const capacity = maxColumns * maxRows;
  const requested = Number.isFinite(args.count)
    ? Math.round(args.count as number)
    : DEFAULT_PRINT_SHEET_COUNT;
  const count =
    capacity > 0 ? Math.min(capacity, Math.max(1, requested)) : 0;

  let columns = 0;
  let rows = 0;
  if (count > 0) {
    let bestScore = Number.POSITIVE_INFINITY;
    const sheetAspect = sheetWidthPx / sheetHeightPx;
    for (
      let candidate = Math.min(maxColumns, count);
      candidate >= 1;
      candidate -= 1
    ) {
      const candidateRows = Math.ceil(count / candidate);
      if (candidateRows > maxRows) continue;
      const empty = candidate * candidateRows - count;
      const gridAspect =
        (candidate * photoWidthPx) / (candidateRows * photoHeightPx);
      const score =
        empty + Math.abs(Math.log(gridAspect / sheetAspect)) * 2;
      if (score < bestScore - 1e-9) {
        columns = candidate;
        rows = candidateRows;
        bestScore = score;
      }
    }
  }

  const gridWidth =
    columns > 0 ? columns * photoWidthPx + (columns - 1) * gapPx : 0;
  const gridHeight =
    rows > 0 ? rows * photoHeightPx + (rows - 1) * gapPx : 0;

  return {
    paper: args.paper,
    sheetWidthPx,
    sheetHeightPx,
    photoWidthPx,
    photoHeightPx,
    columns,
    rows,
    count,
    capacity,
    marginPx,
    gapPx,
    offsetX: Math.round((sheetWidthPx - gridWidth) / 2),
    offsetY: Math.round((sheetHeightPx - gridHeight) / 2),
  };
}

/** Compute where each photo goes on the sheet, in sheet pixels. */
export function printSheetCells(layout: PrintSheetLayout): CropBox[] {
  const cells: CropBox[] = [];
  for (let row = 0; row < layout.rows; row += 1) {
    for (let column = 0; column < layout.columns; column += 1) {
      if (cells.length >= layout.count) return cells;
      cells.push({
        x: layout.offsetX + column * (layout.photoWidthPx + layout.gapPx),
        y: layout.offsetY + row * (layout.photoHeightPx + layout.gapPx),
        width: layout.photoWidthPx,
        height: layout.photoHeightPx,
      });
    }
  }
  return cells;
}
