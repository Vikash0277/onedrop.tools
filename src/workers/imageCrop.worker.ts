import {
  PREVIEW_MAX_EDGE,
  calculateTransformedSize,
  describeCropError,
  type CropWorkerRequest,
  type CropWorkerResponse,
} from "../lib/cropImage";

interface WorkerScope {
  onmessage: ((event: MessageEvent<CropWorkerRequest>) => void) | null;
  postMessage: (message: CropWorkerResponse, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
  const request = event.data;
  if (request.type === "open") {
    void openImage(request);
  } else if (request.type === "export") {
    void exportImage(request);
  }
};

async function openImage(
  request: Extract<CropWorkerRequest, { type: "open" }>
): Promise<void> {
  try {
    if (request.blob.size === 0) {
      throw new Error("This image file is empty.");
    }

    const bitmap = await createImageBitmap(request.blob, {
      imageOrientation: "from-image",
    });
    const width = bitmap.width;
    const height = bitmap.height;
    const longest = Math.max(width, height);
    let preview: ImageBitmap = bitmap;

    if (longest > PREVIEW_MAX_EDGE) {
      const scale = PREVIEW_MAX_EDGE / longest;
      const previewWidth = Math.max(1, Math.round(width * scale));
      const previewHeight = Math.max(1, Math.round(height * scale));
      preview = await createImageBitmap(bitmap, {
        resizeWidth: previewWidth,
        resizeHeight: previewHeight,
        resizeQuality: "high",
      });
      bitmap.close();
    }

    if (width < 1 || height < 1) {
      preview.close();
      throw new Error("This image has no readable pixels.");
    }

    scope.postMessage(
      { type: "opened", id: request.id, width, height, preview },
      [preview]
    );
  } catch (error) {
    scope.postMessage({
      type: "error",
      id: request.id,
      message: describeCropError(error, "This image could not be opened."),
    });
  }
}

async function exportImage(
  request: Extract<CropWorkerRequest, { type: "export" }>
): Promise<void> {
  let bitmap: ImageBitmap | null = null;
  try {
    if (request.blob.size === 0) {
      throw new Error("This image file is empty.");
    }
    if (typeof OffscreenCanvas === "undefined") {
      throw new Error("Offscreen canvas is not supported in this browser.");
    }

    bitmap = await createImageBitmap(request.blob, {
      imageOrientation: "from-image",
    });

    const outputWidth = Math.max(1, Math.round(request.crop.width));
    const outputHeight = Math.max(1, Math.round(request.crop.height));
    const transformed = calculateTransformedSize(
      request.sourceWidth,
      request.sourceHeight,
      request.transform
    );

    const canvas = new OffscreenCanvas(outputWidth, outputHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D is unavailable in this browser.");
    }

    if (request.mime === "image/jpeg") {
      ctx.fillStyle = request.background || "#ffffff";
      ctx.fillRect(0, 0, outputWidth, outputHeight);
    }

    if (request.circle) {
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
      transformed.width / 2 - request.crop.x,
      transformed.height / 2 - request.crop.y
    );
    ctx.rotate((request.transform.straighten * Math.PI) / 180);
    ctx.scale(request.transform.flipH ? -1 : 1, request.transform.flipV ? -1 : 1);
    ctx.rotate((request.transform.rotation * Math.PI) / 180);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      bitmap,
      -request.sourceWidth / 2,
      -request.sourceHeight / 2,
      request.sourceWidth,
      request.sourceHeight
    );

    const quality =
      request.mime === "image/png"
        ? undefined
        : Math.min(1, Math.max(0.05, request.quality));
    const blob = await canvas.convertToBlob({ type: request.mime, quality });
    if (!blob || blob.size === 0) {
      throw new Error("The browser could not encode this image.");
    }
    scope.postMessage({ type: "exported", id: request.id, blob });
  } catch (error) {
    scope.postMessage({
      type: "error",
      id: request.id,
      message: describeCropError(error, "Could not crop this image."),
    });
  } finally {
    bitmap?.close();
  }
}
