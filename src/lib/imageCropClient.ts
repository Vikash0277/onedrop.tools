import {
  ESTIMATE_MAX_EDGE,
  calculateTransformedSize,
  describeCropError,
  estimateFileSizeBytes,
  type CropRect,
  type CropWorkerRequest,
  type CropWorkerResponse,
  type ImageTransform,
} from "./cropImage";
import { canvasToBlob, type ImageMime } from "./image";

export type CropPreviewSource = ImageBitmap | HTMLCanvasElement;

export interface OpenedCropImage {
  width: number;
  height: number;
  preview: CropPreviewSource;
}

export interface CropExportOptions {
  sourceWidth: number;
  sourceHeight: number;
  transform: ImageTransform;
  crop: CropRect;
  circle: boolean;
  mime: ImageMime;
  quality: number;
  background: string;
}

export interface CropEstimateOptions extends CropExportOptions {
  preview: CropPreviewSource;
}

let requestCounter = 0;

function nextRequestId(): number {
  requestCounter += 1;
  return requestCounter;
}

export function closeCropPreview(preview: CropPreviewSource | null): void {
  if (!preview) return;
  if (typeof ImageBitmap !== "undefined" && preview instanceof ImageBitmap) {
    preview.close();
  }
}

async function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.decoding = "async";
    const loaded = new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error("The source image could not be decoded."));
    });
    image.src = url;
    await loaded;
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decodeFallback(
  blob: Blob
): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob, { imageOrientation: "from-image" });
    } catch {
      // Fall back to an <img> decode below.
    }
  }
  return loadImageElement(blob);
}

async function openImageFallback(blob: Blob): Promise<OpenedCropImage> {
  if (blob.size === 0) {
    throw new Error("This image file is empty.");
  }
  const source = await decodeFallback(blob);
  const width =
    source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const height =
    source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (width < 1 || height < 1) {
    if (!(source instanceof HTMLImageElement)) source.close();
    throw new Error("This image has no readable pixels.");
  }

  const longest = Math.max(width, height);
  const scale = longest > 2048 ? 2048 / longest : 1;
  const previewWidth = Math.max(1, Math.round(width * scale));
  const previewHeight = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = previewWidth;
  canvas.height = previewHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (!(source instanceof HTMLImageElement)) source.close();
    throw new Error("Canvas 2D is unavailable in this browser.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, previewWidth, previewHeight);
  if (!(source instanceof HTMLImageElement)) source.close();

  return { width, height, preview: canvas };
}

async function exportImageFallback(
  blob: Blob,
  options: CropExportOptions
): Promise<Blob> {
  const source = await decodeFallback(blob);
  try {
    const width =
      source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const height =
      source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    const outputWidth = Math.max(1, Math.round(options.crop.width));
    const outputHeight = Math.max(1, Math.round(options.crop.height));
    const out = calculateTransformedSize(width, height, options.transform);

    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");

    if (options.mime === "image/jpeg") {
      ctx.fillStyle = options.background || "#ffffff";
      ctx.fillRect(0, 0, outputWidth, outputHeight);
    }
    if (options.circle) {
      ctx.beginPath();
      ctx.ellipse(
        outputWidth / 2,
        outputHeight / 2,
        outputWidth / 2,
        outputHeight / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.clip();
    }
    ctx.translate(
      out.width / 2 - options.crop.x,
      out.height / 2 - options.crop.y
    );
    ctx.rotate((options.transform.straighten * Math.PI) / 180);
    ctx.scale(options.transform.flipH ? -1 : 1, options.transform.flipV ? -1 : 1);
    ctx.rotate((options.transform.rotation * Math.PI) / 180);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, -width / 2, -height / 2, width, height);

    return await canvasToBlob(canvas, options.mime, options.quality);
  } finally {
    if (!(source instanceof HTMLImageElement)) source.close();
  }
}

export class CropEngine {
  private worker: Worker | null = null;
  private workerUnavailable = false;
  private pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();

  private getWorker(): Worker | null {
    if (this.workerUnavailable) return null;
    if (this.worker) return this.worker;
    if (typeof Worker === "undefined") {
      this.workerUnavailable = true;
      return null;
    }
    try {
      const worker = new Worker(
        new URL("../workers/imageCrop.worker.ts", import.meta.url),
        { type: "module" }
      );
      worker.onmessage = (event: MessageEvent<CropWorkerResponse>) => {
        const message = event.data;
        const entry = this.pending.get(message.id);
        if (!entry) return;
        this.pending.delete(message.id);
        if (message.type === "error") {
          entry.reject(new Error(message.message));
        } else {
          entry.resolve(message);
        }
      };
      worker.onerror = (event) => {
        this.workerUnavailable = true;
        const error = new Error(event.message || "Image worker failed.");
        for (const entry of this.pending.values()) entry.reject(error);
        this.pending.clear();
        worker.terminate();
        if (this.worker === worker) this.worker = null;
      };
      this.worker = worker;
      return worker;
    } catch {
      this.workerUnavailable = true;
      return null;
    }
  }

  private send<T>(
    request: CropWorkerRequest,
    transfer: Transferable[] = []
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const worker = this.getWorker();
      if (!worker) {
        reject(new Error("Worker unavailable"));
        return;
      }
      this.pending.set(request.id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      try {
        worker.postMessage(request, transfer);
      } catch (error) {
        this.pending.delete(request.id);
        reject(
          error instanceof Error ? error : new Error("Worker request failed.")
        );
      }
    });
  }

  async open(blob: Blob): Promise<OpenedCropImage> {
    if (blob.size === 0) {
      throw new Error(
        "This image file is empty. Choose another PNG, JPG, or WebP file."
      );
    }
    try {
      const id = nextRequestId();
      const response = await this.send<
        Extract<CropWorkerResponse, { type: "opened" }>
      >({ type: "open", id, blob });
      return {
        width: response.width,
        height: response.height,
        preview: response.preview,
      };
    } catch (error) {
      if (this.workerUnavailable) {
        try {
          return await openImageFallback(blob);
        } catch (fallbackError) {
          throw new Error(
            describeCropError(fallbackError, "This image could not be opened.")
          );
        }
      }
      throw new Error(
        describeCropError(error, "This image could not be opened.")
      );
    }
  }

  async export(blob: Blob, options: CropExportOptions): Promise<Blob> {
    try {
      const id = nextRequestId();
      const response = await this.send<
        Extract<CropWorkerResponse, { type: "exported" }>
      >({
        type: "export",
        id,
        blob,
        sourceWidth: options.sourceWidth,
        sourceHeight: options.sourceHeight,
        transform: options.transform,
        crop: options.crop,
        circle: options.circle,
        mime: options.mime,
        quality: options.quality,
        background: options.background,
      });
      return response.blob;
    } catch (error) {
      const message = String(error instanceof Error ? error.message : error);
      if (this.workerUnavailable || /worker unavailable|offscreen/i.test(message)) {
        try {
          return await exportImageFallback(blob, options);
        } catch (fallbackError) {
          throw new Error(
            describeCropError(fallbackError, "Could not crop this image.")
          );
        }
      }
      throw new Error(describeCropError(error, "Could not crop this image."));
    }
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const entry of this.pending.values()) {
      entry.reject(new Error("Image worker stopped."));
    }
    this.pending.clear();
  }
}

export async function estimateCropSize(
  options: CropEstimateOptions
): Promise<number> {
  const outputWidth = Math.max(1, Math.round(options.crop.width));
  const outputHeight = Math.max(1, Math.round(options.crop.height));
  const longest = Math.max(outputWidth, outputHeight);
  const scale = Math.min(1, ESTIMATE_MAX_EDGE / longest);
  const sampleWidth = Math.max(1, Math.round(outputWidth * scale));
  const sampleHeight = Math.max(1, Math.round(outputHeight * scale));
  const out = calculateTransformedSize(
    options.sourceWidth,
    options.sourceHeight,
    options.transform
  );
  const canvas = document.createElement("canvas");
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");

  ctx.scale(sampleWidth / outputWidth, sampleHeight / outputHeight);
  if (options.mime === "image/jpeg") {
    ctx.fillStyle = options.background || "#ffffff";
    ctx.fillRect(0, 0, outputWidth, outputHeight);
  }
  if (options.circle) {
    ctx.beginPath();
    ctx.ellipse(
      outputWidth / 2,
      outputHeight / 2,
      outputWidth / 2,
      outputHeight / 2,
      0,
      0,
      Math.PI * 2
    );
    ctx.clip();
  }
  ctx.translate(
    out.width / 2 - options.crop.x,
    out.height / 2 - options.crop.y
  );
  ctx.rotate((options.transform.straighten * Math.PI) / 180);
  ctx.scale(options.transform.flipH ? -1 : 1, options.transform.flipV ? -1 : 1);
  ctx.rotate((options.transform.rotation * Math.PI) / 180);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    options.preview,
    -options.sourceWidth / 2,
    -options.sourceHeight / 2,
    options.sourceWidth,
    options.sourceHeight
  );

  const blob = await canvasToBlob(
    canvas,
    options.mime,
    options.mime === "image/png" ? undefined : options.quality
  );
  return estimateFileSizeBytes(
    blob.size,
    sampleWidth,
    sampleHeight,
    outputWidth,
    outputHeight
  );
}
