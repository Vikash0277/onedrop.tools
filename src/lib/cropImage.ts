import { IMAGE_FORMATS, isImageMime, safeBaseName, type ImageMime } from "./image";

export type Rotation = 0 | 90 | 180 | 270;
export type CropHandle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropSize {
  width: number;
  height: number;
}

export interface ImageTransform {
  rotation: Rotation;
  straighten: number;
  flipH: boolean;
  flipV: boolean;
}

export interface AspectOption {
  id: string;
  label: string;
  ratio: number | null;
}

export const CROP_ASPECTS: AspectOption[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "9:16", label: "9:16", ratio: 9 / 16 },
  { id: "custom", label: "Custom", ratio: null },
];

export const DEFAULT_TRANSFORM: ImageTransform = {
  rotation: 0,
  straighten: 0,
  flipH: false,
  flipV: false,
};

export const MIN_CROP = 8;
export const MIN_STRAIGHTEN = -45;
export const MAX_STRAIGHTEN = 45;
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 8;
export const PREVIEW_MAX_EDGE = 2048;
export const ESTIMATE_MAX_EDGE = 480;

export interface CropWorkerOpenRequest {
  type: "open";
  id: number;
  blob: Blob;
}

export interface CropWorkerExportRequest {
  type: "export";
  id: number;
  blob: Blob;
  sourceWidth: number;
  sourceHeight: number;
  transform: ImageTransform;
  crop: CropRect;
  circle: boolean;
  mime: ImageMime;
  quality: number;
  background: string;
}

export type CropWorkerRequest =
  | CropWorkerOpenRequest
  | CropWorkerExportRequest;

export type CropWorkerResponse =
  | {
      type: "opened";
      id: number;
      width: number;
      height: number;
      preview: ImageBitmap;
    }
  | { type: "exported"; id: number; blob: Blob }
  | { type: "error"; id: number; message: string };

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function normalizeRotation(value: number): Rotation {
  const steps = Math.round(value / 90);
  const mod = ((steps % 4) + 4) % 4;
  return (mod * 90) as Rotation;
}

export function normalizeStraighten(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = clampNumber(value, MIN_STRAIGHTEN, MAX_STRAIGHTEN);
  return Math.round(clamped * 2) / 2;
}

export function ratioForAspect(
  aspectId: string,
  customWidth: number,
  customHeight: number
): number | null {
  if (aspectId === "custom") {
    const width = clampNumber(customWidth, 0.01, 1000);
    const height = clampNumber(customHeight, 0.01, 1000);
    return width / height;
  }
  const found = CROP_ASPECTS.find((option) => option.id === aspectId);
  return found?.ratio ?? null;
}

export function calculateTransformedSize(
  sourceWidth: number,
  sourceHeight: number,
  transform: ImageTransform
): CropSize {
  const width = Math.max(1, sourceWidth);
  const height = Math.max(1, sourceHeight);
  const quarterSwap = transform.rotation === 90 || transform.rotation === 270;
  const baseWidth = quarterSwap ? height : width;
  const baseHeight = quarterSwap ? width : height;
  const radians = (normalizeStraighten(transform.straighten) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  return {
    width: Math.max(1, Math.round(baseWidth * cos + baseHeight * sin)),
    height: Math.max(1, Math.round(baseWidth * sin + baseHeight * cos)),
  };
}

/**
 * Map a point in the EXIF-oriented source image into the displayed,
 * transformed coordinate space. Mirrors the canvas transform used for both
 * the preview and the export worker:
 * quarter turn -> flip -> straighten, around the image centre.
 */
export function sourcePointToTransformed(
  x: number,
  y: number,
  sourceWidth: number,
  sourceHeight: number,
  transform: ImageTransform
): { x: number; y: number } {
  const out = calculateTransformedSize(sourceWidth, sourceHeight, transform);
  const dx = x - sourceWidth / 2;
  const dy = y - sourceHeight / 2;

  const quarter = (transform.rotation * Math.PI) / 180;
  const cosQ = Math.cos(quarter);
  const sinQ = Math.sin(quarter);
  let qx = dx * cosQ - dy * sinQ;
  let qy = dx * sinQ + dy * cosQ;

  if (transform.flipH) qx = -qx;
  if (transform.flipV) qy = -qy;

  const straight = (normalizeStraighten(transform.straighten) * Math.PI) / 180;
  const cosS = Math.cos(straight);
  const sinS = Math.sin(straight);
  const tx = qx * cosS - qy * sinS;
  const ty = qx * sinS + qy * cosS;

  return { x: tx + out.width / 2, y: ty + out.height / 2 };
}

/**
 * Rotating the displayed result clockwise keeps the flip semantics in screen
 * space. A horizontal flip after a 90° turn becomes a vertical flip (and vice
 * versa) when expressed in the rotation-then-flip transform order.
 */
export function rotateTransformClockwise(transform: ImageTransform): ImageTransform {
  return {
    ...transform,
    rotation: normalizeRotation(transform.rotation + 90),
    flipH: transform.flipV,
    flipV: transform.flipH,
  };
}

export function rotateCropClockwise(crop: CropRect, bounds: CropSize): CropRect {
  return {
    x: Math.round(bounds.height - (crop.y + crop.height)),
    y: Math.round(crop.x),
    width: Math.round(crop.height),
    height: Math.round(crop.width),
  };
}

export function constrainCrop(
  rect: CropRect,
  bounds: CropSize,
  minSize = MIN_CROP
): CropRect {
  const boundWidth = Math.max(1, Math.floor(bounds.width));
  const boundHeight = Math.max(1, Math.floor(bounds.height));
  const minWidth = Math.min(Math.max(1, minSize), boundWidth);
  const minHeight = Math.min(Math.max(1, minSize), boundHeight);

  const width = clampNumber(
    Math.round(rect.width),
    minWidth,
    boundWidth
  );
  const height = clampNumber(
    Math.round(rect.height),
    minHeight,
    boundHeight
  );
  const x = clampNumber(Math.round(rect.x), 0, boundWidth - width);
  const y = clampNumber(Math.round(rect.y), 0, boundHeight - height);

  return { x, y, width, height };
}

export function centeredCrop(
  width: number,
  height: number,
  ratio: number | null,
  coverage = 0.8
): CropRect {
  const boundWidth = Math.max(1, Math.floor(width));
  const boundHeight = Math.max(1, Math.floor(height));
  const fraction = clampNumber(coverage, 0.1, 1);
  let cropWidth = boundWidth * fraction;
  let cropHeight = boundHeight * fraction;

  if (ratio && ratio > 0) {
    if (cropWidth / cropHeight > ratio) {
      cropWidth = cropHeight * ratio;
    } else {
      cropHeight = cropWidth / ratio;
    }
  }

  return constrainCrop(
    {
      x: (boundWidth - cropWidth) / 2,
      y: (boundHeight - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    },
    { width: boundWidth, height: boundHeight }
  );
}

export function applyAspectRatio(
  crop: CropRect,
  bounds: CropSize,
  ratio: number | null
): CropRect {
  if (!ratio || ratio <= 0) return constrainCrop(crop, bounds);
  const boundWidth = Math.max(1, Math.floor(bounds.width));
  const boundHeight = Math.max(1, Math.floor(bounds.height));
  const centerX = crop.x + crop.width / 2;
  const centerY = crop.y + crop.height / 2;
  const area = Math.max(1, crop.width * crop.height);

  // Keep roughly the same selected area when the aspect changes so switching
  // ratios neither explodes to the full image nor collapses step by step.
  const maxWidth = Math.min(boundWidth, boundHeight * ratio);
  const minWidth = Math.min(
    maxWidth,
    Math.max(1, MIN_CROP, MIN_CROP * ratio)
  );
  const idealWidth = Math.sqrt(area * ratio);
  const width = clampNumber(idealWidth, minWidth, Math.max(minWidth, maxWidth));

  let finalWidth = Math.max(1, Math.round(width));
  let finalHeight = Math.max(1, Math.round(finalWidth / ratio));
  if (finalHeight > boundHeight) {
    finalHeight = boundHeight;
    finalWidth = Math.min(
      boundWidth,
      Math.max(1, Math.round(finalHeight * ratio))
    );
  }
  if (finalWidth > boundWidth) {
    finalWidth = boundWidth;
    finalHeight = Math.min(
      boundHeight,
      Math.max(1, Math.round(finalWidth / ratio))
    );
  }
  const finalX = clampNumber(
    Math.round(centerX - finalWidth / 2),
    0,
    boundWidth - finalWidth
  );
  const finalY = clampNumber(
    Math.round(centerY - finalHeight / 2),
    0,
    boundHeight - finalHeight
  );
  return { x: finalX, y: finalY, width: finalWidth, height: finalHeight };
}

export function moveCrop(
  crop: CropRect,
  dx: number,
  dy: number,
  bounds: CropSize
): CropRect {
  const boundWidth = Math.max(1, Math.floor(bounds.width));
  const boundHeight = Math.max(1, Math.floor(bounds.height));
  const width = clampNumber(Math.round(crop.width), 1, boundWidth);
  const height = clampNumber(Math.round(crop.height), 1, boundHeight);
  return {
    x: clampNumber(Math.round(crop.x + dx), 0, boundWidth - width),
    y: clampNumber(Math.round(crop.y + dy), 0, boundHeight - height),
    width,
    height,
  };
}

export function nudgeCrop(
  crop: CropRect,
  direction: "left" | "right" | "up" | "down",
  step: number,
  bounds: CropSize
): CropRect {
  const delta = direction === "left"
    ? { dx: -step, dy: 0 }
    : direction === "right"
      ? { dx: step, dy: 0 }
      : direction === "up"
        ? { dx: 0, dy: -step }
        : { dx: 0, dy: step };
  return moveCrop(crop, delta.dx, delta.dy, bounds);
}

function clampPointer(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function finalizeResizedCrop(
  rect: CropRect,
  bounds: CropSize,
  ratio: number | null,
  minSize: number
): CropRect {
  const boundWidth = Math.max(1, Math.floor(bounds.width));
  const boundHeight = Math.max(1, Math.floor(bounds.height));
  const constrained = constrainCrop(rect, bounds, minSize);
  if (!ratio || ratio <= 0 || !Number.isFinite(ratio)) return constrained;

  let height = Math.max(1, Math.round(constrained.height));
  let width = Math.max(1, Math.round(height * ratio));
  if (width > boundWidth) {
    width = boundWidth;
    height = Math.max(1, Math.round(width / ratio));
  }
  if (height > boundHeight) {
    height = boundHeight;
    width = Math.max(1, Math.round(height * ratio));
  }
  width = Math.min(width, boundWidth);
  height = Math.min(height, boundHeight);
  return {
    x: clampPointer(Math.round(rect.x), 0, boundWidth - width),
    y: clampPointer(Math.round(rect.y), 0, boundHeight - height),
    width,
    height,
  };
}

export function resizeCropFromHandle(
  crop: CropRect,
  handle: CropHandle,
  pointer: { x: number; y: number },
  bounds: CropSize,
  ratio: number | null,
  minSize = MIN_CROP
): CropRect {
  const boundWidth = Math.max(1, Math.floor(bounds.width));
  const boundHeight = Math.max(1, Math.floor(bounds.height));
  const minW = Math.min(Math.max(1, minSize), boundWidth);
  const minH = Math.min(Math.max(1, minSize), boundHeight);
  const left0 = crop.x;
  const top0 = crop.y;
  const right0 = crop.x + crop.width;
  const bottom0 = crop.y + crop.height;
  const px = clampPointer(pointer.x, 0, boundWidth);
  const py = clampPointer(pointer.y, 0, boundHeight);
  const ratioValue = ratio && ratio > 0 && Number.isFinite(ratio) ? ratio : null;

  const west = handle.includes("w");
  const east = handle.includes("e");
  const north = handle.includes("n");
  const south = handle.includes("s");
  const corner = (west || east) && (north || south);
  const area = { width: boundWidth, height: boundHeight };

  if (corner) {
    const anchorX = east ? left0 : right0;
    const anchorY = south ? top0 : bottom0;
    const maxWidth = Math.max(1, east ? boundWidth - anchorX : anchorX);
    const maxHeight = Math.max(1, south ? boundHeight - anchorY : anchorY);
    const rawWidth = clampPointer(east ? px - anchorX : anchorX - px, 0, maxWidth);
    const rawHeight = clampPointer(south ? py - anchorY : anchorY - py, 0, maxHeight);

    let width: number;
    let height: number;

    if (ratioValue) {
      if (rawWidth <= 0 || rawHeight <= 0) {
        width = Math.min(Math.max(minW, minH * ratioValue), maxWidth, maxHeight * ratioValue);
        height = width / ratioValue;
      } else if (rawWidth / rawHeight > ratioValue) {
        // Height is the limiting pointer dimension.
        height = rawHeight;
        width = height * ratioValue;
      } else {
        width = rawWidth;
        height = width / ratioValue;
      }

      const requiredWidth = Math.max(minW, minH * ratioValue);
      const maximumWidth = Math.min(maxWidth, maxHeight * ratioValue);
      width = clampPointer(width, Math.min(requiredWidth, maximumWidth), maximumWidth);
      height = width / ratioValue;
    } else {
      width = clampPointer(rawWidth, Math.min(minW, maxWidth), maxWidth);
      height = clampPointer(rawHeight, Math.min(minH, maxHeight), maxHeight);
    }

    const x = east ? anchorX : anchorX - width;
    const y = south ? anchorY : anchorY - height;
    return finalizeResizedCrop(
      { x, y, width, height },
      area,
      ratioValue,
      Math.min(minSize, boundWidth, boundHeight)
    );
  }

  if (east || west) {
    const anchorX = east ? left0 : right0;
    const maxWidth = Math.max(1, east ? boundWidth - anchorX : anchorX);
    const rawWidth = clampPointer(east ? px - anchorX : anchorX - px, 0, maxWidth);

    if (!ratioValue) {
      const width = clampPointer(rawWidth, Math.min(minW, maxWidth), maxWidth);
      const x = east ? anchorX : anchorX - width;
      return finalizeResizedCrop(
        { x, y: top0, width, height: bottom0 - top0 },
        area,
        null,
        minSize
      );
    }

    const centerY = (top0 + bottom0) / 2;
    const balancedHeight = 2 * Math.min(centerY, boundHeight - centerY);
    const requiredWidth = Math.max(minW, minH * ratioValue);
    const maximumWidth = Math.min(maxWidth, balancedHeight * ratioValue);
    const width = clampPointer(
      rawWidth,
      Math.min(requiredWidth, maximumWidth),
      maximumWidth
    );
    const height = width / ratioValue;
    const x = east ? anchorX : anchorX - width;
    const y = centerY - height / 2;
    return finalizeResizedCrop(
      { x, y, width, height },
      area,
      ratioValue,
      Math.min(minSize, boundWidth, boundHeight)
    );
  }

  // North / south edge handles.
  const anchorY = south ? top0 : bottom0;
  const maxHeight = Math.max(1, south ? boundHeight - anchorY : anchorY);
  const rawHeight = clampPointer(south ? py - anchorY : anchorY - py, 0, maxHeight);

  if (!ratioValue) {
    const height = clampPointer(rawHeight, Math.min(minH, maxHeight), maxHeight);
    const y = south ? anchorY : anchorY - height;
    return finalizeResizedCrop(
      { x: left0, y, width: right0 - left0, height },
      area,
      null,
      minSize
    );
  }

  const centerX = (left0 + right0) / 2;
  const balancedWidth = 2 * Math.min(centerX, boundWidth - centerX);
  const requiredHeight = Math.max(minH, minW / ratioValue);
  const maximumHeight = Math.min(maxHeight, balancedWidth / ratioValue);
  const height = clampPointer(
    rawHeight,
    Math.min(requiredHeight, maximumHeight),
    maximumHeight
  );
  const width = height * ratioValue;
  const x = centerX - width / 2;
  const y = south ? anchorY : anchorY - height;
  return finalizeResizedCrop(
    { x, y, width, height },
    area,
    ratioValue,
    Math.min(minSize, boundWidth, boundHeight)
  );
}

export function estimateFileSizeBytes(
  sampleBytes: number,
  sampleWidth: number,
  sampleHeight: number,
  targetWidth: number,
  targetHeight: number
): number {
  const samplePixels = Math.max(1, sampleWidth * sampleHeight);
  const targetPixels = Math.max(1, targetWidth * targetHeight);
  return Math.max(1, Math.round((sampleBytes * targetPixels) / samplePixels));
}

export function sanitizeCropBaseName(value: string, fallback = "cropped-image"): string {
  const cleaned = value
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/-+/g, "-")
    .replace(/^[\s.-]+|[\s.-]+$/g, "")
    .trim();
  return cleaned || fallback;
}

export function cropOutputFileName(
  value: string,
  originalFileName: string,
  mime: ImageMime
): string {
  const fallback = `${safeBaseName(originalFileName)}-cropped`;
  const base = sanitizeCropBaseName(value, fallback);
  return `${base}.${IMAGE_FORMATS[mime].ext}`;
}

export function isSupportedPastedType(type: string): boolean {
  return isImageMime(type) || type === "image/jpg";
}

export function describeCropError(
  error: unknown,
  fallback = "Could not process this image. Try a PNG, JPG, or WebP file."
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const name = error instanceof Error ? error.name : "";
  const message = `${name} ${raw}`.toLowerCase();

  if (/offscreen/.test(message)) {
    return machineReadableFallback(error, raw);
  }
  if (/empty|0 bytes|zero-byte/.test(message)) {
    return "This image file is empty. Choose another PNG, JPG, or WebP file.";
  }
  if (/memory|allocation|too large|out of memory|array buffer/.test(message)) {
    return "This image is too large to process in this browser. Try a smaller image or crop it after resizing.";
  }
  if (/decode|encodingerror|invalidstate|source image|not an image|unsupported/.test(message)) {
    return "This image could not be decoded. Try a PNG, JPG, or WebP file.";
  }
  return fallback;
}

function machineReadableFallback(error: unknown, raw: string): string {
  if (raw) return raw;
  return error instanceof Error ? error.message : "Offscreen canvas unavailable.";
}
