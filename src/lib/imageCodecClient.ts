import { decodeAvif, encodeAvif } from "./avifCodec";
import {
  STUDIO_FORMATS,
  decodeBmp,
  decodeGifFirstFrame,
  decodeTiff,
  encodeBmp,
  encodeGifRgba,
  encodeTiff,
  type RgbaImage,
  type StudioFormat,
} from "./engines/imageCodec";
import { buildIcoFromPngEntries } from "./engines/phase2Batch4";
import { canvasToBlob, loadImageFile } from "./image";

export type SourceImageFormat =
  | "avif"
  | "heic"
  | "bmp"
  | "tiff"
  | "gif"
  | "raster";

export function detectSourceFormat(
  file: Pick<File, "name" | "type">
): SourceImageFormat {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (name.endsWith(".avif") || type === "image/avif") return "avif";
  if (
    name.endsWith(".heic") ||
    name.endsWith(".heif") ||
    type === "image/heic" ||
    type === "image/heif"
  ) {
    return "heic";
  }
  if (name.endsWith(".bmp") || type === "image/bmp" || type === "image/x-ms-bmp") {
    return "bmp";
  }
  if (
    name.endsWith(".tif") ||
    name.endsWith(".tiff") ||
    type === "image/tiff"
  ) {
    return "tiff";
  }
  if (name.endsWith(".gif") || type === "image/gif") return "gif";
  return "raster";
}

export function rgbaToCanvas(image: RgbaImage): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  const imageData = ctx.createImageData(image.width, image.height);
  imageData.data.set(image.data);
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export function canvasToRgba(canvas: HTMLCanvasElement): RgbaImage {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return {
    width: canvas.width,
    height: canvas.height,
    data: imageData.data,
  };
}

async function decodeRasterFile(file: Blob): Promise<RgbaImage> {
  const loaded = await loadImageFile(file as File);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = loaded.width;
    canvas.height = loaded.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    ctx.drawImage(loaded.image, 0, 0);
    return canvasToRgba(canvas);
  } finally {
    URL.revokeObjectURL(loaded.url);
  }
}

export async function decodeImageFile(file: File): Promise<RgbaImage> {
  const format = detectSourceFormat(file);
  if (format === "avif") {
    const decoded = await decodeAvif(await file.arrayBuffer());
    return {
      width: decoded.width,
      height: decoded.height,
      data: decoded.data,
    };
  }
  if (format === "heic") {
    const mod = await import("heic2any");
    const converted = await mod.default({
      blob: file,
      toType: "image/png",
    });
    const png = Array.isArray(converted) ? converted[0] : converted;
    if (!png) throw new Error("Could not decode this HEIC file.");
    return decodeRasterFile(png);
  }
  if (format === "bmp") {
    return decodeBmp(new Uint8Array(await file.arrayBuffer()));
  }
  if (format === "tiff") {
    return decodeTiff(new Uint8Array(await file.arrayBuffer()));
  }
  if (format === "gif") {
    return decodeGifFirstFrame(new Uint8Array(await file.arrayBuffer()));
  }
  return decodeRasterFile(file);
}

function bytesToBlob(bytes: Uint8Array, mime: string): Blob {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mime });
}

function flattenToCanvas(image: RgbaImage, background = "#ffffff"): HTMLCanvasElement {
  const source = rgbaToCanvas(image);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

function imageDataFromRgba(image: RgbaImage): ImageData {
  const data = new Uint8ClampedArray(image.data.length);
  data.set(image.data);
  return new ImageData(data, image.width, image.height);
}

async function encodePngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await canvasToBlob(canvas, "image/png");
  return new Uint8Array(await blob.arrayBuffer());
}

export interface EncodeOptions {
  quality?: number;
  tiffDpi?: number;
  icoSizes?: number[];
}

export async function encodeRgbaToBlob(
  image: RgbaImage,
  format: StudioFormat,
  options: EncodeOptions = {}
): Promise<Blob> {
  const quality = Math.min(1, Math.max(0.1, options.quality ?? 0.9));
  switch (format) {
    case "png": {
      const canvas = rgbaToCanvas(image);
      return canvasToBlob(canvas, "image/png");
    }
    case "jpg":
    case "webp": {
      const canvas = format === "jpg" ? flattenToCanvas(image) : rgbaToCanvas(image);
      return canvasToBlob(
        canvas,
        format === "jpg" ? "image/jpeg" : "image/webp",
        quality
      );
    }
    case "avif": {
      const buffer = await encodeAvif(imageDataFromRgba(image), {
        quality: Math.round(quality * 100),
      });
      return new Blob([buffer], { type: "image/avif" });
    }
    case "bmp":
      return bytesToBlob(encodeBmp(image.width, image.height, image.data), "image/bmp");
    case "tiff":
      return bytesToBlob(
        encodeTiff(image.width, image.height, image.data, options.tiffDpi ?? 300),
        "image/tiff"
      );
    case "gif":
      return bytesToBlob(encodeGifRgba(image, 20), "image/gif");
    case "ico": {
      const sizes = [...(options.icoSizes ?? [16, 32, 48, 64, 128, 256])].sort(
        (a, b) => a - b
      );
      const source = rgbaToCanvas(image);
      const entries: Array<{ size: number; pngBytes: Uint8Array }> = [];
      for (const size of sizes) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(source, 0, 0, size, size);
        entries.push({ size, pngBytes: await encodePngBytes(canvas) });
      }
      return bytesToBlob(buildIcoFromPngEntries(entries), "image/x-icon");
    }
    case "svg":
      throw new Error("SVG output needs the tracer tool.");
  }
}

export async function encodeCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: StudioFormat,
  options: EncodeOptions = {}
): Promise<Blob> {
  if (format === "svg") {
    throw new Error("SVG output needs the tracer tool.");
  }
  return encodeRgbaToBlob(canvasToRgba(canvas), format, options);
}

export function formatExtension(format: StudioFormat): string {
  return STUDIO_FORMATS[format].ext;
}

export function formatMime(format: StudioFormat): string {
  return STUDIO_FORMATS[format].mime;
}
