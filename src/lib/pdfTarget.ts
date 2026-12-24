import { PDFDocument } from "@cantoo/pdf-lib";
import { renderPdfToImages, type RenderedPdfPage } from "./pdfRender";

export interface PdfTargetOptions {
  targetKb: number;
  onProgress?: (done: number, total: number) => void;
  shouldCancel?: () => boolean;
}

export interface PdfTargetResult {
  bytes: Uint8Array;
  pageCount: number;
  targetBytes: number;
  targetMet: boolean;
  outputSize: number;
  scale: number;
  quality: number;
}

const SCALE_STEPS = [1, 0.8, 0.64, 0.5, 0.38, 0.28, 0.2, 0.14, 0.09, 0.06, 0.04];
const QUALITY_STEPS = [0.82, 0.7, 0.58, 0.46, 0.34, 0.24];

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

async function canvasJpeg(
  image: HTMLImageElement,
  width: number,
  height: number,
  quality: number
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is unavailable in this browser.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not encode a compressed PDF page."));
      },
      "image/jpeg",
      quality
    );
  });
}

async function buildFromRendered(
  pages: RenderedPdfPage[],
  baseScale: number,
  scale: number,
  quality: number,
  shouldCancel?: () => boolean
): Promise<Uint8Array> {
  const output = await PDFDocument.create();
  for (const rendered of pages) {
    if (shouldCancel?.()) throw new Error("Compression was cancelled.");
    const image = await loadBlobImage(rendered.blob);
    const width = Math.max(1, Math.round(rendered.width * scale));
    const height = Math.max(1, Math.round(rendered.height * scale));
    const jpeg = await canvasJpeg(image, width, height, quality);
    const embedded = await output.embedJpg(
      new Uint8Array(await jpeg.arrayBuffer())
    );
    const pageWidth = rendered.width / baseScale;
    const pageHeight = rendered.height / baseScale;
    const page = output.addPage([pageWidth, pageHeight]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
    });
  }
  output.setProducer("tooldrop");
  output.setCreator("tooldrop");
  return output.save({ useObjectStreams: true });
}

/**
 * Rasterize PDF pages once with pdf.js, then search scale/quality combinations
 * until the rebuilt PDF fits under the requested KB target.
 */
export async function compressPdfToTarget(
  bytes: Uint8Array,
  options: PdfTargetOptions
): Promise<PdfTargetResult> {
  const targetBytes = Math.max(1024, Math.round(options.targetKb * 1024));
  if (!Number.isFinite(targetBytes) || targetBytes <= 0) {
    throw new Error("Enter a valid target file size.");
  }

  if (bytes.byteLength <= targetBytes) {
    let pageCount = 0;
    try {
      const existing = await PDFDocument.load(bytes, { ignoreEncryption: true });
      pageCount = existing.getPageCount();
    } catch {
      pageCount = 0;
    }
    return {
      bytes,
      pageCount,
      targetBytes,
      targetMet: true,
      outputSize: bytes.byteLength,
      scale: 1,
      quality: 1,
    };
  }

  const baseScale = 1.5;
  const rendered = await renderPdfToImages(bytes, {
    mime: "image/png",
    scale: baseScale,
    onProgress: (done, total) => options.onProgress?.(done, total),
    shouldCancel: options.shouldCancel,
  });

  let smallest: {
    bytes: Uint8Array;
    scale: number;
    quality: number;
  } | null = null;

  for (const scale of SCALE_STEPS) {
    for (const quality of QUALITY_STEPS) {
      if (options.shouldCancel?.()) {
        throw new Error("Compression was cancelled.");
      }
      const candidate = await buildFromRendered(
        rendered,
        baseScale,
        scale,
        quality,
        options.shouldCancel
      );
      if (!smallest || candidate.byteLength < smallest.bytes.byteLength) {
        smallest = { bytes: candidate, scale, quality };
      }
      if (candidate.byteLength <= targetBytes) {
        return {
          bytes: candidate,
          pageCount: rendered.length,
          targetBytes,
          targetMet: true,
          outputSize: candidate.byteLength,
          scale,
          quality,
        };
      }
    }
  }

  if (!smallest) {
    throw new Error("Could not rebuild this PDF.");
  }
  return {
    bytes: smallest.bytes,
    pageCount: rendered.length,
    targetBytes,
    targetMet: smallest.bytes.byteLength <= targetBytes,
    outputSize: smallest.bytes.byteLength,
    scale: smallest.scale,
    quality: smallest.quality,
  };
}
