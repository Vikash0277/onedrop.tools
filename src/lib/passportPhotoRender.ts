import { canvasToBlob, type ImageMime } from "@/lib/image";
import {
  clamp,
  printSheetCells,
  rotatedBoundingSize,
  type CropBox,
  type PrintSheetLayout,
} from "@/lib/passportPhoto";
import type { PersonMask } from "@/lib/mediapipeClient";

export interface CropRenderOptions {
  image: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
  crop: CropBox;
  rotationDeg: number;
  outputWidth: number;
  outputHeight: number;
  background: string;
  /** CSS filter percentages: 100 is neutral. */
  brightness: number;
  contrast: number;
}

function filterCss(brightness: number, contrast: number): string {
  if (brightness === 100 && contrast === 100) return "none";
  return `brightness(${brightness}%) contrast(${contrast}%)`;
}

/**
 * Render the cropped, rotated and colour-adjusted photo at the exact preset
 * output size. Crop coordinates are in the rotated source bounding box, which
 * matches react-easy-crop's `croppedAreaPixels`.
 */
export function renderCroppedPhoto(
  options: CropRenderOptions
): HTMLCanvasElement {
  const {
    image,
    sourceWidth,
    sourceHeight,
    crop,
    rotationDeg,
    outputWidth,
    outputHeight,
    background,
    brightness,
    contrast,
  } = options;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(outputWidth));
  canvas.height = Math.max(1, Math.round(outputHeight));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bbox = rotatedBoundingSize(sourceWidth, sourceHeight, rotationDeg);
  const rad = (rotationDeg * Math.PI) / 180;

  ctx.save();
  ctx.filter = filterCss(brightness, contrast);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.scale(canvas.width / crop.width, canvas.height / crop.height);
  ctx.translate(-crop.x, -crop.y);
  ctx.translate(bbox.width / 2, bbox.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(
    image,
    -sourceWidth / 2,
    -sourceHeight / 2,
    sourceWidth,
    sourceHeight
  );
  ctx.restore();

  return canvas;
}

export interface ContainedRenderOptions {
  image: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
  rotationDeg: number;
  outputWidth: number;
  outputHeight: number;
  background: string;
  brightness: number;
  contrast: number;
  /** Extra scale inside the frame; 1 fits the whole image. */
  scale?: number;
}

/**
 * Render a signature or other "contain" preset: the full image is fitted
 * inside the output frame without cropping.
 */
export function renderContainedPhoto(
  options: ContainedRenderOptions
): HTMLCanvasElement {
  const {
    image,
    sourceWidth,
    sourceHeight,
    rotationDeg,
    outputWidth,
    outputHeight,
    background,
    brightness,
    contrast,
  } = options;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(outputWidth));
  canvas.height = Math.max(1, Math.round(outputHeight));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bbox = rotatedBoundingSize(sourceWidth, sourceHeight, rotationDeg);
  const scale =
    Math.min(canvas.width / bbox.width, canvas.height / bbox.height) *
    (options.scale ?? 1);
  const rad = (rotationDeg * Math.PI) / 180;

  ctx.save();
  ctx.filter = filterCss(brightness, contrast);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.scale(scale, scale);
  ctx.drawImage(
    image,
    -sourceWidth / 2,
    -sourceHeight / 2,
    sourceWidth,
    sourceHeight
  );
  ctx.restore();

  return canvas;
}

export function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Could not decode the processed photo."));
    image.src = url;
  });
}

export interface CompositeSourceOptions {
  image: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
  background: string;
  mask: PersonMask;
  maxEdge?: number;
}

export interface CompositeSourceResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * Composite the portrait over a solid background using a person-confidence
 * mask. The output is capped to a working resolution that still exceeds all
 * passport output sizes, keeping crop/preview interactions responsive.
 */
export function renderCompositedSource(
  options: CompositeSourceOptions
): CompositeSourceResult {
  const {
    image,
    sourceWidth,
    sourceHeight,
    background,
    mask,
    maxEdge = 1800,
  } = options;

  const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const personCanvas = document.createElement("canvas");
  personCanvas.width = width;
  personCanvas.height = height;
  const personCtx = personCanvas.getContext("2d");
  if (!personCtx) throw new Error("Canvas 2D is unavailable in this browser.");
  personCtx.imageSmoothingEnabled = true;
  personCtx.imageSmoothingQuality = "high";
  personCtx.drawImage(image, 0, 0, width, height);

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = mask.width;
  maskCanvas.height = mask.height;
  const maskCtx = maskCanvas.getContext("2d");
  if (!maskCtx) throw new Error("Canvas 2D is unavailable in this browser.");
  const maskImage = maskCtx.createImageData(mask.width, mask.height);
  for (let i = 0; i < mask.data.length; i += 1) {
    const confidence = clamp((mask.data[i] - 0.05) / 0.9, 0, 1);
    const offset = i * 4;
    maskImage.data[offset] = 255;
    maskImage.data[offset + 1] = 255;
    maskImage.data[offset + 2] = 255;
    maskImage.data[offset + 3] = Math.round(confidence * 255);
  }
  maskCtx.putImageData(maskImage, 0, 0);

  personCtx.globalCompositeOperation = "destination-in";
  personCtx.imageSmoothingEnabled = true;
  personCtx.imageSmoothingQuality = "high";
  personCtx.filter = `blur(${Math.max(0.6, width / 1200)}px)`;
  personCtx.drawImage(maskCanvas, 0, 0, width, height);
  personCtx.filter = "none";
  personCtx.globalCompositeOperation = "source-over";

  ctx.drawImage(personCanvas, 0, 0);
  return { canvas, width, height };
}

export interface EncodedPhoto {
  blob: Blob;
  targetKb?: number;
  targetMet: boolean;
  quality?: number;
}

/**
 * Encode a photo at its exact pixel dimensions. JPG steps quality down until
 * it fits the KB cap; PNG keeps lossless pixels first and, if needed, reduces
 * colour depth while preserving the exact width and height.
 */
export async function encodePhotoUnderLimit(
  canvas: HTMLCanvasElement,
  mime: "image/jpeg" | "image/png",
  maxKb?: number
): Promise<EncodedPhoto> {
  if (!maxKb || maxKb <= 0) {
    const blob = await canvasToBlob(
      canvas,
      mime,
      mime === "image/jpeg" ? 0.95 : undefined
    );
    return { blob, targetMet: true };
  }

  const targetBytes = Math.max(1024, Math.round(maxKb * 1024));

  if (mime === "image/jpeg") {
    const qualities = [
      0.95, 0.9, 0.84, 0.78, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.22, 0.15, 0.1,
    ];
    let smallest: { blob: Blob; quality: number } | null = null;
    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, mime, quality);
      if (!smallest || blob.size < smallest.blob.size) {
        smallest = { blob, quality };
      }
      if (blob.size <= targetBytes) {
        return { blob, targetKb: maxKb, targetMet: true, quality };
      }
    }
    if (!smallest) throw new Error("Could not encode the photo.");
    return {
      blob: smallest.blob,
      targetKb: maxKb,
      targetMet: false,
      quality: smallest.quality,
    };
  }

  const initial = await canvasToBlob(canvas, "image/png");
  if (initial.size <= targetBytes) {
    return { blob: initial, targetKb: maxKb, targetMet: true };
  }

  const ctx = canvas.getContext("2d");
  const work = document.createElement("canvas");
  work.width = canvas.width;
  work.height = canvas.height;
  const workCtx = work.getContext("2d");
  if (!ctx || !workCtx) {
    return { blob: initial, targetKb: maxKb, targetMet: false };
  }

  const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const levelsToTry = [16, 8, 4, 2];
  let smallest = initial;

  for (const levels of levelsToTry) {
    const posterized = workCtx.createImageData(original.width, original.height);
    posterized.data.set(original.data);
    const step = 255 / (levels - 1);
    for (let i = 0; i < posterized.data.length; i += 4) {
      posterized.data[i] = Math.round(
        Math.round(posterized.data[i] / step) * step
      );
      posterized.data[i + 1] = Math.round(
        Math.round(posterized.data[i + 1] / step) * step
      );
      posterized.data[i + 2] = Math.round(
        Math.round(posterized.data[i + 2] / step) * step
      );
    }
    workCtx.putImageData(posterized, 0, 0);
    const blob = await canvasToBlob(work, "image/png");
    if (blob.size < smallest.size) smallest = blob;
    if (blob.size <= targetBytes) {
      return { blob, targetKb: maxKb, targetMet: true };
    }
  }

  return { blob: smallest, targetKb: maxKb, targetMet: false };
}

/**
 * Draw the exact-size photo repeatedly on a 4×6 in or A4 sheet and outline
 * every cell with a dashed cut guide.
 */
export function renderPrintSheet(
  photoCanvas: HTMLCanvasElement,
  layout: PrintSheetLayout
): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  sheet.width = layout.sheetWidthPx;
  sheet.height = layout.sheetHeightPx;
  const ctx = sheet.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");

  // Sheet paper is intentionally white in every theme (it is print output).
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  const cells = printSheetCells(layout);
  for (const cell of cells) {
    ctx.drawImage(
      photoCanvas,
      cell.x,
      cell.y,
      layout.photoWidthPx,
      layout.photoHeightPx
    );
  }

  ctx.save();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([10, 6]);
  for (const cell of cells) {
    ctx.strokeRect(
      cell.x - 0.75,
      cell.y - 0.75,
      layout.photoWidthPx + 1.5,
      layout.photoHeightPx + 1.5
    );
  }
  ctx.restore();

  return sheet;
}

export async function encodeSheet(
  canvas: HTMLCanvasElement,
  mime: ImageMime
): Promise<Blob> {
  return canvasToBlob(canvas, mime, mime === "image/jpeg" ? 0.95 : undefined);
}
