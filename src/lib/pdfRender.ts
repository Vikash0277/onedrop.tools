import { encodeBmp } from "@/lib/engines/pdfPhase4";

export type PdfRenderMime = "image/jpeg" | "image/png" | "image/webp" | "image/bmp";

export interface RenderedPdfPage {
  pageNumber: number;
  blob: Blob;
  width: number;
  height: number;
}

export interface RenderPdfOptions {
  mime: PdfRenderMime;
  scale?: number;
  quality?: number;
  onProgress?: (done: number, total: number) => void;
  shouldCancel?: () => boolean;
}

export interface PdfBlankPageInfo {
  pageNumber: number;
  inkRatio: number;
  blank: boolean;
}

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((module) => {
      module.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return module;
    });
  }
  return pdfjsPromise;
}

async function openPdf(bytes: Uint8Array) {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(),
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
    iccUrl: "/pdfjs/iccs/",
  });
  const pdf = await loadingTask.promise;
  return { pdf, loadingTask };
}

function encodeCanvasToBlob(
  canvas: HTMLCanvasElement,
  mime: Exclude<PdfRenderMime, "image/bmp">,
  quality?: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Could not encode the rendered page."));
      },
      mime,
      mime === "image/jpeg" || mime === "image/webp" ? quality : undefined
    );
  });
}

/**
 * Render every page of a PDF to image blobs in the browser.
 * Uses the self-hosted pdf.js worker and assets under /pdfjs.
 */
export async function renderPdfToImages(
  bytes: Uint8Array,
  options: RenderPdfOptions
): Promise<RenderedPdfPage[]> {
  const { pdf, loadingTask } = await openPdf(bytes);
  const results: RenderedPdfPage[] = [];
  const scale = Math.min(Math.max(options.scale ?? 1.5, 0.25), 4);

  try {
    for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex += 1) {
      if (options.shouldCancel?.()) {
        throw new Error("Rendering was cancelled.");
      }

      const page = await pdf.getPage(pageIndex);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext("2d", { willReadFrequently: options.mime === "image/bmp" });
      if (!context) {
        throw new Error("Canvas 2D is unavailable in this browser.");
      }
      if (options.mime !== "image/png") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;

      let blob: Blob;
      if (options.mime === "image/bmp") {
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const bmp = encodeBmp(canvas.width, canvas.height, imageData.data);
        blob = new Blob([new Uint8Array(bmp)], { type: "image/bmp" });
      } else {
        blob = await encodeCanvasToBlob(canvas, options.mime, options.quality ?? 0.92);
      }

      results.push({
        pageNumber: pageIndex,
        blob,
        width: canvas.width,
        height: canvas.height,
      });
      page.cleanup();
      options.onProgress?.(pageIndex, pdf.numPages);
    }
  } finally {
    await loadingTask.destroy().catch(() => undefined);
  }

  return results;
}

export interface DetectBlankOptions {
  threshold?: number;
  scale?: number;
  onProgress?: (done: number, total: number) => void;
}

/**
 * Render pages at low resolution and measure how many pixels differ from white.
 * A page is marked blank when its ink ratio is at or below the threshold.
 */
export async function detectBlankPdfPages(
  bytes: Uint8Array,
  options: DetectBlankOptions = {}
): Promise<PdfBlankPageInfo[]> {
  const { pdf, loadingTask } = await openPdf(bytes);
  const results: PdfBlankPageInfo[] = [];
  const threshold = Math.max(0.0001, Math.min(options.threshold ?? 0.002, 0.5));
  const scale = Math.min(Math.max(options.scale ?? 0.5, 0.2), 2);

  try {
    for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex += 1) {
      const page = await pdf.getPage(pageIndex);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Canvas 2D is unavailable in this browser.");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let inkPixels = 0;
      const totalPixels = canvas.width * canvas.height;
      for (let offset = 0; offset < data.length; offset += 4) {
        const luminance = 0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2];
        if (luminance < 245) inkPixels += 1;
      }
      const inkRatio = inkPixels / totalPixels;
      results.push({ pageNumber: pageIndex, inkRatio, blank: inkRatio <= threshold });
      page.cleanup();
      options.onProgress?.(pageIndex, pdf.numPages);
    }
  } finally {
    await loadingTask.destroy().catch(() => undefined);
  }
  return results;
}
