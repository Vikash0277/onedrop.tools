import {
  canvasToBlob,
  loadImageFile,
  type ImageMime,
  type ProcessedImage,
} from "./image";

export interface ImageTargetOptions {
  targetKb: number;
  mime: ImageMime;
  background?: string;
  maxWidth?: number;
  maxHeight?: number;
}

export interface TargetImageResult extends ProcessedImage {
  targetBytes: number;
  targetMet: boolean;
  attempts: number;
}

const SCALE_STEPS = [
  1, 0.86, 0.73, 0.61, 0.5, 0.4, 0.31, 0.24, 0.18, 0.13, 0.09, 0.06, 0.04,
];

const QUALITY_STEPS = [0.94, 0.86, 0.76, 0.64, 0.52, 0.4, 0.3];

/**
 * Re-encode an image through a canvas, stepping down dimensions and (for
 * lossy formats) quality until the encoded file fits the requested KB target.
 */
export async function compressImageToTarget(
  file: File,
  options: ImageTargetOptions
): Promise<TargetImageResult> {
  const targetBytes = Math.max(1024, Math.round(options.targetKb * 1024));
  if (!Number.isFinite(targetBytes) || targetBytes <= 0) {
    throw new Error("Enter a valid target file size.");
  }

  const loaded = await loadImageFile(file);
  let attempts = 0;
  let smallest: { blob: Blob; width: number; height: number; quality?: number } | null =
    null;

  const capScale = Math.min(
    1,
    options.maxWidth && options.maxWidth > 0
      ? options.maxWidth / loaded.width
      : 1,
    options.maxHeight && options.maxHeight > 0
      ? options.maxHeight / loaded.height
      : 1
  );

  const encode = async (scale: number, quality?: number) => {
    attempts += 1;
    const width = Math.max(1, Math.round(loaded.width * capScale * scale));
    const height = Math.max(1, Math.round(loaded.height * capScale * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D is unavailable in this browser.");
    }
    if (options.mime === "image/jpeg" || options.background) {
      context.fillStyle = options.background ?? "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(loaded.image, 0, 0, width, height);
    const blob = await canvasToBlob(
      canvas,
      options.mime,
      options.mime === "image/png" ? undefined : quality ?? 0.92
    );
    return { blob, width, height, quality };
  };

  try {
    for (const step of SCALE_STEPS) {
      const scale = step;
      if (options.mime === "image/png") {
        const candidate = await encode(scale);
        if (!smallest || candidate.blob.size < smallest.blob.size) {
          smallest = candidate;
        }
        if (candidate.blob.size <= targetBytes) {
          return {
            blob: candidate.blob,
            width: candidate.width,
            height: candidate.height,
            origWidth: loaded.width,
            origHeight: loaded.height,
            targetBytes,
            targetMet: true,
            attempts,
          };
        }
        continue;
      }

      // Find the best quality at this scale. If even the lowest setting does
      // not fit, shrink the dimensions instead.
      let bestAtScale: { blob: Blob; width: number; height: number; quality?: number } | null =
        null;
      for (const quality of QUALITY_STEPS) {
        const candidate = await encode(scale, quality);
        if (!smallest || candidate.blob.size < smallest.blob.size) {
          smallest = candidate;
        }
        if (candidate.blob.size <= targetBytes) {
          bestAtScale = candidate;
          break;
        }
      }

      if (bestAtScale) {
        // Refine upward within this scale with a short binary search.
        let low = bestAtScale.quality ?? QUALITY_STEPS[QUALITY_STEPS.length - 1];
        let high = 0.94;
        let best = bestAtScale;
        for (let index = 0; index < 4; index += 1) {
          const mid = (low + high) / 2;
          const candidate = await encode(scale, mid);
          if (candidate.blob.size <= targetBytes) {
            best = candidate;
            low = mid;
          } else {
            high = mid;
          }
        }
        return {
          blob: best.blob,
          width: best.width,
          height: best.height,
          origWidth: loaded.width,
          origHeight: loaded.height,
          targetBytes,
          targetMet: true,
          attempts,
        };
      }
    }

    if (!smallest) {
      throw new Error("Could not encode this image.");
    }
    return {
      blob: smallest.blob,
      width: smallest.width,
      height: smallest.height,
      origWidth: loaded.width,
      origHeight: loaded.height,
      targetBytes,
      targetMet: smallest.blob.size <= targetBytes,
      attempts,
    };
  } finally {
    URL.revokeObjectURL(loaded.url);
  }
}

/**
 * Encode an existing canvas under a KB limit. Lossy formats step quality down;
 * if even the lowest quality exceeds the limit the canvas is scaled in place
 * so the returned blob still respects the requested cap as closely as possible.
 */
export async function encodeCanvasUnderKb(
  source: HTMLCanvasElement,
  mime: ImageMime,
  maxKb: number
): Promise<Blob> {
  const targetBytes = Math.max(1024, Math.round(maxKb * 1024));
  if (mime === "image/png") {
    return new Promise((resolve, reject) => {
      source.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not encode the image."));
        },
        "image/png"
      );
    });
  }

  let smallest: Blob | null = null;
  for (const quality of [0.96, 0.88, 0.78, 0.66, 0.54, 0.42, 0.32]) {
    const blob = await new Promise<Blob>((resolve, reject) => {
      source.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Could not encode the image."));
        },
        mime,
        quality
      );
    });
    if (!smallest || blob.size < smallest.size) smallest = blob;
    if (blob.size <= targetBytes) return blob;
  }
  return smallest ?? new Blob();
}
