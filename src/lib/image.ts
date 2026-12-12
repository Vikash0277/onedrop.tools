export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

export interface ImageFormatMeta {
  mime: ImageMime;
  label: string;
  ext: string;
  supportsQuality: boolean;
}

export const IMAGE_FORMATS: Record<ImageMime, ImageFormatMeta> = {
  "image/png": {
    mime: "image/png",
    label: "PNG",
    ext: "png",
    supportsQuality: false,
  },
  "image/jpeg": {
    mime: "image/jpeg",
    label: "JPG",
    ext: "jpg",
    supportsQuality: true,
  },
  "image/webp": {
    mime: "image/webp",
    label: "WebP",
    ext: "webp",
    supportsQuality: true,
  },
};

export const ACCEPTED_IMAGE_TYPES = "image/png,image/jpeg,image/webp";

export const IMAGE_FORMAT_OPTIONS: ImageMime[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

export function isImageMime(value: string): value is ImageMime {
  return value in IMAGE_FORMATS;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function stripExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

export function safeBaseName(fileName: string): string {
  const base = stripExtension(fileName)
    .replace(/[\\/:*?"<>|]+/g, "-")
    .trim();
  return base || "image";
}

export function outputFileName(fileName: string, mime: ImageMime): string {
  return `${safeBaseName(fileName)}.${IMAGE_FORMATS[mime].ext}`;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export interface LoadedImage {
  image: HTMLImageElement;
  url: string;
  width: number;
  height: number;
}

export function loadImageFile(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      resolve({
        image,
        url,
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          "This file could not be decoded as an image. Try a PNG, JPG, or WebP file."
        )
      );
    };

    image.src = url;
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: ImageMime,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("The browser could not encode this image."));
        }
      },
      mime,
      mime === "image/png" ? undefined : quality
    );
  });
}

export function fitDimensions(
  width: number,
  height: number,
  maxWidth?: number,
  maxHeight?: number
): { width: number; height: number } {
  let scale = 1;
  const safeMaxWidth = maxWidth && maxWidth > 0 ? maxWidth : undefined;
  const safeMaxHeight = maxHeight && maxHeight > 0 ? maxHeight : undefined;

  if (safeMaxWidth && width > safeMaxWidth) {
    scale = Math.min(scale, safeMaxWidth / width);
  }
  if (safeMaxHeight && height > safeMaxHeight) {
    scale = Math.min(scale, safeMaxHeight / height);
  }

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProcessImageOptions {
  mime: ImageMime;
  quality?: number;
  /** Fill transparent areas before encoding (required for JPEG). */
  background?: string;
  maxWidth?: number;
  maxHeight?: number;
  /** Exact output width; overrides maxWidth/maxHeight when set. */
  width?: number;
  height?: number;
  crop?: CropRect;
  rotate?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
}

export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
}

export async function processImageFile(
  file: File,
  options: ProcessImageOptions
): Promise<ProcessedImage> {
  const loaded = await loadImageFile(file);

  try {
    const { image, width: origWidth, height: origHeight } = loaded;

    const source = options.crop ?? {
      x: 0,
      y: 0,
      width: origWidth,
      height: origHeight,
    };

    let fitted = fitDimensions(
      source.width,
      source.height,
      options.maxWidth,
      options.maxHeight
    );

    if (options.width || options.height) {
      const requestedWidth =
        options.width ??
        Math.round(
          ((options.height as number) * source.width) / source.height
        );
      const requestedHeight =
        options.height ??
        Math.round(
          ((options.width as number) * source.height) / source.width
        );
      fitted = {
        width: Math.max(1, Math.round(requestedWidth)),
        height: Math.max(1, Math.round(requestedHeight)),
      };
    }

    const swap = options.rotate === 90 || options.rotate === 270;
    const outWidth = swap ? fitted.height : fitted.width;
    const outHeight = swap ? fitted.width : fitted.height;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(outWidth));
    canvas.height = Math.max(1, Math.round(outHeight));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D is unavailable in this browser.");
    }

    if (options.background) {
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);

    const flipX = options.flipH ? -1 : 1;
    const flipY = options.flipV ? -1 : 1;
    if (flipX !== 1 || flipY !== 1) {
      ctx.scale(flipX, flipY);
    }

    if (options.rotate) {
      ctx.rotate((options.rotate * Math.PI) / 180);
    }

    ctx.drawImage(
      image,
      source.x,
      source.y,
      source.width,
      source.height,
      -fitted.width / 2,
      -fitted.height / 2,
      fitted.width,
      fitted.height
    );
    ctx.restore();

    const blob = await canvasToBlob(canvas, options.mime, options.quality);

    return {
      blob,
      width: canvas.width,
      height: canvas.height,
      origWidth,
      origHeight,
    };
  } finally {
    URL.revokeObjectURL(loaded.url);
  }
}

export interface SquareThumbnail {
  size: number;
  blob: Blob;
  url: string;
}

export async function renderSquareThumbnail(
  image: HTMLImageElement,
  size: number,
  background?: string
): Promise<SquareThumbnail> {
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const sx = Math.round((image.naturalWidth - side) / 2);
  const sy = Math.round((image.naturalHeight - side) / 2);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D is unavailable in this browser.");
  }

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);

  const blob = await canvasToBlob(canvas, "image/png");
  return { size, blob, url: URL.createObjectURL(blob) };
}

export function buildIcoBlob(
  images: { size: number; bytes: Uint8Array }[]
): Blob {
  const headerSize = 6;
  const entrySize = 16;
  const dataOffset = headerSize + entrySize * images.length;

  const totalSize =
    dataOffset + images.reduce((sum, image) => sum + image.bytes.length, 0);

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, images.length, true); // image count

  let offset = dataOffset;
  images.forEach((image, index) => {
    const entry = headerSize + entrySize * index;
    bytes[entry] = image.size >= 256 ? 0 : image.size;
    bytes[entry + 1] = image.size >= 256 ? 0 : image.size;
    bytes[entry + 2] = 0; // palette count
    bytes[entry + 3] = 0; // reserved
    view.setUint16(entry + 4, 1, true); // color planes
    view.setUint16(entry + 6, 32, true); // bits per pixel
    view.setUint32(entry + 8, image.bytes.length, true);
    view.setUint32(entry + 12, offset, true);
    bytes.set(image.bytes, offset);
    offset += image.bytes.length;
  });

  return new Blob([buffer], { type: "image/x-icon" });
}
