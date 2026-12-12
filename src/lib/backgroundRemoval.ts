import { loadImageFile, type LoadedImage } from "@/lib/image";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export const WHITE: RgbColor = { r: 255, g: 255, b: 255 };

export function hexToRgbColor(hex: string): RgbColor | null {
  const clean = hex.replace("#", "").trim();
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean;

  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return null;

  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
  };
}

export function rgbColorToHex(color: RgbColor): string {
  const toHex = (value: number) =>
    Math.min(255, Math.max(0, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

export interface LoadedImageData extends LoadedImage {
  imageData: ImageData;
}

/**
 * Decode a file into an HTMLImageElement plus a readable pixel buffer.
 * Keeping the buffer around lets sliders re-process the image without
 * decoding the file again on every change.
 */
export async function loadImageDataFile(file: File): Promise<LoadedImageData> {
  const loaded = await loadImageFile(file);

  try {
    const canvas = document.createElement("canvas");
    canvas.width = loaded.width;
    canvas.height = loaded.height;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      throw new Error("Canvas 2D is unavailable in this browser.");
    }

    ctx.drawImage(loaded.image, 0, 0);
    const imageData = ctx.getImageData(0, 0, loaded.width, loaded.height);

    return { ...loaded, imageData };
  } catch (err) {
    URL.revokeObjectURL(loaded.url);
    throw err;
  }
}

/**
 * Guess the dominant colour around the edges of an image. Works well for
 * product shots, logos, screenshots, and other solid or near-solid backdrops.
 */
export function detectBackgroundColor(imageData: ImageData): RgbColor {
  const { data, width, height } = imageData;
  if (width === 0 || height === 0) return WHITE;

  const border = Math.max(
    1,
    Math.min(6, Math.floor(Math.min(width, height) * 0.02))
  );

  const buckets = new Map<
    number,
    { count: number; r: number; g: number; b: number }
  >();

  const sample = (x: number, y: number) => {
    const index = (y * width + x) * 4;
    if (data[index + 3] < 16) return;

    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);

    const bucket = buckets.get(key);
    if (bucket) {
      bucket.count += 1;
      bucket.r += r;
      bucket.g += g;
      bucket.b += b;
    } else {
      buckets.set(key, { count: 1, r, g, b });
    }
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < border; x += 1) {
      sample(x, y);
      sample(width - 1 - x, y);
    }
  }

  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < border; y += 1) {
      sample(x, y);
      sample(x, height - 1 - y);
    }
  }

  let best: { count: number; r: number; g: number; b: number } | null = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.count > best.count) best = bucket;
  }

  if (!best) return WHITE;

  return {
    r: Math.round(best.r / best.count),
    g: Math.round(best.g / best.count),
    b: Math.round(best.b / best.count),
  };
}

export interface BackgroundRemovalOptions {
  color: RgbColor;
  /** 0–100. Higher values erase a wider range of similar colours. */
  tolerance: number;
  /** 0–100. Softens the cut-out edge. */
  feather: number;
  /** When true, only colours connected to the image border are erased. */
  connectedOnly: boolean;
  /** When set, erased pixels are composited onto this colour instead of alpha. */
  replacement: RgbColor | null;
}

export interface BackgroundRemovalResult {
  imageData: ImageData;
  removedPixels: number;
}

function hasRemovedNeighbor(
  mask: Uint8Array,
  pixel: number,
  width: number,
  height: number
): boolean {
  const x = pixel % width;
  const y = (pixel - x) / width;

  for (let dy = -1; dy <= 1; dy += 1) {
    const ny = y + dy;
    if (ny < 0 || ny >= height) continue;

    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      if (nx < 0 || nx >= width) continue;
      if (mask[ny * width + nx]) return true;
    }
  }

  return false;
}

/**
 * Erase pixels that match `options.color`, optionally limiting the removal to
 * the region connected to the image border and softening the cut-out edge.
 * Runs entirely on the provided pixel buffer; no network or worker needed.
 */
export function removeImageBackground(
  imageData: ImageData,
  options: BackgroundRemovalOptions
): BackgroundRemovalResult {
  const { width, height, data: source } = imageData;
  const totalPixels = width * height;
  const output = new Uint8ClampedArray(source);
  const target = options.color;
  const threshold = (options.tolerance / 100) * 300;
  const featherBand = (options.feather / 100) * 90;
  const replacement = options.replacement;

  const distances = new Uint16Array(totalPixels);
  for (let pixel = 0, index = 0; pixel < totalPixels; pixel += 1, index += 4) {
    const dr = source[index] - target.r;
    const dg = source[index + 1] - target.g;
    const db = source[index + 2] - target.b;
    distances[pixel] = Math.sqrt(dr * dr + dg * dg + db * db);
  }

  let mask: Uint8Array;

  if (options.connectedOnly) {
    mask = new Uint8Array(totalPixels);
    const stack = new Int32Array(totalPixels);
    let top = 0;

    const visit = (pixel: number) => {
      if (!mask[pixel] && distances[pixel] <= threshold) {
        mask[pixel] = 1;
        stack[top] = pixel;
        top += 1;
      }
    };

    for (let x = 0; x < width; x += 1) {
      visit(x);
      visit((height - 1) * width + x);
    }

    for (let y = 0; y < height; y += 1) {
      visit(y * width);
      visit(y * width + width - 1);
    }

    while (top > 0) {
      top -= 1;
      const pixel = stack[top];
      const x = pixel % width;
      const y = (pixel - x) / width;

      if (x > 0) visit(pixel - 1);
      if (x < width - 1) visit(pixel + 1);
      if (y > 0) visit(pixel - width);
      if (y < height - 1) visit(pixel + width);
    }
  } else {
    mask = new Uint8Array(totalPixels);
    for (let pixel = 0; pixel < totalPixels; pixel += 1) {
      if (distances[pixel] <= threshold) mask[pixel] = 1;
    }
  }

  let removedPixels = 0;

  for (let pixel = 0, index = 0; pixel < totalPixels; pixel += 1, index += 4) {
    const alpha = source[index + 3];
    let keep = 255;

    if (mask[pixel]) {
      keep = 0;
    } else if (
      featherBand > 0 &&
      distances[pixel] <= threshold + featherBand
    ) {
      const isEdge = options.connectedOnly
        ? hasRemovedNeighbor(mask, pixel, width, height)
        : true;

      if (isEdge) {
        keep = Math.round(
          255 * ((distances[pixel] - threshold) / featherBand)
        );
      }
    }

    if (keep < 255) {
      const keepFactor = keep / 255;

      if (replacement) {
        const effectiveAlpha = (alpha / 255) * keepFactor;
        output[index] = Math.round(
          source[index] * effectiveAlpha + replacement.r * (1 - effectiveAlpha)
        );
        output[index + 1] = Math.round(
          source[index + 1] * effectiveAlpha +
            replacement.g * (1 - effectiveAlpha)
        );
        output[index + 2] = Math.round(
          source[index + 2] * effectiveAlpha +
            replacement.b * (1 - effectiveAlpha)
        );
        output[index + 3] = 255;
      } else {
        output[index + 3] = Math.round(alpha * keepFactor);
      }

      if (keep === 0) removedPixels += 1;
    } else if (replacement && alpha < 255) {
      const effectiveAlpha = alpha / 255;
      output[index] = Math.round(
        source[index] * effectiveAlpha + replacement.r * (1 - effectiveAlpha)
      );
      output[index + 1] = Math.round(
        source[index + 1] * effectiveAlpha +
          replacement.g * (1 - effectiveAlpha)
      );
      output[index + 2] = Math.round(
        source[index + 2] * effectiveAlpha +
          replacement.b * (1 - effectiveAlpha)
      );
      output[index + 3] = 255;
    }
  }

  return {
    imageData: new ImageData(output, width, height),
    removedPixels,
  };
}
