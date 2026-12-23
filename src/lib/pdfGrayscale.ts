import { PDFDocument } from "@cantoo/pdf-lib";
import { renderPdfToImages } from "./pdfRender";
import { grayscalePixels } from "./imageEffects";

export interface GrayscalePdfOptions {
  scale?: number;
  quality?: number;
  onProgress?: (done: number, total: number) => void;
  shouldCancel?: () => boolean;
}

function loadBlobImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode a rendered PDF page."));
    };
    image.src = url;
  });
}

/**
 * Rasterize each PDF page, convert pixels to grayscale and rebuild a compact
 * PDF of grayscale JPEG pages. Runs entirely in the browser with pdf.js.
 */
export async function convertPdfToGrayscale(
  bytes: Uint8Array,
  options: GrayscalePdfOptions = {}
): Promise<Uint8Array> {
  const scale = Math.min(3, Math.max(1, options.scale ?? 1.5));
  const quality = Math.min(1, Math.max(0.4, options.quality ?? 0.88));
  const rendered = await renderPdfToImages(bytes, {
    mime: "image/png",
    scale,
    onProgress: (done, total) => options.onProgress?.(Math.min(done, total - 1), total),
    shouldCancel: options.shouldCancel,
  });

  const output = await PDFDocument.create();
  for (let index = 0; index < rendered.length; index += 1) {
    if (options.shouldCancel?.()) throw new Error("Rendering was cancelled.");
    const page = rendered[index];
    const image = await loadBlobImage(page.blob);
    const canvas = document.createElement("canvas");
    canvas.width = page.width;
    canvas.height = page.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D is unavailable in this browser.");
    context.drawImage(image, 0, 0);
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const gray = grayscalePixels(
      { data: imageData.data, width: canvas.width, height: canvas.height },
      1
    );
    context.putImageData(
      new ImageData(new Uint8ClampedArray(gray), canvas.width, canvas.height),
      0,
      0
    );
    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not encode a grayscale page."));
        },
        "image/jpeg",
        quality
      );
    });
    const embedded = await output.embedJpg(new Uint8Array(await jpegBlob.arrayBuffer()));
    const pageWidth = page.width / scale;
    const pageHeight = page.height / scale;
    const outPage = output.addPage([pageWidth, pageHeight]);
    outPage.drawImage(embedded, { x: 0, y: 0, width: pageWidth, height: pageHeight });
    options.onProgress?.(index + 1, rendered.length);
  }

  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  return output.save({ useObjectStreams: true });
}
